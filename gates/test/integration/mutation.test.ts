import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { afterEach, describe, expect, it } from "vitest";
import { baseEnv, cleanUp, repo, runGate, tempDir } from "./workspace.ts";
import type { Ran } from "./workspace.ts";

// `gates/bin/mutation.ts --root <tmp> --base <first commit>` on a temporary git repository built from
// gates/test/fixtures/mutation-repo/ (a first commit with base/ and the repository's stryker.config.json and
// vitest.mutation.config.ts, with the configuration they load, a second commit with head/; node_modules linked), run
// from a different working directory (research.md R-08). The change adds `triple` to gates/lib/sample.ts, which only
// a test under the fixture's gates/test/integration/ runs, and `decrement` to gates/lib/other.ts, which an in-process
// test checks. The fixture gates/test/fixtures/mutation-uncovered/ changes only packages/tokens/src/y.ts, a new
// file no test imports, beside an unchanged, tested x.ts (FR-011: a mutant on a line no test runs survives). The fixture
// gates/test/fixtures/mutation-split/ adds lines 5 to 12 to gates/lib/split.ts: `untested` (lines 6 to 8), which no
// test runs, and `tested` (lines 10 to 12), which an in-process test checks (phase 3 round 9, O9-01: an entry
// `path:start-end` limits the run to the changed lines inside it). The fixture gates/test/fixtures/mutation-unread/ is
// mutation-uncovered's base with a head that adds packages/tokens/src/.next/y.ts, which Stryker 10.1.1 never reads
// (phase 3 round 12, O12-01: the gate exits 2 naming the entry, not 0 with "0 mutants"). Each test first asserts that both configuration files exist: the green commit creates them, so at the
// red commit the test fails on that assertion.
const timeout = 300_000;
const configs = ["stryker.config.json", "vitest.mutation.config.ts", "vitest.config.ts", "tsconfig.json", "tsconfig.base.json"];
const passedBaseline = /^mutation: initial test run \(stryker\.config\.json\): passed; \d+ tests?; [\d.]+ ms$/;
const identity = ["-c", "user.name=Fixture Author", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false"];

function git(dir: string, args: readonly string[]): string {
  return execFileSync("git", [...identity, ...args], { cwd: dir, env: baseEnv(), encoding: "utf8" }).trim();
}

function mutationRepo(name = "mutation-repo"): { readonly root: string; readonly base: string } {
  const root = tempDir("mutation-repo");
  const fixture = join(repo, "gates/test/fixtures", name);
  cpSync(join(fixture, "base"), root, { recursive: true });
  for (const file of configs) cpSync(join(repo, file), join(root, file));
  writeFileSync(join(root, ".gitignore"), "node_modules\nreports/\n.stryker-tmp/\n");
  git(root, ["init", "-q", "-b", "main"]);
  git(root, ["add", "-A"]);
  git(root, ["commit", "-q", "-m", "base"]);
  const base = git(root, ["rev-parse", "HEAD"]);
  cpSync(join(fixture, "head"), root, { recursive: true });
  git(root, ["add", "-A"]);
  git(root, ["commit", "-q", "-m", "head"]);
  symlinkSync(join(repo, "node_modules"), join(root, "node_modules"), "dir");
  return { root, base };
}

function configsExist(): boolean[] {
  return ["stryker.config.json", "vitest.mutation.config.ts"].map((file) => existsSync(join(repo, file)));
}

afterEach(cleanUp);

describe("mutation gate (gates/bin/mutation.ts)", () => {
  it(
    "reports a mutant on a changed line that only a gates-integration test covers as a NoCoverage finding (exit 1)",
    async () => {
      expect(configsExist()).toEqual([true, true]);
      const { root, base } = mutationRepo();
      const ran = await runGate("gates/bin/mutation.ts", ["--root", root, "--base", base], {
        cwd: tempDir("cwd"),
        env: baseEnv(),
      });
      expect(ran.code).toBe(1);
      expect(ran.stderr.join("\n")).toMatch(passedBaseline);
      // 007: the type checker rejects the BlockStatement mutant of each changed function, so each is a compile-error
      // report line, printed before the findings and not one of them.
      const reports = [
        "gates/lib/other.ts:6: mutation: compile-error: BlockStatement: replaced by {}",
        "gates/lib/sample.ts:6: mutation: compile-error: BlockStatement: replaced by {}",
      ];
      expect(ran.stdout.slice(0, reports.length)).toEqual(reports);
      const findings = ran.stdout.slice(reports.length, -1);
      expect(findings).toContain("gates/lib/sample.ts:7: mutation: ArithmeticOperator: NoCoverage: replaced by value / 3");
      expect(findings.filter((line) => !/^gates\/lib\/sample\.ts:[5-8]: mutation: \w+: NoCoverage: /.test(line))).toEqual([]);
      expect(ran.stdout.at(-1)).toMatch(/^mutation: \d+ findings? in 2 changed files \(\d+ mutants on changed lines; 0 timeouts, 2 compile errors, 0 zero-mutant entries\)$/);
    },
    timeout,
  );

  it(
    "reports a change only to source no test imports as a located NoCoverage finding (exit 1), not as could not run (review round 1, R1-10)",
    async () => {
      expect(configsExist()).toEqual([true, true]);
      const { root, base } = mutationRepo("mutation-uncovered");
      const ran = await runGate("gates/bin/mutation.ts", ["--root", root, "--base", base], {
        cwd: tempDir("cwd"),
        env: baseEnv(),
      });
      expect({ code: ran.code, stdout: ran.stdout }).toEqual({
        code: 1,
        stdout: [
          'packages/tokens/src/y.ts:2: mutation: StringLiteral: NoCoverage: replaced by ""',
          "mutation: 1 finding in 1 changed file (1 mutant on changed lines; 0 timeouts, 0 compile errors, 0 zero-mutant entries)",
        ],
      });
      expect(ran.stderr.join("\n")).toMatch(passedBaseline);
    },
    timeout,
  );

  it(
    "exits 2 naming a changed file under a .next folder, which Stryker does not read (phase 3 round 12, O12-01)",
    async () => {
      expect(configsExist()).toEqual([true, true]);
      const { root, base } = mutationRepo("mutation-unread");
      const ran = await runGate("gates/bin/mutation.ts", ["--root", root, "--base", base], {
        cwd: tempDir("cwd"),
        env: baseEnv(),
      });
      expect({ code: ran.code, stdout: ran.stdout }).toEqual({ code: 2, stdout: [] });
      expect(ran.stderr).toHaveLength(2);
      expect(ran.stderr[0]).toMatch(passedBaseline);
      expect(ran.stderr[1]).toBe("mutation: could not run: Stryker did not read these mutate entries (it skips every file under a folder " +
        "named node_modules, .git, .next, .nuxt, .svelte-kit or .stryker-tmp, in any case): " +
        "packages/tokens/src/.next/y.ts:1-2; move the files out of such a folder");
    },
    timeout,
  );

  it(
    "--files mutates only the listed file",
    async () => {
      expect(configsExist()).toEqual([true, true]);
      const { root, base } = mutationRepo();
      const ran = await runGate("gates/bin/mutation.ts", ["--root", root, "--base", base, "--files", "gates/lib/other.ts"], {
        cwd: tempDir("cwd"),
        env: baseEnv(),
      });
      expect({ code: ran.code, lines: ran.stdout.length }).toEqual({ code: 0, lines: 2 });
      expect(ran.stderr.join("\n")).toMatch(passedBaseline);
      // 007: the type checker rejects the BlockStatement mutant of the changed function, a compile-error report line.
      expect(ran.stdout[0]).toBe("gates/lib/other.ts:6: mutation: compile-error: BlockStatement: replaced by {}");
      expect(ran.stdout[1]).toMatch(
        /^mutation: \d+ mutants? on the changed lines of 1 file, none survived; 0 timeouts, 1 compile error, 0 zero-mutant entries; 0 equivalent records$/,
      );
    },
    timeout,
  );

  it(
    "--files with an entry path:start-end mutates only the changed lines inside it (phase 3 round 9, O9-01)",
    async () => {
      expect(configsExist()).toEqual([true, true]);
      const { root, base } = mutationRepo("mutation-split");
      const ran = await runGate("gates/bin/mutation.ts", ["--root", root, "--base", base, "--files", "gates/lib/split.ts:10-12"], {
        cwd: tempDir("cwd"),
        env: baseEnv(),
      });
      expect({ code: ran.code, lines: ran.stdout.length }).toEqual({ code: 0, lines: 2 });
      expect(ran.stderr.join("\n")).toMatch(passedBaseline);
      // 007: the type checker rejects the BlockStatement mutant of `tested`, a compile-error report line.
      expect(ran.stdout[0]).toBe("gates/lib/split.ts:10: mutation: compile-error: BlockStatement: replaced by {}");
      expect(ran.stdout[1]).toMatch(
        /^mutation: [2-9] mutants on the changed lines of 1 file, none survived; 0 timeouts, 1 compile error, 0 zero-mutant entries; 0 equivalent records$/,
      );
      const report = JSON.parse(readFileSync(join(root, "reports/mutation/mutation.json"), "utf8")) as {
        files: Record<string, { mutants: { location: { start: { line: number }; end: { line: number } } }[] }>;
      };
      const lines = (report.files["gates/lib/split.ts"]?.mutants ?? []).map((mutant) => [mutant.location.start.line, mutant.location.end.line]);
      expect(lines.length).toBeGreaterThan(1);
      expect(lines.filter(([start = 0, end = 0]) => start < 10 || end > 12)).toEqual([]);
    },
    timeout,
  );

  it(
    "deletes an earlier run's report: a Stryker run that writes none exits 2 (review round 1, R1-01)",
    async () => {
      expect(configsExist()).toEqual([true, true]);
      const { root, base } = mutationRepo();
      const reportDir = join(root, "reports", "mutation");
      mkdirSync(reportDir, { recursive: true });
      writeFileSync(join(reportDir, "mutation.json"), JSON.stringify({ schemaVersion: "1.0", files: {} }));
      const config = JSON.parse(readFileSync(join(root, "stryker.config.json"), "utf8")) as Record<string, unknown>;
      writeFileSync(join(root, "stryker.config.json"), JSON.stringify({ ...config, testRunner: "nonexistent" }));
      const ran = await runGate("gates/bin/mutation.ts", ["--root", root, "--base", base, "--files", "gates/lib/other.ts"], {
        cwd: tempDir("cwd"),
        env: baseEnv(),
      });
      expect({ code: ran.code, stdout: ran.stdout, stderr: ran.stderr.length }).toEqual({ code: 2, stdout: [], stderr: 1 });
      expect(ran.stderr[0]).toMatch(/^mutation: could not run: Stryker wrote no report \(.*"nonexistent".*\); /);
    },
    timeout,
  );

  it(
    "exits 2 when --base does not resolve",
    async () => {
      expect(configsExist()).toEqual([true, true]);
      const { root } = mutationRepo();
      const missing = "0123456789abcdef0123456789abcdef01234567";
      const ran = await runGate("gates/bin/mutation.ts", ["--root", root, "--base", missing], {
        cwd: tempDir("cwd"),
        env: baseEnv(),
      });
      expect({ code: ran.code, stdout: ran.stdout, stderr: ran.stderr }).toEqual({
        code: 2,
        stdout: [],
        stderr: [
          `mutation: could not run: --base ${missing} does not resolve to a commit; pass an existing commit ` +
            "(in CI, check out with fetch-depth: 0)",
        ],
      });
    },
    timeout,
  );
});

const raceSource = "gates/lib/report-race.ts";
const reportBarrierMs = 60_000;

// The test reporter waits in the pinned runner's wrap-up. The stock JSON reporter still writes the real report.
// Compare the actual writer's bytes before announcing readiness, using its configured destination even after it
// becomes private to the invocation. The driver only releases reporters. It never edits a report or status.
const reportBarrierReporter = `
import { readFile, rename, writeFile, access } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

async function until(observe) {
  const signal = AbortSignal.timeout(${String(reportBarrierMs)});
  while (!(await observe())) await wait(25, undefined, { signal });
}

class ReportBarrier {
  static inject = ["options"];
  constructor(options) { this.reportPath = options.jsonReporter.fileName; }
  onMutationTestReportReady(report) { this.report = JSON.stringify(report); }
  async wrapUp() {
    const { OCELLE_REPORT_BARRIER: barrier } = process.env;
    const report = this.report;
    if (report === undefined) throw new Error("No completed mutation report reached the fixture reporter");
    await until(async () => (await readFile(this.reportPath, "utf8").catch(() => undefined)) === report);
    const pending = join(barrier, "ready.tmp");
    await writeFile(pending, report);
    await rename(pending, join(barrier, "ready.json"));
    await until(() => access(join(barrier, "release")).then(() => true, () => false));
  }
}

export const strykerPlugins = [{ kind: "Reporter", name: "fixture-report-barrier", injectableClass: ReportBarrier }];
`;

function reportRaceRepo(): { readonly root: string; readonly base: string } {
  const { root, base } = mutationRepo();
  writeFileSync(join(root, raceSource), [
    'export const firstLabel = "first";',
    'export const secondLabel = "second";',
    'export function double(value: number): number { return value * 2; }',
    "",
  ].join("\n"));
  writeFileSync(join(root, "gates/test/report-race.test.ts"), `
import { expect, it } from "vitest";
import { double, firstLabel, secondLabel } from "../lib/report-race.ts";

it("checks the ordinary fixture while leaving one of two labels alive", () => {
  expect(double(3)).toBe(6);
  if (process.env.OCELLE_REPORT_SIDE === "first") expect(secondLabel).toBe("second");
  else expect(firstLabel).toBe("first");
});
`);
  writeFileSync(join(root, "report-barrier.mjs"), reportBarrierReporter);
  const configPath = join(root, "stryker.config.json");
  const config = JSON.parse(readFileSync(configPath, "utf8")) as {
    readonly plugins: readonly string[];
    readonly reporters: readonly string[];
  };
  writeFileSync(configPath, JSON.stringify({
    ...config,
    concurrency: 1,
    dryRunTimeoutMinutes: 0.5,
    reporters: [...config.reporters, "fixture-report-barrier"],
    plugins: [...config.plugins, "./report-barrier.mjs"],
  }));
  git(root, ["add", "-A"]);
  git(root, ["commit", "-q", "-m", "report writer fixture"]);
  return { root, base };
}

interface RaceReport {
  readonly files: Readonly<Record<string, { readonly mutants: readonly {
    readonly status: string;
    readonly mutatorName: string;
    readonly replacement?: string;
    readonly location: { readonly start: { readonly line: number } };
  }[] } | undefined>>;
}

async function waitForReport(barrier: string, ran: Promise<Ran>): Promise<RaceReport> {
  const cancel = new AbortController();
  const signal = AbortSignal.any([AbortSignal.timeout(reportBarrierMs), cancel.signal]);
  const ready = join(barrier, "ready.json");
  const readReady = async (): Promise<RaceReport> => {
    while (!existsSync(ready)) await wait(25, undefined, { signal });
    return JSON.parse(readFileSync(ready, "utf8")) as RaceReport;
  };
  const finished = ran.then(({ code, stdout, stderr }) => {
    throw new Error(`Mutation exited before its report barrier (${String(code)})\n${[...stdout, ...stderr].join("\n")}`);
  });
  try {
    return await Promise.race([readReady(), finished]);
  } finally {
    cancel.abort();
  }
}

function raceReportSummary(report: RaceReport): { labels: unknown[]; checkerRejectedBody: boolean } {
  const mutants = report.files[raceSource]?.mutants ?? [];
  const labels = mutants.filter(({ mutatorName }) => mutatorName === "StringLiteral").map(({ status, replacement, location }) => ({
    status, replacement, line: location.start.line,
  })).sort((left, right) => left.line - right.line);
  const checkerRejectedBody = mutants.some(({ status, mutatorName }) => status === "CompileError" && mutatorName === "BlockStatement");
  return { labels, checkerRejectedBody };
}

it("owns both complete original reports when identical selections finish in reverse launch order", async () => {
  const { root, base } = reportRaceRepo();
  const firstBarrier = tempDir("report-first");
  const secondBarrier = tempDir("report-second");
  const completed: string[] = [];
  const start = (side: string, barrier: string): Promise<Ran> =>
    runGate("gates/bin/mutation.ts", ["--root", root, "--base", base, "--files", raceSource], {
      cwd: tempDir("report-race-cwd"),
      env: { ...baseEnv(), OCELLE_REPORT_SIDE: side, OCELLE_REPORT_BARRIER: barrier },
    }).then((result) => {
      completed.push(side);
      return result;
    });
  const first = start("first", firstBarrier);
  let second: Promise<Ran> | undefined;
  try {
    expect(raceReportSummary(await waitForReport(firstBarrier, first))).toEqual({
      labels: [{ status: "Survived", replacement: '""', line: 1 }, { status: "Killed", replacement: '""', line: 2 }],
      checkerRejectedBody: true,
    });
    second = start("second", secondBarrier);
    expect(raceReportSummary(await waitForReport(secondBarrier, second))).toEqual({
      labels: [{ status: "Killed", replacement: '""', line: 1 }, { status: "Survived", replacement: '""', line: 2 }],
      checkerRejectedBody: true,
    });
    expect(completed).toEqual([]);

    writeFileSync(join(secondBarrier, "release"), "");
    const secondResult = await second;
    expect(completed).toEqual(["second"]);
    writeFileSync(join(firstBarrier, "release"), "");
    const firstResult = await first;
    expect(completed).toEqual(["second", "first"]);

    expect([firstResult.code, secondResult.code]).toEqual([1, 1]);
    expect([firstResult.stderr, secondResult.stderr]).toEqual([
      [expect.stringMatching(passedBaseline)],
      [expect.stringMatching(passedBaseline)],
    ]);
    const blockers = [firstResult, secondResult].map(({ stdout }) => stdout.filter((line) => line.includes(": Survived: ")));
    expect(blockers).toEqual([
      [`${raceSource}:1: mutation: StringLiteral: Survived: replaced by ""`],
      [`${raceSource}:2: mutation: StringLiteral: Survived: replaced by ""`],
    ]);
  } finally {
    writeFileSync(join(firstBarrier, "release"), "");
    writeFileSync(join(secondBarrier, "release"), "");
    await Promise.allSettled([first, second]);
  }
}, timeout);

it("keeps same-span original replacements and ordinary and static activation distinct in the native report", async () => {
  const { root, base } = mutationRepo();
  const source = "gates/lib/recheck-activation.ts";
  writeFileSync(join(root, source), [
    'export const bootLabel = "loaded";',
    "export function label(value: number): string {",
    '  if (value > 0) return "positive";',
    '  return "other";',
    "}",
    "",
  ].join("\n"));
  writeFileSync(join(root, "gates/test/recheck-activation.test.ts"), [
    'import { expect, it } from "vitest";',
    'import { bootLabel, label } from "../lib/recheck-activation.ts";',
    'it("retains the startup value", () => expect(bootLabel).toBe("loaded"));',
    'it("labels a positive number", () => expect(label(1)).toBe("positive"));',
  ].join("\n"));
  const configPath = join(root, "stryker.config.json");
  const config = JSON.parse(readFileSync(configPath, "utf8")) as object;
  writeFileSync(configPath, JSON.stringify({ ...config, concurrency: 1 }));
  git(root, ["add", "-A"]);
  git(root, ["commit", "-q", "-m", "original activation fixture"]);

  const result = await runGate("gates/bin/mutation.ts", ["--root", root, "--base", base, "--files", source], { cwd: root, env: baseEnv() });
  expect(result.code).toBe(1);
  expect(result.stderr).toEqual([expect.stringMatching(passedBaseline)]);
  expect(result.stdout).toContain(`${source}:3: mutation: ConditionalExpression: Survived: replaced by true`);

  const raw = JSON.parse(readFileSync(join(root, "reports/mutation/mutation.json"), "utf8")) as {
    readonly files: Readonly<Record<string, { readonly mutants: readonly {
      readonly mutatorName: string;
      readonly replacement: string;
      readonly status: string;
      readonly static: boolean;
      readonly location: { readonly start: { readonly line: number; readonly column: number }; readonly end: { readonly line: number; readonly column: number } };
    }[] } | undefined>>;
  };
  const mutants = raw.files[source]?.mutants ?? [];
  const siblings = mutants.filter(({ mutatorName }) => mutatorName === "ConditionalExpression")
    .sort((left, right) => left.replacement.localeCompare(right.replacement));
  expect(siblings).toMatchObject([
    { replacement: "false", status: "Killed", static: false, location: { start: { line: 3 }, end: { line: 3 } } },
    { replacement: "true", status: "Survived", static: false, location: { start: { line: 3 }, end: { line: 3 } } },
  ]);
  expect(siblings[0]?.location).toEqual(siblings[1]?.location);
  expect(mutants).toContainEqual(expect.objectContaining({
    mutatorName: "StringLiteral", replacement: '""', status: "Killed", static: true,
    location: expect.objectContaining({ start: expect.objectContaining({ line: 1 }) }),
  }));
}, timeout);

describe("full mutation compaction with a bounded real Stryker fixture", () => {
  it("preserves the real seeded survivor and blocking exit across the two standard selectors and their pair", async () => {
    const root = tempDir("compact-mutation");
    mkdirSync(join(root, "packages/elements/src"), { recursive: true });
    writeFileSync(join(root, ".gitignore"), "node_modules\nreports/\n.stryker-tmp/\n");
    writeFileSync(join(root, "stryker.elements.config.json"), JSON.stringify({
      testRunner: "vitest", vitest: { configFile: "vitest.fixture.config.ts", related: false },
      coverageAnalysis: "perTest", concurrency: 1, incremental: false, dryRunTimeoutMinutes: 1, mutate: [],
      reporters: ["json"], jsonReporter: { fileName: "reports/mutation/mutation-elements.json" },
      thresholds: { high: 100, low: 100, break: 100 }, plugins: ["@stryker-mutator/vitest-runner"],
    }));
    writeFileSync(join(root, "vitest.fixture.config.ts"), 'export default { test: { include: ["fixture.test.ts"] } };\n');
    writeFileSync(join(root, "fixture.test.ts"), [
      'import { expect, it } from "vitest";',
      'import { read } from "./packages/elements/src/a.ts";',
      'it("reads the reference", () => expect(read().reference).toBe("reviewed"));',
    ].join("\n"));
    git(root, ["init", "-q", "-b", "main"]);
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "base"]);
    const fixtureBase = git(root, ["rev-parse", "HEAD"]);
    const a = "packages/elements/src/a.ts";
    const b = "packages/elements/src/b.ts";
    writeFileSync(join(root, a), 'export function read() { return { reference: "reviewed", detail: "seeded survivor" }; }\n' + "// padding\n".repeat(59));
    writeFileSync(join(root, b), "// padding\n".repeat(59) + "export type Empty = never;\n");
    git(root, ["add", "-A"]);
    git(root, ["commit", "-q", "-m", "seed mutant"]);
    symlinkSync(join(repo, "node_modules"), join(root, "node_modules"), "dir");

    const invoke = (args: readonly string[]) => runGate(
      "gates/bin/mutation.ts", ["--root", root, "--base", fixtureBase, "--shadow-compact-elements", ...args],
      { cwd: root, env: baseEnv() },
    );
    const plan = await invoke(["--plan"]);
    expect(plan.code).toBe(0);
    expect(JSON.parse(plan.stdout[0] ?? "null")).toContainEqual({ files: `${a}:1-30,${b}:31-60`, lines: 60 });

    const first = await invoke(["--files", `${a}:1-30`]);
    const second = await invoke(["--files", `${b}:31-60`]);
    const paired = await invoke(["--files", `${a}:1-30,${b}:31-60`]);
    expect([first.code, second.code, paired.code]).toEqual([1, 0, 1]);
    expect(first.stdout).toContain(`${a}:1: mutation: StringLiteral: Survived: replaced by ""`);
    expect(paired.stdout).toContain(`${a}:1: mutation: StringLiteral: Survived: replaced by ""`);

    const readReceipt = (output: readonly string[]) => {
      const prefix = "mutation shadow receipt: ";
      const payload = output.find((line) => line.startsWith(prefix));
      return JSON.parse(payload?.slice(prefix.length) ?? "null") as
        { readonly mutants: readonly unknown[]; readonly zeroEntries: readonly string[] };
    };
    const left = readReceipt(first.stderr);
    const right = readReceipt(second.stderr);
    const combined = readReceipt(paired.stderr);
    expect(combined.mutants).toEqual([...left.mutants, ...right.mutants]);
    expect(combined.zeroEntries).toEqual([...left.zeroEntries, ...right.zeroEntries]);
  }, timeout);
});

