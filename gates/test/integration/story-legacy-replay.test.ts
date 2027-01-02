import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { expect, it } from "vitest";
import type { Assertion, StoryEvidence, TestFile } from "../../lib/test-evidence.ts";

const repository = resolve(import.meta.dirname, "../../..");
const feature = "ops/999-legacy-observer";
const phase = `${feature}/reviews/phase-1`;
const scopeFile = `${phase}/test-scope.txt`;
const descriptorFile = `${phase}/replay-legacy-inputs.json`;
const testRoot = "packages/elements/test";
const scenario = `${testRoot}/scenarios/dialog.ts`;
const adapter = `${testRoot}/scenarios/overlay-entry-toggle-witness.ts`;
const closeControl = "packages/elements/src/fixture-close-control.ts";
// These small Node projects exercise the configured replay. T005 retains the original #61 browser inputs.
const history = [
  { project: "legacy-source", file: `${testRoot}/overlay-entry-toggle.test.ts`, imports: "./scenarios" },
  { project: "legacy-built", file: `${testRoot}/browser/overlay-entry-toggle.test.ts`, imports: "../scenarios" },
];
const collateral = [
  { project: "legacy-source", file: `${testRoot}/dialog.test.ts`, imports: "./scenarios", title: "keeps the ordinary Dialog control enabled" },
  { project: "legacy-source", file: `${testRoot}/drawer.test.ts`, imports: "./scenarios", title: "keeps the ordinary Drawer control enabled" },
  { project: "legacy-built", file: `${testRoot}/browser/dialog.test.ts`, imports: "../scenarios", title: "keeps the independent Dialog close control enabled" },
  { project: "legacy-built", file: `${testRoot}/browser/drawer.test.ts`, imports: "../scenarios", title: "keeps the independently registered Drawer control enabled" },
] as const;
const dialog = collateral[2];
const complete = [...history, ...collateral];
const cases = [
  { overlay: "dialog", title: "observes the Dialog entry before the rapid close completes" },
  { overlay: "drawer", title: "observes the Drawer entry before the rapid close completes" },
] as const;
const assertion = "expect(observed).toEqual({ overlay, entry: [\"opening\"] });";
const expected = history.flatMap(({ project, file }) => cases.map(({ title }) =>
  [project, file, title, assertion, 1] as const));
const accepted = history.flatMap(({ file }) => cases.map(({ title }) => `${file}:${title}`));
const allPassedCases = [...accepted, ...collateral.map(({ file, title }) => `${file}:${title}`)].sort();

interface SupportEntry {
  readonly path: string;
  readonly producerBlob: string;
  readonly finalBlob: string;
}

interface CheckResult {
  readonly input: string;
  readonly resumed: boolean;
  readonly selected: readonly TestFile[];
  readonly evidence: StoryEvidence;
}

interface CheckReport {
  readonly status: string;
  readonly base: string;
  readonly head: string;
  readonly problems: readonly string[];
  readonly red_commits: readonly (CheckResult & { label: string; sha: string; exit_code: number })[];
  readonly final_tests_on_base_exit: number;
  readonly head_exit: number;
  readonly focused: { readonly base: CheckResult; readonly head: CheckResult };
}

interface Sample {
  readonly revision: string;
  readonly file: string;
  readonly title: string;
  readonly protocol: "retired" | "current";
  readonly received: readonly string[] | string;
}

interface Fixture {
  readonly root: string;
  readonly base: string;
  readonly producer: string;
  readonly traceFile: string;
}

interface FinishOptions {
  readonly failHead?: boolean;
  readonly scope?: readonly TestFile[];
  readonly omitCloseRegistration?: boolean;
  readonly reviseWitness?: boolean;
  readonly declare?: boolean;
  readonly invalidUpstream?: boolean;
  readonly support?: (entries: readonly SupportEntry[]) => readonly SupportEntry[];
}

function git(root: string, ...args: string[]): string {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

function write(root: string, file: string, text: string): void {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), text);
}

function commit(root: string, message: string): string {
  git(root, "add", "--all");
  git(root, "commit", "-s", "--quiet", "-m", message);
  return git(root, "rev-parse", "HEAD");
}

