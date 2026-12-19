import { describe, expect, it, vi } from "vitest";
import { mutation } from "../bin/mutation.ts";
import type { MutationTools } from "../bin/mutation.ts";
import { base, capture, configuredStryker, context, elementsReportPath, fakeGit, fakeRepo, mutant, newFilesDiff, strykerReport } from "./mutation-fakes.ts";
import type { FakeStryker } from "./mutation-fakes.ts";

// The mutation gate's split by configuration (005 research.md R-12, T019): the selected changed files are split into
// element source (packages/elements/src/**), which runs under stryker.elements.config.json (its Vitest config holds
// only the in-process elements project), and every other file, which runs under stryker.config.json; each non-empty
// group runs once, with its own report deleted first, and the classified results are merged into one verdict. The
// Stryker double runs only its own configuration's tests, as the real configurations do (mutation-fakes.ts
// `configuredStryker`): under the wrong configuration a mutant is NoCoverage. So an element-only change that the split
// lost, or that ran under the default configuration, never passes, and never ends in "nothing to mutate".
const elementFile = "packages/elements/src/x.ts";
const gateFile = "gates/lib/x.ts";

function source(lines: number): string {
  return Array.from({ length: lines }, (_, i) => `export const v${String(i)} = ${String(i)};`).join("\n");
}

async function gate(tools: MutationTools, args: readonly string[] = []): Promise<{ readonly code: number; readonly out: readonly string[]; readonly err: readonly string[] }> {
  const { io, out, err } = capture();
  const code = await mutation(context(["--base", base, ...args]), tools, io);
  return { code, out, err };
}

function tools(changed: Readonly<Record<string, number>>, stryker: FakeStryker, extra: Readonly<Record<string, string>> = {}): MutationTools {
  const files = Object.fromEntries(Object.entries(changed).map(([path, lines]) => [path, source(lines)]));
  return { git: fakeGit(newFilesDiff(changed)), ...fakeRepo({ ...files, ...extra }, stryker) };
}

const killed = configuredStryker(() => "Killed");

/** The third changed file of the 007 cases: package source outside elements, so it runs under stryker.config.json. */
const tokenFile = "packages/tokens/src/x.ts";

/**
 * A Stryker that, under either configuration, gives each `mutate` entry a Timeout mutant at its first line and a
 * CompileError mutant at the line after it, and writes the report its configuration names (007 FR-001, FR-002).
 */
const undecidedStryker: FakeStryker = (mutate, files, config) => {
  const mutants: Record<string, object[]> = {};
  mutate.forEach((entry, index) => {
    const [, path = "", start = "0"] = /^(.*):(\d+)-(\d+)$/s.exec(entry) ?? [];
    (mutants[path] ??= []).push(mutant(`${String(index)}t`, Number(start), "Timeout"), mutant(`${String(index)}c`, Number(start) + 1, "CompileError"));
  });
  files.set(config === "stryker.elements.config.json" ? elementsReportPath : "reports/mutation/mutation.json", strykerReport(mutants));
  return { exitCode: 0, stdout: "", stderr: "" };
};

/** A Stryker that finds no mutant on any entry, under either configuration (007 FR-003). */
const zeroStryker: FakeStryker = (_mutate, files, config) => {
  files.set(config === "stryker.elements.config.json" ? elementsReportPath : "reports/mutation/mutation.json", strykerReport({}));
  return { exitCode: 0, stdout: "", stderr: "" };
};
const survives = configuredStryker(() => "Survived");

function shadowReceipt(lines: readonly string[]): unknown {
  const prefix = "mutation shadow receipt: ";
  const receipt = lines.find((line) => line.startsWith(prefix));
  const parsed: unknown = JSON.parse(receipt?.slice(prefix.length) ?? "null");
  return parsed;
}

