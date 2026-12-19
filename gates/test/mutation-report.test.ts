import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as mutationReport from "../lib/mutation/report.ts";
import type { MutantVerdict } from "../lib/mutation/report.ts";
import type { ChangedFile, LineRange } from "../lib/mutation/ranges.ts";

// A recorded Stryker 10 JSON report (gates/test/fixtures/stryker/report.json: gates/lib/sample.ts mutated on lines
// 2 to 6 and 9, three statuses edited to Timeout, RuntimeError and Ignored) and the output of a failed dry run,
// classified per FR-011 (as amended, 2026-11-02) and contracts/gate-cli.md (mutation row). In the report, line 3 has
// mutants 1 (Timeout), 2 (RuntimeError), 3 (Survived, "value <= low") and 4 (Killed); mutant 0 (CompileError) spans
// lines 2 to 6; line 4 has 5 and 7 (Survived) and 6 and 8 (Killed); line 9 has 9, 11 and 10 (Survived), 13
// (NoCoverage) and 12 (Ignored).
const fixture = (name: string): string => readFileSync(new URL(`fixtures/stryker/${name}`, import.meta.url), "utf8");
const report = fixture("report.json");
const sample = "gates/lib/sample.ts";
const { classifyMutants } = mutationReport;

function changed(path: string, ranges: readonly LineRange[]): ChangedFile {
  return { path, ranges, lines: ranges.reduce((sum, r) => sum + r.end - r.start + 1, 0) };
}

function survivor(line: number, rule: string, message: string): object {
  return { location: { path: sample, line }, gate: "mutation", rule, message };
}

describe("shadow mutation inventory", () => {
  type Inventory = (...args: Parameters<typeof classifyMutants>) => unknown;
  const inventory = Reflect.get(mutationReport, "shadowMutantInventory") as Inventory | undefined;
  const changedScope = [changed(sample, [{ start: 1, end: 60 }])];
  const location = { start: { line: 1, column: 0 }, end: { line: 1, column: 1 } };
  const valid = { id: "17", mutatorName: "StringLiteral", status: "Killed", location };
  const malformed = { ok: false, cause: "mutation shadow: malformed Stryker mutants" };
  const incomplete = { ok: false, cause: "mutation shadow: Stryker did not complete with a report" };

  function fromFiles(files: unknown, exitCode: number | null = 0): unknown {
    return inventory?.({ report: JSON.stringify({ files }), exitCode, output: "" }, changedScope);
  }

  it("records the same stable in-scope identity and verdict when Stryker's IDs change", () => {
    const location = { start: { line: 29, column: 3 }, end: { line: 31, column: 11 } };
    const changedScope = [changed(sample, [{ start: 1, end: 60 }])];
    const expected = {
      ok: true,
      mutants: [{ path: sample, location, mutatorName: "BlockStatement", replacement: "{}", status: "Killed" }],
    };
    for (const id of ["1", "39"]) {
      const report = JSON.stringify({ files: { [sample]: { mutants: [
        { id, location, mutatorName: "BlockStatement", replacement: "{}", status: "Killed" },
        { id: "900", location: { start: { line: 61, column: 1 }, end: { line: 61, column: 8 } }, mutatorName: "StringLiteral", replacement: '""', status: "Survived" },
      ] } } });
      expect(inventory?.({ report, exitCode: 0, output: "" }, changedScope), "a shadow receipt identifies each compared mutant without a run-specific ID").toEqual(expected);
    }
  });

  it("rejects a report that has a pending in-scope mutant", () => {
    const report = JSON.stringify({ files: { [sample]: { mutants: [
      { id: "7", location: { start: { line: 3, column: 1 }, end: { line: 3, column: 6 } }, mutatorName: "BooleanLiteral", replacement: "false", status: "Pending" },
    ] } } });
    expect(inventory?.({ report, exitCode: 1, output: "" }, [changed(sample, [{ start: 1, end: 60 }])]), "a pending mutant cannot yield a complete comparison receipt").toMatchObject({ ok: false });
    expect(inventory?.({ report, exitCode: 1, output: "" }, changedScope), "a pending mutant cannot yield a complete comparison receipt").toEqual({
      ok: false,
      cause: `mutation: could not run: mutant 7 at ${sample}:3 has status Pending; re-run the mutation gate`,
    });
  });

  it("keeps one-based lines, zero columns, optional fields and negative verdicts in a completed receipt", () => {
    const mutants = [
      valid,
      { ...valid, id: "18", status: "Survived", replacement: "" },
      { ...valid, id: "19", status: "NoCoverage", statusReason: "The initial run did not cover this mutant." },
    ];
    expect(fromFiles({ [sample]: { mutants } }, 1)).toEqual({
      ok: true,
      mutants: [
        { path: sample, location, mutatorName: "StringLiteral", replacement: undefined, status: "Killed" },
        { path: sample, location, mutatorName: "StringLiteral", replacement: "", status: "Survived" },
        { path: sample, location, mutatorName: "StringLiteral", replacement: undefined, status: "NoCoverage" },
      ],
    });
  });

  it.each([
    { label: "a null entry", file: null },
    { label: "a primitive entry", file: 17 },
    { label: "no mutants array", file: {} },
    { label: "a non-array mutants field", file: { mutants: {} } },
  ])("rejects a files map with $label", ({ file }) => {
    expect(fromFiles({ [sample]: file })).toEqual(malformed);
  });

  it("rejects an array in place of the files map", () => {
    expect(fromFiles([{ mutants: [valid] }])).toEqual(malformed);
  });

  it("accepts an empty report or empty mutant list", () => {
    expect(fromFiles({})).toEqual({ ok: true, mutants: [] });
    expect(fromFiles({ [sample]: { mutants: [] } })).toEqual({ ok: true, mutants: [] });
  });

  it.each([
    { label: "a null mutant", invalid: null },
    { label: "a primitive mutant", invalid: 17 },
    { label: "a non-string id", invalid: { ...valid, id: 17 } },
    { label: "a non-string mutator name", invalid: { ...valid, mutatorName: 17 } },
    { label: "a non-string status", invalid: { ...valid, status: 17 } },
    { label: "a non-string replacement", invalid: { ...valid, replacement: null } },
    { label: "a non-string status reason", invalid: { ...valid, statusReason: 17 } },
    { label: "a missing location", invalid: { ...valid, location: undefined } },
    { label: "a null location", invalid: { ...valid, location: null } },
    { label: "a missing start", invalid: { ...valid, location: { end: location.end } } },
    { label: "a null end", invalid: { ...valid, location: { ...location, end: null } } },
    { label: "a fractional line", invalid: { ...valid, location: { ...location, start: { ...location.start, line: 0.5 } } } },
    { label: "line zero", invalid: { ...valid, location: { ...location, start: { ...location.start, line: 0 } } } },
    { label: "a fractional column", invalid: { ...valid, location: { ...location, start: { ...location.start, column: 0.5 } } } },
    { label: "a negative column", invalid: { ...valid, location: { ...location, start: { ...location.start, column: -1 } } } },
    { label: "an end before the start line", invalid: { ...valid, location: { ...location, start: { ...location.start, line: 2 } } } },
  ])("rejects a report with a valid mutant followed by $label", ({ invalid }) => {
    expect(fromFiles({ [sample]: { mutants: [valid, invalid] } })).toEqual(malformed);
  });

  it("requires every reported file to have valid mutant records", () => {
    expect(fromFiles({
      [sample]: { mutants: [valid] },
      "gates/lib/other.ts": { mutants: [null] },
    })).toEqual(malformed);
  });

  it("preserves the standard classifier's selected-file scope", () => {
    const report = JSON.stringify({
      files: { [sample]: { mutants: [valid] }, "gates/lib/unselected.ts": { mutants: [null] } },
    });
    expect(classifyMutants({ report, exitCode: 0, output: "" }, changedScope)).toEqual({
      ok: true, mutants: 1, findings: [], timeouts: [], compileErrors: [], zeroEntries: [],
    });
  });

  it.each([2, null])("rejects a valid partial report when Stryker exits with %s", (exitCode) => {
    expect(fromFiles({ [sample]: { mutants: [valid] } }, exitCode)).toEqual(incomplete);
  });

  it("preserves the classifier diagnosis when Stryker writes no report or unusable JSON", () => {
    expect(inventory?.({ report: undefined, exitCode: null, output: "" }, changedScope)).toEqual({
      ok: false,
      cause: "mutation: could not run: Stryker wrote no report (Stryker exited null); run pnpm test and check stryker.config.json",
    });
    expect(inventory?.({ report: "{broken:", exitCode: 0, output: "" }, changedScope)).toEqual({
      ok: false,
      cause: "mutation: could not run: the Stryker report is not a JSON object with files; run pnpm test and check stryker.config.json",
    });
  });

  it("returns the unread path diagnosis even with a complete report", () => {
    const output = `Glob pattern "${sample}:1-60" did not result in any files.`;
    const report = JSON.stringify({ files: { [sample]: { mutants: [valid] } } });
    expect(inventory?.({ report, exitCode: 0, output }, changedScope)).toEqual({
      ok: false,
      cause: "mutation: could not run: Stryker did not read these mutate entries " +
        "(it skips every file under a folder named node_modules, .git, .next, .nuxt, .svelte-kit or .stryker-tmp, in any case): " +
        `${sample}:1-60; move the files out of such a folder`,
    });
  });

  it("rejects malformed mutant records even when Stryker also reports an unread path", () => {
    const output = `Glob pattern "${sample}:1-60" did not result in any files.`;
    const report = JSON.stringify({ files: { [sample]: { mutants: [null] } } });
    expect(inventory?.({ report, exitCode: 1, output }, changedScope)).toEqual(malformed);
  });
});

