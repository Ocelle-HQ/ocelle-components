import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkPhase } from "../bin/story-evidence.ts";
import type { PhaseTools } from "../bin/story-evidence.ts";
import { storyEvidenceKey } from "../lib/test-evidence.ts";
import type { Assertion, StoryEvidence } from "../lib/test-evidence.ts";

const feature = "specs/001-answer";
const phase = `${feature}/reviews/phase-1`;
const helperFile = "test/answer.test.ts";
const neighborFile = "test/neighbor.test.ts";
const headOnlyFile = "test/head-only.test.ts";
const scope = [helperFile, neighborFile, headOnlyFile];
const setup = "pnpm run setup:offline";
const assertionText = 'expect(answer()).toBe("current");';
const resultFile = "tdd-check.json";
const roots: string[] = [];

type Check = Parameters<PhaseTools["runCheck"]>[0];
type CheckResult = Awaited<ReturnType<PhaseTools["runCheck"]>>;
type ProducerCase = "matching" | "unchanged-candidate" | "different-file" | "different-project" | "missing-source";

type ProducerRoute = "unavailable-producer" | "different-scope" | "unreadable-scope" | "duplicate-path"
  | "ordinary-fix" | "integrated" | "integrated-producer" | "integrated-ordinary" | "unavailable-ordinary";
const uncoveredRevision = "a".repeat(40);
const scopePath = `${phase}/test-scope.txt`;
const scopeReadError = "committed scope could not be read";

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { force: true, recursive: true });
});

function helperTest(body: string, marker: string): string {
  return `import { expect, it } from "vitest";
function answer(): string {
${body}
}
// ${marker}
it("keeps the answer", () => {
  ${assertionText}
});
`;
}

function neighborTest(value: string): string {
  return `import { expect, it } from "vitest";
it("keeps its own answer", () => {
  expect("${value}").toBe("current");
});
`;
}

const priorBody = '  const value = "previous";\n  return value;';
const producerText = helperTest(priorBody, "ordinary producer");
const candidateText = helperTest('  return "current";', "complete candidate");
const effectiveText = helperTest(priorBody, "complete candidate");
const helperCase = {
  project: "gates", file: helperFile, test: "keeps the answer", diagnostic: "expected the current answer",
};
const helperAssertion: Assertion = {
  ...helperCase,
  source: { text: assertionText, line: 8, occurrence: 1 },
};
const neighborAssertion: Assertion = {
  project: "gates",
  file: neighborFile,
  test: "keeps its own answer",
  source: { text: 'expect("previous").toBe("current");', line: 3, occurrence: 1 },
  diagnostic: "expected the current neighbor",
};
const registered = scope.map((file) => ({ project: "gates", file }));

