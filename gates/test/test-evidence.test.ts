import { describe, expect, it } from "vitest";
import {
  classifyStoryEvidence,
  decodeCachedEvidence,
  decodeStoryObservation,
  decodeWorkerResult,
  planTestShards,
  storyEvidenceKey,
  validTestPlan,
  verifyTestShards,
} from "../lib/test-evidence.ts";
import type { Failure, ShardResult, StoryEvidenceInput, TestCaseResult, TestFileResult, UnitTestPlan } from "../lib/test-evidence.ts";

const revision = "a".repeat(40);
const input = { project: "elements (chromium)", file: "packages/elements/test/textarea.test.ts" };
const other = { project: "elements", file: "packages/elements/test/other.test.ts" };
const assertion = { ...input, test: "keeps the submitted paragraphs" };
const assertionError = { name: "AssertionError", message: "expected empty string to equal the answer" };

function file(test: typeof input, errors: readonly Failure[] = [], state: TestCaseResult["state"] = "passed"): TestFileResult {
  return {
    ...test,
    state,
    errors: [],
    durationMs: 23,
    tests: [{ name: assertion.test, state, errors }],
  };
}

function story(files: readonly TestFileResult[], fields: Partial<StoryEvidenceInput> = {}): StoryEvidenceInput {
  return { run: { files, errors: [] }, selected: [input], changedTests: [input.file], ...fields };
}

describe("phase evidence", () => {
  it("names the actual changed test that failed an assertion", () => {
    expect(classifyStoryEvidence(story([file(input, [assertionError], "failed")]))).toEqual({
      status: "red", assertions: [assertion],
    });
  });

  it("only accepts completed passed tests as green", () => {
    expect(classifyStoryEvidence(story([file(input)]))).toEqual({ status: "green", assertions: [] });
  });

  it("reports the exact replay error when an expected passing case still carries failures", () => {
    const replay = story([file(input, [assertionError], "passed")], { expected: [assertion] });
    expect(classifyStoryEvidence(replay)).toEqual({
      status: "invalid", assertions: [], problem: "expected passing case reported errors",
    });
  });

  it("rejects a failure in a different test file during a wider replay", () => {
    const outcome = classifyStoryEvidence(story([file(input), file(other, [assertionError], "failed")], { selected: [input, other] }));
    expect(outcome).toMatchObject({ status: "invalid", problem: /unrelated/i });
  });

  it("rejects a different assertion when replaying an identified red", () => {
    const outcome = classifyStoryEvidence(story([file(input, [assertionError], "failed")], {
      expected: [{ ...assertion, test: "would fail even with the issue fixed" }],
    }));
    expect(outcome).toMatchObject({ status: "invalid", problem: /expected assertion/i });
  });

  it("rejects runtime errors inside a test", () => {
    const outcome = classifyStoryEvidence(story([file(input, [{ name: "TypeError", message: "cannot read a value" }], "failed")]));
    expect(outcome).toMatchObject({ status: "invalid", problem: /non-assertion/i });
  });

  it("rejects setup errors even when a selected test fails an assertion", () => {
    const run = { files: [file(input, [assertionError], "failed")], errors: [{ name: "Error", message: "global setup failed" }] };
    expect(classifyStoryEvidence(story(run.files, { run }))).toEqual({ status: "invalid", assertions: [], problem: "run error: global setup failed" });
  });

  it("rejects an absent result for a selected file", () => {
    expect(classifyStoryEvidence(story([]))).toMatchObject({ status: "invalid", problem: /inventory/i });
  });

  it("distinguishes an expected missing module on the base from assertion evidence", () => {
    const missing = {
      ...file(input, [], "failed"),
      errors: [{ name: "Error", message: "Cannot find module '../src/ocelle-form-textarea.ts' imported from test file" }],
      tests: [],
    };
    const run = story([missing], { allowMissingModule: true, missingModules: ["packages/elements/src/ocelle-form-textarea.ts"] });
    expect(classifyStoryEvidence(run)).toEqual({ status: "missing-module", assertions: [] });
    expect(classifyStoryEvidence({ ...run, allowMissingModule: false })).toMatchObject({ status: "invalid", problem: /file error/i });
    expect(classifyStoryEvidence({ ...run, missingModules: ["packages/elements/src/components/atoms/ocelle-button/ocelle-button.ts"] }))
      .toMatchObject({ status: "invalid", problem: /file error/i });
  });

  it("exempts an unquoted scaffold-only missing module while still checking other expected assertions", () => {
    const missingPath = "packages/elements/src/ocelle-form-textarea.ts";
    const missing = {
      ...file(input, [], "failed"),
      errors: [{ name: "Error", message: "Failed to load url ../src/ocelle-form-textarea.ts from the test file" }],
      tests: [],
    };
    const otherProof = { ...other, test: assertion.test };
    const replay = story([missing, file(other, [assertionError], "failed")], {
      selected: [input, other], changedTests: [input.file, other.file], expected: [assertion, otherProof],
      allowMissingModule: true,
    });
    expect(classifyStoryEvidence({ ...replay, missingModules: [missingPath] })).toEqual({ status: "missing-module", assertions: [otherProof] });
    expect(classifyStoryEvidence(replay)).toMatchObject({ status: "invalid", problem: /file error/i });
  });

  it("reuses matching completed work and rejects stale or malformed records", () => {
    const original = storyEvidenceKey({ revision, mode: "red", tool: "26.13.0", selected: [input] });
    const changed = storyEvidenceKey({ revision, mode: "red", tool: "26.13.1", selected: [input] });
    const evidence = { status: "red", assertions: [{ ...assertion,
      source: { text: "expect(submitted.value).toEqual(answer);", occurrence: 1, line: 3 },
      diagnostic: assertionError.message,
    }] };
    const header = { input: original, mode: "red", selected: [input], evidence, seconds: 1, revision };
    const record = { key: original, evidence, selected: [input], log: `${JSON.stringify(header)}\n` };
    expect(changed).not.toBe(original);
    expect(decodeCachedEvidence(record, original)).toEqual(evidence);
    expect(decodeCachedEvidence(record, changed)).toBeUndefined();
    expect(decodeCachedEvidence({ ...record, evidence: { status: "red", assertions: [] } }, original)).toBeUndefined();
  });
});

