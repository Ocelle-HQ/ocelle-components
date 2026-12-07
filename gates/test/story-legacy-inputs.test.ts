import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkPhase, runCheck, runStoryCommand } from "../bin/story-evidence.ts";
import type { CheckTools, PhaseTools } from "../bin/story-evidence.ts";
import { checkKey } from "../lib/story-cache.ts";
import type { StoryCacheRuntime } from "../lib/story-cache.ts";
import type { Assertion, TestFile } from "../lib/test-evidence.ts";

const feature = "ops/001-legacy-observer-proof";
const phase = `${feature}/reviews/phase-1`;
const scope = `${phase}/test-scope.txt`;
const patterns = ":(glob)**/*.test.ts :(glob)**/test/**";
const setup = "pnpm run setup:offline";
const testRoot = "packages/elements/test";
const scenario = `${testRoot}/scenarios/dialog.ts`;
const adapter = `${testRoot}/scenarios/overlay-entry-toggle-witness.ts`;
const supportPaths = [scenario, adapter];
const projectDirectories = [
  { project: "elements (chromium)", directory: testRoot, scenarioImport: "./scenarios" },
  { project: "elements-browser", directory: `${testRoot}/browser`, scenarioImport: "../scenarios" },
];
const witnesses = projectDirectories.map(({ project, directory }) => ({ project, file: `${directory}/overlay-entry-toggle.test.ts` }));
const controls = projectDirectories.flatMap(({ project, directory }) =>
  ["dialog", "drawer"].map((name) => ({ project, file: `${directory}/${name}.test.ts` })));
const finalScope = [...witnesses, ...controls];
const cases = ["Dialog entry settles", "Drawer entry settles"];
const assertionText = 'expect(observe()).toBe("settled");';
const assertions: readonly Assertion[] = witnesses.flatMap((witness) => cases.map((test, index) => ({
  ...witness, test, source: { text: assertionText, occurrence: 1, line: 4 + 3 * index },
  diagnostic: 'expected "legacy" to be "settled"',
})));

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { force: true, recursive: true });
});

