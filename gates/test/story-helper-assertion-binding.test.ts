import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkPhase } from "../bin/story-evidence.ts";
import type { PhaseTools } from "../bin/story-evidence.ts";
import type { Assertion, AssertionSource, StoryEvidence } from "../lib/test-evidence.ts";

const feature = "specs/001-answer";
const phase = `${feature}/reviews/phase-1`;
const helperFile = "test/answer.test.ts";
const siblingFile = "test/neighbor.test.ts";
const companionFile = "test/head-only.test.ts";
const changed = [helperFile, siblingFile];
const scope = [...changed, companionFile];
const registered = scope.map((file) => ({ project: "gates", file }));
const readingTitle = "checks the answer";
const secondTitle = "checks the answer without an internal assertion";
const invokedTitle = "invokes the shared answer";
const externalAssertion = 'expect(answer()).toBe("current");';
const internalAssertion = 'expect(value).toBe("current");';
const secondAssertion = 'expect(answer(false)).toBe("current");';
const invocationAssertion = 'expect(answer(true)).toBe("current");';
const roots: string[] = [];

type Binding = "registered" | "mixed registrations" | "own source site" | "sibling helper site";
type Check = Parameters<PhaseTools["runCheck"]>[0];
type CheckResult = Awaited<ReturnType<PhaseTools["runCheck"]>>;

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { force: true, recursive: true });
});

function helperTest(binding: Binding, answer: string, marker: string): string {
  const call = binding === "own source site" ? "answer(true);" : externalAssertion;
  const second = binding === "mixed registrations" ? `it("${secondTitle}", () => {
  ${secondAssertion}
});
` : "";
  return `import { expect, it } from "vitest";
export function answer(checked = false): string {
  const value = "${answer}";
  if (checked) {
    ${internalAssertion}
  }
  return value;
}
// ${marker}
it("${readingTitle}", () => {
  ${call}
});
${second}`;
}

function siblingTest(binding: Binding, value: string): string {
  if (binding === "sibling helper site") {
    return `import { expect, it } from "vitest";
import { answer } from "./answer.test.ts";
// ${value}
it("${invokedTitle}", () => {
  ${invocationAssertion}
});
`;
  }
  return `import { expect, it } from "vitest";
it("checks its own value", () => { expect("${value}").toBe("current"); });
`;
}

function recordedSite(content: string, text: string): AssertionSource {
  const line = content.split("\n").findIndex((line) => line.trim() === text) + 1;
  expect(line).toBeGreaterThan(0);
  return { text, line, occurrence: 1 };
}

function producerAssertions(binding: Binding, helper: string, sibling: string): readonly Assertion[] {
  const own: Assertion = {
    project: "gates", file: helperFile, test: readingTitle,
    source: recordedSite(helper, binding === "own source site" ? internalAssertion : externalAssertion),
    diagnostic: "expected the current answer",
  };
  if (binding === "mixed registrations") {
    return [own, { ...own, project: "other-gates", test: secondTitle, source: recordedSite(helper, secondAssertion) }];
  }
  if (binding === "sibling helper site") {
    return [own, {
      project: "gates", file: siblingFile, test: invokedTitle,
      source: recordedSite(sibling, invocationAssertion),
      helper: { file: helperFile, ...recordedSite(helper, internalAssertion) },
      diagnostic: "expected the current invoked answer",
    }];
  }
  return [own];
}