describe("classifyMutants", () => {
  it("makes Survived and NoCoverage mutants on changed lines findings; Killed, Timeout, RuntimeError, CompileError and Ignored pass", () => {
    const run = { report, exitCode: 1, output: "" };
    const ranges = [
      { start: 3, end: 3 },
      { start: 9, end: 9 },
    ];
    expect(classifyMutants(run, [changed(sample, ranges)])).toEqual({
      ok: true,
      mutants: 10,
      timeouts: [{ path: sample, line: 3, mutator: "ConditionalExpression", replacement: "true" }],
      compileErrors: [{ path: sample, line: 2, mutator: "BlockStatement", replacement: "{}" }],
      zeroEntries: [],
      findings: [
        survivor(3, "EqualityOperator", "Survived: replaced by value <= low"),
        survivor(9, "ConditionalExpression", "Survived: replaced by true"),
        survivor(9, "EqualityOperator", "Survived: replaced by n !== 1"),
        survivor(9, "ConditionalExpression", "Survived: replaced by false"),
        survivor(9, "StringLiteral", 'NoCoverage: replaced by ""'),
      ],
    });
  });

  it("leaves out survivors on unchanged lines of a changed file", () => {
    const run = { report, exitCode: 1, output: "" };
    expect(classifyMutants(run, [changed(sample, [{ start: 4, end: 4 }])])).toEqual({
      ok: true,
      mutants: 5,
      timeouts: [],
      compileErrors: [{ path: sample, line: 2, mutator: "BlockStatement", replacement: "{}" }],
      zeroEntries: [],
      findings: [
        survivor(4, "ConditionalExpression", "Survived: replaced by true"),
        survivor(4, "EqualityOperator", "Survived: replaced by value >= high"),
      ],
    });
    expect(classifyMutants(run, [changed(sample, [{ start: 6, end: 7 }])])).toEqual({
      ok: true,
      mutants: 1,
      findings: [],
      timeouts: [],
      compileErrors: [{ path: sample, line: 2, mutator: "BlockStatement", replacement: "{}" }],
      zeroEntries: [],
    });
  });

  it("leaves out mutants of a file that did not change", () => {
    const run = { report, exitCode: 1, output: "" };
    const files = [changed("gates/lib/other.ts", [{ start: 3, end: 3 }]), changed(sample, [{ start: 5, end: 5 }])];
    expect(classifyMutants(run, files)).toEqual({
      ok: true,
      mutants: 1,
      findings: [],
      timeouts: [],
      compileErrors: [{ path: sample, line: 2, mutator: "BlockStatement", replacement: "{}" }],
      zeroEntries: ["gates/lib/other.ts"],
    });
  });

  it("counts a mutant whose lines overlap a changed range, at the range's first and last line too", () => {
    const at = (id: string, start: number, end: number): object => ({
      id,
      mutatorName: `M${id}`,
      replacement: id,
      status: "Survived",
      location: { start: { line: start, column: 1 }, end: { line: end, column: 2 } },
    });
    const mutants = [at("a", 1, 4), at("b", 1, 5), at("c", 7, 9), at("d", 8, 9), at("e", 6, 6), at("f", 4, 8)];
    const run = { report: JSON.stringify({ files: { [sample]: { mutants } } }), exitCode: 1, output: "" };
    expect(classifyMutants(run, [changed(sample, [{ start: 5, end: 7 }])])).toEqual({
      ok: true,
      mutants: 4,
      timeouts: [],
      compileErrors: [],
      zeroEntries: [],
      findings: [
        survivor(1, "Mb", "Survived: replaced by b"),
        survivor(7, "Mc", "Survived: replaced by c"),
        survivor(6, "Me", "Survived: replaced by e"),
        survivor(4, "Mf", "Survived: replaced by f"),
      ],
    });
  });

  it("joins a replacement over several lines into one line", () => {
    const mutant = {
      id: "0",
      mutatorName: "ObjectLiteral",
      replacement: "{\n  a: 1\n}",
      status: "NoCoverage",
      location: { start: { line: 2, column: 1 }, end: { line: 4, column: 2 } },
    };
    const run = { report: JSON.stringify({ files: { [sample]: { mutants: [mutant] } } }), exitCode: 1, output: "" };
    expect(classifyMutants(run, [changed(sample, [{ start: 3, end: 3 }])])).toEqual({
      ok: true,
      mutants: 1,
      timeouts: [],
      compileErrors: [],
      zeroEntries: [],
      findings: [survivor(2, "ObjectLiteral", "NoCoverage: replaced by { a: 1 }")],
    });
  });

  it("cannot decide on a changed-line mutant that Stryker left in another state", () => {
    const mutant = {
      id: "7",
      mutatorName: "BooleanLiteral",
      replacement: "false",
      status: "Pending",
      location: { start: { line: 5, column: 1 }, end: { line: 5, column: 6 } },
    };
    const run = { report: JSON.stringify({ files: { [sample]: { mutants: [mutant] } } }), exitCode: 1, output: "" };
    expect(classifyMutants(run, [changed(sample, [{ start: 5, end: 5 }])])).toEqual({
      ok: false,
      cause: `mutation: could not run: mutant 7 at ${sample}:5 has status Pending; re-run the mutation gate`,
    });
  });

  it("cannot decide without a report, naming the attributed failed dry run", () => {
    const run = { report: undefined, exitCode: 1, output: fixture("dry-run-failed.output.txt"), initialRun: "failed tests" as const };
    expect(classifyMutants(run, [changed(sample, [{ start: 3, end: 3 }])])).toEqual({
      ok: false,
      cause:
        "mutation: could not run: Stryker wrote no report (There were failed tests in the initial test run.); " +
        "run pnpm test and check stryker.config.json",
    });
  });

  it("cannot decide without a report, naming Stryker's exit code when its output has no error", () => {
    const run = { report: undefined, exitCode: 137, output: "INFO starting\n" };
    expect(classifyMutants(run, [changed(sample, [{ start: 3, end: 3 }])])).toEqual({
      ok: false,
      cause: "mutation: could not run: Stryker wrote no report (Stryker exited 137); run pnpm test and check stryker.config.json",
    });
  });

  it("writes a survivor without a replacement as its status alone (added: mutation run)", () => {
    const mutant = {
      id: "0",
      mutatorName: "BlockStatement",
      status: "Survived",
      location: { start: { line: 3, column: 1 }, end: { line: 3, column: 2 } },
    };
    const run = { report: JSON.stringify({ files: { [sample]: { mutants: [mutant] } } }), exitCode: 1, output: "" };
    expect(classifyMutants(run, [changed(sample, [{ start: 3, end: 3 }])])).toEqual({
      ok: true,
      mutants: 1,
      timeouts: [],
      compileErrors: [],
      zeroEntries: [],
      findings: [survivor(3, "BlockStatement", "Survived: replaced by")],
    });
  });

  it("cannot decide on a report whose files are not an object (added: mutation run)", () => {
    const files = [changed(sample, [{ start: 3, end: 3 }])];
    expect(classifyMutants({ report: '{"files":"x"}', exitCode: 1, output: "" }, files)).toEqual({
      ok: false,
      cause:
        "mutation: could not run: the Stryker report is not a JSON object with files; run pnpm test and check stryker.config.json",
    });
  });

  it("cannot decide on a report that is not JSON or has no files", () => {
    const cause =
      "mutation: could not run: the Stryker report is not a JSON object with files; run pnpm test and check stryker.config.json";
    const files = [changed(sample, [{ start: 3, end: 3 }])];
    expect(classifyMutants({ report: "{not json", exitCode: 1, output: "" }, files)).toEqual({ ok: false, cause });
    expect(classifyMutants({ report: '{"schemaVersion":"1.0"}', exitCode: 1, output: "" }, files)).toEqual({ ok: false, cause });
    expect(classifyMutants({ report: '{"files":null}', exitCode: 1, output: "" }, files)).toEqual({ ok: false, cause });
    expect(classifyMutants({ report: "null", exitCode: 1, output: "" }, files)).toEqual({ ok: false, cause });
  });
});