function git(cwd: string, args: readonly string[], input?: string): string {
  return execFileSync("git", ["-c", "core.hooksPath=/dev/null", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8", input });
}

function write(path: string, contents: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}

function writeScope(root: string, files: readonly TestFile[]): void {
  write(join(root, scope), `${files.map(({ file }) => file).join("\n")}\n`);
}

function commit(root: string, message: string): string {
  git(root, ["add", "--all"]);
  git(root, ["-c", "user.name=Replay Fixture", "-c", "user.email=replay-fixture@example.com", "commit", "--quiet", "-s", "-m", message]);
  return git(root, ["rev-parse", "HEAD"]).trim();
}

function blob(root: string, revision: string, file: string): string {
  return git(root, ["rev-parse", `${revision}:${file}`]).trim();
}

type Check = Parameters<PhaseTools["runCheck"]>[0];
interface Observation {
  readonly mode: Check["mode"];
  readonly selected: readonly TestFile[];
  readonly tests: readonly string[];
  readonly support: readonly string[];
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

const ok = { exitCode: 0, stdout: "", stderr: "" };

function replayFixture(declaration: "valid" | "absent" | "wrong-producer-blob") {
  const root = mkdtempSync(join(tmpdir(), "ocelle-legacy-inputs-"));
  roots.push(root);
  git(root, ["init", "--quiet", "--object-format=sha1"]);
  write(join(root, scenario), 'export const observed = "legacy";\n');
  for (const { file } of controls) write(join(root, file), 'import { expect, it } from "vitest";\nit("remains selected", () => expect(true).toBe(true));\n');
  const base = commit(root, "seed ordinary fixture and legacy scenario");

  write(join(root, `${phase}/base.sha`), `${base}\n`);
  writeScope(root, witnesses);
  write(join(root, adapter),
    'import { observed } from "./dialog.ts";\nexport const observe = () => observed;\n');
  for (const { directory, scenarioImport } of projectDirectories) {
    write(join(root, directory, "overlay-entry-toggle.test.ts"), [
      'import { expect, it } from "vitest";',
      `import { observe } from "${scenarioImport}/overlay-entry-toggle-witness.ts";`,
      ...cases.flatMap((name) => [`it("${name}", () => {`, `  ${assertionText}`, "});"]),
      "",
    ].join("\n"));
  }
  const producer = commit(root, "record two ordinary legacy witnesses");

  write(join(root, `${phase}/red-commits`), `phase ${producer}\n`);
  writeScope(root, finalScope);
  write(join(root, scenario), 'export const observed = "settled";\n');
  write(join(root, adapter),
    'import { observed } from "./dialog.ts";\nexport const observe = () => String(observed);\n');
  const support = supportPaths.map((path) => ({
    path,
    producerBlob: blob(root, producer, path),
    finalBlob: git(root, ["hash-object", "--no-filters", path]).trim(),
  }));
  if (declaration !== "absent") {
    const declaredSupport = declaration === "valid" ? support : support.map((entry) =>
      entry.path === adapter ? { ...entry, producerBlob: entry.finalBlob } : entry);
    write(join(root, `${phase}/replay-legacy-inputs.json`), `${JSON.stringify({ version: 1, support: declaredSupport })}\n`);
  }
  const candidate = commit(root, "advance observer and commit independent full scope");

  const runtime = cacheRuntime(root);
  const checks: Check[] = [];
  const observations: Observation[] = [];
  const outputs: object[] = [];
  const phaseTools: PhaseTools = {
    root,
    git: (args, input) => git(root, args, input),
    exists: existsSync,
    read: (path) => readFileSync(path, "utf8"),
    write,
    mkdir: (path) => { mkdirSync(path, { recursive: true }); },
    emit: (value) => { outputs.push(value); },
    runCheck: (check, command) => {
      checks.push(check);
      const tools: CheckTools = {
        root,
        pid: process.pid,
        now: () => 0,
        key: (attempt, setupCommand) => ({ ...checkKey(attempt, setupCommand, runtime), reusable: false }),
        git: (args, cwd = root) => git(cwd, args),
        tempDir: () => mkdtempSync(join(tmpdir(), "ocelle-legacy-worktree-")),
        exists: existsSync,
        readJson,
        writeJson: (path, value) => { write(path, `${JSON.stringify(value)}\n`); },
        writeLog: () => undefined,
        mkdir: (path) => { mkdirSync(path, { recursive: true }); },
        remove: (path, recursive = false) => { rmSync(path, { force: true, recursive }); },
        rename: renameSync,
        setup: () => Promise.resolve(ok),
        worker: (cwd, input, output) => {
          const selection = readJson(input) as Check["selection"];
          const selected = finalScope.filter(({ file }) => selection.changed.includes(file) || selection.extra.includes(file));
          const contents = (path: string): string => git(cwd, ["hash-object", "--no-filters", path]).trim();
          observations.push({ mode: check.mode, selected, tests: witnesses.map(({ file }) => contents(file)), support: supportPaths.map(contents) });
          const evidence = check.mode === "head" ? { status: "green", assertions: [] } : { status: "red", assertions };
          write(output, `${JSON.stringify({ evidence, selected })}\n`);
          return Promise.resolve(ok);
        },
      };
      return runCheck(check, command, tools);
    },
  };
  const run = () => runStoryCommand(["check", feature, "1", setup, patterns], {
    root, git: phaseTools.git, emit: phaseTools.emit, phase: (request) => checkPhase(request, phaseTools),
    worker: () => Promise.reject(new Error("unexpected command worker")),
    failure: (message) => { throw new Error(message); },
  });
  return { run, checks, observations, outputs, support, runtime, testBlobs: witnesses.map(({ file }) => blob(root, candidate, file)) };
}

function cacheRuntime(root: string): StoryCacheRuntime {
  return {
    browser: { browser: { path: "/browser-fixture", size: 12, modified: 8, version: "fixture" } },
    environment: {},
    node: "v26.13.0",
    platform: "linux",
    architecture: "x64",
    pnpm: "12.16.1",
    tree: (revision) => git(root, ["rev-parse", `${revision}^{tree}`]).trim(),
    blob: (revision, file) => blob(root, revision, file),
    runnerFile: (path) => `unchanged runner identity for ${path}`,
  };
}

describe("committed legacy replay inputs", () => {
  it("dispatches the two committed producer witnesses and keeps the independent six-file head", async () => {
    const replay = replayFixture("valid");
    await replay.run();
    expect(replay.observations.map(({ mode, selected }) => ({ mode, selected }))).toEqual([
      { mode: "red", selected: witnesses },
      { mode: "base", selected: witnesses },
      { mode: "head", selected: finalScope },
    ]);
    expect(replay.outputs).toMatchObject([{ status: "pass", red_commits: [{ evidence: { assertions } }],
      focused: { base: { evidence: { assertions } }, head: { evidence: { status: "green" } } } }]);
  });

  it("materializes both producer support blobs on base with unchanged final witness bytes", async () => {
    const replay = replayFixture("valid");
    await replay.run();
    const producerSupport = replay.support.map(({ producerBlob }) => producerBlob);
    const finalSupport = replay.support.map(({ finalBlob }) => finalBlob);
    expect(replay.observations.map(({ mode, tests, support }) => ({ mode, tests, support }))).toEqual([
      { mode: "red", tests: replay.testBlobs, support: producerSupport },
      { mode: "base", tests: replay.testBlobs, support: producerSupport },
      { mode: "head", tests: replay.testBlobs, support: finalSupport },
    ]);
  });

  it("rejects one wrong producer blob before applying the historical overlay", async () => {
    const replay = replayFixture("wrong-producer-blob");
    await replay.run();
    expect(replay.observations.map(({ mode }) => mode)).not.toContain("base");
    expect(replay.outputs).toMatchObject([{ status: "fail" }]);
  });

  it("separates the admitted legacy base cache key from the ordinary key with the same replay inputs", async () => {
    const ordinary = replayFixture("absent");
    const legacy = replayFixture("valid");
    await ordinary.run();
    await legacy.run();
    const ordinaryBase = ordinary.checks.find(({ mode }) => mode === "base");
    const legacyBase = legacy.checks.find(({ mode }) => mode === "base");
    if (ordinaryBase === undefined || legacyBase === undefined) throw new Error("both routes must reach the base cache boundary");
    // Hold the original cache inputs fixed so scope alone cannot account for the difference.
    const ordinaryWithMatchingInputs = { ...ordinaryBase, revision: legacyBase.revision, overlay: legacyBase.overlay,
      selection: legacyBase.selection, expected: legacyBase.expected, missingModules: legacyBase.missingModules };
    const checked = checkKey(legacyBase, setup, legacy.runtime);
    expect(checked).toMatchObject({ key: /^[a-f0-9]{64}$/, reusable: true });
    expect(checked.key).not.toBe(checkKey(ordinaryWithMatchingInputs, setup, legacy.runtime).key);
  });

  it("keeps the existing full scope and current base overlay in a phase without a legacy declaration", async () => {
    const replay = replayFixture("absent");
    await replay.run();
    expect(replay.observations.map(({ mode, selected, support }) => ({ mode, selected, support }))).toEqual([
      { mode: "red", selected: finalScope, support: replay.support.map(({ producerBlob }) => producerBlob) },
      { mode: "base", selected: finalScope, support: replay.support.map(({ finalBlob }) => finalBlob) },
      { mode: "head", selected: finalScope, support: replay.support.map(({ finalBlob }) => finalBlob) },
    ]);
    expect(replay.outputs).toMatchObject([{ status: "pass" }]);
  });
});