const sameFileOtherProject = { ...input, project: "strict-csp" };
const plan = { revision, inventory: [input, sameFileOtherProject, other], shards: [[input, other], [sameFileOtherProject]] } satisfies UnitTestPlan;
const results = [
  { revision, index: 0, errors: [], files: [file(input), file(other)] },
  { revision, index: 1, errors: [], files: [file(sameFileOtherProject)] },
] satisfies readonly ShardResult[];

describe("full-suite shards", () => {
  it.each([".", ".."])("rejects a test inventory naming repository directory %s", (path) => {
    const directory = { ...input, file: path };
    expect(validTestPlan({ revision, inventory: [directory], shards: [[directory]] }, revision)).toBe(false);
    expect(() => planTestShards(revision, [directory], 1)).toThrow(new Error("invalid revision, shard count, or test inventory"));
  });

  it("partitions every project and file pair exactly once in deterministic order", () => {
    const inventory = [input, other, sameFileOtherProject];
    const planned = planTestShards(revision, inventory, 2);
    expect(planned.inventory).toHaveLength(3);
    expect(planned.shards).toHaveLength(2);
    expect(planned.shards.flat()).toEqual(expect.arrayContaining(inventory));
    expect(planned.shards.flat()).toHaveLength(3);
    expect(planTestShards(revision, [...inventory].reverse(), 2)).toEqual(planned);
  });

  it("accepts all successful results on the planned revision and counts tests", () => {
    expect(verifyTestShards(plan, results, revision)).toEqual({ files: 3, tests: 3 });
  });

  it.each([
    { label: "missing shard", reports: [results[0]], error: /received 1 of 2/i },
    { label: "duplicate shard", reports: [results[0], results[0]], error: /duplicate shard/i },
    { label: "wrong revision", reports: [results[0], { ...results[1], revision: "b".repeat(40) }], error: /revision/i },
    { label: "failed test", reports: [results[0], { ...results[1], files: [file(sameFileOtherProject, [assertionError], "failed")] }], error: /failed/i },
    { label: "skipped test", reports: [results[0], { ...results[1], files: [file(sameFileOtherProject, [], "skipped")] }], error: /skipped/i },
    { label: "wrong project", reports: [results[0], { ...results[1], files: [file(input)] }], error: /inventory/i },
    { label: "empty results", reports: [results[0], { ...results[1], files: [] }], error: /inventory/i },
    { label: "malformed result", reports: [results[0], { ...results[1], files: [null] }], error: /malformed/i },
  ])("rejects $label", ({ reports, error }) => {
    expect(() => verifyTestShards(plan, reports, revision)).toThrow(error);
  });

  it("rejects holes in the plan even when all recorded shard jobs pass", () => {
    const incomplete = { ...plan, shards: [[input], [sameFileOtherProject]] };
    const reports = [{ ...results[0], files: [file(input)] }, results[1]];
    expect(() => verifyTestShards(incomplete, reports, revision)).toThrow(/inventory/i);
  });
});