function copyRunner(root: string): void {
  const paths = [
    "gates/bin/story-evidence.ts",
    "gates/lib/story-cache.ts", "gates/lib/story-lineage.ts",
    "gates/lib/test-evidence.ts",
    "gates/lib/story-selection.ts",
    "gates/lib/vitest-run.ts",
    "gates/lib/spawn.ts",
    ".specify/extensions/story/story-config.yml",
    ".specify/extensions/story/scripts/common.sh",
    ".specify/extensions/story/scripts/base.sh",
    ".specify/extensions/story/scripts/red.sh",
    ".specify/extensions/story/scripts/tdd-check.sh",
    ".specify/scripts/bash/check-prerequisites.sh",
    ".specify/scripts/bash/common.sh",
    "tooling/speckit/bin/redact-sandbox-paths.sh",
  ];
  for (const companion of ["gates/lib/story-legacy-inputs.ts", "gates/lib/story-test-overlay.ts", "gates/lib/story-replay-resolution.ts"]) {
    if (existsSync(join(repository, companion))) paths.push(companion);
  }
  for (const path of paths) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    copyFileSync(join(repository, path), join(root, path));
  }
  const config = ".specify/extensions/story/story-config.yml";
  write(root, config, readFileSync(join(root, config), "utf8").replace(/^setup_command:.*$/mu, 'setup_command: "bash fixture-setup.sh"'));
}

function settings(omitClose = false): string {
  const exclude = omitClose ? `, exclude: [${JSON.stringify(dialog.file)}]` : "";
  return `export default { test: { fileParallelism: false, maxWorkers: 1, projects: [
    {test: {name: "legacy-source", include: ["${testRoot}/*.test.ts"]}},
    {test: {name: "legacy-built", include: ["${testRoot}/browser/*.test.ts"]${exclude}}},
  ] } };\n`;
}

function observer(protocol: Sample["protocol"]): string {
  return [
    'import { execFileSync } from "node:child_process";',
    'import { appendFileSync } from "node:fs";',
    `export const protocol = ${JSON.stringify(protocol)};`,
    "export async function observe(target: EventTarget, complete: () => Promise<void>): Promise<string[]> {",
    ...(protocol === "retired" ? ["  await complete();"] : []),
    "  const entry: string[] = [];",
    '  const read = (event: Event): void => { entry.push((event as CustomEvent<string>).detail); };',
    '  target.addEventListener("entry", read);',
    "  try {",
    protocol === "retired" ? "    await Promise.resolve();" : "    await complete();",
    "    return entry;",
    "  } finally {",
    '    target.removeEventListener("entry", read);',
    "  }",
    "}",
    "export function record(file: string, title: string, received: readonly string[] | string): void {",
    '  const revision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();',
    '  const output = process.env.OCELLE_LEGACY_TRACE;',
    '  if (output === undefined) throw new Error("Missing observation path");',
    '  appendFileSync(output, JSON.stringify({ revision, file, title, protocol, received }) + "\\n");',
    "}",
    "",
  ].join("\n");
}

function witnessAdapter(protocol: Sample["protocol"]): string {
  return [
    'import { observe, protocol } from "./dialog.ts";',
    'type Overlay = "dialog" | "drawer";',
    "export async function observeToggle(overlay: Overlay): Promise<{ overlay: Overlay; entry: string[] }> {",
    `  if (protocol !== ${JSON.stringify(protocol)}) throw new Error("Incompatible fixture observer inputs");`,
    "  const target = new EventTarget();",
    "  const complete = async () => {",
    "    await Promise.resolve();",
    '    target.dispatchEvent(new CustomEvent("entry", { detail: "opening" }));',
    "    await Promise.resolve();",
    '    target.dispatchEvent(new Event("closed"));',
    "  };",
    "  return { overlay, entry: await observe(target, complete) };",
    "}",
    "",
  ].join("\n");
}

function witness(row: typeof history[number], revise = false): string {
  return [
    'import { expect, it } from "vitest";',
    `import { observeToggle } from "${row.imports}/overlay-entry-toggle-witness.ts";`,
    `import { record } from "${row.imports}/dialog.ts";`,
    ...cases.flatMap(({ overlay, title }) => [
      `it(${JSON.stringify(title)}, async () => {`,
      `  const overlay = ${JSON.stringify(overlay)};`,
      "  const observed = await observeToggle(overlay);",
      `  record(${JSON.stringify(row.file)}, ${JSON.stringify(title)}, observed.entry);`,
      `  ${revise ? assertion.replace(".toEqual", ".toStrictEqual") : assertion}`,
      "});",
    ]),
    "",
  ].join("\n");
}