// Phase 3 round 7 (O7-02 as amended by the operator, "Guard the input instead (Recommended)"; tasks.md T095):
// Stryker 10.1.1 lists only files with mutants, so a changed file the report does not list holds no mutable code on
// its changed lines (a type-only or comment-only change) and counts as zero mutants; the gate guards the paths it
// passes to Stryker instead (gates/test/mutation-ranges.test.ts).
describe("classifyMutants: a changed file absent from the report (phase 3 round 7, O7-02)", () => {
  const run = { report, exitCode: 0, output: "" };
  const typesOnly = changed("gates/lib/types-only.ts", [{ start: 1, end: 4 }]);

  it("counts a changed file with changed lines that the recorded report does not list as zero mutants, and passes", () => {
    expect(classifyMutants(run, [typesOnly])).toEqual({
      ok: true,
      mutants: 0,
      findings: [],
      timeouts: [],
      compileErrors: [],
      zeroEntries: ["gates/lib/types-only.ts"],
    });
  });

  it("passes a file the report lists with every mutant on its changed lines killed, next to an absent file", () => {
    expect(classifyMutants(run, [typesOnly, changed(sample, [{ start: 6, end: 7 }])])).toEqual({
      ok: true,
      mutants: 1,
      findings: [],
      timeouts: [],
      compileErrors: [{ path: sample, line: 2, mutator: "BlockStatement", replacement: "{}" }],
      zeroEntries: ["gates/lib/types-only.ts"],
    });
  });
});

// Phase 3 round 12 (O12-01, operator decision "Fail on unread files (Recommended)"; tasks.md T099; research.md R-08
// "Unread `mutate` entries"): Stryker 10.1.1 never reads a file under a folder named node_modules, .git, .next,
// .nuxt, .svelte-kit or .stryker-tmp (any case, any depth) and only logs `Glob pattern "<entry>" did not result in
// any files.`, so the file is missing from the report. Recorded outputs of real Stryker runs (machine paths replaced
// by <repo>): unread-pattern.output.txt, on the one entry packages/tokens/src/.next/y.ts:1-2; unread-patterns.output.txt,
// on .next/y.ts:1-2, x.ts:2-2 (read) and .Svelte-Kit/z.ts:1-1; unexcluded-pattern.output.txt, on x.ts:2-2 and the
// exclusion !packages/tokens/src/.next/y.ts, which excludes nothing.
describe("classifyMutants: a mutate entry Stryker did not read (phase 3 round 12, O12-01)", () => {
  const unread = (entries: string): string =>
    "mutation: could not run: Stryker did not read these mutate entries (it skips every file under a folder named " +
    `node_modules, .git, .next, .nuxt, .svelte-kit or .stryker-tmp, in any case): ${entries}; ` +
    "move the files out of such a folder";
  const next = changed("packages/tokens/src/.next/y.ts", [{ start: 1, end: 2 }]);
  const empty = JSON.stringify({ schemaVersion: "1.0", files: {} });

  it("cannot decide when Stryker logs that an entry did not result in any files, naming the entry as logged", () => {
    const run = { report: empty, exitCode: 0, output: fixture("unread-pattern.output.txt") };
    expect(classifyMutants(run, [next])).toEqual({ ok: false, cause: unread("packages/tokens/src/.next/y.ts:1-2") });
  });

  it("cannot decide on an unread entry even when the report holds survivors of other files", () => {
    const run = { report, exitCode: 1, output: fixture("unread-pattern.output.txt") };
    expect(classifyMutants(run, [changed(sample, [{ start: 3, end: 3 }]), next])).toEqual({
      ok: false,
      cause: unread("packages/tokens/src/.next/y.ts:1-2"),
    });
  });

  it("names every unread entry in Stryker's order, the read entry of the same run not among them", () => {
    const run = { report: empty, exitCode: 0, output: fixture("unread-patterns.output.txt") };
    const files = [
      next,
      changed("packages/tokens/src/x.ts", [{ start: 2, end: 2 }]),
      changed("packages/tokens/src/.Svelte-Kit/z.ts", [{ start: 1, end: 1 }]),
    ];
    expect(classifyMutants(run, files)).toEqual({
      ok: false,
      cause: unread("packages/tokens/src/.next/y.ts:1-2, packages/tokens/src/.Svelte-Kit/z.ts:1-1"),
    });
  });

  it("leaves the verdict as before on Stryker's other glob warnings and on an output without the warning", () => {
    const ranges = [
      { start: 3, end: 3 },
      { start: 9, end: 9 },
    ];
    const files = [changed(sample, ranges)];
    const before = classifyMutants({ report, exitCode: 1, output: "" }, files);
    expect(before).toMatchObject({ ok: true, mutants: 10 });
    const testFiles = '\u001b[33m17:19:17 (1655) WARN ProjectReader\u001b[39m Glob pattern "test/**/*.ts" did not match any test files.\n';
    const without = fixture("unread-pattern.output.txt")
      .split("\n")
      .filter((line) => !line.includes("did not result in any files."))
      .join("\n");
    for (const output of [fixture("unexcluded-pattern.output.txt"), testFiles, without, fixture("dry-run-failed.output.txt")]) {
      expect(classifyMutants({ report, exitCode: 1, output }, files)).toEqual(before);
    }
  });
});

// research.md R-08 "Unread `mutate` entries": Stryker logs the warning at `warn`, so a console logLevel above it
// (`error`, `fatal`, `off`) would hide it; Stryker's default is `info`.
describe("stryker.config.json: the unread-entry warning prints (phase 3 round 12, O12-01)", () => {
  it("sets no logLevel, or one of trace, debug, info and warn", () => {
    const config = JSON.parse(readFileSync(new URL("../../stryker.config.json", import.meta.url), "utf8")) as { logLevel?: unknown };
    expect([undefined, "trace", "debug", "info", "warn"]).toContain(config.logLevel);
  });
});

