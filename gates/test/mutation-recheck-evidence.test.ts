import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { reconcileRetryEvidence, validateOriginalEvidence } from "../lib/mutation/recheck-evidence.ts";
import type { MutantIdentity, MutationConfiguration, OriginalInputs, OriginalObservation, RetryInventory } from "../lib/mutation/recheck-evidence.ts";
import type { RunEntry } from "../lib/mutation/report.ts";

const digest = (text: string): string => createHash("sha256").update(text).digest("hex");
const ordinary = { scope: "ordinary", sha256: digest("ordinary configuration") } as const;
const elements = { scope: "elements", sha256: digest("elements configuration") } as const;
const source = "gates/lib/recheck-sample.ts";
const elementSource = "packages/elements/src/ocelle-recheck-sample.ts";
const support = "gates/test/recheck-sample.test.ts";
const location = { start: { line: 4, column: 2 }, end: { line: 4, column: 12 } };
const mutator = "StringLiteral";

function entry(path: string): RunEntry {
  return { path, ranges: [{ start: 4, end: 4 }, { start: 9, end: 9 }], lines: 2, entry: `${path}:4-9` };
}

function read(path: string, contents: string) {
  return { path, resolvedPath: `/fixture/held/${path}`, sha256: digest(contents) };
}

function inputs(selection: readonly RunEntry[] = [entry(source)], configuration: MutationConfiguration = ordinary): OriginalInputs {
  return {
    invocationId: "first-run-1",
    base: "1".repeat(40),
    head: "2".repeat(40),
    configuration,
    selection,
    reads: selection.length === 0 ? [] : [...selection.map(({ path }) => read(path, "selected tracked source")), read(support, "consumed test input")],
    runtimeSha256: digest("pinned runtime"),
    launchSha256: digest("verified launch"),
  };
}

function mutant(replacement?: string, at = source, configuration: MutationConfiguration = ordinary): MutantIdentity {
  const identity = { configuration, path: at, location, mutator };
  return replacement === undefined ? identity : { ...identity, replacement };
}

interface Outcome {
  readonly identity: MutantIdentity;
  readonly status: string;
}

function report(rows: readonly Outcome[]): string {
  return JSON.stringify({ schemaVersion: "1.0", files: Object.fromEntries([...new Set(rows.map(({ identity }) => identity.path))].map((path) => [
    path,
    { mutants: rows.filter(({ identity }) => identity.path === path).map(({ identity, status }, index) => ({
      id: String(index + 1), mutatorName: identity.mutator, location: identity.location, replacement: identity.replacement, status,
    })) },
  ])) });
}

function observed(expected: OriginalInputs, generated: readonly MutantIdentity[], results: readonly Outcome[], exitCode = 0) {
  const body = report(results);
  const outcome = exitCode === 1 ? "quality-threshold" : "normal";
  return {
    inputs: expected,
    generated,
    run: { report: body, exitCode, output: "" },
    completion: { invocationId: expected.invocationId, stage: "after-disposal", outcome, reportSha256: digest(body) },
    childClosure: { invocationId: expected.invocationId, exitCode, closed: true },
  } satisfies OriginalObservation;
}

const noFindings = { ok: true, findings: [], mutants: 0, timeouts: [], compileErrors: [], zeroEntries: [] };
const target = mutant('"retry"');
const sibling = mutant('"keep"');
const killed = { identity: sibling, status: "Killed" };
const timedOut = { identity: target, status: "Timeout" };

function unavailable(reason: RegExp): object {
  return { kind: "unavailable", reason: expect.stringMatching(reason) as unknown };
}