function initialRunRepo(deadline: boolean): { readonly root: string; readonly base: string } {
  const root = tempDir("initial-run");
  const fixture = join(repo, "gates/plants/mutation/error-dry-run-fails");
  cpSync(join(fixture, "base"), root, { recursive: true });
  writeFileSync(join(root, ".gitignore"), "node_modules\nreports/\n.stryker-tmp/\n");
  writeFileSync(join(root, "stryker.config.json"), JSON.stringify({
    testRunner: "vitest", vitest: { configFile: "vitest.fixture.config.ts", related: false },
    coverageAnalysis: "perTest", concurrency: 1, incremental: false, dryRunTimeoutMinutes: deadline ? 0.01 : 1,
    reporters: ["json"], jsonReporter: { fileName: "reports/mutation/mutation.json" },
    plugins: ["@stryker-mutator/vitest-runner"],
  }));
  writeFileSync(join(root, "vitest.fixture.config.ts"), 'export default { test: { include: ["packages/tokens/test/x.test.ts"] } };\n');
  git(root, ["init", "-q", "-b", "main"]);
  git(root, ["add", "-A"]);
  git(root, ["commit", "-q", "-m", "base"]);
  const base = git(root, ["rev-parse", "HEAD"]);
  cpSync(join(fixture, "head"), root, { recursive: true });
  if (deadline) {
    writeFileSync(join(root, "packages/tokens/test/x.test.ts"), [
      'import { expect, it } from "vitest";',
      'import { label } from "../src/x.ts";',
      'it("keeps the baseline open past the configured Stryker cap", async () => {',
      '  await new Promise((resolve) => setTimeout(resolve, 3000));',
      '  expect(label).toBe("head");',
      '});',
    ].join("\n"));
  }
  git(root, ["add", "-A"]);
  git(root, ["commit", "-q", "-m", "test baseline"]);
  symlinkSync(join(repo, "node_modules"), join(root, "node_modules"), "dir");
  return { root, base };
}

describe("mutation gate with the pinned real DryRunExecutor", () => {
  it.each([
    [false, /^mutation: initial test run \(stryker\.config\.json\): failed tests(?:; \d+ s between logger records)?$/,
      "There were failed tests in the initial test run."],
    [true, /^mutation: initial test run \(stryker\.config\.json\): deadline reached; configured limit 600 ms(?:; \d+ s between logger records)?$/,
      "initial test run reached its deadline"],
  ])("reports the initial-run cause while retaining exit 2 and no report (deadline=%s)", async (deadline, line, cause) => {
    const { root, base } = initialRunRepo(deadline);
    const result = await runGate("gates/bin/mutation.ts", ["--root", root, "--base", base], { cwd: root, env: baseEnv() });
    expect(result.code).toBe(2);
    expect(result.stdout).toEqual([]);
    expect(result.stderr[0]).toMatch(line);
    expect(result.stderr[1]).toBe(`mutation: could not run: Stryker wrote no report (${cause}); run pnpm test and check stryker.config.json`);
    expect(result.stderr).toHaveLength(2);
    expect(existsSync(join(root, "reports/mutation/mutation.json"))).toBe(false);
  }, timeout);
});