// 007 User Story 1 (spec FR-001 to FR-003, FR-007; data-model § Mutant verdict; research R-01, R-03): besides the
// findings and the mutant count, the verdict holds the Timeout and the CompileError mutants on changed lines (path,
// start line, mutator, replacement through oneLine), in changed-file order, then start line, then start column, then
// mutant id compared as a number (a non-decimal id after every numeric one, by string), and the entries with no
// mutant on their changed lines (named by `entry`, else by path), in changed-file order. The verdicts are unchanged.
describe("classifyMutants: the report of undecided mutants and zero-mutant entries (007)", () => {
  function at(id: string, line: number, column: number, status: string, mutatorName = `M${id}`, replacement = `r${id}`): object {
    return { id, mutatorName, replacement, status, location: { start: { line, column }, end: { line, column: column + 4 } } };
  }
  const reportOf = (files: Readonly<Record<string, readonly object[]>>): string =>
    JSON.stringify({ files: Object.fromEntries(Object.entries(files).map(([path, mutants]) => [path, { mutants }])) });
  const other = "packages/tokens/src/other.ts";

  it("holds every status of the status table with its verdict unchanged: only Timeout and CompileError are reported", () => {
    const statuses = ["Killed", "RuntimeError", "Timeout", "CompileError", "Ignored", "Survived", "NoCoverage"];
    const mutants = statuses.map((status, index) => at(String(index), index + 1, 1, status, status));
    const run = { report: reportOf({ [sample]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(sample, [{ start: 1, end: 7 }])])).toEqual({
      ok: true,
      mutants: 7,
      findings: [survivor(6, "Survived", "Survived: replaced by r5"), survivor(7, "NoCoverage", "NoCoverage: replaced by r6")],
      timeouts: [{ path: sample, line: 3, mutator: "Timeout", replacement: "r2" }],
      compileErrors: [{ path: sample, line: 4, mutator: "CompileError", replacement: "r3" }],
      zeroEntries: [],
    });
  });

  it("cannot decide on an unknown status beside a Timeout and a CompileError, with today's cause", () => {
    const mutants = [at("0", 1, 1, "Timeout"), at("1", 2, 1, "CompileError"), at("2", 3, 1, "Pending")];
    const run = { report: reportOf({ [sample]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(sample, [{ start: 1, end: 3 }])])).toEqual({
      ok: false,
      cause: `mutation: could not run: mutant 2 at ${sample}:3 has status Pending; re-run the mutation gate`,
    });
  });

  it("neither reports nor counts a Timeout or a CompileError on an unchanged line", () => {
    const mutants = [at("0", 2, 1, "Timeout"), at("1", 4, 1, "CompileError"), at("2", 3, 1, "Killed")];
    const run = { report: reportOf({ [sample]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(sample, [{ start: 3, end: 3 }])])).toEqual({
      ok: true,
      mutants: 1,
      findings: [],
      timeouts: [],
      compileErrors: [],
      zeroEntries: [],
    });
  });

  it("reports an undecided mutant at its start line when only a later line of its range changed", () => {
    const spanning = (id: string, status: string): object => ({
      id,
      mutatorName: "BlockStatement",
      replacement: "{}",
      status,
      location: { start: { line: 2, column: 5 }, end: { line: 6, column: 1 } },
    });
    const run = { report: reportOf({ [sample]: [spanning("0", "Timeout"), spanning("1", "CompileError")] }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(sample, [{ start: 6, end: 6 }])])).toEqual({
      ok: true,
      mutants: 2,
      findings: [],
      timeouts: [{ path: sample, line: 2, mutator: "BlockStatement", replacement: "{}" }],
      compileErrors: [{ path: sample, line: 2, mutator: "BlockStatement", replacement: "{}" }],
      zeroEntries: [],
    });
  });

  it("joins a replacement over several lines into one line, and gives a mutant without a replacement an empty one", () => {
    const withoutReplacement = { id: "1", mutatorName: "BlockStatement", status: "CompileError", location: { start: { line: 2, column: 1 }, end: { line: 2, column: 5 } } };
    const mutants = [at("0", 1, 1, "Timeout", "ObjectLiteral", "{\n  a: 1\n}"), withoutReplacement];
    const run = { report: reportOf({ [sample]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(sample, [{ start: 1, end: 2 }])])).toMatchObject({
      timeouts: [{ path: sample, line: 1, mutator: "ObjectLiteral", replacement: "{ a: 1 }" }],
      compileErrors: [{ path: sample, line: 2, mutator: "BlockStatement", replacement: "" }],
    });
  });

  it("orders by changed-file order, then start line, then start column, then id as a number, non-decimal ids last by string", () => {
    const sampleMutants = [
      at("b", 5, 3, "Timeout"),
      at("1e1", 5, 3, "Timeout"),
      at("10", 5, 3, "Timeout"),
      at("a", 5, 3, "Timeout"),
      at("9", 5, 3, "Timeout"),
      at("2", 5, 3, "Timeout"),
      at("3", 5, 2, "Timeout"),
      at("4", 4, 9, "Timeout"),
      at("30", 7, 1, "CompileError"),
      at("31", 6, 8, "CompileError"),
      at("32", 6, 10, "CompileError"),
      at("100", 6, 10, "CompileError"),
      at("99", 6, 10, "CompileError"),
    ];
    const otherMutants = [at("50", 9, 1, "Timeout"), at("51", 1, 1, "CompileError"), at("52", 3, 1, "Timeout")];
    // The report lists sample.ts first; the changed files list other.ts first.
    const run = { report: reportOf({ [sample]: sampleMutants, [other]: otherMutants }), exitCode: 0, output: "" };
    const verdict = classifyMutants(run, [changed(other, [{ start: 1, end: 9 }]), changed(sample, [{ start: 1, end: 9 }])]);
    const key = (mutant: { readonly path: string; readonly mutator: string }): string => `${mutant.path === other ? "other" : "sample"} ${mutant.mutator}`;
    expect(verdict).toMatchObject({ ok: true });
    expect(verdict).toHaveProperty("timeouts");
    expect(verdict).toHaveProperty("compileErrors");
    const { timeouts, compileErrors } = verdict as Extract<MutantVerdict, { ok: true }>;
    expect(timeouts.map(key)).toEqual([
      "other M52",
      "other M50",
      "sample M4",
      "sample M3",
      "sample M2",
      "sample M9",
      "sample M10",
      "sample M1e1",
      "sample Ma",
      "sample Mb",
    ]);
    expect(compileErrors.map(key)).toEqual([
      "other M51",
      "sample M31",
      "sample M32",
      "sample M99",
      "sample M100",
      "sample M30",
    ]);
  });

  it("orders mutants of equal position and equal numeric value as Stryker listed them", () => {
    const mutants = [at("07", 1, 1, "Timeout"), at("7", 1, 1, "Timeout"), at("007", 1, 1, "Timeout")];
    const run = { report: reportOf({ [sample]: mutants }), exitCode: 0, output: "" };
    const verdict = classifyMutants(run, [changed(sample, [{ start: 1, end: 1 }])]);
    expect(verdict).toMatchObject({ ok: true });
    expect(verdict).toHaveProperty("timeouts");
    expect((verdict as Extract<MutantVerdict, { ok: true }>).timeouts.map((mutant) => mutant.mutator)).toEqual(["M07", "M7", "M007"]);
  });

  it("keeps mutants of equal position and an equal non-decimal id as Stryker listed them, and orders other ids by string", () => {
    const mutants = [at("x", 1, 1, "Timeout", "first"), at("x", 1, 1, "Timeout", "second"), at("w", 1, 1, "Timeout", "third")];
    const run = { report: reportOf({ [sample]: mutants }), exitCode: 0, output: "" };
    const verdict = classifyMutants(run, [changed(sample, [{ start: 1, end: 1 }])]);
    expect(verdict).toMatchObject({ ok: true });
    expect(verdict).toHaveProperty("timeouts");
    expect((verdict as Extract<MutantVerdict, { ok: true }>).timeouts.map((mutant) => mutant.mutator)).toEqual(["third", "first", "second"]);
  });

  it("makes an entry with no mutant on its changed lines a zero-mutant entry, also when its file has mutants elsewhere", () => {
    const run = { report: reportOf({ [sample]: [at("0", 2, 1, "Killed"), at("1", 70, 1, "Timeout")] }), exitCode: 0, output: "" };
    const files = [
      { ...changed("packages/tokens/src/types.ts", [{ start: 1, end: 3 }]), entry: "packages/tokens/src/types.ts" },
      { ...changed(sample, [{ start: 61, end: 69 }]), entry: `${sample}:61-69` },
      { ...changed(other, [{ start: 1, end: 1 }]), entry: other },
    ];
    expect(classifyMutants(run, files)).toEqual({
      ok: true,
      mutants: 0,
      findings: [],
      timeouts: [],
      compileErrors: [],
      zeroEntries: ["packages/tokens/src/types.ts", `${sample}:61-69`, other],
    });
  });

  it("names a zero-mutant entry by its entry when given and by its path otherwise, in changed-file order", () => {
    const run = { report: reportOf({ [sample]: [at("0", 2, 1, "Killed")] }), exitCode: 0, output: "" };
    const files = [
      changed(other, [{ start: 1, end: 1 }]),
      changed(sample, [{ start: 2, end: 2 }]),
      { ...changed("gates/lib/z.ts", [{ start: 121, end: 130 }]), entry: "gates/lib/z.ts:121-130" },
      changed("gates/lib/a.ts", [{ start: 1, end: 1 }]),
    ];
    expect(classifyMutants(run, files)).toMatchObject({ ok: true, mutants: 1, zeroEntries: [other, "gates/lib/z.ts:121-130", "gates/lib/a.ts"] });
  });

  it("makes every entry a zero-mutant entry when the report has no mutant at all, and keeps an entry with only undecided mutants out", () => {
    const empty = { report: reportOf({}), exitCode: 0, output: "" };
    expect(classifyMutants(empty, [changed(sample, [{ start: 1, end: 2 }]), changed(other, [{ start: 3, end: 3 }])])).toEqual({
      ok: true,
      mutants: 0,
      findings: [],
      timeouts: [],
      compileErrors: [],
      zeroEntries: [sample, other],
    });
    const undecided = { report: reportOf({ [sample]: [at("0", 1, 1, "Timeout")], [other]: [at("1", 3, 1, "CompileError")] }), exitCode: 0, output: "" };
    expect(classifyMutants(undecided, [changed(sample, [{ start: 1, end: 2 }]), changed(other, [{ start: 3, end: 3 }])])).toMatchObject({
      ok: true,
      mutants: 2,
      zeroEntries: [],
    });
  });

  it("reports a Timeout beside a survivor, apart from the findings", () => {
    const run = { report: reportOf({ [sample]: [at("0", 1, 1, "Survived", "StringLiteral", '""'), at("1", 2, 1, "Timeout", "StringLiteral", '""')] }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(sample, [{ start: 1, end: 2 }])])).toEqual({
      ok: true,
      mutants: 2,
      findings: [survivor(1, "StringLiteral", 'Survived: replaced by ""')],
      timeouts: [{ path: sample, line: 2, mutator: "StringLiteral", replacement: '""' }],
      compileErrors: [],
      zeroEntries: [],
    });
  });
});