describe("mutation gate: shadow receipt and controls", () => {
  it("records the hosted Stryker dry-run timing and elapsed invocation time", async () => {
    let now = 700.25;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => now);
    const actualTiming: FakeStryker = (selected, files, configuration) => {
      now += 72_500.75;
      return {
        ...killed(selected, files, configuration),
        pid: 1399286,
        stdout: "18:05:43 (1399286) INFO DryRunExecutor Starting initial test run (vitest test runner with \"perTest\" coverage analysis). This may take a while.\n" +
          "18:06:53 (1399286) INFO DryRunExecutor Initial test run succeeded. Ran 307 tests in 1 minute and 10 seconds (net 66580.60000002384 ms, overhead 3611.399999976158 ms).\n",
      };
    };
    try {
      const result = await gate(tools({ [elementFile]: 60 }, actualTiming), ["--shadow-grouped", "--files", `${elementFile}:1-60`]);
      expect(result.code).toBe(0);
      expect(shadowReceipt(result.err)).toMatchObject({
        configuration: "stryker.elements.config.json",
        ranges: [`${elementFile}:1-60`],
        baseline: { tests: 307, elapsedMs: 70_192 },
        totalMs: 72_500.75,
      });
      expect(result.err).toContain("mutation: initial test run (stryker.elements.config.json): passed; 307 tests; 70192 ms");
    } finally {
      clock.mockRestore();
    }
  });

  it.each([
    ["omits the startup record", "18:11:05 (1399286) INFO MutationTestExecutor Done in 5 minutes and 55 seconds.\n"],
    ["splits the startup record over two lines", "Initial test run succeeded. Ran 307 tests in 70 seconds\n(net 66580.6 ms, overhead 3611.4 ms).\n"],
  ])("records unavailable baseline timing when Stryker %s", async (_description, stdout) => {
    const withoutTiming: FakeStryker = (selected, files, configuration) => ({
      ...killed(selected, files, configuration),
      stdout,
    });
    const result = await gate(tools({ [elementFile]: 60 }, withoutTiming), ["--shadow-grouped", "--files", `${elementFile}:1-60`]);
    expect(result.code).toBe(0);
    expect(shadowReceipt(result.err)).toMatchObject({ baseline: null });
  });

  it("requires a bounded selection before running the shadow path", async () => {
    expect(await gate(tools({ [elementFile]: 60 }, killed), ["--shadow-grouped"])).toEqual({
      code: 2,
      out: [],
      err: ["mutation: could not run: --shadow-grouped needs an explicit --files selection or --plan"],
    });
  });

  it("identifies the opt-in plan and keeps the standard cut diagnostic", async () => {
    const fixture = tools({ [elementFile]: 60 }, killed);
    const shadow = await gate(fixture, ["--plan", "--shadow-grouped"]);
    const standard = await gate(fixture, ["--plan"]);
    expect(shadow.err).toEqual(["mutation shadow: plan: 1 shard, 0 cuts within files"]);
    expect(standard.err).toEqual([
      "mutation: plan: 2 shards, 1 cut within files (a mutant spanning a cut is mutated in no shard, see gates/README.md)",
    ]);
  });
});

describe("mutation gate: advisory related element tests", () => {
  const grouped = "--shadow-grouped";
  const related = "--shadow-related-elements";
  const selectors = `${elementFile}:1-2`;
  const files = ["--files", selectors];

  it("changes only test selection and preserves the exact element range and surviving mutant verdict", async () => {
    const fixture = tools({ [elementFile]: 4 }, survives);
    const runStryker = vi.fn(fixture.stryker);
    const control = await gate({ ...fixture, stryker: runStryker }, [grouped, ...files]);
    const advisory = await gate({ ...fixture, stryker: runStryker }, [grouped, related, ...files]);

    expect(control.code).toBe(1);
    expect(advisory.code).toBe(1);
    expect(advisory.out).toEqual(control.out);
    expect(runStryker.mock.calls).toEqual([
      [[selectors], "stryker.elements.config.json"],
      [[selectors], "stryker.elements.config.json", { related: true }],
    ]);
    expect(shadowReceipt(control.err)).toMatchObject({
      testSelection: "full",
      ranges: [selectors],
      mutants: [{ path: elementFile, status: "Survived" }],
    });
    expect(shadowReceipt(advisory.err)).toMatchObject({
      testSelection: "related",
      ranges: [selectors],
      mutants: [{ path: elementFile, status: "Survived" }],
    });
  });

  it.each([
    [[related, ...files], /needs --shadow-grouped and --files without --plan/],
    [[grouped, related], /needs --shadow-grouped and --files without --plan/],
    [[grouped, related, "--plan", ...files], /needs --shadow-grouped and --files without --plan/],
    [[grouped, related, "--files", gateFile], /needs element source only/],
    [[grouped, related, "--files", `${selectors},${gateFile}`], /needs element source only/],
  ] as const)("rejects out-of-scope advisory arguments %j before Stryker", async (args, diagnostic) => {
    const fixture = tools({ [elementFile]: 4, [gateFile]: 2 }, killed);
    const runStryker = vi.fn(fixture.stryker);
    const result = await gate({ ...fixture, stryker: runStryker }, args);
    expect(result.code).toBe(2);
    expect(result.err[0]).toMatch(diagnostic);
    expect(runStryker).not.toHaveBeenCalled();
  });

  it.each([",", "   "])("rejects an empty advisory selection %j before Stryker", async (selection) => {
    const fixture = tools({ [elementFile]: 4 }, killed);
    const runStryker = vi.fn(fixture.stryker);
    const result = await gate({ ...fixture, stryker: runStryker }, [grouped, related, "--files", selection]);
    expect(result.code).toBe(2);
    // The phase base rejects the whole flag before advisory mode exists.
    expect(result.err[0]).toMatch(/unknown argument --shadow-related-elements|--files to select at least one changed element source file/);
    expect(runStryker).not.toHaveBeenCalled();
  });

  it("keeps the full required invocation and does not emit a shadow receipt by default", async () => {
    const fixture = tools({ [elementFile]: 4 }, killed);
    const runStryker = vi.fn(fixture.stryker);
    const result = await gate({ ...fixture, stryker: runStryker }, files);
    expect(result.code).toBe(0);
    expect(result.err).toEqual([]);
    expect(runStryker.mock.calls).toEqual([[[selectors], "stryker.elements.config.json"]]);
  });
});