function buildHistory(scenario: ProducerCase, route?: ProducerRoute) {
  const root = mkdtempSync(join(tmpdir(), "story-helper-producer-"));
  roots.push(root);

  const git: PhaseTools["git"] = (args, input) => execFileSync("git", args, { cwd: root, encoding: "utf8", input, stdio: "pipe" });
  const put = (path: string, value: string): void => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, value);
  };
  const commit = (subject: string): string => {
    git(["add", "--all"]);
    git(["-c", "core.hooksPath=/dev/null", "commit", "--quiet", "-s", "-m", subject]);
    return git(["rev-parse", "HEAD"]).trim();
  };
  git(["init", "--quiet", "--object-format=sha1"]);
  git(["config", "user.name", "Story Producer Fixture"]);
  git(["config", "user.email", "story-producer@example.test"]);
  git(["config", "commit.gpgsign", "false"]);

  const baseText = scenario === "unchanged-candidate" ? candidateText : helperTest('  return "base";', "phase baseline");
  put(helperFile, baseText);
  put(neighborFile, neighborTest("base"));
  put(headOnlyFile, 'import { expect, it } from "vitest";\nit("keeps the scoped companion", () => { expect(true).toBe(true); });\n');
  put(scopePath, `${scope.join("\n")}\n`);
  const base = commit("record phase inputs");

  put(helperFile, producerText);
  put(neighborFile, neighborTest("previous"));
  if (route === "different-scope") put(scopePath, `${scope.join("\n")}\n# historical scope bytes\n`);
  const producer = commit("record ordinary producer tests");
  let fix: string | undefined;
  if (route === "ordinary-fix") {
    put(neighborFile, neighborTest("second historical value"));
    fix = commit("record ordinary neighboring assertion");
  }
  put(scopePath, `${scope.join("\n")}\n`);

  put(helperFile, candidateText);
  put(neighborFile, neighborTest("current"));
  const entry = {
    label: "phase", path: helperFile, helpers: ["answer"],
    producerBlob: git(["rev-parse", `${producer}:${helperFile}`]).trim(),
    finalBlob: git(["hash-object", "--stdin"], candidateText).trim(),
    effectiveBlob: git(["hash-object", "--stdin"], effectiveText).trim(),
  };
  put(`${phase}/base.sha`, `${base}\n`);
  const recordedProducer = route === "unavailable-producer" || route === "unavailable-ordinary" ? uncoveredRevision : producer;
  put(`${phase}/red-commits`, `phase ${recordedProducer}\n${fix === undefined ? "" : `fix-1 ${fix}\n`}`);
  if (route !== "integrated-ordinary" && route !== "unavailable-ordinary") {
    const entries = route === "duplicate-path" ? [entry, entry] : [entry];
    put(`${phase}/replay-test-helpers.json`, `${JSON.stringify({ version: 1, entries })}\n`);
  }
  if (route === "integrated" || route === "integrated-producer" || route === "integrated-ordinary") {
    const main = route === "integrated-producer" ? producer : base;
    git(["update-ref", "refs/remotes/origin/main", main]);
    put(`${phase}/replay-upstream.sha`, `${main}\n`);
  }
  const candidate = commit("record the complete candidate and helper descriptor");
  return { root, git, base, producer, candidate, entry, fix };
}

async function checkProducer(scenario: ProducerCase, route?: ProducerRoute) {
  const history = buildHistory(scenario, route);
  const checks: Check[] = [];
  const outputs: { readonly report: object; readonly filename: string | undefined }[] = [];
  const { root } = history;
  const calls: string[][] = [];
  const git: PhaseTools["git"] = (args, input) => {
    calls.push([...args]);
    if (route === "unreadable-scope" && args[0] === "ls-tree" && args[3] === history.producer
      && args.at(-1) === `:(literal)${scopePath}`) throw new Error(scopeReadError);
    return history.git(args, input);
  };

  const observedAssertion = scenario === "different-file" ? neighborAssertion
    : scenario === "missing-source" ? helperCase : helperAssertion;
  const evidence: StoryEvidence = { status: "red", assertions: [observedAssertion] };
  const producerRegistration = scenario === "different-project"
    ? registered.map((test) => test.file === helperFile ? { ...test, project: "other-gates" } : test)
    : registered;
  const runCheck = (check: Check): Promise<CheckResult> => {
    checks.push(check);
    return Promise.resolve({
      evidence: check.mode === "head" ? { status: "green", assertions: [] }
        : check.revision === history.fix || check.mode === "fix" ? { status: "red", assertions: [neighborAssertion] } : evidence,
      input: "controlled worker evidence", seconds: 0, resumed: false,
      selected: check.mode === "red" ? producerRegistration : registered,
    });
  };
  await checkPhase({ mode: "check", feature, phase: "1", setup, patterns: [":(glob)**/*.test.ts"] }, {
    root, git,
    exists: existsSync,
    read: (path) => readFileSync(path, "utf8"),
    write: writeFileSync,
    mkdir: (path) => { mkdirSync(path, { recursive: true }); },
    hasCommittedHelperFile: (revision, path) => git(["ls-tree", "--full-tree", "-z", revision, "--", `:(literal)${path}`]) !== "",
    runCheck,
    emit: (report, filename) => { outputs.push({ report, filename }); },
  });
  const [output] = outputs;
  expect(outputs).toHaveLength(1);
  expect(output?.filename).toBe(join(root, phase, resultFile));
  return { ...history, checks, calls, report: output?.report, observedAssertion, producerRegistration };
}