// 019 gate gap, rule (c) (019 reviews/phase-1/operator-mutation-decisions.md § Gate gap rule; 001 contracts/gate-cli.md,
// mutation row, amendment 2026-11-19): a changed file whose mutants on its changed lines are all CompileError, every
// one of them carrying one same diagnostic of the file itself (path, line and TS code) on a line none of them spans,
// was rejected by Stryker's type checker for what the file already is, not for any mutant: the gate could not
// mutation-test it (exit 2). The recorded report (fixtures/stryker/checker-failure.report.json) is a real Stryker
// 10.1.1 run, trimmed to its file: packages/tokens/src/x.ts, whose un-annotated field `#region` passes `this` to a
// constructor with a callback while the class is in the global HTMLElementTagNameMap; tsc accepts it, Stryker's
// checker reports TS7022 at (21,12) and TS7023 at (22,5) for each of the six mutants of the added lines 40 to 42.
describe("classifyMutants: a checker failure (019, gate gap rule (c))", () => {
  const recorded = fixture("checker-failure.report.json");
  const x = "packages/tokens/src/x.ts";
  const added = [{ start: 39, end: 42 }];
  const cause = `mutation: could not run: Stryker's type checker rejects ${x} itself, not its mutants: ${x}(21,12): error TS7022; fix that type error (an explicit type often does) and rerun`;
  const diagnosticLine = /^(\S.*)\((\d+),(\d+)\): error TS(\d+): (.+)$/;
  interface RecordedMutant {
    readonly status: string;
    readonly statusReason?: string;
  }
  const recordedMutants = (): readonly RecordedMutant[] => (JSON.parse(recorded) as { files: Record<string, { mutants: RecordedMutant[] }> }).files[x]?.mutants ?? [];
  function mutant(id: string, line: number, status: string, statusReason?: string, endLine = line): object {
    return { id, mutatorName: `M${id}`, replacement: `r${id}`, status, ...(statusReason === undefined ? {} : { statusReason }), location: { start: { line, column: 1 }, end: { line: endLine, column: 9 } } };
  }
  const reportOf = (files: Readonly<Record<string, readonly object[]>>): string =>
    JSON.stringify({ files: Object.fromEntries(Object.entries(files).map(([path, mutants]) => [path, { mutants }])) });
  const ts = (path: string, line: number, code: number, message = "a message."): string => `${path}(${String(line)},3): error TS${String(code)}: ${message}`;
  const compileError = (line: number, mutator = `M${String(line)}`): object => ({ path: x, line, mutator, replacement: `r${mutator.slice(1)}` });

  it("pins Stryker 10.1.1's diagnostic form: each CompileError's statusReason opens with `<path>(<line>,<col>): error TS<code>: <message>`, other lines a diagnostic or indented", () => {
    const mutants = recordedMutants();
    expect(mutants.map((each) => each.status)).toEqual(Array.from({ length: 6 }, () => "CompileError"));
    const first = mutants.map((each) => {
      const lines = (each.statusReason ?? "").split("\n").filter((line) => line !== "");
      const match = diagnosticLine.exec(lines[0] ?? "");
      return {
        first: match === null ? null : { path: match[1], line: Number(match[2]), column: Number(match[3]), code: Number(match[4]) },
        rest: lines.slice(1).every((line) => diagnosticLine.test(line) || /^\s/.test(line)),
      };
    });
    expect(first).toEqual(Array.from({ length: 6 }, () => ({ first: { path: x, line: 21, column: 12, code: 7022 }, rest: true })));
  });

  it("cannot run on the recorded report: every mutant on the changed lines is a CompileError on one diagnostic of the file, off their lines", () => {
    const run = { report: recorded, exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(x, added)])).toEqual({ ok: false, cause });
  });

  it("cannot run on the recorded report when another changed file of the run has a survivor (exit 2 wins)", () => {
    const parsed = JSON.parse(recorded) as { files: Record<string, unknown> };
    const files = { [sample]: { mutants: [mutant("90", 3, "Survived")] }, ...parsed.files };
    const run = { report: JSON.stringify({ ...parsed, files }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(sample, [{ start: 3, end: 3 }]), changed(x, added)])).toEqual({ ok: false, cause });
  });

  it("cannot run in a --files run whose range entry holds the recorded mutants", () => {
    const run = { report: recorded, exitCode: 0, output: "" };
    expect(classifyMutants(run, [{ ...changed(x, [{ start: 40, end: 42 }]), entry: `${x}:40-42` }])).toEqual({ ok: false, cause });
  });

  it("passes pass-compile-error's shape: one CompileError whose diagnostic is on the mutant's own line", () => {
    const own = mutant("3", 3, "CompileError", `${ts(x, 3, 2322, `Type '""' is not assignable to type '"planted"'.`)}\n`);
    const run = { report: reportOf({ [x]: [own] }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(x, [{ start: 3, end: 3 }])])).toEqual({ ok: true, mutants: 1, findings: [], timeouts: [], compileErrors: [compileError(3)], zeroEntries: [] });
  });

  it("passes when every mutant is a CompileError but no diagnostic is in all of them", () => {
    const mutants = [mutant("5", 5, "CompileError", `${ts(x, 1, 7022)}\n`), mutant("6", 6, "CompileError", `${ts(x, 2, 7022)}\n${ts(x, 1, 2322)}\n`)];
    const run = { report: reportOf({ [x]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(x, [{ start: 5, end: 6 }])])).toEqual({ ok: true, mutants: 2, findings: [], timeouts: [], compileErrors: [compileError(5), compileError(6)], zeroEntries: [] });
  });

  it("passes when a diagnostic off the mutants' lines is shared but one mutant on the changed lines is Killed", () => {
    const shared = `${ts(x, 1, 7022)}\n`;
    const mutants = [mutant("5", 5, "CompileError", shared), mutant("6", 6, "Killed"), mutant("7", 7, "CompileError", shared)];
    const run = { report: reportOf({ [x]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(x, [{ start: 5, end: 7 }])])).toEqual({ ok: true, mutants: 3, findings: [], timeouts: [], compileErrors: [compileError(5), compileError(7)], zeroEntries: [] });
  });

  it("passes when the shared diagnostic is in another path: only the file's own path counts", () => {
    const shared = `${ts("packages/tokens/src/caller.ts", 1, 2345)}\n`;
    const mutants = [mutant("5", 5, "CompileError", shared), mutant("6", 6, "CompileError", shared)];
    const run = { report: reportOf({ [x]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(x, [{ start: 5, end: 6 }])])).toEqual({ ok: true, mutants: 2, findings: [], timeouts: [], compileErrors: [compileError(5), compileError(6)], zeroEntries: [] });
  });

  // T089 (T025's mutation of report.ts): the rule's parts at their edges.
  it("passes when every mutant carries the diagnostic but one on the changed lines is Killed (its test's message quoting it)", () => {
    const shared = `${ts(x, 1, 7022)}\n`;
    const mutants = [mutant("5", 5, "CompileError", shared), mutant("6", 6, "Killed", shared)];
    const run = { report: reportOf({ [x]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(x, [{ start: 5, end: 6 }])])).toEqual({ ok: true, mutants: 2, findings: [], timeouts: [], compileErrors: [compileError(5)], zeroEntries: [] });
  });

  it("passes when one CompileError of three lacks the diagnostic the other two share", () => {
    const shared = `${ts(x, 1, 7022)}\n`;
    const mutants = [mutant("5", 5, "CompileError", shared), mutant("6", 6, "CompileError", shared), mutant("7", 7, "CompileError", `${ts(x, 2, 2322)}\n`)];
    const run = { report: reportOf({ [x]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(x, [{ start: 5, end: 7 }])])).toEqual({ ok: true, mutants: 3, findings: [], timeouts: [], compileErrors: [compileError(5), compileError(6), compileError(7)], zeroEntries: [] });
  });

  it("passes when the other mutant has the same line and code in another path only: the path is part of the diagnostic", () => {
    const mutants = [mutant("5", 5, "CompileError", `${ts(x, 1, 7022)}\n`), mutant("6", 6, "CompileError", `${ts("packages/tokens/src/caller.ts", 1, 7022)}\n`)];
    const run = { report: reportOf({ [x]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(x, [{ start: 5, end: 6 }])])).toEqual({ ok: true, mutants: 2, findings: [], timeouts: [], compileErrors: [compileError(5), compileError(6)], zeroEntries: [] });
  });

  it("passes when the shared text is only on indented lines: a continuation is not a diagnostic", () => {
    const indented = `${ts(x, 9, 2345)}\n  ${ts(x, 1, 7022)}\n`;
    const mutants = [mutant("5", 5, "CompileError", indented), mutant("6", 6, "CompileError", `${ts(x, 6, 2322)}\n  ${ts(x, 1, 7022)}\n`)];
    const run = { report: reportOf({ [x]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(x, [{ start: 5, end: 6 }])])).toEqual({ ok: true, mutants: 2, findings: [], timeouts: [], compileErrors: [compileError(5), compileError(6)], zeroEntries: [] });
  });

  it("cannot run when the shared diagnostic is below every mutant's lines, as above them", () => {
    const shared = `${ts(x, 9, 7022)}\n`;
    const mutants = [mutant("5", 5, "CompileError", shared), mutant("6", 6, "CompileError", shared, 7)];
    const run = { report: reportOf({ [x]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(x, [{ start: 5, end: 7 }])])).toEqual({
      ok: false,
      cause: `mutation: could not run: Stryker's type checker rejects ${x} itself, not its mutants: ${x}(9,3): error TS7022; fix that type error (an explicit type often does) and rerun`,
    });
  });

  it("passes when the shared diagnostic is on a line one of the mutants spans", () => {
    const shared = `${ts(x, 5, 2322)}\n`;
    const mutants = [mutant("5", 5, "CompileError", shared), mutant("6", 6, "CompileError", shared)];
    const run = { report: reportOf({ [x]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(x, [{ start: 5, end: 6 }])])).toEqual({ ok: true, mutants: 2, findings: [], timeouts: [], compileErrors: [compileError(5), compileError(6)], zeroEntries: [] });
  });

  it("passes when a statusReason has no parsable diagnostic line: it shares none", () => {
    const unparsable = "x.ts:1:3 - error TS7022: a message.\n";
    const mutants = [mutant("5", 5, "CompileError", unparsable), mutant("6", 6, "CompileError", unparsable)];
    const run = { report: reportOf({ [x]: mutants }), exitCode: 0, output: "" };
    expect(classifyMutants(run, [changed(x, [{ start: 5, end: 6 }])])).toEqual({ ok: true, mutants: 2, findings: [], timeouts: [], compileErrors: [compileError(5), compileError(6)], zeroEntries: [] });
  });
});