describe("assertion-site evidence", () => {
  const originalText = "expect(submitted.value).toEqual(answer);";
  const setupText = "expect(form).toBeDefined();";
  const source = ["test('keeps the submitted paragraphs', () => {", setupText, originalText, "});"];
  const intended = { ...assertion, source: { text: originalText, occurrence: 1, line: 3 } };
  const inputs = { sources: { [input.file]: source }, changedLines: { [input.file]: [{ start: 3, end: 3 }] } };

  function assertionAt(line: number): TestFileResult {
    const failed = file(input, [], "failed");
    return {
      ...failed,
      tests: [{ name: assertion.test, state: "failed", startLine: 1, errors: [{ ...assertionError, line }] }],
    };
  }

  it("does not take red evidence from a pre-existing assertion in an edited file", () => {
    expect(classifyStoryEvidence({ ...story([assertionAt(2)]), ...inputs }))
      .toMatchObject({ status: "invalid", problem: /unchanged assertion/i });
  });

  it("rejects a different failure within the same named test during replay", () => {
    const replay = { ...inputs, changedLines: { [input.file]: [{ start: 2, end: 3 }] }, expected: [intended] };
    expect(classifyStoryEvidence({ ...story([assertionAt(2)]), ...replay }))
      .toMatchObject({ status: "invalid", problem: /expected assertion/i });
  });

  it("retains assertion location and diagnostics when the intended site fails", () => {
    expect(classifyStoryEvidence({ ...story([assertionAt(3)]), ...inputs })).toMatchObject({
      status: "red",
      assertions: [{ ...intended, diagnostic: assertionError.message }],
    });
  });

  it("rejects a green test when its title survived but its recorded assertion was removed", () => {
    const passed = { ...file(input), tests: [{ name: assertion.test, state: "passed" as const, startLine: 1, errors: [] }] };
    const replay = { ...inputs, sources: { [input.file]: [source[0] ?? "", setupText, "});"] }, expected: [intended] };
    expect(classifyStoryEvidence({ ...story([passed]), ...replay }))
      .toMatchObject({ status: "invalid", problem: /expected assertion/i });
  });

  it("does not reuse cache records with missing, malformed, or mismatched diagnostic evidence", () => {
    const key = storyEvidenceKey({ sources: inputs.sources });
    const evidence = { status: "red", assertions: [{ ...intended, diagnostic: assertionError.message }] };
    const header = { input: key, mode: "red", selected: [input], evidence, seconds: 1, revision };
    const log = `${JSON.stringify(header)}\n`;
    const complete = { key, evidence, selected: [input], log };
    expect(decodeCachedEvidence(complete, key)).toEqual(evidence);
    expect(decodeCachedEvidence({ ...complete, selected: [null] }, key)).toBeUndefined();
    expect(decodeCachedEvidence({ ...complete, selected: [other] }, key)).toBeUndefined();
    expect(decodeCachedEvidence({ ...complete, selected: [input, input] }, key)).toBeUndefined();
    expect(decodeCachedEvidence({ ...complete, log: "" }, key)).toBeUndefined();
    expect(decodeCachedEvidence({ ...complete, log: `${JSON.stringify({ ...header, evidence: { status: "green", assertions: [] } })}\n` }, key))
      .toBeUndefined();
  });
});

it("records a shared scenario assertion only through the changed caller and replays the same helper site", () => {
  const helperFile = "packages/elements/test/scenarios/multiline.ts";
  const changedCall = "await checkSubmission(form);";
  const intended = "expect(actual.value).toBe(answer);";
  const otherSite = "expect(form).toBeDefined();";
  const shared = (helperLine: number) => ({
    ...file(input, [], "failed"),
    tests: [{
      name: assertion.test, state: "failed" as const, startLine: 1,
      errors: [{ ...assertionError, line: 2, helperFile, helperLine }],
    }],
  });
  const inputs = {
    changedLines: { [input.file]: [{ start: 2, end: 2 }] },
    sources: { [input.file]: ["test('keeps the submitted paragraphs', async () => {", changedCall, "});"], [helperFile]: [otherSite, intended] },
  };
  const evidence = { ...assertion, source: { text: changedCall, occurrence: 1, line: 2 },
    helper: { file: helperFile, text: intended, occurrence: 1, line: 2 },
    diagnostic: assertionError.message,
  };
  expect(classifyStoryEvidence({ ...story([shared(2)]), ...inputs })).toMatchObject({ status: "red", assertions: [evidence] });
  expect(classifyStoryEvidence({ ...story([shared(1)]), ...inputs, expected: [evidence] }))
    .toMatchObject({ status: "invalid", problem: /expected assertion/i });
});