describe("complete original Mutation evidence", () => {
  it.each([
    { name: "ordinary", configuration: ordinary, path: source },
    { name: "elements", configuration: elements, path: elementSource },
  ])("retains the exact selected timeout and ordinary verdict for a complete $name run", ({ configuration, path }) => {
    const expected = inputs([entry(path)], configuration);
    const timeout = mutant('"retry"', path, configuration);
    const sameSpan = mutant('"keep"', path, configuration);
    const outside = { ...mutant('"outside"', path, configuration), location: { start: { line: 6, column: 0 }, end: { line: 6, column: 4 } } };
    const receipt = observed(expected, [sameSpan, timeout, outside], [
      { identity: timeout, status: "Timeout" }, { identity: sameSpan, status: "Killed" }, { identity: outside, status: "Timeout" },
    ]);
    expect(validateOriginalEvidence(expected, receipt)).toEqual({
      kind: "verified",
      verdict: { ...noFindings, mutants: 2, timeouts: [{ path, line: 4, mutator, replacement: timeout.replacement }] },
      retryTargets: [timeout],
    });
  });

  it("exposes zero retry targets for a complete no-timeout run", () => {
    const expected = inputs();
    const receipt = observed(expected, [sibling], [killed]);
    expect(validateOriginalEvidence(expected, receipt)).toEqual({ kind: "verified", verdict: { ...noFindings, mutants: 1 }, retryTargets: [] });
  });

  it("retains known ordinary findings and exact timeouts on a completed quality-threshold exit 1", () => {
    const expected = inputs();
    const survivor = { identity: sibling, status: "Survived" };
    const receipt = observed(expected, [target, sibling], [survivor, timedOut], 1);
    expect(validateOriginalEvidence(expected, receipt)).toEqual({
      kind: "verified",
      verdict: {
        ...noFindings,
        mutants: 2,
        findings: [{ location: { path: source, line: 4 }, gate: "mutation", rule: mutator, message: 'Survived: replaced by "keep"' }],
        timeouts: [{ path: source, line: 4, mutator, replacement: '"retry"' }],
      },
      retryTargets: [target],
    });
  });

  it("preserves separate absent and empty replacement identities from the raw original report", () => {
    const expected = inputs();
    const absent = mutant();
    const empty = mutant("");
    const receipt = observed(expected, [absent, empty], [
      { identity: absent, status: "Timeout" }, { identity: empty, status: "Timeout" },
    ]);
    const reported = { path: source, line: 4, mutator, replacement: "" };
    expect(validateOriginalEvidence(expected, receipt)).toEqual({
      kind: "verified", verdict: { ...noFindings, mutants: 2, timeouts: [reported, reported] }, retryTargets: [absent, empty],
    });
  });

  it("accepts the established empty selection without requiring a child or a report", () => {
    expect(validateOriginalEvidence(inputs([]))).toEqual({ kind: "verified", verdict: noFindings, retryTargets: [] });
  });

  it("accepts a proved empty inventory for a selected type-only file", () => {
    const path = "gates/lib/recheck-type-only.ts";
    const expected = inputs([entry(path)]);
    const receipt = observed(expected, [], []);
    expect(validateOriginalEvidence(expected, receipt)).toEqual({
      kind: "verified", verdict: { ...noFindings, zeroEntries: [entry(path).entry] }, retryTargets: [],
    });
  });

  it("refuses an empty report when a selected file has no observed read", () => {
    const expected = inputs();
    const receipt = observed(expected, [], []);
    expect(validateOriginalEvidence(expected, { ...receipt, inputs: { ...expected, reads: expected.reads.filter(({ path }) => path !== source) } }))
      .toMatchObject(unavailable(/input|read|source|selection/i));
  });

  it("refuses missing observation for a nonempty selection", () => {
    expect(validateOriginalEvidence(inputs())).toMatchObject(unavailable(/original|observation|completion|report/i));
  });

  it.each([
    { name: "a reporter marker", change: (value: ReturnType<typeof observed>) => ({ ...value, completion: { ...value.completion, stage: "reporter" as const } }), reason: /dispos|completion|reporter/i },
    { name: "an explicitly failed original", change: (value: ReturnType<typeof observed>) => ({ ...value, completion: { ...value.completion, outcome: "failed" as const } }), reason: /normal|failed|outcome|completion/i },
    { name: "a foreign completion", change: (value: ReturnType<typeof observed>) => ({ ...value, completion: { ...value.completion, invocationId: "another-run" } }), reason: /completion|invocation|identity/i },
    { name: "a missing closure", change: ({ inputs, generated, run, completion }: ReturnType<typeof observed>) => ({ inputs, generated, run, completion }), reason: /clos|child/i },
    { name: "a still-open child", change: (value: ReturnType<typeof observed>) => ({ ...value, childClosure: { ...value.childClosure, closed: false } }), reason: /clos|child/i },
    { name: "a foreign child closure", change: (value: ReturnType<typeof observed>) => ({ ...value, childClosure: { ...value.childClosure, invocationId: "another-run" } }), reason: /clos|child|invocation|identity/i },
    { name: "an independent child status mismatch", change: (value: ReturnType<typeof observed>) => ({ ...value, childClosure: { ...value.childClosure, exitCode: null } }), reason: /clos|child|status|exit/i },
    { name: "different report bytes", change: (value: ReturnType<typeof observed>) => ({ ...value, run: { ...value.run, report: `${value.run.report}\n` } }), reason: /digest|report|bytes/i },
  ])("refuses $name even with a complete-looking report", ({ change, reason }) => {
    const expected = inputs();
    expect(validateOriginalEvidence(expected, change(observed(expected, [target, sibling], [timedOut, killed])))).toMatchObject(unavailable(reason));
  });

  it.each([
    { name: "partial", rows: [killed] },
    { name: "empty", rows: [] },
  ])("refuses fresh $name output from an interrupted original, even though the report omits all timeouts", ({ rows }) => {
    const expected = inputs();
    const fresh = observed(expected, [target, sibling], rows);
    const receipt: OriginalObservation = {
      ...fresh,
      run: { ...fresh.run, exitCode: 2, output: "Stryker stopped before completing evaluation" },
      completion: { ...fresh.completion, outcome: "failed" },
      childClosure: { ...fresh.childClosure, exitCode: 2 },
    };
    expect(validateOriginalEvidence(expected, receipt)).toMatchObject(unavailable(/complet|failed|outcome|exit|inventory/i));
  });

  it.each(["failed tests", "deadline"] as const)("refuses an attributed initial-run %s even with normal completion and child closure", (initialRun) => {
    const expected = inputs();
    const receipt = observed(expected, [target], [timedOut]);
    expect(validateOriginalEvidence(expected, { ...receipt, run: { ...receipt.run, initialRun } }))
      .toMatchObject(unavailable(/initial test run|initial-run/i));
  });

  it.each(["literal", "escaped"] as const)("refuses a duplicate %s JSON file key that would discard a malformed row", (spelling) => {
    const expected = inputs();
    const receipt = observed(expected, [target], [timedOut]);
    const key = JSON.stringify(source);
    const duplicate = spelling === "escaped" ? key.replace("/", String.raw`\u002f`) : key;
    const body = report([timedOut]).replace('"files":{', `"files":{${duplicate}:{"mutants":[null]},`);
    expect(validateOriginalEvidence(expected, {
      ...receipt, run: { ...receipt.run, report: body }, completion: { ...receipt.completion, reportSha256: digest(body) },
    })).toMatchObject(unavailable(/duplicate.*(?:key|member)/i));
  });

  it("refuses a duplicate decoded field in one mutant without confusing equal fields in sibling rows", () => {
    const expected = inputs();
    const receipt = observed(expected, [target, sibling], [timedOut, killed]);
    expect(validateOriginalEvidence(expected, receipt)).toMatchObject({ kind: "verified", retryTargets: [target] });
    const body = report([timedOut, killed]).replace('"status":"Timeout"', String.raw`"stat\u0075s":"Pending","status":"Timeout"`);
    expect(validateOriginalEvidence(expected, {
      ...receipt, run: { ...receipt.run, report: body }, completion: { ...receipt.completion, reportSha256: digest(body) },
    })).toMatchObject(unavailable(/duplicate.*(?:key|member)/i));
  });

  it("does not mistake structural JSON punctuation inside a replacement string for report keys", () => {
    const expected = inputs();
    const literal = mutant(String.raw`{"files":{"a":{},"a":{}},"escaped":"\\\""}`);
    const receipt = observed(expected, [literal], [{ identity: literal, status: "Timeout" }]);
    expect(validateOriginalEvidence(expected, receipt)).toMatchObject({ kind: "verified", retryTargets: [literal] });
  });

  it.each([
    { name: "selected source bytes", path: source },
    { name: "consumed support bytes", path: support },
  ])("rejects drift in $name at the same HEAD", ({ path }) => {
    const expected = inputs();
    const receipt = observed(expected, [target], [timedOut]);
    const changed = { ...expected, reads: expected.reads.map((input) => input.path === path ? { ...input, sha256: digest("different tracked working contents") } : input) };
    expect(validateOriginalEvidence(expected, { ...receipt, inputs: changed })).toMatchObject(unavailable(/input|read|working|digest|drift/i));
  });

  it("rejects a different effective selection at the same HEAD and even at the same path", () => {
    const expected = inputs();
    const receipt = observed(expected, [target], [timedOut]);
    const changed = { ...expected, selection: [{ ...entry(source), ranges: [{ start: 4, end: 5 }] }] };
    expect(validateOriginalEvidence(expected, { ...receipt, inputs: changed })).toMatchObject(unavailable(/select|range|input/i));
  });

  it("refuses reordered effective paths even when both receipts describe the same completed mutants", () => {
    const second = "gates/lib/recheck-second-sample.ts";
    const secondMutant = mutant('"other"', second);
    const expected = inputs([entry(source), entry(second)]);
    const receipt = observed(expected, [target, secondMutant], [timedOut, { identity: secondMutant, status: "Killed" }]);
    expect(validateOriginalEvidence(expected, receipt)).toMatchObject({ kind: "verified", retryTargets: [target] });
    const reordered = { ...expected, selection: [entry(second), entry(source)] };
    expect(validateOriginalEvidence(expected, { ...receipt, inputs: reordered })).toMatchObject(unavailable(/select|order|input/i));
  });

  it.each([
    { name: "configuration scope", change: { configuration: { ...ordinary, scope: "elements" as const } }, reason: /config|scope|input/i },
    { name: "configuration bytes", change: { configuration: { ...ordinary, sha256: elements.sha256 } }, reason: /config|digest|input/i },
    { name: "runtime bytes", change: { runtimeSha256: digest("different runtime") }, reason: /runtime|digest|input/i },
    { name: "launch identity", change: { launchSha256: digest("different launch") }, reason: /launch|digest|input/i },
  ])("rejects different $name for a complete original at the same HEAD", ({ change, reason }) => {
    const expected = inputs();
    const receipt = observed(expected, [target], [timedOut]);
    expect(validateOriginalEvidence(expected, { ...receipt, inputs: { ...expected, ...change } })).toMatchObject(unavailable(reason));
  });

  it("rejects an original read from another resolved path even when its byte digest is unchanged", () => {
    const expected = inputs();
    const receipt = observed(expected, [target], [timedOut]);
    const reads = expected.reads.map((input) => input.path === support ? { ...input, resolvedPath: `/fixture/alternate/${support}` } : input);
    expect(validateOriginalEvidence(expected, { ...receipt, inputs: { ...expected, reads } }))
      .toMatchObject(unavailable(/input|resolved|path|read/i));
  });

  it("rejects a different tested tree at the same hosted HEAD", () => {
    const expected = { ...inputs(), tree: "3".repeat(40) };
    const receipt = observed(expected, [target], [timedOut]);
    expect(validateOriginalEvidence(expected, receipt)).toMatchObject({ kind: "verified", retryTargets: [target] });
    expect(validateOriginalEvidence(expected, { ...receipt, inputs: { ...expected, tree: "4".repeat(40) } }))
      .toMatchObject(unavailable(/input|tree|revision/i));
  });

  it.each([
    { name: "missing result", inventory: [target, sibling], rows: [killed] },
    { name: "extra result", inventory: [sibling], rows: [timedOut, killed] },
    { name: "duplicate generated identity", inventory: [target, target], rows: [timedOut] },
    { name: "duplicate result identity with different run-local IDs", inventory: [target], rows: [timedOut, { identity: target, status: "Killed" }] },
  ])("refuses a successfully exited original with a $name", ({ inventory, rows }) => {
    const expected = inputs();
    expect(validateOriginalEvidence(expected, observed(expected, inventory, rows))).toMatchObject(unavailable(/inventory|generated|identity|missing|extra|duplicat|cardinality|result/i));
  });

  it("rejects a pending original row outside the changed ranges even with a complete-looking selected result", () => {
    const expected = inputs();
    const outside = { ...sibling, location: { start: { line: 6, column: 0 }, end: { line: 6, column: 3 } } };
    const receipt = observed(expected, [target, outside], [timedOut, { identity: outside, status: "Pending" }]);
    expect(validateOriginalEvidence(expected, receipt)).toMatchObject(unavailable(/terminal|pending|status|result/i));
  });

  it("rejects reversed columns in matching original identities on the same line", () => {
    const expected = inputs();
    const reversed = { ...target, location: { start: { line: 4, column: 10 }, end: { line: 4, column: 2 } } };
    const receipt = observed(expected, [reversed], [{ identity: reversed, status: "Timeout" }]);
    expect(validateOriginalEvidence(expected, receipt)).toMatchObject(unavailable(/location|position|identity|inventory/i));
  });
});