describe("mutation gate: a grouped element invocation", () => {
  it("reports a survivor in a paired bucket and excludes a mutant beyond the selected lines", async () => {
    const writesMutants: FakeStryker = (selected, files, configuration) => {
      const mutants = selected.includes(`${elementFile}:1-60`) && configuration === "stryker.elements.config.json"
        ? [mutant("first", 3, "Killed"), mutant("second", 44, "Survived"), mutant("outside", 61, "Survived")]
        : [];
      files.set(elementsReportPath, strykerReport({ [elementFile]: mutants }));
      return { exitCode: 1, stdout: "", stderr: "" };
    };
    const result = await gate(tools({ [elementFile]: 100 }, writesMutants), ["--shadow-grouped", "--files", `${elementFile}:1-60`]);
    expect(result.code, "the selected grouped range retains the survivor verdict").toBe(1);
    expect(result.out).toContain(`${elementFile}:44: mutation: ConditionalExpression: Survived: replaced by true`);
    expect(result.out).not.toContain(`${elementFile}:61: mutation: ConditionalExpression: Survived: replaced by true`);
  });

  it("reports a missing grouped report even when a previous report is present", async () => {
    const previous = strykerReport({ [elementFile]: [mutant("old", 3, "Killed")] });
    const noReport: FakeStryker = () => ({ exitCode: 1, stdout: "", stderr: "" });
    const result = await gate(tools({ [elementFile]: 60 }, noReport, { [elementsReportPath]: previous }), [
      "--shadow-grouped", "--files", `${elementFile}:1-60`,
    ]);
    expect(result.code).toBe(2);
    expect(result.err[0], "the grouped invocation must produce its own usable report").toContain("Stryker wrote no report");
  });
});