describe("normalized initial test evidence", () => {
  const pid = 421;
  const start = 'Starting initial test run (vitest test runner with "perTest" coverage analysis). This may take a while.';
  const success = "Initial test run succeeded. Ran 1 tests in 1 s (net 2.5e+1 ms, overhead 0.25 ms).";
  const failed = "One or more tests failed in the initial test run:";
  const timeout = "Initial test run timed out!";
  const unknown = { kind: "indeterminate" };
  const line = (time: string, level: string, message: string, owner = pid): string =>
    `${time} (${String(owner)}) ${level} DryRunExecutor ${message}`;
  const run = (stdout: string, stderr = "") => ({ stdout, stderr, pid, exitCode: 0 });
  const begins = line("09:12:11", "INFO", start);
  const passes = line("09:12:12", "INFO", success);

  it("attributes and normalizes one real-format pair to the launched PID", () => {
    const output = [line("09:12:10", "INFO", start, 777), `\u001b[32m${begins}\u001b[0m`, passes].join("\r\n");
    const observed = mutationReport.initialTestRun(run(output, line("09:12:12", "INFO", success, 777)), 1000);
    expect(observed).toEqual({ kind: "passed", baseline: { tests: 1, elapsedMs: 25.25 } });
    expect(mutationReport.initialRunDiagnostic({ kind: "passed", baseline: { tests: 1, elapsedMs: 25.25 } }, "default", 300_000))
      .toBe("mutation: initial test run (default): passed; 1 test; 25.25 ms");
  });

  it("recognizes a complete pair on stderr and ignores a run with no owner or no matching records", () => {
    const stderr = `${begins}\n${line("09:12:12", "ERROR", failed)}`;
    expect(mutationReport.initialTestRun(run("ordinary output", stderr), 1000)).toEqual({ kind: "failed tests", loggedSeconds: 1 });
    const named = `${begins}\n${line("09:12:12", "ERROR", failed)}\n\tnamed test\n\t\terror text under the name`;
    expect(mutationReport.initialTestRun(run("ordinary output", named), 1000)).toEqual({ kind: "failed tests", loggedSeconds: 1, names: ["named test"] });
    expect(mutationReport.initialTestRun({ stdout: begins, stderr, exitCode: 0 }, 1000)).toBeUndefined();
    expect(mutationReport.initialTestRun(run(line("24:12:11", "INFO", start), line("09:60:12", "ERROR", failed)), 1000)).toBeUndefined();
  });

  it("reads the names from stdout when stdout holds the pair, keeping at most the first three", () => {
    const stdout = `${begins}\n${line("09:12:12", "ERROR", failed)}\n\tone\n\ttwo\n\tthree\n\tfour`;
    expect(mutationReport.initialTestRun(run(stdout), 1000)).toEqual({ kind: "failed tests", loggedSeconds: 1, names: ["one", "two", "three"] });
  });

  it("skips an empty name and a repeated name, and stops at the first line that is not a name", () => {
    const named = `${begins}\n${line("09:12:12", "ERROR", failed)}\n\t\n\tname\n\tname\nmid\ttab line`;
    expect(mutationReport.initialTestRun(run("ordinary output", named), 1000)).toEqual({ kind: "failed tests", loggedSeconds: 1, names: ["name"] });
  });

  it("finds the failed record by its ending, not by a line that only starts with the record", () => {
    const decoy = `${failed} and the summary repeats it`;
    const named = `${begins}\n${decoy}\n${line("09:12:12", "ERROR", failed)}\n\tnamed test`;
    expect(mutationReport.initialTestRun(run("ordinary output", named), 1000)).toEqual({ kind: "failed tests", loggedSeconds: 1, names: ["named test"] });
  });

  it("reads no names from a stream that holds no failed record, however indented it is", () => {
    expect(mutationReport.initialTestRun(run("\tindented line\nordinary output", `${begins}\n${line("09:12:12", "ERROR", failed)}`), 1000)).toEqual({ kind: "failed tests", loggedSeconds: 1 });
  });

  it.each([
    { label: "a missing outcome", stdout: begins, stderr: "" },
    { label: "the outcome before its start", stdout: `${passes}\n${begins}`, stderr: "" },
    { label: "an error-level start", stdout: `${line("09:12:11", "ERROR", start)}\n${passes}`, stderr: "" },
    { label: "a non-start INFO message", stdout: `${line("09:12:11", "INFO", "Unrelated message.")}\n${passes}`, stderr: "" },
    { label: "the outcome in another stream", stdout: begins, stderr: passes },
    { label: "the whole pair repeated in another stream", stdout: `${begins}\n${passes}`, stderr: `${begins}\n${passes}` },
    { label: "the outcome duplicated in one stream", stdout: `${begins}\n${passes}\n${passes}`, stderr: "" },
    { label: "an error-level success message", stdout: `${begins}\n${line("09:12:12", "ERROR", success)}`, stderr: "" },
    { label: "an info-level failure message", stdout: `${begins}\n${line("09:12:12", "INFO", failed)}`, stderr: "" },
    { label: "a generic error summary", stdout: `${begins}\n${line("09:12:12", "ERROR", "Something went wrong in the initial test run")}`, stderr: "" },
  ])("leaves cause indeterminate for $label", ({ stdout, stderr }) => {
    expect(mutationReport.initialTestRun(run(stdout, stderr), 1000)).toEqual(unknown);
  });

  it.each([
    { label: "zero tests", message: success.replace("Ran 1", "Ran 0") },
    { label: "an unsafe test count", message: success.replace("Ran 1", "Ran 9007199254740992") },
    { label: "a nonfinite elapsed value", message: success.replace("2.5e+1", "1e+999") },
    { label: "an unrecognized success message", message: success.replace("net", "total") },
  ])("rejects a reported pass with $label", ({ message }) => {
    expect(mutationReport.initialTestRun(run(`${begins}\n${line("09:12:12", "INFO", message)}`), 1000)).toEqual(unknown);
  });

  it.each([
    { startTime: "23:59:58", endTime: "00:00:01", invocationMs: 3000, message: timeout, kind: "deadline", loggedSeconds: 3 },
    { startTime: "23:59:58", endTime: "00:00:01", invocationMs: 2999, message: timeout, kind: "deadline", loggedSeconds: undefined },
    { startTime: "12:34:57", endTime: "12:35:01", invocationMs: 4500, message: failed, kind: "failed tests", loggedSeconds: 4 },
    { startTime: "09:12:11", endTime: "09:12:11", invocationMs: 1000, message: timeout, kind: "deadline", loggedSeconds: undefined },
    { startTime: "09:12:13", endTime: "09:12:11", invocationMs: 1000, message: failed, kind: "failed tests", loggedSeconds: undefined },
  ])("keeps the $kind outcome from $startTime to $endTime under $invocationMs ms", ({ startTime, endTime, invocationMs, message, kind, loggedSeconds }) => {
    const output = `${line(startTime, "INFO", start)}\n${line(endTime, "ERROR", message)}`;
    expect(mutationReport.initialTestRun(run(output), invocationMs)).toEqual({ kind, loggedSeconds });
  });

  it.each([
    { config: "{}", limit: 300_000 },
    { config: '{"dryRunTimeoutMinutes":45}', limit: 2_700_000 },
    { config: '{"dryRunTimeoutMinutes":0.5}', limit: 30_000 },
    { config: '{"dryRunTimeoutMinutes":0}', limit: 0 },
    { config: '{"dryRunTimeoutMinutes":-0.5}', limit: undefined },
    { config: '{"dryRunTimeoutMinutes":"45"}', limit: undefined },
    { config: '{"dryRunTimeoutMinutes":1e306}', limit: undefined },
    { config: "[]", limit: undefined },
    { config: "false", limit: undefined },
    { config: "null", limit: undefined },
    { config: "{", limit: undefined },
    { config: undefined, limit: undefined },
  ])("reads a configured dry-run limit from $config", ({ config, limit }) => {
    expect(mutationReport.dryRunLimitMs(config)).toBe(limit);
  });

  it("keeps exact failure, indeterminate and timeout diagnostic fields independent", () => {
    const config = "stryker.elements.config.json";
    expect(mutationReport.initialRunDiagnostic({ kind: "indeterminate" }, config, 2_700_000)).toBe(`mutation: initial test run (${config}): cause indeterminate`);
    expect(mutationReport.initialRunDiagnostic({ kind: "failed tests", loggedSeconds: undefined }, config, 2_700_000)).toBe(`mutation: initial test run (${config}): failed tests`);
    expect(mutationReport.initialRunDiagnostic({ kind: "failed tests", loggedSeconds: 4 }, config, 2_700_000)).toBe(`mutation: initial test run (${config}): failed tests; 4 s between logger records`);
    expect(mutationReport.initialRunDiagnostic({ kind: "failed tests", loggedSeconds: 4, names: ["a test", "b test"] }, config, 2_700_000)).toBe(`mutation: initial test run (${config}): failed tests; failing tests: a test; b test; 4 s between logger records`);
    expect(mutationReport.initialRunDiagnostic({ kind: "failed tests", loggedSeconds: undefined, names: [] }, config, 2_700_000)).toBe(`mutation: initial test run (${config}): failed tests`);
    expect(mutationReport.initialRunDiagnostic({ kind: "deadline", loggedSeconds: 3 }, config, 2_700_000)).toBe(`mutation: initial test run (${config}): deadline reached; configured limit 2700000 ms; 3 s between logger records`);
    expect(mutationReport.initialRunDiagnostic({ kind: "deadline", loggedSeconds: undefined }, config, undefined)).toBe(`mutation: initial test run (${config}): deadline reached; configured limit unavailable`);
  });

  it("keeps the existing report verdict and unread-path diagnosis ahead of timing detail", () => {
    const scope = [changed(sample, [{ start: 1, end: 9 }])];
    const absent = { report: undefined, exitCode: 2, output: "ERROR Stryker some other error", initialRun: "deadline" } as const;
    expect(classifyMutants(absent, scope)).toEqual({
      ok: false, cause: "mutation: could not run: Stryker wrote no report (initial test run reached its deadline); run pnpm test and check stryker.config.json",
    });
    expect(classifyMutants({ ...absent, report: JSON.stringify({ files: {} }) }, scope)).toEqual({
      ok: true, mutants: 0, findings: [], timeouts: [], compileErrors: [], zeroEntries: [sample],
    });
    expect(classifyMutants({ ...absent, output: `Glob pattern "${sample}" did not result in any files.` }, scope)).toEqual({
      ok: false, cause: "mutation: could not run: Stryker did not read these mutate entries " +
        "(it skips every file under a folder named node_modules, .git, .next, .nuxt, .svelte-kit or .stryker-tmp, in any case): " +
        `${sample}; move the files out of such a folder`,
    });
  });
});