async function replay(binding: Binding) {
  const root = mkdtempSync(join(tmpdir(), "story-helper-assertion-binding-"));
  roots.push(root);

  const git: PhaseTools["git"] = (args, input) => execFileSync("git", args, { cwd: root, encoding: "utf8", input });
  const put = (path: string, contents: string): void => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, contents);
  };
  const commit = (subject: string): string => {
    git(["add", "--all"]);
    git(["-c", "core.hooksPath=/dev/null", "commit", "--quiet", "-s", "-m", subject]);
    return git(["rev-parse", "HEAD"]).trim();
  };
  const blob = (contents: string): string => git(["hash-object", "--stdin"], contents).trim();
  git(["init", "--quiet", "--object-format=sha1"]);
  git(["config", "user.name", "Story Assertion Fixture"]);
  git(["config", "user.email", "story-assertion@example.test"]);
  git(["config", "commit.gpgsign", "false"]);

  put(helperFile, helperTest(binding, "base", "phase baseline"));
  put(siblingFile, siblingTest(binding, "base"));
  put(companionFile, 'import { expect, it } from "vitest";\nit("keeps the companion", () => { expect(true).toBe(true); });\n');
  put(`${phase}/test-scope.txt`, `${scope.join("\n")}\n`);
  const base = commit("record phase inputs");

  const producerText = helperTest(binding, "previous", "ordinary producer");
  const siblingProducer = siblingTest(binding, "previous");
  put(helperFile, producerText);
  put(siblingFile, siblingProducer);
  const producer = commit("record the producer tests");

  const candidateText = helperTest(binding, "current", "complete candidate");
  const effectiveText = helperTest(binding, "previous", "complete candidate");
  put(helperFile, candidateText);
  put(siblingFile, siblingTest(binding, "current"));
  const entry = {
    label: "phase", path: helperFile, helpers: ["answer"],
    producerBlob: git(["rev-parse", `${producer}:${helperFile}`]).trim(),
    finalBlob: blob(candidateText), effectiveBlob: blob(effectiveText),
  };
  put(`${phase}/base.sha`, `${base}\n`);
  put(`${phase}/red-commits`, `phase ${producer}\n`);
  put(`${phase}/replay-test-helpers.json`, `${JSON.stringify({ version: 1, entries: [entry] })}\n`);
  const head = commit("record the candidate and the helper descriptor");

  const assertions = producerAssertions(binding, producerText, siblingProducer);
  const evidence: StoryEvidence = { status: "red", assertions };
  const checks: Check[] = [];
  const outputs: object[] = [];
  const runCheck = (check: Check): Promise<CheckResult> => {
    checks.push(check);
    return Promise.resolve({
      evidence: check.mode === "head" ? { status: "green", assertions: [] } : evidence,
      input: "controlled worker evidence", seconds: 0, resumed: false, selected: registered,
    });
  };
  await checkPhase({ mode: "check", feature, phase: "1", setup: "pnpm run setup:offline", patterns: [":(glob)**/*.test.ts"] }, {
    root, git, exists: existsSync,
    read: (path) => readFileSync(path, "utf8"),
    write: writeFileSync,
    mkdir: (path) => { mkdirSync(path, { recursive: true }); },
    hasCommittedHelperFile: (revision, path) => git(["ls-tree", "--full-tree", "-z", revision, "--", `:(literal)${path}`]) !== "",
    runCheck,
    emit: (report) => { outputs.push(report); },
  });
  const [report] = outputs;
  expect(outputs).toHaveLength(1);
  expect(checks[0]).toMatchObject({ mode: "red", revision: producer, exactProducerRevision: true, selection: { changed, extra: scope } });
  expect(checks.at(-1)).toMatchObject({ mode: "head", revision: head, selection: { changed, extra: scope } });
  expect(checks.at(-1)?.testHelperOverlays).toBeUndefined();
  expect(report).toMatchObject({
    head_exit: 0,
    red_commits: [{ sha: producer, exit_code: 1, selected: registered, evidence: { assertions } }],
    focused: { head: { selected: registered, evidence: { status: "green" } } },
  });
  expect(readFileSync(join(root, helperFile), "utf8")).toBe(candidateText);
  return { checks, report, assertions, base, head, producer, entry, effectiveText };
}

describe("historical helper assertion locations", () => {
  it("accepts the matching producer registration beside unrelated scoped registrations", async () => {
    const { checks, report, assertions, base, head, producer, entry, effectiveText } = await replay("registered");

    expect(checks.map(({ mode }) => mode)).toEqual(["red", "base", "head"]);
    expect(checks[1]).toMatchObject({
      revision: base, overlay: head, expected: assertions,
      testHelperOverlays: [{ ...entry, producer, contents: effectiveText }],
    });
    expect(report).toMatchObject({ status: "pass", problems: [] });
  });

  it.each([
    { binding: "mixed registrations", reason: "no registered producer project and reached assertion for the helper test" },
    { binding: "own source site", reason: "helper answer intersects recorded assertion source" },
    { binding: "sibling helper site", reason: "helper answer intersects recorded assertion source" },
  ] as const)("refuses $binding before composition can run the replay base", async ({ binding, reason }) => {
    const { checks, report } = await replay(binding);

    expect(checks.map(({ mode }) => mode)).toEqual(["red", "head"]);
    const problem = `replay-test-helpers.json: phase: ${reason}`;
    expect(report).toMatchObject({
      status: "fail", final_tests_on_base_exit: 2, problems: [`final tests on base: ${problem}`],
      focused: { base: { evidence: { status: "invalid", assertions: [], problem }, selected: [] } },
    });
  });
});