describe("the split of the mutation gate (005 research.md R-12)", () => {
  it("runs an element-only change under the elements configuration: its mutant is killed and the gate passes, not 'nothing to mutate' (pass-element-source)", async () => {
    expect(await gate(tools({ [elementFile]: 2 }, killed))).toEqual({
      code: 0,
      out: ["mutation: 1 mutant on the changed lines of 1 file, none survived; 0 timeouts, 0 compile errors, 0 zero-mutant entries; 0 equivalent records"],
      err: [],
    });
  });

  it("reports an element-source survivor as Survived at its line (fail-element-source-survivor)", async () => {
    expect(await gate(tools({ [elementFile]: 2 }, survives))).toEqual({
      code: 1,
      out: [`${elementFile}:1: mutation: ConditionalExpression: Survived: replaced by true`, "mutation: 1 finding in 1 changed file (1 mutant on changed lines; 0 timeouts, 0 compile errors, 0 zero-mutant entries)"],
      err: [],
    });
  });

  it("reports an element module that no elements test covers as NoCoverage (fail-element-source-no-coverage)", async () => {
    const uncovered = configuredStryker((path) => (path === elementFile ? "NoCoverage" : "Killed"));
    expect(await gate(tools({ [elementFile]: 2 }, uncovered))).toEqual({
      code: 1,
      out: [`${elementFile}:1: mutation: ConditionalExpression: NoCoverage: replaced by true`, "mutation: 1 finding in 1 changed file (1 mutant on changed lines; 0 timeouts, 0 compile errors, 0 zero-mutant entries)"],
      err: [],
    });
  });

  it("runs a mixed change as two runs, one per configuration, and merges their counts when both are killed", async () => {
    expect(await gate(tools({ [gateFile]: 3, [elementFile]: 2 }, killed))).toEqual({
      code: 0,
      out: ["mutation: 2 mutants on the changed lines of 2 files, none survived; 0 timeouts, 0 compile errors, 0 zero-mutant entries; 0 equivalent records"],
      err: [],
    });
  });

  it("merges the survivors of both runs, the default configuration's first (fail-mixed-survivors)", async () => {
    expect(await gate(tools({ [gateFile]: 3, [elementFile]: 2 }, survives))).toEqual({
      code: 1,
      out: [
        `${gateFile}:1: mutation: ConditionalExpression: Survived: replaced by true`,
        `${elementFile}:1: mutation: ConditionalExpression: Survived: replaced by true`,
        "mutation: 2 findings in 2 changed files (2 mutants on changed lines; 0 timeouts, 0 compile errors, 0 zero-mutant entries)",
      ],
      err: [],
    });
  });

  it("deletes the elements report before its run, so an earlier report never decides: a run that writes none cannot decide", async () => {
    const earlier = strykerReport({ [elementFile]: [mutant("0", 1, "Killed")] });
    const writesNothing: FakeStryker = (mutate, files, config) => (config === "stryker.elements.config.json" ? { exitCode: 1, stdout: "", stderr: "" } : killed(mutate, files, config));
    const ran = await gate(tools({ [elementFile]: 2 }, writesNothing, { [elementsReportPath]: earlier }));
    expect({ code: ran.code, out: ran.out, err: ran.err.map((line) => line.split(" (")[0]) }).toEqual({
      code: 2,
      out: [],
      err: ["mutation: could not run: Stryker wrote no report"],
    });
  });

  // 007 (contracts/mutation-output.md) on the split: the timeout, compile-error and zero-mutants lines of both runs are
  // reported and counted, in the changed files' order (gates/lib, then packages/elements, then packages/tokens), not
  // in the order of the runs, which puts the token file of the default run before the element file.
  it("reports the timeout and compile-error lines of both runs in the changed files' order, and counts them (007)", async () => {
    expect(await gate(tools({ [gateFile]: 2, [elementFile]: 2, [tokenFile]: 2 }, undecidedStryker))).toEqual({
      code: 0,
      out: [
        `${gateFile}:1: mutation: timeout: ConditionalExpression: replaced by true`,
        `${elementFile}:1: mutation: timeout: ConditionalExpression: replaced by true`,
        `${tokenFile}:1: mutation: timeout: ConditionalExpression: replaced by true`,
        `${gateFile}:2: mutation: compile-error: ConditionalExpression: replaced by true`,
        `${elementFile}:2: mutation: compile-error: ConditionalExpression: replaced by true`,
        `${tokenFile}:2: mutation: compile-error: ConditionalExpression: replaced by true`,
        "mutation: 6 mutants on the changed lines of 3 files, none survived; 3 timeouts, 3 compile errors, 0 zero-mutant entries; 0 equivalent records",
      ],
      err: [],
    });
  });

  it("reports the zero-mutant entries of both runs in the changed files' order, and counts them (007)", async () => {
    expect(await gate(tools({ [gateFile]: 2, [elementFile]: 2, [tokenFile]: 2 }, zeroStryker))).toEqual({
      code: 0,
      out: [
        `${gateFile}: mutation: zero-mutants: no mutant on the changed lines`,
        `${elementFile}: mutation: zero-mutants: no mutant on the changed lines`,
        `${tokenFile}: mutation: zero-mutants: no mutant on the changed lines`,
        "mutation: 0 mutants on the changed lines of 3 files, none survived; 0 timeouts, 0 compile errors, 3 zero-mutant entries; 0 equivalent records",
      ],
      err: [],
    });
  });

  it("names the zero-mutant entries of a --files run of both configurations as given, in the changed files' order (007)", async () => {
    const ran = await gate(tools({ [elementFile]: 4, [tokenFile]: 4 }, zeroStryker), ["--files", `${tokenFile}:2-3,${elementFile}`]);
    expect(ran).toEqual({
      code: 0,
      out: [
        `${elementFile}: mutation: zero-mutants: no mutant on the changed lines`,
        `${tokenFile}:2-3: mutation: zero-mutants: no mutant on the changed lines`,
        "mutation: 0 mutants on the changed lines of 2 files, none survived; 0 timeouts, 0 compile errors, 2 zero-mutant entries; 0 equivalent records",
      ],
      err: [],
    });
  });

  it("reports the findings of both runs with the timeout lines of both, the summary counting each (007)", async () => {
    const mixed: FakeStryker = (mutate, files, config) => {
      undecidedStryker(mutate, files, config);
      const path = config === "stryker.elements.config.json" ? elementsReportPath : "reports/mutation/mutation.json";
      const report = JSON.parse(files.get(path) ?? "{}") as { files: Record<string, { mutants: object[] }> };
      for (const [file, entry] of Object.entries(report.files)) entry.mutants.push(mutant("s", 1, file === tokenFile ? "Killed" : "Survived"));
      files.set(path, JSON.stringify(report));
      return { exitCode: 0, stdout: "", stderr: "" };
    };
    expect(await gate(tools({ [elementFile]: 2, [tokenFile]: 2 }, mixed))).toEqual({
      code: 1,
      out: [
        `${elementFile}:1: mutation: timeout: ConditionalExpression: replaced by true`,
        `${tokenFile}:1: mutation: timeout: ConditionalExpression: replaced by true`,
        `${elementFile}:2: mutation: compile-error: ConditionalExpression: replaced by true`,
        `${tokenFile}:2: mutation: compile-error: ConditionalExpression: replaced by true`,
        `${elementFile}:1: mutation: ConditionalExpression: Survived: replaced by true`,
        "mutation: 1 finding in 2 changed files (6 mutants on changed lines; 2 timeouts, 2 compile errors, 0 zero-mutant entries)",
      ],
      err: [],
    });
  });
});