function collateralSource(row: Pick<typeof collateral[number], "imports" | "title"> & { readonly file: string }): string {
  const close = row.file === dialog.file;
  return [
    'import { expect, it } from "vitest";',
    `import { record } from "${row.imports}/dialog.ts";`,
    ...(close ? ['import { closeState } from "../../src/fixture-close-control.ts";'] : []),
    `it(${JSON.stringify(row.title)}, () => {`,
    `  const state = ${close ? "closeState" : '"enabled"'};`,
    `  record(${JSON.stringify(row.file)}, ${JSON.stringify(row.title)}, state);`,
    '  expect(state).toBe("enabled");',
    "});",
    "",
  ].join("\n");
}

function run(root: string, command: "base" | "red" | "tdd-check", args: readonly string[] = [], failedSetup = ""): unknown {
  const result = spawnSync("bash", [`.specify/extensions/story/scripts/${command}.sh`, "1", ...args], {
    cwd: root,
    encoding: "utf8",
    timeout: 60_000,
    env: { ...process.env, PATH: `${dirname(process.execPath)}:${process.env.PATH ?? ""}`,
      SPECIFY_FEATURE_DIRECTORY: feature, SPECIFY_FEATURE_NO_PERSIST: "1",
      OCELLE_LEGACY_MODULES: join(repository, "node_modules"),
      OCELLE_LEGACY_TRACE: join(root, "reports", "observations.jsonl"), OCELLE_LEGACY_FAIL_SETUP: failedSetup },
  });
  expect({ status: result.status, stderr: result.stderr, error: result.error }, `${command} completed through the configured entry`)
    .toMatchObject({ status: 0, stderr: "", error: undefined });
  return JSON.parse(result.stdout) as unknown;
}

function prepare(root: string): Fixture {
  git(root, "init", "--quiet");
  git(root, "config", "user.name", "Legacy replay fixture");
  git(root, "config", "user.email", "legacy-replay@example.com");
  git(root, "config", "commit.gpgsign", "false");
  copyRunner(root);
  write(root, ".gitignore", `node_modules\n/reports/\n/${phase}/*.log\n/${phase}/tdd-check.json\n`);
  symlinkSync(join(repository, "node_modules"), join(root, "node_modules"), "dir");
  write(root, "reports/observations.jsonl", "");
  write(root, "package.json", '{"type":"module"}\n');
  write(root, "vitest.config.mjs", settings());
  write(root, "fixture-setup.sh", [
    "set -eu",
    'if [[ "$(git rev-parse HEAD)" == "$OCELLE_LEGACY_FAIL_SETUP" ]]; then',
    '  printf "%s\\n" "fixture setup refuses this historical base" >&2',
    "  exit 7",
    "fi",
    'ln -s "$OCELLE_LEGACY_MODULES" node_modules',
    "",
  ].join("\n"));
  write(root, `${feature}/plan.md`, "# Replay the observed entry\n");
  write(root, `${feature}/tasks.md`, "## Phase 1: Replay the observed entry\n");
  write(root, scenario, observer("retired"));
  write(root, closeControl, 'export const closeState = "legacy close state";\n');
  for (const row of collateral) write(root, row.file, collateralSource(row));
  const base = commit(root, "fixture base with retired observer and ordinary controls");
  expect(run(root, "base")).toMatchObject({ base });
  git(root, "update-ref", "refs/remotes/origin/main", base);
  write(root, scopeFile, history.map(({ file }) => file + "\n").join(""));
  write(root, adapter, witnessAdapter("retired"));
  for (const row of history) write(root, row.file, witness(row));
  const producer = commit(root, "record the exact two-file historical witness and adapter");
  const red = run(root, "red", ["phase"]) as CheckResult;
  expect(red).toMatchObject({ sha: producer, tests_only: true, red: true, recorded: true, exit_code: 1 });
  expectExactRed(red);
  return { root, base, producer, traceFile: join(root, "reports", "observations.jsonl") };
}