const completeRetry = (identity: MutantIdentity): RetryInventory => ({
  discovered: [sibling, identity], evaluated: [identity], results: [{ target: identity, status: "Survived" }],
});
const retryExpected = { target, generated: [target, sibling] };

describe("exact Mutation retry inventories", () => {
  it("verifies one target from complete discovery even when a same-span sibling is discovered first", () => {
    expect(reconcileRetryEvidence(retryExpected, completeRetry(target))).toEqual({ kind: "verified", result: { target, status: "Survived" } });
  });

  it.each([
    { name: "discovery", change: (inventory: RetryInventory, rows: readonly MutantIdentity[]) => ({ ...inventory, discovered: rows }), complete: [sibling, target] },
    { name: "evaluation", change: (inventory: RetryInventory, rows: readonly MutantIdentity[]) => ({ ...inventory, evaluated: rows }), complete: [target] },
    { name: "result", change: (inventory: RetryInventory, rows: readonly MutantIdentity[]) => ({ ...inventory, results: rows.map((identity) => ({ target: identity, status: "Survived" })) }), complete: [target] },
  ])("refuses missing, extra and duplicate $name rows without mistaking a sibling for the requested target", ({ change, complete }) => {
    const full = completeRetry(target);
    const foreign = mutant('"unrelated"');
    const variants = [complete.slice(0, -1), [...complete, foreign], [...complete, target]];
    const outcomes = variants.map((rows) => reconcileRetryEvidence(retryExpected, change(full, rows)));
    expect(outcomes).toMatchObject([
      unavailable(/missing|incomplete|expected|inventory|cardinality/i),
      unavailable(/extra|unexpected|foreign|identity|inventory|cardinality/i),
      unavailable(/duplicat|repeated|inventory|cardinality/i),
    ]);
  });

  it.each([
    { name: "configuration scope", other: { ...target, configuration: { ...ordinary, scope: "elements" as const } } },
    { name: "configuration bytes", other: { ...target, configuration: { ...ordinary, sha256: elements.sha256 } } },
    { name: "repository path", other: { ...target, path: "gates/lib/another-sample.ts" } },
    { name: "start column", other: { ...target, location: { ...location, start: { ...location.start, column: 3 } } } },
    { name: "end line and column", other: { ...target, location: { ...location, end: { line: 5, column: 9 } } } },
    { name: "mutator", other: { ...target, mutator: "ConditionalExpression" } },
    { name: "same-span replacement", other: sibling },
  ])("does not credit an evaluated row with a different $name", ({ other }) => {
    const full = completeRetry(target);
    const actual = { ...full, evaluated: [other] };
    expect(reconcileRetryEvidence(retryExpected, actual)).toMatchObject(unavailable(/identity|mismatch|different|unexpected|foreign|target|evaluat/i));
  });

  it("joins absent and empty replacements as separate actual identities", () => {
    const absent = mutant();
    const empty = mutant("");
    const known = [absent, empty];
    const record = (identity: MutantIdentity) => ({ discovered: known, evaluated: [identity], results: [{ target: identity, status: "Timeout" }] });
    expect([
      reconcileRetryEvidence({ target: absent, generated: known }, record(absent)),
      reconcileRetryEvidence({ target: empty, generated: known }, record(empty)),
      reconcileRetryEvidence({ target: absent, generated: known }, record(empty)),
    ]).toMatchObject([
      { kind: "verified", result: { target: absent, status: "Timeout" } },
      { kind: "verified", result: { target: empty, status: "Timeout" } },
      unavailable(/identity|mismatch|different|unexpected|foreign|replacement|target/i),
    ]);
  });

  it("does not treat a pending status as a terminal retry outcome", () => {
    const full = completeRetry(target);
    expect(reconcileRetryEvidence(retryExpected, { ...full, results: [{ target, status: "Pending" }] }))
      .toMatchObject(unavailable(/terminal|pending|status|result/i));
  });

  it("refuses two terminal rows for the same target with contradictory statuses", () => {
    const full = completeRetry(target);
    const actual = { ...full, results: [...full.results, { target, status: "Timeout" }] };
    expect(reconcileRetryEvidence(retryExpected, actual)).toMatchObject(unavailable(/duplicat|contradict|cardinality|result/i));
  });
});