describe("expected assertion replay", () => {
  const direct = "it('keeps the submitted paragraphs', () => expect(value).toBe(answer));";
  const recorded = { ...assertion, source: { text: direct, occurrence: 1, line: 1 } };
  const sources = { [input.file]: [direct] };
  const changedLines = { [input.file]: [{ start: 1, end: 1 }] };
  const expectedProblem = "expected assertion test or source missing or ambiguous in the replay";
  const completed = { name: assertion.test, state: "passed" as const, startLine: 1, errors: [] };

  it("accepts a changed assertion on the same line as the test declaration", () => {
    const replay = story([{
      ...file(input, [], "failed"),
      tests: [{ ...completed, state: "failed", errors: [{ ...assertionError, line: 1 }] }],
    }], { sources, changedLines, expected: [recorded] });
    expect(classifyStoryEvidence(replay)).toEqual({
      status: "red", assertions: [{ ...recorded, diagnostic: assertionError.message }],
    });
    expect(classifyStoryEvidence({ ...replay, sources: {} })).toMatchObject({ status: "invalid", problem: /unlocated source/i });
  });

  it("matches one test by name when a differently named test shares its file", () => {
    const replay = story([{ ...file(input), tests: [completed, { ...completed, startLine: 3, name: "other assertion" }] }], {
      sources, changedLines, expected: [recorded],
    });
    expect(classifyStoryEvidence(replay)).toEqual({ status: "green", assertions: [] });
  });

  it.each([
    { label: "absent file", expected: [{ ...recorded, ...other }], tests: [completed], sources },
    { label: "missing title", expected: [{ ...recorded, test: "never ran" }], tests: [completed], sources },
    { label: "duplicate titles", expected: [recorded], tests: [completed, { ...completed, startLine: 3 }], sources },
    { label: "missing start line", expected: [recorded], tests: file(input).tests, sources },
    { label: "missing source", expected: [recorded], tests: [completed], sources: {} },
  ])("rejects $label even when every executed test passed", ({ expected, tests, sources }) => {
    const replay = story([{ ...file(input), tests }], { expected, sources });
    expect(classifyStoryEvidence(replay)).toEqual({ status: "invalid", assertions: [], problem: expectedProblem });
  });

  it("accepts a known test without a source constraint when no source proof was requested", () => {
    const replay = story([file(input)], { expected: [assertion] });
    expect(classifyStoryEvidence(replay)).toEqual({ status: "green", assertions: [] });
  });

  it("requires each recorded helper occurrence and accepts indented matching source", () => {
    const helperFile = "packages/elements/test/scenarios/multiline.ts";
    const helperText = "expect(result).toBe(answer);";
    const expected = [{ ...recorded, helper: { file: helperFile, text: helperText, occurrence: 2, line: 2 } }];
    const replay = story([{ ...file(input), tests: [completed] }], { expected });
    expect(classifyStoryEvidence({ ...replay, sources })).toMatchObject({ status: "invalid", problem: expectedProblem });
    expect(classifyStoryEvidence({ ...replay, sources: { ...sources, [helperFile]: [helperText, "unrelated code"] } }))
      .toMatchObject({ status: "invalid", problem: expectedProblem });
    expect(classifyStoryEvidence({ ...replay, sources: { ...sources, [helperFile]: [`  ${helperText}`, `    ${helperText}`] } }))
      .toEqual({ status: "green", assertions: [] });
  });

  it("rejects partially reproduced red evidence and equal-length replay with one wrong assertion", () => {
    const expectedText = "expect(nextValue).toBe(answer);";
    const differentText = "expect(dialog.open).toBe(true);";
    const expected = [recorded, { ...assertion, test: "second test", source: { text: expectedText, occurrence: 1, line: 4 } }];
    const actualFirst = { ...completed, state: "failed" as const, errors: [{ ...assertionError, line: 1 }] };
    const actualSecond = { ...completed, name: "second test", startLine: 3 };
    const replay = {
      expected,
      sources: { [input.file]: [direct, "", "it('second test', () => {", expectedText, differentText, "});"] },
      changedLines: { [input.file]: [{ start: 1, end: 5 }] },
    };
    const partial = { ...file(input, [], "failed"), tests: [actualFirst, actualSecond] };
    const wrong = { ...partial, tests: [actualFirst, { ...actualSecond, state: "failed" as const, errors: [{ ...assertionError, line: 5 }] }] };
    const outcome = { status: "invalid", assertions: [], problem: "expected assertion failures did not match replayed failures" };
    expect(classifyStoryEvidence(story([partial], replay))).toEqual(outcome);
    expect(classifyStoryEvidence(story([wrong], replay))).toEqual(outcome);
  });
});