describe("mutation gate: strict compact shadow receipt", () => {
  const compact = "--shadow-compact-elements";

  it("records requested planner entries and effective arguments separately in the selected order", async () => {
    const second = "packages/elements/src/y.ts";
    const extraHunk = newFilesDiff({ [elementFile]: 5, [second]: 1 }).replace(
      /@@ -0,0 \+1,5 @@\n([^\n]*\n[^\n]*\n)/, "@@ -0,0 +2,2 @@\n$1@@ -0,0 +12,3 @@\n",
    );
    const run = configuredStryker(() => "Killed");
    const result = await gate({ ...tools({ [elementFile]: 15, [second]: 1 }, run), git: fakeGit(extraHunk) }, [
      compact, "--files", `${elementFile},${second}`,
    ]);
    expect(result.code).toBe(0);
    expect(shadowReceipt(result.err)).toMatchObject({
      selectors: [elementFile, second], testSelection: "full",
      ranges: [`${elementFile}:2-3`, `${elementFile}:12-14`, `${second}:1-1`],
    });
  });

  it("records trimmed compact selectors without changing the effective report or verdict", async () => {
    const second = "packages/elements/src/y.ts";
    const selectors = [`${second}:5-10`, `${elementFile}:3-9`];
    const ranges = [`${elementFile}:3-7`, `${second}:5-8`];
    const fixture = tools({ [elementFile]: 7, [second]: 8 }, killed);
    const runStryker = vi.fn(fixture.stryker);
    const observed = { ...fixture, stryker: runStryker };
    const control = await gate(observed, [compact, "--files", selectors.join(",")]);
    const padded = await gate(observed, [compact, "--files", ` \t${selectors.join(" \t,\t ")}\t `]);

    expect(control.code).toBe(0);
    expect(padded.code).toBe(0);
    expect(control.out).toEqual([
      "mutation: 2 mutants on the changed lines of 2 files, none survived; 0 timeouts, 0 compile errors, 0 zero-mutant entries; 0 equivalent records",
    ]);
    expect(padded.out).toEqual(control.out);
    expect(runStryker.mock.calls).toEqual([
      [ranges, "stryker.elements.config.json"],
      [ranges, "stryker.elements.config.json"],
    ]);

    const receipt = {
      configuration: "stryker.elements.config.json", testSelection: "full", ranges, zeroEntries: [],
      mutants: ([[elementFile, 3], [second, 5]] as const).map(([path, line]) => ({
        path, status: "Killed", mutatorName: "ConditionalExpression", replacement: "true", static: false, coveredBy: [],
        location: { start: { line, column: 3 }, end: { line, column: 9 } },
      })),
    };
    expect(shadowReceipt(control.err)).toMatchObject({ ...receipt, selectors });
    const paddedReceipt = shadowReceipt(padded.err);
    expect(paddedReceipt).toMatchObject(receipt);
    expect(paddedReceipt).toMatchObject({ selectors });
  });

  it.each([[elementFile, 12], [gateFile, 1]])("rejects a raw mutant outside the effective selection in %s at line %i", async (path, line) => {
    const contaminated: FakeStryker = (_ranges, files) => {
      const inventory: Record<string, object[]> = { [elementFile]: [mutant("1", 1, "Killed")] };
      (inventory[path] ??= []).push(mutant("2", line, "Killed"));
      files.set(elementsReportPath, strykerReport(inventory));
      return { exitCode: 0, stdout: "", stderr: "" };
    };
    const result = await gate(tools({ [elementFile]: 7 }, contaminated), [compact, "--files", elementFile]);
    expect(result.code).toBe(2);
    expect(result.err).toContain(`mutation compact shadow: mutant outside the effective selection at ${path}:${String(line)}`);
  });
});

