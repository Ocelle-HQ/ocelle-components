import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkPhase } from "../bin/story-evidence.ts";
import type { PhaseTools } from "../bin/story-evidence.ts";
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

function buildHistory(scenario: ProducerCase) {
  const root = mkdtempSync(join(tmpdir(), "story-helper-producer-"));
  roots.push(root);

  const git: PhaseTools["git"] = (args, input) => execFileSync("git", args, { cwd: root, encoding: "utf8", input });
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
  put(`${phase}/test-scope.txt`, `${scope.join("\n")}\n`);
  const base = commit("record phase inputs");

  put(helperFile, producerText);
  put(neighborFile, neighborTest("previous"));
  const producer = commit("record ordinary producer tests");

  put(helperFile, candidateText);
  put(neighborFile, neighborTest("current"));
  const entry = {
    label: "phase", path: helperFile, helpers: ["answer"],
    producerBlob: git(["rev-parse", `${producer}:${helperFile}`]).trim(),
    finalBlob: git(["hash-object", "--stdin"], candidateText).trim(),
    effectiveBlob: git(["hash-object", "--stdin"], effectiveText).trim(),
  };
  put(`${phase}/base.sha`, `${base}\n`);
  put(`${phase}/red-commits`, `phase ${producer}\n`);
  put(`${phase}/replay-test-helpers.json`, `${JSON.stringify({ version: 1, entries: [entry] })}\n`);
  const candidate = commit("record the complete candidate and helper descriptor");
  return { root, git, base, producer, candidate, entry };
}

async function checkProducer(scenario: ProducerCase) {
  const history = buildHistory(scenario);
  const checks: Check[] = [];
  const outputs: { readonly report: object; readonly filename: string | undefined }[] = [];
  const { root, git } = history;

  const observedAssertion = scenario === "different-file" ? neighborAssertion
    : scenario === "missing-source" ? helperCase : helperAssertion;
  const evidence: StoryEvidence = { status: "red", assertions: [observedAssertion] };
  const producerRegistration = scenario === "different-project"
    ? registered.map((test) => test.file === helperFile ? { ...test, project: "other-gates" } : test)
    : registered;
  const runCheck = (check: Check): Promise<CheckResult> => {
    checks.push(check);
    return Promise.resolve({
      evidence: check.mode === "head" ? { status: "green", assertions: [] } : evidence,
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
  return { ...history, checks, report: output?.report, observedAssertion, producerRegistration };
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