describe("worker and cache result decoding", () => {
  const proof = { ...assertion, source: { text: "expect(answer).toBe(value);", occurrence: 1, line: 1 }, diagnostic: assertionError.message };
  const red = { status: "red", assertions: [proof] };
  const green = { status: "green", assertions: [] };
  const missing = { status: "missing-module", assertions: [] };
  const invalid = { status: "invalid", assertions: [], problem: "worker could not discover the file" };
  const key = storyEvidenceKey({ revision });

  it.each([
    { label: "red on line one", evidence: red, selected: [input] },
    { label: "green", evidence: green, selected: [input] },
    { label: "missing module", evidence: missing, selected: [input] },
    { label: "invalid with a reason", evidence: invalid, selected: [] },
  ])("accepts well-formed $label evidence", ({ evidence, selected }) => {
    expect(decodeWorkerResult({ evidence, selected })).toEqual({ evidence, selected });
  });

  it.each([
    { label: "missing invalid reason", evidence: { status: "invalid", assertions: [] }, selected: [] },
    { label: "invalid evidence carrying assertions", evidence: { ...invalid, assertions: [proof] }, selected: [input] },
    { label: "empty green selection", evidence: green, selected: [] },
    { label: "green evidence carrying an invalid reason", evidence: { ...green, problem: invalid.problem }, selected: [input] },
    { label: "green evidence carrying assertions", evidence: { ...green, assertions: [proof] }, selected: [input] },
    { label: "unknown evidence status", evidence: { ...green, status: "ready" }, selected: [input] },
  ])("rejects $label", ({ evidence, selected }) => {
    expect(decodeWorkerResult({ evidence, selected })).toBeUndefined();
  });

  it.each([
    { evidence: missing, mode: "base", accepted: missing },
    { evidence: missing, mode: "scaffold", accepted: undefined },
    { evidence: green, mode: "red", accepted: undefined },
    { evidence: green, mode: "base", accepted: undefined },
    { evidence: red, mode: "head", accepted: undefined },
    { evidence: green, mode: "head", accepted: green },
  ])("only resumes $evidence.status evidence for an allowed mode ($mode)", ({ evidence, mode, accepted }) => {
    const selected = [input];
    const header = { input: key, mode, selected, evidence, seconds: 1, revision };
    const cache = { key, evidence, selected, log: JSON.stringify(header) };
    expect(decodeCachedEvidence(cache, key)).toEqual(accepted);
  });

  it("ignores malformed headers and reads valid headers before the first log newline", () => {
    const selected = [input];
    const header = { input: key, mode: "red", selected, evidence: red, seconds: 1, revision };
    const cache = { key, evidence: red, selected };
    expect(decodeCachedEvidence({ ...cache, log: "{" }, key)).toBeUndefined();
    expect(decodeCachedEvidence({ ...cache, log: undefined }, key)).toBeUndefined();
    expect(decodeCachedEvidence({ ...cache, log: `${JSON.stringify(header)}\nworker output` }, key)).toEqual(red);
  });

  it("requires an exact record key and plain text log even when the header matches", () => {
    const selected = [input];
    const header = { input: key, mode: "red", selected, evidence: red, seconds: 1, revision };
    const cache = { key, evidence: red, selected, log: JSON.stringify(header) };
    const wrapped = { indexOf: () => -1, toString: () => cache.log };
    expect(decodeCachedEvidence({ ...cache, key: "another record" }, key)).toBeUndefined();
    expect(decodeCachedEvidence({ ...cache, log: wrapped }, key)).toBeUndefined();
  });
});