describe("mutation gate: initial test run diagnostics", () => {
  const pid = 166;
  const start = '18:00:00 (166) INFO DryRunExecutor Starting initial test run (vitest test runner with "perTest" coverage analysis). This may take a while.\n';
  const passed = "18:00:01 (166) INFO DryRunExecutor Initial test run succeeded. Ran 12 tests in 1 second (net 753.2 ms, overhead 246.8 ms).\n";
  const failed = "18:00:01 (166) ERROR DryRunExecutor One or more tests failed in the initial test run:\n\tbroken fixture\n";
  const deadline = "18:00:01 (166) ERROR DryRunExecutor Initial test run timed out!\n";
  const generic = "18:00:01 (166) ERROR Stryker There were failed tests in the initial test run.\n";

  it("reports each configuration's measured baseline without mixing process streams", async () => {
    const timing: FakeStryker = (ranges, files, configuration) => {
      const result = killed(ranges, files, configuration);
      const log = configuration === "stryker.config.json"
        ? passed : passed.replace("12 tests", "2 tests").replace("753.2 ms", "1.2 ms").replace("246.8 ms", "2.3 ms");
      const colorized = log.replace(/(^.*DryRunExecutor)/, "\x1b[32m$1\x1b[39m");
      return { ...result, pid, stdout: start + colorized };
    };
    const result = await gate(tools({ [gateFile]: 3, [elementFile]: 4 }, timing));
    expect(result.code).toBe(0);
    expect(result.err).toEqual([
      "mutation: initial test run (stryker.config.json): passed; 12 tests; 1000 ms",
      "mutation: initial test run (stryker.elements.config.json): passed; 2 tests; 3.5 ms",
    ]);
  });

  it("keeps the failed-test verdict and existing cause when the responsible process reports a failed baseline", async () => {
    const dropped: FakeStryker = () => ({ exitCode: 1, pid, stdout: start + failed + generic, stderr: "" });
    const result = await gate(tools({ [gateFile]: 3 }, dropped));
    expect(result.code).toBe(2);
    expect(result.out).toEqual([]);
    expect(result.err).toEqual([
      "mutation: initial test run (stryker.config.json): failed tests; failing tests: broken fixture",
      "mutation: could not run: Stryker wrote no report (There were failed tests in the initial test run.); run pnpm test and check stryker.config.json",
    ]);
  });

  it.each([
    ["a timeout marker from another PID", deadline.replace("(166)", "(167)")],
    ["a timeout marker with a malformed clock", deadline.replace("18:00:01", "18:77:01")],
    ["a failed-test marker from another PID", failed.replace("(166)", "(167)")],
    ["a generic failed-test summary", generic],
    ["a generic initial-run error summary", "18:00:01 (166) ERROR Stryker Something went wrong in the initial test run\n"],
    ["a forwarded terminal marker", "18:00:01 (166) INFO Worker output:\n\t" + deadline],
  ])("uses the actual exit when the missing report only has %s", async (_label, stdout) => {
    const stopped: FakeStryker = () => ({ exitCode: 1, pid, stdout, stderr: "" });
    const result = await gate(tools({ [gateFile]: 3 }, stopped));
    expect(result.code).toBe(2);
    expect(result.out).toEqual([]);
    expect(result.err).toEqual([
      "mutation: could not run: Stryker wrote no report (Stryker exited 1); run pnpm test and check stryker.config.json",
    ]);
  });

  it("keeps the ordinary tool error when an unrelated timeout marker comes later", async () => {
    const stopped: FakeStryker = () => ({
      exitCode: 1,
      pid,
      stdout: '18:00:00 (166) ERROR Stryker Cannot find TestRunner plugin "nonexistent".\n',
      stderr: deadline.replace("(166)", "(167)"),
    });
    const result = await gate(tools({ [gateFile]: 3 }, stopped));
    expect(result.code).toBe(2);
    expect(result.out).toEqual([]);
    expect(result.err).toEqual([
      'mutation: could not run: Stryker wrote no report (Cannot find TestRunner plugin "nonexistent".); ' +
        "run pnpm test and check stryker.config.json",
    ]);
  });

  it("uses the attributed failed-test cause when an unrelated timeout marker comes later", async () => {
    const stopped: FakeStryker = () => ({
      exitCode: 1,
      pid,
      stdout: start + failed + generic,
      stderr: deadline.replace("(166)", "(167)"),
    });
    const result = await gate(tools({ [gateFile]: 3 }, stopped));
    expect(result.code).toBe(2);
    expect(result.out).toEqual([]);
    expect(result.err).toEqual([
      "mutation: initial test run (stryker.config.json): failed tests; failing tests: broken fixture",
      "mutation: could not run: Stryker wrote no report (There were failed tests in the initial test run.); run pnpm test and check stryker.config.json",
    ]);
  });

  it("names the effective deadline and a bounded elapsed time without reporting failed tests", async () => {
    let now = 150;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => now);
    const stopped: FakeStryker = () => {
      now += 1240;
      return { exitCode: 1, pid, stdout: start + deadline + generic, stderr: "" };
    };
    try {
      const result = await gate(tools({ [elementFile]: 3 }, stopped, {
        "stryker.elements.config.json": '{"dryRunTimeoutMinutes":0.01}',
      }));
      expect(result.code).toBe(2);
      expect(result.out).toEqual([]);
      expect(result.err).toEqual([
        "mutation: initial test run (stryker.elements.config.json): deadline reached; configured limit 600 ms; 1 s between logger records",
        "mutation: could not run: Stryker wrote no report (initial test run reached its deadline); run pnpm test and check stryker.config.json",
      ]);
    } finally {
      clock.mockRestore();
    }
  });

  it.each([
    ["a marker from another PID", deadline.replace("(166)", "(167)"), ""],
    ["forwarded text containing the exact marker", "18:00:01 (166) INFO Worker output:\n\t" + deadline, ""],
    ["an exact marker in the other stream", "", deadline],
    ["two contradictory terminal records", failed + deadline, ""],
    ["a malformed count", passed.replace("12 tests", "-1 tests"), ""],
    ["a malformed elapsed time", passed.replace("753.2 ms", "Infinity ms"), ""],
    ["an invalid logger timestamp", deadline.replace("18:00:01", "18:77:01"), ""],
  ])("keeps the cause indeterminate when the initial run has %s", async (_label, stdout, stderr) => {
    const unsure: FakeStryker = () => ({ exitCode: 1, pid, stdout: start + stdout + generic, stderr });
    const result = await gate(tools({ [gateFile]: 3 }, unsure));
    expect(result.code).toBe(2);
    expect(result.out).toEqual([]);
    expect(result.err).toEqual([
      "mutation: initial test run (stryker.config.json): cause indeterminate",
      "mutation: could not run: Stryker wrote no report (initial test run cause indeterminate); run pnpm test and check stryker.config.json",
    ]);
  });
});