describe("compact mutation report admission", () => {
  const second = "gates/lib/second.ts";
  const scope = [changed(second, [{ start: 9, end: 9 }]), changed(sample, [{ start: 3, end: 5 }, { start: 8, end: 9 }])];
  const position = (start: number, end: number) => ({ start: { line: start, column: 0 }, end: { line: end, column: 2 } });
  const valid = { id: "m1", mutatorName: "StringLiteral", status: "Killed", location: position(3, 5) };
  const invalid = { ok: false, cause: "mutation compact shadow: malformed or incomplete coverage report" };
  const malformed = { ok: false, cause: "mutation shadow: malformed Stryker mutants" };
  const check = (contents: unknown, exitCode: number | null = 0) => mutationReport.compactMutantInventory({
    report: JSON.stringify(contents), exitCode, output: "",
  }, scope);

  it("keeps selected file order, exact endpoints, status, replacements and file/name coverage", () => {
    const other = { ...valid, id: "m2", location: position(9, 9), status: "NoCoverage", replacement: "" };
    const survivor = { ...valid, id: "m3", status: "Survived", replacement: '"variant"', static: true, coveredBy: ["z", "az", "aa"] };
    const testFiles = {
      "test/z.test.ts": { tests: [{ id: "z", name: "alpha" }] },
      "test/a.test.ts": { tests: [{ id: "az", name: "zulu" }, { id: "aa", name: "alpha" }] },
    };
    const contents = { files: { [sample]: { mutants: [valid, survivor] }, [second]: { mutants: [other] } }, testFiles };
    expect(check(contents, 1)).toEqual({ ok: true, mutants: [
      { path: second, location: other.location, mutatorName: "StringLiteral", status: "NoCoverage", replacement: "", static: false, coveredBy: [] },
      { path: sample, location: valid.location, mutatorName: "StringLiteral", status: "Killed", replacement: undefined, static: false, coveredBy: [] },
      { path: sample, location: survivor.location, mutatorName: "StringLiteral", status: "Survived", replacement: '"variant"', static: true, coveredBy: [
        { file: "test/a.test.ts", name: "alpha" }, { file: "test/a.test.ts", name: "zulu" }, { file: "test/z.test.ts", name: "alpha" },
      ] },
    ] });
  });

  it("accepts absent or empty scoped files and explicit empty dynamic coverage", () => {
    expect(check({ files: {} })).toEqual({ ok: true, mutants: [] });
    expect(check({ files: { [second]: { mutants: [] } } })).toEqual({ ok: true, mutants: [] });
    const single = { ...valid, static: false, coveredBy: [] };
    expect(check({ files: { [sample]: { mutants: [single] } }, testFiles: {} })).toEqual({ ok: true, mutants: [
      { path: sample, location: valid.location, mutatorName: "StringLiteral", status: "Killed", replacement: undefined, static: false, coveredBy: [] },
    ] });
  });

  it.each([
    { label: "a null inventory", testFiles: null },
    { label: "a primitive inventory", testFiles: "tests" },
    { label: "an empty string inventory", testFiles: "" },
    { label: "a boolean inventory", testFiles: false },
    { label: "an array inventory", testFiles: [] },
    { label: "a null test-file entry", testFiles: { "test/a.test.ts": null } },
    { label: "a missing tests field", testFiles: { "test/a.test.ts": {} } },
    { label: "a non-array tests field", testFiles: { "test/a.test.ts": { tests: {} } } },
    { label: "a non-string test ID", testFiles: { "test/a.test.ts": { tests: [{ id: 1, name: "test" }] } } },
    { label: "a non-string test name", testFiles: { "test/a.test.ts": { tests: [{ id: "1", name: null }] } } },
    { label: "a duplicate test ID across files", testFiles: {
      "test/a.test.ts": { tests: [{ id: "1", name: "first" }] }, "test/b.test.ts": { tests: [{ id: "1", name: "second" }] },
    } },
  ])("rejects $label even without any coverage references", ({ testFiles }) => {
    expect(check({ files: { [sample]: { mutants: [valid] } }, testFiles })).toEqual(invalid);
  });

  it.each([
    { label: "non-boolean static coverage", change: { static: "true" } },
    { label: "null static coverage", change: { static: null } },
    { label: "non-array dynamic coverage", change: { coveredBy: "1" } },
    { label: "null dynamic coverage", change: { coveredBy: null } },
    { label: "a non-string coverage ID", change: { coveredBy: [1] } },
    { label: "an unknown coverage ID", change: { coveredBy: ["unknown"] } },
  ])("rejects $label with all other fields valid", ({ change }) => {
    expect(check({
      files: { [sample]: { mutants: [{ ...valid, ...change }] } }, testFiles: { "test/a.test.ts": { tests: [{ id: "1", name: "known" }] } },
    })).toEqual(invalid);
  });

  it.each([
    { path: sample, location: position(2, 3) }, { path: sample, location: position(4, 6) },
    { path: sample, location: position(5, 8) }, { path: sample, location: position(6, 7) },
    { path: "gates/lib/outside.ts", location: position(3, 3) },
  ])("rejects $path at $location.start.line–$location.end.line outside a single selected range", ({ path, location }) => {
    expect(check({ files: { [path]: { mutants: [{ ...valid, location }] } } })).toEqual({
      ok: false, cause: `mutation compact shadow: mutant outside the effective selection at ${path}:${String(location.start.line)}`,
    });
  });

  it("keeps malformed mutant and incomplete-run errors distinct", () => {
    expect(check({ files: { [sample]: { mutants: [{ ...valid, status: 1 }] } } })).toEqual(malformed);
    expect(check({ files: { [sample]: { mutants: [{ ...valid, location: position(5, 3) }] } } })).toEqual(malformed);
    for (const exitCode of [2, null]) expect(check({ files: { [sample]: { mutants: [valid] } } }, exitCode)).toEqual(invalid);
  });

  it("preserves overlap-based findings through the ordinary report path", () => {
    const location = position(2, 3);
    const mutant = { ...valid, location, status: "Survived", replacement: '"outside"' };
    const files = { [sample]: { mutants: [mutant] } };
    expect(check({ files })).toEqual({ ok: false, cause: `mutation compact shadow: mutant outside the effective selection at ${sample}:2` });
    expect(classifyMutants({ report: JSON.stringify({ files }), exitCode: 1, output: "" }, scope)).toEqual({
      ok: true, mutants: 1, findings: [survivor(2, "StringLiteral", 'Survived: replaced by "outside"')],
      timeouts: [], compileErrors: [], zeroEntries: [second],
    });
  });
});