describe("causal assertion evidence with a matched control", () => {
  const source = "expect(answer).toBe(registry.answer);";
  const sources = { [input.file]: ["it(...) {", source, "}"], [other.file]: ["it(...) {", source, "}"] };
  const failure = [{ ...assertionError, line: 2 }];
  const locate = (entry: TestFileResult): TestFileResult => ({ ...entry, tests: entry.tests.map((test) => ({ ...test, startLine: 1 })) });
  const candidate = story([locate(file(input, failure, "failed"))], { changedTests: [], changedLines: {}, sources });
  const comparison = (entries: readonly TestFileResult[], selected = [input]) => ({
    run: { errors: [], files: entries.map(locate) }, selected, sources,
  });
  const control = comparison([file(input)]);

  it("records a located unchanged assertion when its exact case passes in the control", () => {
    const evidence = { ...candidate, control };
    expect(classifyStoryEvidence(evidence)).toEqual({
      status: "red", assertions: [{ ...assertion, source: { text: source, occurrence: 1, line: 2 }, diagnostic: assertionError.message }],
    });
  });

  it("keeps independently located direct red evidence alongside causal evidence", () => {
    const direct = file(other, failure, "failed");
    const selected = [input, other];
    const evidence = {
      ...candidate,
      run: { errors: [], files: [...candidate.run.files, locate(direct)] },
      selected, changedTests: [other.file], changedLines: { [other.file]: [{ start: 2, end: 2 }] },
      control: comparison([file(input), direct], selected),
    };
    expect(classifyStoryEvidence(evidence)).toMatchObject({
      status: "red", assertions: [{ file: input.file }, { file: other.file }],
    });
  });

  it.each([
    { label: "a still-failing case", control: comparison([file(input, failure, "failed")]), problem: /causal control.*unrelated/i },
    { label: "a skipped case", control: comparison([file(input, [], "skipped")]), problem: /causal control.*completed/i },
    { label: "the wrong project", control: comparison([file(sameFileOtherProject)], [sameFileOtherProject]), problem: /causal control.*inventory/i },
    { label: "the wrong case", control: comparison([{ ...file(input), tests: [{ name: "a different test", state: "passed", errors: [] }] }]), problem: /causal control.*case/i },
    { label: "different source", control: { ...control, sources: { [input.file]: ["it(...) {", "expect(other).toBe(value);", "}"] } }, problem: /causal assertion.*passing control/i },
    { label: "a run error", control: { ...control, run: { ...control.run, errors: [{ name: "Error", message: "setup interrupted" }] } }, problem: /causal control.*interrupted/i },
  ])("rejects $label", ({ control: invalidControl, problem }) => {
    const evidence = { ...candidate, control: invalidControl };
    const result = classifyStoryEvidence(evidence);
    expect(result).toMatchObject({ status: "invalid", assertions: [] });
    expect(result.problem).toMatch(problem);
  });

  it("rejects a control-only direct failure with no candidate counterpart", () => {
    const direct = file(other, failure, "failed");
    const selected = [input, other];
    const evidence = {
      ...candidate, selected,
      run: { errors: [], files: [...candidate.run.files, locate(file(other))] },
      changedTests: [other.file], changedLines: { [other.file]: [{ start: 2, end: 2 }] },
      control: comparison([file(input), direct], selected),
    };
    expect(classifyStoryEvidence(evidence)).toEqual({
      status: "invalid", assertions: [], problem: "causal control contains an unmatched direct failure",
    });
  });

  it("matches the exact project and case even when the control starts with a different file and case", () => {
    const shared = { ...input, project: "elements-fixture" };
    const adjacent = { name: "another assertion in the same suite", state: "passed" as const, startLine: 4, errors: [] };
    const extra: TestFileResult = { ...file(shared), tests: [{ ...adjacent, startLine: 1 }] };
    const observed = locate(file(input, failure, "failed"));
    const passed = locate(file(input));
    const run = { errors: [], files: [{ ...observed, tests: [...observed.tests, adjacent] }, extra] };
    const matching = { ...passed, tests: [adjacent, ...passed.tests] };
    const selected = [input, shared];
    expect(classifyStoryEvidence({ ...candidate, run, selected, control: { ...control, selected, run: { errors: [], files: [extra, matching] } } })).toEqual({
      status: "red", assertions: [{ ...assertion, source: { text: source, occurrence: 1, line: 2 }, diagnostic: assertionError.message }],
    });
  });

  const composed = { name: 'reads "caf\u00e9" | fixture', state: "passed", startLine: 4, errors: [] } satisfies TestCaseResult;
  const decomposed = { ...composed, name: 'reads "cafe\u0301" | fixture' };

  function withCaseInventories(candidateCases: readonly TestCaseResult[], controlCases: readonly TestCaseResult[]): StoryEvidenceInput {
    const secondProject = { ...input, project: 'elements "read|only"' };
    const shared = locate(file(secondProject));
    const observed = locate(file(input, failure, "failed"));
    const passed = locate(file(input));
    return {
      ...candidate,
      selected: [input, secondProject],
      run: { errors: [], files: [{ ...observed, tests: [...observed.tests, ...candidateCases] }, shared] },
      control: {
        ...control, selected: [secondProject, input],
        run: { errors: [], files: [shared, { ...passed, tests: [...controlCases, ...passed.tests] }] },
      },
    };
  }

  it("accepts an exact causal case inventory permutation with distinct Unicode names", () => {
    expect(classifyStoryEvidence(withCaseInventories([composed, decomposed], [decomposed, composed]))).toEqual({
      status: "red", assertions: [{ ...assertion, source: { text: source, occurrence: 1, line: 2 }, diagnostic: assertionError.message }],
    });
  });

  it.each([
    { label: "different Unicode code units", candidateCases: [composed], controlCases: [decomposed] },
    { label: "a duplicate replacing a distinct case", candidateCases: [composed, decomposed], controlCases: [composed, composed] },
    { label: "a changed start line", candidateCases: [composed], controlCases: [{ ...composed, startLine: 5 }] },
    { label: "a missing start line", candidateCases: [composed], controlCases: [{ name: composed.name, state: "passed", errors: [] } satisfies TestCaseResult] },
  ])("rejects an exact causal case inventory mismatch with $label", ({ candidateCases, controlCases }) => {
    expect(classifyStoryEvidence(withCaseInventories(candidateCases, controlCases))).toEqual({
      status: "invalid", assertions: [], problem: "causal control case inventory differs from the candidate",
    });
  });

  it("keeps a matched causal case and a common direct failure in the same failed suite", () => {
    const directText = "expect(configured).toBe(value);";
    const direct = { name: "verifies configured value", state: "failed" as const, startLine: 4, errors: [{ ...assertionError, line: 5 }] };
    const observed = locate(file(input, failure, "failed"));
    const passing = locate(file(input));
    const lines = { [input.file]: ["it(...) {", source, "}", "it(...) {", directText, "}"] };
    expect(classifyStoryEvidence({
      ...candidate, sources: lines, changedTests: [input.file], changedLines: { [input.file]: [{ start: 5, end: 5 }] },
      run: { errors: [], files: [{ ...observed, tests: [...observed.tests, direct] }] },
      control: { ...control, sources: lines, run: { errors: [], files: [{ ...observed, tests: [...passing.tests, direct] }] } },
    })).toEqual({
      status: "red", assertions: [
        { ...assertion, source: { text: source, occurrence: 1, line: 2 }, diagnostic: assertionError.message },
        { ...input, test: direct.name, source: { text: directText, occurrence: 1, line: 5 }, diagnostic: assertionError.message },
      ],
    });
  });

  it.each(["file", "case"])("refuses an unrecognized runtime state on a control %s", (level) => {
    // Exercise the classifier directly with malformed worker data before observation decoding.
    const cancelled = "cancelled" as TestCaseResult["state"];
    const passed = locate(file(input));
    const entry = level === "file" ? { ...passed, state: cancelled }
      : { ...passed, tests: passed.tests.map((test) => ({ ...test, state: cancelled })) };
    expect(classifyStoryEvidence({ ...candidate, control: { ...control, run: { errors: [], files: [entry] } } })).toEqual({
      status: "invalid", assertions: [], problem: `causal assertion in ${input.file}:2: ${assertion.test} has no matching passing control case`,
    });
  });

  it.each(["another case", assertion.test])("requires the exact row in the matching file when a repeated selection starts with %s", (name) => {
    const sibling = { ...file(input), tests: [{ name, state: "passed" as const, errors: [], startLine: 2 }] };
    const selected = [input, input];
    expect(classifyStoryEvidence({
      ...candidate, selected, run: { errors: [], files: [...candidate.run.files, sibling] },
      control: { ...control, selected, run: { errors: [], files: [sibling, ...control.run.files] } },
    })).toEqual({
      status: "invalid", assertions: [], problem: `causal assertion in ${input.file}:2: ${assertion.test} has no matching passing control case`,
    });
  });

  it("rejects a passing control row that still reports an error", () => {
    const passed = locate(file(input, failure));
    expect(classifyStoryEvidence({ ...candidate, control: { ...control, run: { errors: [], files: [passed] } } })).toEqual({
      status: "invalid", assertions: [], problem: `causal assertion in ${input.file}:2: ${assertion.test} has no matching passing control case`,
    });
  });

  it("rejects a different control project before comparing case identities", () => {
    const otherProject = { ...input, project: "elements-fixture" };
    expect(classifyStoryEvidence({ ...candidate, control: comparison([file(otherProject)], [otherProject]) })).toEqual({
      status: "invalid", assertions: [], problem: "causal control inventory differs from the candidate",
    });
  });

  it("rejects multiple control declarations of the same named case at distinct source locations", () => {
    const observed = locate(file(input, failure, "failed"));
    const passed = locate(file(input));
    const duplicate = { name: assertion.test, state: "passed" as const, startLine: 4, errors: [] };
    expect(classifyStoryEvidence({
      ...candidate, run: { errors: [], files: [{ ...observed, tests: [...observed.tests, duplicate] }] },
      control: { ...control, run: { errors: [], files: [{ ...passed, tests: [...passed.tests, duplicate] }] } },
    })).toEqual({ status: "invalid", assertions: [], problem: `causal assertion in ${input.file}:2: ${assertion.test} has no matching passing control case` });
  });

  it("rejects an otherwise matching control when no changed-line map is present", () => {
    expect(classifyStoryEvidence(story(candidate.run.files, { changedTests: [], sources, control }))).toEqual({
      status: "invalid", assertions: [], problem: "causal assertions require located source and changed hunks",
    });
  });

  it("rejects a duplicate unchanged case identity even when the control repeats it in the same way", () => {
    const extra = { name: "duplicate passing sibling", startLine: 4, state: "passed" as const, errors: [] };
    const observed = locate(file(input, failure, "failed"));
    const passed = locate(file(input));
    expect(classifyStoryEvidence({
      ...candidate, run: { errors: [], files: [{ ...observed, tests: [...observed.tests, extra, extra] }] },
      control: { ...control, run: { errors: [], files: [{ ...passed, tests: [...passed.tests, extra, extra] }] } },
    })).toEqual({ status: "invalid", assertions: [], problem: "causal control case inventory differs from the candidate" });
  });

  it("rejects a missing scaffold module even when a repeated selection supplies all causal cases", () => {
    const module = "packages/elements/src/ocelle-form-textarea.ts";
    const message = `Cannot find module '${module}'`;
    const missing: TestFileResult = { ...file(input), state: "failed", tests: [], errors: [{ name: "Error", message }] };
    const passed = locate(file(input));
    const second = { ...file(input), tests: [composed] };
    const combined = { ...passed, tests: [...passed.tests, ...second.tests] };
    const selected = [input, input];
    const evidence = {
      ...candidate, selected, run: { errors: [], files: [missing, combined] },
      changedTests: [input.file], allowMissingModule: true, missingModules: [module],
    };
    expect(classifyStoryEvidence(evidence)).toEqual({ status: "missing-module", assertions: [] });
    expect(classifyStoryEvidence({
      ...evidence, control: { ...control, selected, run: { errors: [], files: [passed, second] } },
    })).toEqual({ status: "invalid", assertions: [], problem: `file error in ${input.file}: ${message}` });
  });

  it("preserves the ordinary scaffold-only exception while rejecting the same collection failure in either causal arm", () => {
    const module = "../src/ocelle-form-textarea.ts";
    const message = `Cannot find module '${module}' imported from test file`;
    const collection: TestFileResult = { ...file(input), state: "failed", tests: [], errors: [{ name: "Error", message }] };
    const allowance = { changedTests: [input.file], allowMissingModule: true, missingModules: ["packages/elements/src/ocelle-form-textarea.ts"] };
    const absent = { ...candidate, ...allowance, run: { errors: [], files: [collection] } };
    expect(classifyStoryEvidence(absent)).toEqual({ status: "missing-module", assertions: [] });
    const collected = { ...absent, run: { errors: [], files: [{ ...collection, tests: locate(file(input)).tests }] } };
    expect(classifyStoryEvidence({ ...collected, control })).toEqual({
      status: "invalid", assertions: [], problem: `file error in ${input.file}: ${message}`,
    });
    expect(classifyStoryEvidence({ ...absent, control })).toEqual({
      status: "invalid", assertions: [], problem: "causal control case inventory differs from the candidate",
    });
    expect(classifyStoryEvidence({ ...candidate, ...allowance, control: { ...control, run: absent.run } })).toEqual({
      status: "invalid", assertions: [], problem: `causal control: file error in ${input.file}: ${message}`,
    });
  });
});