describe("historical helper producer binding", () => {
  it("uses the registered committed producer on base and runs the complete ordinary head", async () => {
    const { checks, report, root, entry, base, producer, candidate } = await checkProducer("matching");

    expect(checks.map(({ mode }) => mode)).toEqual(["red", "base", "head"]);
    expect(checks[0]).toMatchObject({
      revision: producer, exactProducerRevision: true, selection: { changed: [helperFile, neighborFile], extra: scope },
    });
    expect(checks[1]).toMatchObject({
      revision: base, overlay: candidate, expected: [helperAssertion], missingModules: [],
      testHelperOverlays: [{ ...entry, producer, contents: effectiveText }],
      selection: { changed: [helperFile, neighborFile], extra: scope },
    });
    expect(checks[2]).toMatchObject({
      mode: "head", revision: candidate, selection: { changed: [helperFile, neighborFile], extra: scope },
    });
    expect(checks[2]?.testHelperOverlays).toBeUndefined();
    expect(report).toMatchObject({
      status: "pass", problems: [],
      red_commits: [{ sha: producer, exit_code: 1, selected: registered, evidence: { assertions: [helperAssertion] } }],
      focused: { head: { selected: registered, evidence: { status: "green" } } },
    });
    expect(readFileSync(join(root, helperFile), "utf8")).toBe(candidateText);
  });

  it.each([
    { scenario: "unchanged-candidate", reason: "helper path is outside the changed local producer and final test selections",
      finalChanges: [neighborFile] },
    { scenario: "different-file", reason: "no registered producer project and reached assertion for the helper test",
      finalChanges: [helperFile, neighborFile] },
    { scenario: "different-project", reason: "no registered producer project and reached assertion for the helper test",
      finalChanges: [helperFile, neighborFile] },
    { scenario: "missing-source", reason: "producer did not record an exact assertion source for the helper test",
      finalChanges: [helperFile, neighborFile] },
  ] as const)("refuses the $scenario producer route and still checks the scoped head", async ({ scenario, reason, finalChanges }) => {
    const { checks, report, root, producer, candidate, observedAssertion, producerRegistration } = await checkProducer(scenario);

    expect(checks.map(({ mode }) => mode)).toEqual(["red", "head"]);
    expect(checks[0]).toMatchObject({ revision: producer, exactProducerRevision: true,
      selection: { changed: [helperFile, neighborFile], extra: scope } });
    expect(checks[1]).toMatchObject({ revision: candidate, selection: { changed: finalChanges, extra: scope } });
    expect(checks[1]?.testHelperOverlays).toBeUndefined();
    const problem = `replay-test-helpers.json: phase: ${reason}`;
    expect(report).toMatchObject({
      status: "fail", final_tests_on_base_exit: 2, head_exit: 0,
      problems: [`final tests on base: ${problem}`],
      red_commits: [{ sha: producer, exit_code: 1, selected: producerRegistration,
        evidence: { assertions: [observedAssertion] } }],
      focused: {
        base: { evidence: { status: "invalid", assertions: [], problem }, selected: [] },
        head: { selected: registered, evidence: { status: "green" } },
      },
    });
    expect(readFileSync(join(root, helperFile), "utf8")).toBe(candidateText);
  });
});