describe("mutation gate: compact admission and standard routing", () => {
  const compact = "--shadow-compact-elements";
  const grouped = "--shadow-grouped";
  const related = "--shadow-related-elements";
  const elementSelector = `${elementFile}:2-3`;
  const files = ["--files", elementSelector];
  const compactMode = "--shadow-compact-elements needs either --plan or --files and no other shadow mode";
  const relatedMode = "--shadow-related-elements needs --shadow-grouped and --files without --plan";
  const compactSelection = "--shadow-compact-elements needs a nonempty element-only selection";

  it.each([
    { label: "no plan or files", flags: [], diagnostic: compactMode },
    { label: "both plan and files", flags: ["--plan", ...files], diagnostic: compactMode },
    { label: "grouped plan", flags: [grouped, "--plan"], diagnostic: compactMode },
    { label: "grouped files", flags: [grouped, ...files], diagnostic: compactMode },
    { label: "grouped and related files", flags: [grouped, related, ...files], diagnostic: compactMode },
    { label: "related files without grouped", flags: [related, ...files], diagnostic: relatedMode },
    { label: "related plan with grouped", flags: [grouped, related, "--plan"], diagnostic: relatedMode },
  ])("rejects compact with $label before selecting files or running Stryker", async ({ flags, diagnostic }) => {
    const fixture = tools({ [elementFile]: 4 }, killed);
    const git = vi.fn(fixture.git);
    const stryker = vi.fn(fixture.stryker);
    expect(await gate({ ...fixture, git, stryker }, [compact, ...flags])).toEqual({
      code: 2, out: [], err: [`mutation: could not run: ${diagnostic}`],
    });
    expect(git).not.toHaveBeenCalled();
    expect(stryker).not.toHaveBeenCalled();
  });

  it.each([
    { label: "empty selection", selection: " , ", diagnostic: compactSelection },
    { label: "ordinary source", selection: `${tokenFile}:1-1`, diagnostic: compactSelection },
    { label: "element followed by ordinary source", selection: `${elementSelector},${tokenFile}:1-1`, diagnostic: compactSelection },
  ])("refuses compact $label after selection and before Stryker", async ({ selection, diagnostic }) => {
    const fixture = tools({ [elementFile]: 4, [tokenFile]: 2 }, killed);
    const git = vi.fn(fixture.git);
    const stryker = vi.fn(fixture.stryker);
    expect(await gate({ ...fixture, git, stryker }, [compact, "--files", selection])).toEqual({
      code: 2, out: [], err: [`mutation: could not run: ${diagnostic}`],
    });
    expect(git).toHaveBeenCalledTimes(2);
    expect(stryker).not.toHaveBeenCalled();
  });

  it("keeps the standard whole-diff and other advisory routes available beside compact selection", async () => {
    const fixture = tools({ [elementFile]: 4, [tokenFile]: 2 }, killed);
    const stryker = vi.fn(fixture.stryker);
    const observed = { ...fixture, stryker };
    const standard = await gate(observed);
    const standardFile = await gate(observed, files);
    const groupedFile = await gate(observed, [grouped, ...files]);
    const relatedFile = await gate(observed, [grouped, related, ...files]);
    const compactFile = await gate(observed, [compact, ...files]);

    expect(standard.code).toBe(0);
    expect(standard.err).toEqual([]);
    expect(standardFile.code).toBe(0);
    expect(standardFile.err).toEqual([]);
    expect(groupedFile.code).toBe(0);
    expect(relatedFile.code).toBe(0);
    expect(compactFile.code).toBe(0);
    expect([groupedFile.out, relatedFile.out, compactFile.out]).toEqual([
      standardFile.out, standardFile.out, standardFile.out,
    ]);
    expect(shadowReceipt(groupedFile.err)).toMatchObject({ testSelection: "full", ranges: [elementSelector] });
    expect(shadowReceipt(relatedFile.err)).toMatchObject({ testSelection: "related", ranges: [elementSelector] });
    expect(shadowReceipt(compactFile.err)).toMatchObject({
      testSelection: "full", selectors: [elementSelector], ranges: [elementSelector],
    });
    expect(stryker.mock.calls).toEqual([
      [[`${tokenFile}:1-2`], "stryker.config.json"],
      [[`${elementFile}:1-4`], "stryker.elements.config.json"],
      [[elementSelector], "stryker.elements.config.json"],
      [[elementSelector], "stryker.elements.config.json"],
      [[elementSelector], "stryker.elements.config.json", { related: true }],
      [[elementSelector], "stryker.elements.config.json"],
    ]);
  });
});