describe("causal observation payload", () => {
  const source = ["it(...) {", "  expect(answer).toBe(expected);", "}", ""];
  const run = { errors: [], files: [file(input), file(other)] };
  const selected = [input, other];
  const sources = { [input.file]: source, [other.file]: [] };
  const observation = { run, selected, sources };

  it("retains both result files and ordered source lines by repository-relative path", () => {
    expect(decodeStoryObservation(observation)).toEqual(observation);
  });

  it.each([
    { label: "one invalid result among valid results", change: { run: { ...run, files: [run.files[0], { ...run.files[1], durationMs: -1 }] } } },
    { label: "an invalid worker error", change: { run: { ...run, errors: [{ name: "Error", message: null }] } } },
    { label: "a current-directory source key", change: { sources: { ...sources, ".": source } } },
    { label: "a source key outside the checkout", change: { sources: { ...sources, "../escaped.test.ts": source } } },
    { label: "a scalar source slot", change: { sources: { ...sources, [other.file]: "plain text" } } },
    { label: "one non-string source line among valid lines", change: { sources: { ...sources, [other.file]: [source[0], false] } } },
    { label: "all source lines invalid", change: { sources: { ...sources, [other.file]: [5] } } },
  ])("refuses $label without a partial observation", ({ change }) => {
    expect(decodeStoryObservation({ ...observation, ...change })).toBeUndefined();
  });
});

describe("completed replay of a proven shared-data assertion", () => {
  const text = "expect(registry).toEqual(expected);";
  const expected = [{ ...assertion, source: { text, line: 2, occurrence: 1 }, diagnostic: assertionError.message }];
  const observed = (errors: readonly Failure[]): StoryEvidenceInput => story([{
    ...file(input), tests: [{ name: assertion.test, state: "passed", startLine: 1, errors }],
  }], { expected, sources: { [input.file]: ["it('registry', () => {", text, "});"] }, changedTests: [], changedLines: {} });

  it.each([
    { label: "assertion diagnostic", error: { ...assertionError, line: 2 } },
    { label: "interrupted worker", error: { name: "Error", message: "worker lost its connection" } },
  ])("rejects a nominally passed historical case with a retained $label", ({ error }) => {
    expect(classifyStoryEvidence(observed([]))).toEqual({ status: "green", assertions: [] });
    expect(classifyStoryEvidence(observed([error]))).toMatchObject({
      status: "invalid", assertions: [], problem: /error|pass|complet|expected assertion/i,
    });
  });
});