describe("historical producer routing through phase checks", () => {
  it.each([
    { route: "unavailable-producer", prior: "red commit phase: committed producer is unavailable", redRan: false },
    { route: "different-scope", prior: undefined, redRan: true },
    { route: "unreadable-scope", prior: `red commit phase: cannot read its committed phase scope: ${scopeReadError}`, redRan: false },
  ] as const)("refuses a $route and records the invalid base lane", async ({ route, prior, redRan }) => {
    const { checks, report, root, candidate, base } = await checkProducer("matching", route);
    const reason = "replay-test-helpers.json: phase: no verified ordinary producer and matching committed phase scope";
    expect(checks.map(({ mode }) => mode)).toEqual(redRan ? ["red", "head"] : ["head"]);
    expect(checks.at(-1)).toMatchObject({ revision: candidate, selection: { extra: scope } });
    expect(checks.at(-1)?.testHelperOverlays).toBeUndefined();
    expect(report).toMatchObject({
      status: "fail", final_tests_on_base_exit: 2, head_exit: 0,
      problems: [...(prior === undefined ? [] : [prior]), `final tests on base: ${reason}`],
      focused: {
        base: { evidence: { status: "invalid", assertions: [], problem: reason }, resumed: false, selected: [] },
        head: { selected: registered, evidence: { status: "green" } },
      },
    });
    const log: unknown = JSON.parse(readFileSync(join(root, phase, "check-final-tests-on-base.log"), "utf8"));
    const descriptorText = readFileSync(join(root, phase, "replay-test-helpers.json"), "utf8");
    const input = storyEvidenceKey({
      kind: "base", tested: base, current: candidate, redLabel: "phase", descriptor: storyEvidenceKey({ descriptor: descriptorText }),
    });
    expect(log).toMatchObject({
      mode: "base", revision: base, overlay: candidate, input, resumed: false, selected: [],
      evidence: { status: "invalid", assertions: [], problem: reason },
    });
  });

  it("refuses two declarations for the same file and label", async () => {
    const { checks, report } = await checkProducer("matching", "duplicate-path");
    expect(checks.map(({ mode }) => mode)).toEqual(["red", "head"]);
    expect(report).toMatchObject({
      status: "fail", final_tests_on_base_exit: 2, head_exit: 0,
      problems: ["final tests on base: replay-test-helpers.json: phase: duplicate test helper path for this red label"],
    });
  });

  it("keeps a fix label with no declarations on its ordinary route", async () => {
    const { checks, report, candidate, producer, fix, entry } = await checkProducer("matching", "ordinary-fix");
    expect(checks.map(({ mode }) => mode)).toEqual(["red", "red", "base", "fix", "head"]);
    expect(checks[0]).toMatchObject({ revision: producer, exactProducerRevision: true });
    expect(checks[1]).toMatchObject({ revision: fix, expected: [] });
    expect(checks[1]?.exactProducerRevision).toBeUndefined();
    expect(checks[2]?.testHelperOverlays).toEqual([{ ...entry, producer, contents: effectiveText }]);
    expect(checks[3]).toMatchObject({ revision: producer, overlay: candidate, expected: [neighborAssertion] });
    expect(checks[3]?.testHelperOverlays).toBeUndefined();
    expect(checks[4]?.testHelperOverlays).toBeUndefined();
    expect(report).toMatchObject({ status: "pass", problems: [] });
  });

  it.each(["integrated", "integrated-ordinary"] as const)("keeps the %s head tied to its valid main pin", async (route) => {
    const { base, producer, report, calls } = await checkProducer("matching", route);
    expect(report).toMatchObject({ status: "pass", replay_upstream: base, replay_base: base });
    const membership = calls.findIndex((args) => args.join(" ") === `merge-base --is-ancestor ${producer} ${base}`);
    expect(membership).toBeGreaterThanOrEqual(1);
    expect(calls[membership - 1]).toEqual(route === "integrated"
      ? ["merge-base", "--all", "HEAD", "refs/remotes/origin/main"]
      : ["rev-parse", "--verify", `${producer}^{commit}`]);
  });

  it("refuses a main pin that already contains the signed producer", async () => {
    await expect(checkProducer("matching", "integrated-producer")).rejects.toThrow(
      new Error("replay-upstream.sha must pin main integrated into HEAD without the phase's red commits"),
    );
  });

  it("surfaces an unavailable ordinary red revision to the caller", async () => {
    await expect(checkProducer("matching", "unavailable-ordinary")).rejects.toThrow(`${uncoveredRevision}^{commit}`);
  });
});