function withFixture(verify: (fixture: Fixture) => void): void {
  const root = mkdtempSync(join(tmpdir(), "story-legacy-replay-"));
  try {
    verify(prepare(root));
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}

function declareLegacy({ root, producer }: Fixture, revise?: FinishOptions["support"]): string {
  const candidate = git(root, "rev-parse", "HEAD");
  const support = [scenario, adapter].map((path) => ({
    path, producerBlob: git(root, "rev-parse", `${producer}:${path}`), finalBlob: git(root, "rev-parse", `${candidate}:${path}`),
  }));
  write(root, descriptorFile, JSON.stringify({ version: 1, support: revise?.(support) ?? support }) + "\n");
  return commit(root, "declare the historical support pair");
}

function finish(fixture: Fixture, options: FinishOptions = {}): string {
  const { root, producer } = fixture;
  write(root, scenario, observer("current"));
  write(root, adapter, witnessAdapter("current"));
  write(root, closeControl, `export const closeState = "${options.failHead === true ? "disabled at head" : "enabled"}";\n`);
  write(root, scopeFile, (options.scope ?? complete).map(({ file }) => file + "\n").join(""));
  if (options.omitCloseRegistration === true) write(root, "vitest.config.mjs", settings(true));
  if (options.reviseWitness === true) {
    for (const row of history) write(root, row.file, witness(row, true));
  }
  if (options.invalidUpstream === true) write(root, `${phase}/replay-upstream.sha`, `${producer}\n`);
  const candidate = commit(root, "commit the current observer and phase scope");
  return options.declare === false ? candidate : declareLegacy(fixture, options.support);
}

function check(fixture: Fixture, failedSetup = "", retainCache = false): CheckReport {
  writeFileSync(fixture.traceFile, "");
  if (!retainCache) rmSync(join(fixture.root, "reports", "story-evidence"), { recursive: true, force: true });
  const result = run(fixture.root, "tdd-check", [], failedSetup) as CheckReport;
  const onDisk = JSON.parse(readFileSync(join(fixture.root, phase, "tdd-check.json"), "utf8")) as unknown;
  expect(onDisk).toEqual(result);
  return result;
}

function key({ project, file, test, source }: Assertion) {
  return [project, file, test, source?.text, source?.occurrence];
}

function inventory(rows: readonly TestFile[]): string[] {
  return rows.map(({ project, file }) => `${project}:${file}`).sort();
}

function expectExactRed(result: CheckResult): void {
  expect(inventory(result.selected)).toEqual(inventory(history));
  expect(result.evidence.status).toBe("red");
  expect(result.evidence.assertions.map(key).sort()).toEqual([...expected].sort());
  expect(result.evidence.assertions.every(({ source }) => source !== undefined && source.line > 0)).toBe(true);
}

function samples(fixture: Fixture, revision: string): Sample[] {
  return readFileSync(fixture.traceFile, "utf8").split("\n").filter(Boolean)
    .map((line) => JSON.parse(line) as Sample).filter((record) => record.revision === revision);
}

function expectHistorical(report: CheckReport, fixture: Fixture): void {
  expect(report.red_commits).toHaveLength(1);
  const recorded = report.red_commits[0];
  expect(recorded).toMatchObject({ label: "phase", sha: fixture.producer, exit_code: 1 });
  if (recorded === undefined) throw new Error("Missing phase evidence");
  expectExactRed(recorded);
  expectExactRed(report.focused.base);
  expect(report.final_tests_on_base_exit).toBe(1);
}

function expectHistoricalSamples(fixture: Fixture, revision: string): void {
  const observed = samples(fixture, revision);
  expect(observed.map(({ file, title }) => `${file}:${title}`).sort()).toEqual([...accepted].sort());
  expect(observed.map(({ protocol, received }) => ({ protocol, received })))
    .toEqual(Array.from({ length: 4 }, () => ({ protocol: "retired", received: [] })));
}

function expectCompleteHead(report: CheckReport, fixture: Fixture, head: string): Sample[] {
  expect(report.head).toBe(head);
  expect(inventory(report.focused.head.selected)).toEqual(inventory(complete));
  const observed = samples(fixture, head);
  expect(observed.map(({ file, title }) => `${file}:${title}`).sort()).toEqual(allPassedCases);
  expect(observed.every(({ protocol }) => protocol === "current")).toBe(true);
  return observed;
}

it("replays the retired observer on the original scope and runs all six committed head files independently", () => {
  withFixture((fixture) => {
    finish(fixture, { scope: history, declare: false });
    const ordinaryNarrow = check(fixture);
    expect(ordinaryNarrow.red_commits[0]?.evidence.status).toBe("red");
    expect(ordinaryNarrow.focused.base.evidence.status, "a whole-file overlay runs the current observer on the base").toBe("green");
    expect(samples(fixture, fixture.base).map(({ received }) => received)).toEqual(Array.from({ length: 4 }, () => ["opening"]));

    const ordinaryHead = finish(fixture, { declare: false });
    const ordinaryBroad = check(fixture);
    expect(ordinaryBroad.red_commits[0]?.evidence).toMatchObject({
      status: "invalid", assertions: [], problem: `unrelated failure in ${dialog.file}: ${dialog.title}`,
    });
    expect(ordinaryBroad.focused.base.evidence).toMatchObject({
      status: "invalid", assertions: [], problem: "no independently proven red assertions are available for replay",
    });
    expectCompleteHead(ordinaryBroad, fixture, ordinaryHead);

    const head = declareLegacy(fixture);
    const replay = check(fixture);
    expectCompleteHead(replay, fixture, head);
    expect(replay.focused.head.evidence.status).toBe("green");
    expectHistorical(replay, fixture);
    expectHistoricalSamples(fixture, fixture.producer);
    expectHistoricalSamples(fixture, fixture.base);
    expect(replay).toMatchObject({ status: "pass", base: fixture.base, head_exit: 0, problems: [] });
  });
}, 180_000);

it("preserves the reached Dialog close-control failure on the independent six-file head", () => {
  withFixture((fixture) => {
    const head = finish(fixture, { failHead: true });
    const replay = check(fixture);
    const observed = expectCompleteHead(replay, fixture, head);
    expect(observed.find(({ file }) => file === dialog.file)).toMatchObject({ title: dialog.title, received: "disabled at head" });
    expect(replay).toMatchObject({ status: "fail", head_exit: 2, focused: { head: {
      evidence: { status: "invalid", problem: `unrelated failure in ${dialog.file}: ${dialog.title}` },
    } } });
    expectHistorical(replay, fixture);
    expectHistoricalSamples(fixture, fixture.base);
  });
}, 90_000);

const wrongSupport: readonly { label: string; edit: NonNullable<FinishOptions["support"]> }[] = [
  { label: "an incomplete support pair", edit: (rows) => rows.slice(0, 1) },
  { label: "a producer blob that belongs to the final observer", edit: (rows) =>
    rows.map((row, index) => index === 0 ? { ...row, producerBlob: row.finalBlob } : row) },
  { label: "a stale candidate support blob", edit: (rows) =>
    rows.map((row, index) => index === 1 ? { ...row, finalBlob: row.producerBlob } : row) },
];

it.each(wrongSupport)("rejects $label before any historical base worker can run", ({ edit }) => {
  withFixture((fixture) => {
    const head = finish(fixture, { support: edit });
    const replay = check(fixture);
    expectCompleteHead(replay, fixture, head);
    expect(replay.focused.head.evidence.status).toBe("green");
    expect(replay.status).toBe("fail");
    expect(replay.problems.join("\n")).toContain("replay-legacy-inputs.json");
    expect(samples(fixture, fixture.base)).toEqual([]);
  });
}, 90_000);

it("rejects a working scope edit while the committed six-file head still runs", () => {
  withFixture((fixture) => {
    const head = finish(fixture);
    write(fixture.root, scopeFile, history.map(({ file }) => file + "\n").join(""));
    const replay = check(fixture);
    expectCompleteHead(replay, fixture, head);
    expect(replay.focused.head.evidence.status).toBe("green");
    expect(replay.status).toBe("fail");
    expect(replay.problems.join("\n")).toMatch(/test-scope\.txt/u);
    expect(samples(fixture, fixture.base)).toEqual([]);
  });
}, 90_000);

it("rejects a changed final assertion even when the retired observer still reaches the case", () => {
  withFixture((fixture) => {
    const head = finish(fixture, { reviseWitness: true });
    const replay = check(fixture);
    expectCompleteHead(replay, fixture, head);
    expect(replay.focused.head.evidence.status).toBe("green");
    expect(replay.red_commits[0]?.evidence.status).toBe("red");
    expect(replay.focused.base.evidence).toMatchObject({
      status: "invalid", assertions: [], problem: expect.stringMatching(/expected assertion|replay-legacy-inputs\.json/u) as unknown,
    });
    expect(replay.status).toBe("fail");
  });
}, 90_000);

it("rejects a missing current registration without losing the separate historical proof", () => {
  withFixture((fixture) => {
    const head = finish(fixture, { omitCloseRegistration: true });
    const replay = check(fixture);
    expect(replay).toMatchObject({ status: "fail", head, head_exit: 2, focused: { head: {
      evidence: { status: "invalid", problem: "test-scope.txt names an absent test file" },
    } } });
    expect(samples(fixture, head)).toEqual([]);
    expectHistorical(replay, fixture);
  });
}, 90_000);

it("keeps a historical base setup refusal out of red evidence", () => {
  withFixture((fixture) => {
    const head = finish(fixture);
    const replay = check(fixture, fixture.base);
    expectCompleteHead(replay, fixture, head);
    expect(replay).toMatchObject({ status: "fail", head_exit: 0, final_tests_on_base_exit: 2, focused: { base: {
      evidence: { status: "invalid", assertions: [], problem: "worktree setup failed" },
    } } });
    expect(samples(fixture, fixture.base)).toEqual([]);
    expect(readFileSync(join(fixture.root, phase, "check-final-tests-on-base.log"), "utf8")).toContain("fixture setup refuses this historical base");
  });
}, 90_000);

it("refuses an upstream pin that includes the historical producer", () => {
  withFixture((fixture) => {
    const head = finish(fixture, { invalidUpstream: true });
    const replay = check(fixture);
    expect(replay).toMatchObject({ status: "fail", head });
    expect(replay.problems.join("\n")).toContain("replay-upstream.sha");
    expect(samples(fixture, fixture.base)).toEqual([]);
  });
}, 90_000);

it("reruns a cached historical result whose valid shape covers only one witness file", () => {
  withFixture((fixture) => {
    const head = finish(fixture);
    const first = check(fixture);
    expectHistorical(first, fixture);
    const file = join(fixture.root, "reports", "story-evidence", `${first.focused.base.input}.json`);
    const old = JSON.parse(readFileSync(file, "utf8")) as CheckResult & { log: string };
    const [only] = old.selected;
    if (only === undefined) throw new Error("Missing cache selection");
    const selected = [only];
    const evidence = { ...old.evidence, assertions: old.evidence.assertions.filter(({ file }) => file === only.file) };
    const header = JSON.parse(old.log.split("\n", 1)[0] ?? "") as object;
    writeFileSync(file, JSON.stringify({ ...old, selected, evidence, log: `${JSON.stringify({ ...header, selected, evidence })}\n` }));
    const replay = check(fixture, "", true);
    expect(replay.focused.base.resumed).toBe(false);
    expectHistorical(replay, fixture);
    expectHistoricalSamples(fixture, fixture.base);
    expect(replay).toMatchObject({ status: "pass", head, head_exit: 0 });
  });
}, 120_000);

it.each([scenario, closeControl])("rejects a setup repair of committed %s on the six-file head", (path) => {
  withFixture((fixture) => {
    const { root } = fixture;
    finish(fixture, { declare: false, failHead: path === closeControl });
    if (path === scenario) {
      write(root, scenario, observer("current").replace("(event as CustomEvent<string>).detail", "'wrong'"));
      commit(root, "break the committed entry observation");
    }
    declareLegacy(fixture);
    const failing = check(fixture);
    expect(failing.status).toBe("fail");
    expect(failing.focused.head.evidence.status).not.toBe("green");
    const script = readFileSync(join(root, "fixture-setup.sh"), "utf8");
    const repair = path === scenario ? "s/wrong/opening/" : "s/disabled at head/enabled/";
    write(root, "fixture-setup.sh", script + `sed -i '${repair}' ${path}\n`);
    const head = commit(root, "rewrite only the detached checkout during head setup");
    const replay = check(fixture);
    expectHistorical(replay, fixture);
    expect(replay).toMatchObject({ status: "fail", head, head_exit: 2, focused: { head: {
      evidence: { status: "invalid", problem: expect.stringContaining(path) as unknown },
    } } });
    expect(samples(fixture, head)).toEqual([]);
  });
}, 120_000);

it("refuses a six-for-six replacement of the independent Dialog close control", () => {
  withFixture((fixture) => {
    const { root } = fixture;
    finish(fixture, { failHead: true });
    const replacement = `${testRoot}/browser/alternate.test.ts`;
    write(root, replacement, collateralSource({ ...dialog, file: replacement }));
    write(root, scopeFile, complete.map(({ file }) => file === dialog.file ? replacement : file).join("\n") + "\n");
    const head = commit(root, "substitute a passing sibling for the failing Dialog close control");
    const replay = check(fixture);
    expectHistorical(replay, fixture);
    expect(replay).toMatchObject({ status: "fail", head, head_exit: 2, focused: { head: {
      evidence: { status: "invalid", problem: "HEAD did not complete all six committed test-scope.txt entries" },
    } } });
  });
}, 90_000);