describe("historical dry-run recognizer boundaries", () => {
  const pid = 421;
  const begins = (runner: string, coverage: string) =>
    `Starting initial test run (${runner} test runner with "${coverage}" coverage analysis). This may take a while.`;
  const start = begins("vitest", "perTest");
  const success = (tests: number, net: string, overhead: string) =>
    `Initial test run succeeded. Ran ${String(tests)} tests in 1 s (net ${net} ms, overhead ${overhead} ms).`;
  const completion = success(1, "12.50", "0.125");
  const passed = { kind: "passed", baseline: { tests: 1, elapsedMs: 12.625 } };
  const failed = "One or more tests failed in the initial test run:";
  const unknown = { kind: "indeterminate" };
  const logger = (time: string, level: "INFO" | "ERROR", message: string, owner = String(pid)) =>
    `${time} (${owner}) ${level} DryRunExecutor ${message}`;
  const observed = (lines: readonly string[], owner = pid) =>
    mutationReport.initialTestRun({ stdout: lines.join("\n"), stderr: "", pid: owner, exitCode: 0 }, 1000);

  it.each([
    { field: "hour digits", valid: "09:35:11", invalid: "0x:35:11", peer: "23:35:12" },
    { field: "minute range", valid: "23:59:11", invalid: "23:69:11", peer: "23:59:12" },
    { field: "minute digits", valid: "23:59:11", invalid: "23:5x:11", peer: "23:59:12" },
    { field: "second digits", valid: "23:59:59", invalid: "23:59:5x", peer: "00:00:00" },
  ])("requires the logger's exact $field", ({ valid, invalid, peer }) => {
    const healthy = logger(peer, "INFO", completion);
    expect(observed([logger(valid, "INFO", start), healthy])).toEqual(passed);
    expect(observed([logger(invalid, "INFO", start), healthy])).toEqual(unknown);
  });

  it.each([
    { owner: 7, unrelated: "8", malformed: "07" },
    { owner: 421, unrelated: "1421", malformed: "4x1" },
])("attributes a logger pair only to canonical owner $owner", ({ owner, unrelated, malformed }) => {
    const completionForOwner = logger("09:12:12", "INFO", completion, String(owner));
    expect(observed([logger("09:12:11", "INFO", start, String(owner)), completionForOwner], owner)).toEqual(passed);
    expect(observed([logger("09:12:11", "INFO", start, unrelated), completionForOwner], owner)).toEqual(unknown);
    expect(observed([logger("09:12:11", "INFO", start, malformed), completionForOwner], owner)).toEqual(unknown);
  });

  it("recognizes the recorded logger messages and disregards an empty outcome", () => {
    const recorded = mutationReport.initialTestRun({ stdout: fixture("unread-pattern.output.txt"), stderr: "", pid: 1258, exitCode: 0 }, 1000);
    expect(recorded).toEqual({ kind: "passed", baseline: { tests: 1, elapsedMs: 396 } });
    expect(observed([logger("09:12:11", "INFO", start), logger("09:12:12", "INFO", "")])).toEqual(unknown);
  });

  it.each([
    { runner: "command", coverage: "off" },
    { runner: "jest", coverage: "all" },
    { runner: "vitest", coverage: "perTest" },
])("recognizes the exact $runner start with $coverage coverage", ({ runner, coverage }) => {
    const outcome = logger("09:12:12", "ERROR", failed);
    expect(observed([logger("09:12:11", "INFO", begins(runner, coverage)), outcome])).toEqual({ kind: "failed tests", loggedSeconds: 1 });
    expect(observed([logger("09:12:11", "INFO", begins(`${runner} worker`, coverage)), outcome])).toEqual(unknown);
  });

  it.each([
    { edge: "before", message: `Worker note: ${start}` },
    { edge: "after", message: `${start} Worker note.` },
])("rejects extra text $edge the exact start with an ordinary failed outcome", ({ message }) => {
    const outcome = logger("09:12:12", "ERROR", failed);
    expect(observed([logger("09:12:11", "INFO", start), outcome])).toEqual({ kind: "failed tests", loggedSeconds: 1 });
    expect(observed([logger("09:12:11", "INFO", message), outcome])).toEqual(unknown);
  });

  it.each([
    { format: "multidigit decimal durations", tests: 1, net: "12.50", overhead: "0.125", elapsedMs: 12.625 },
    { format: "signed exponents in both durations", tests: 2, net: "2.5e+1", overhead: "5e-1", elapsedMs: 25.5 },
    { format: "unsigned exponents and the largest safe test count", tests: Number.MAX_SAFE_INTEGER, net: "2e1", overhead: "5e0", elapsedMs: 25 },
])("decodes a successful initial run with $format", ({ tests, net, overhead, elapsedMs }) => {
    expect(observed([logger("09:12:11", "INFO", start), logger("09:12:12", "INFO", success(tests, net, overhead))]))
      .toEqual({ kind: "passed", baseline: { tests, elapsedMs } });
  });

  it.each([
    { cause: "an invalid net exponent sign", net: "2e!1", overhead: "1" },
    { cause: "nondigits in a net exponent", net: "2ex", overhead: "1" },
    { cause: "an invalid overhead exponent sign", net: "1", overhead: "2e!1" },
    { cause: "a nonnumeric overhead", net: "1", overhead: "NaN" },
    { cause: "a nonfinite sum of finite durations", net: "1e308", overhead: "1e308" },
])("leaves a success record indeterminate with $cause", ({ net, overhead }) => {
    expect(observed([logger("09:12:11", "INFO", start), logger("09:12:12", "INFO", success(1, net, overhead))])).toEqual(unknown);
  });
});

describe("dry-run logger and success boundaries", () => {
  const pid = 421;
  const logger = (time: string, message: string) => `${time} (${String(pid)}) INFO DryRunExecutor ${message}`;
  const start = logger("09:12:11", 'Starting initial test run (vitest test runner with "perTest" coverage analysis). This may take a while.');
  const success = (net: string, overhead: string) =>
    `Initial test run succeeded. Ran 1 tests in 1 s (net ${net} ms, overhead ${overhead} ms).`;
  const completion = success("12.50", "0.125");
  const passed = { kind: "passed", baseline: { tests: 1, elapsedMs: 12.625 } };
  const unknown = { kind: "indeterminate" };
  const observed = (message: string) => mutationReport.initialTestRun({
    stdout: `${start}\n${logger("09:12:12", message)}`, stderr: "", pid, exitCode: 0,
  }, 1000);

  it("requires the whole logger record when a line separator precedes a tail", () => {
    expect(observed(completion)).toEqual(passed);
    expect(observed(`${completion}\u2028Worker note.`)).toEqual(unknown);
  });

  it("rejects an ASCII prefix before the successful outcome message", () => {
    expect(observed(completion)).toEqual(passed);
    expect(observed(`Worker note: ${completion}`)).toEqual(unknown);
  });

  it("rejects an ASCII suffix after the successful outcome message", () => {
    expect(observed(completion)).toEqual(passed);
    expect(observed(`${completion} Worker note.`)).toEqual(unknown);
  });

  it("decodes a multidigit positive exponent in net duration", () => {
    const baseline = { kind: "passed", baseline: { tests: 1, elapsedMs: 23 } };
    expect(observed(success("2e+1", "3"))).toEqual(baseline);
    expect(observed(success("2e+01", "3"))).toEqual(baseline);
  });

  it("decodes a multidigit negative exponent in overhead duration", () => {
    const baseline = { kind: "passed", baseline: { tests: 1, elapsedMs: 2.5 } };
    expect(observed(success("2", "5e-1"))).toEqual(baseline);
    expect(observed(success("2", "5e-01"))).toEqual(baseline);
  });
});
