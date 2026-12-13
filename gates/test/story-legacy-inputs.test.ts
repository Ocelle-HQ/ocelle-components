import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkPhase, runCheck, runStoryCommand, verifiedWorkingBlob } from "../bin/story-evidence.ts";
import type { CheckTools, PhaseTools } from "../bin/story-evidence.ts";
import { checkKey } from "../lib/story-cache.ts";
import type { StoryCacheRuntime } from "../lib/story-cache.ts";
import { storyEvidenceKey } from "../lib/test-evidence.ts";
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

function replayFixture(declaration: "valid" | "absent" | "wrong-producer-blob", options: {
  readonly headSetup?: (cwd: string) => void;
  readonly headWorker?: (cwd: string) => void;
  readonly cacheHead?: boolean;
} = {}) {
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
        key: (attempt, setupCommand) => ({ ...checkKey(attempt, setupCommand, runtime), reusable: check.mode === "head" && options.cacheHead === true }),
        workingBlob: verifiedWorkingBlob,
        git: (args, cwd = root) => git(cwd, args),
        tempDir: () => mkdtempSync(join(tmpdir(), "ocelle-legacy-worktree-")),
        exists: existsSync,
        readJson,
        writeJson: (path, value) => { write(path, `${JSON.stringify(value)}\n`); },
        writeLog: () => undefined,
        mkdir: (path) => { mkdirSync(path, { recursive: true }); },
        remove: (path, recursive = false) => { rmSync(path, { force: true, recursive }); },
        rename: renameSync,
        setup: (_command, cwd) => {
          if (check.mode === "head") options.headSetup?.(cwd);
          return Promise.resolve(ok);
        },
        worker: (cwd, input, output) => {
          const selection = readJson(input) as Check["selection"];
          const selected = finalScope.filter(({ file }) => selection.changed.includes(file) || selection.extra.includes(file));
          const contents = (path: string): string => git(cwd, ["hash-object", "--no-filters", path]).trim();
          observations.push({ mode: check.mode, selected, tests: witnesses.map(({ file }) => contents(file)), support: supportPaths.map(contents) });
          const evidence = check.mode === "head" ? { status: "green", assertions: [] } : { status: "red", assertions };
          if (check.mode === "head") options.headWorker?.(cwd);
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

const legacyDescriptor = "replay-legacy-inputs.json";
const upstreamPin = "replay-upstream.sha";

type CheckOverrides = Partial<Record<Check["mode"], Partial<Awaited<ReturnType<PhaseTools["runCheck"]>>>>>;

function phaseFixture() {
  // Keep these admission probes independent of worker execution. The real Git
  // fixture above exercises the worktrees, file restoration and cache keys.
  const root = "/repository";
  const dir = join(root, phase);
  const base = "a".repeat(40);
  const producer = "b".repeat(40);
  const candidate = "c".repeat(40);
  const blobs = new Map<string, string>();
  const files = new Map<string, string>();
  const working = new Map<string, string>();
  const history = new Set([`${base}:${producer}`, `${producer}:${candidate}`]);
  const tracked = (revision: string, name: string, text: string) => {
    const id = createHash("sha1").update(`blob ${String(Buffer.byteLength(text))}\0${text}`).digest("hex");
    blobs.set(id, text);
    files.set(`${revision}:${name}`, id);
    return id;
  };
  const set = (name: string, text: string) => {
    tracked(candidate, `${phase}/${name}`, text);
    working.set(join(dir, name), text);
  };
  const scopeText = (tests: readonly TestFile[]) => tests.map(({ file }) => file).join("\n");
  const support = supportPaths.map((path) => ({
    path, producerBlob: tracked(producer, path, path), finalBlob: tracked(candidate, path, `fixed ${path}`),
  }));
  tracked(base, scenario, scenario);
  for (const { file } of witnesses) {
    tracked(producer, file, assertionText);
    tracked(candidate, file, assertionText);
  }
  tracked(producer, scope, scopeText(witnesses));
  set("base.sha", base);
  set("red-commits", `phase ${producer}`);
  set(legacyDescriptor, JSON.stringify({ version: 1, support }));
  set("test-scope.txt", scopeText(finalScope));
  const state = { main: base, nonTest: "" };
  const logs = new Map<string, string>();
  const outputs: { value: object; path?: string }[] = [];
  const checks: Check[] = [];
  const run = async (overrides: CheckOverrides = {}) => {
    await checkPhase({ mode: "check", feature, phase: "1", setup, patterns: patterns.split(" ") }, {
      root, mkdir: () => undefined, write: () => undefined, exists: (name) => working.has(name),
      read: (name) => working.get(name) ?? "",
      hasCommittedHelperFile: (at, path) => files.has(`${at}:${path}`),
      git: (args) => {
        const [command, flag, first = "", second = ""] = args;
        if (command === "rev-parse") {
          if (flag === "HEAD") return candidate;
          if (first === `${producer}^`) return base;
          return first.replace(/\^\{commit\}$/, "");
        }
        if (command === "merge-base") {
          if (flag === "--all") return state.main;
          if (first === second || history.has(`${first}:${second}`)) return "";
          throw new Error("not an ancestor");
        }
        if (command === "diff") return args.includes("--diff-filter=ACDMRTUXB") ? state.nonTest : "";
        if (command === "ls-tree") {
          const path = args.at(-1)?.replace(/^:\(literal\)/, "") ?? "";
          const id = files.get(`${second}:${path}`);
          return id === undefined ? "" : `100644 blob ${id}\t${path}\0`;
        }
        if (command === "cat-file") return blobs.get(first) ?? "";
        throw new Error(`unexpected fixture command ${args.join(" ")}`);
      },
      writeCheckLog: (file, log) => { logs.set(file, log); },
      emit: (value, path) => { outputs.push({ value, ...(path === undefined ? {} : { path }) }); },
      runCheck: (check) => {
        checks.push(check);
        const head = check.mode === "head";
        return Promise.resolve({
          input: check.mode, seconds: 1, resumed: false,
          selected: head ? finalScope : witnesses,
          evidence: head ? { status: "green", assertions: [] } : { status: "red", assertions },
          ...overrides[check.mode],
        });
      },
    });
    expect(outputs.map(({ path }) => path)).toEqual([join(dir, "tdd-check.json")]);
    return outputs[0]?.value;
  };
  return { dir, set, base, producer, candidate, run, logs, checks, working, files, state, history, scopeText };
}

describe("legacy phase admission", () => {
  it("binds an uncommitted descriptor rejection to the current revision and keeps the independent head", async () => {
    const replay = phaseFixture();
    replay.working.set(join(replay.dir, legacyDescriptor), "{}");
    const problem = `${legacyDescriptor}: working ${legacyDescriptor} differs from the committed candidate`;
    const failure = {
      evidence: { status: "invalid", assertions: [], problem },
      input: storyEvidenceKey({ current: replay.candidate, phase: "1", problem }), seconds: 0, resumed: false, selected: [],
    };
    const result = await replay.run();
    expect(result).toMatchObject({ status: "fail", problems: [`final tests on base: ${problem}`], red_commits: [],
      final_tests_on_base_exit: 2, head_exit: 0, focused: { base: failure, fixes: [] } });
    expect(result).not.toHaveProperty("replay_upstream");
    expect(replay.logs.get(join(replay.dir, "check-final-tests-on-base.log"))).toBe(
      `${JSON.stringify({ mode: "base", ...failure })}\n`);
    expect(replay.checks.map(({ mode }) => mode)).toEqual(["head"]);
  });

  it("runs all head files without a changed-line claim when the committed base is missing", async () => {
    const replay = phaseFixture();
    replay.files.delete(`${replay.candidate}:${phase}/base.sha`);
    expect(await replay.run()).toMatchObject({ status: "fail", head_exit: 0,
      problems: [`final tests on base: ${legacyDescriptor}: expected committed base.sha`] });
    const files = finalScope.map(({ file }) => file);
    expect(replay.checks.map(({ selection }) => selection)).toEqual([{ changed: files, deleted: [], changedLines: {}, extra: files }]);
  });

  it("reports the integrated pin and effective replay base, alongside exact check logs", async () => {
    const replay = phaseFixture();
    replay.set(upstreamPin, `${replay.base}\n`);
    const head = replay.candidate;
    expect(await replay.run()).toMatchObject({ status: "pass", replay_upstream: replay.base, replay_base: replay.base,
      head, red_commits: [{ label: "phase", sha: replay.producer, exit_code: 1 }], focused: { fixes: [] } });
    expect(replay.checks.map(({ log }) => log)).toEqual(["check-red-phase.log", "check-final-tests-on-base.log", "check-head.log"]
      .map((name) => join(replay.dir, name)));
    expect(replay.checks.map(({ expected, missingModules }) => ({ expected, missingModules }))).toEqual([
      { expected: [], missingModules: [] }, { expected: assertions, missingModules: [] }, { expected: [], missingModules: [] },
    ]);
    expect(replay.checks[1]).toMatchObject({ expected: assertions, overlay: head,
      legacy: { selected: witnesses }, selection: { extra: witnesses.map(({ file }) => file) } });
  });
});

describe("ordinary legacy proof boundaries", () => {
  const overlap = `final tests on base: ${legacyDescriptor}: legacy replay requires ordinary scope without overlapping replay declarations`;
  const invalidProducer = `final tests on base: ${legacyDescriptor}: legacy producer must be a tests-only red between the original base and candidate`;

  it.each(["replay-test-helpers.json", "replay-resolutions.json"])("rejects committed %s even after checkout deletion", async (file) => {
    const replay = phaseFixture();
    replay.set(file, "{}");
    replay.working.delete(join(replay.dir, file));
    expect(await replay.run()).toMatchObject({ status: "fail", problems: [overlap], head_exit: 0 });
  });

  it.each(["shared-test-input phase gates/test/fixtures/registry/gates.json", "ci-only other.test.ts",
    "implementation-story storybook/stories/example.stories.ts"])("rejects mixed scope with %s", async (directive) => {
    const replay = phaseFixture();
    replay.set("test-scope.txt", `${replay.scopeText(finalScope)}\n${directive}\n`);
    expect(await replay.run()).toMatchObject({ status: "fail", problems: [overlap], head_exit: 0 });
  });

  it.each(["scaffold.sha", "tdd-exempt.md"])("rejects a legacy phase with %s", async (name) => {
    const replay = phaseFixture();
    replay.set(name, replay.base);
    expect(await replay.run()).toMatchObject({ status: "fail", problems: [
      `final tests on base: ${legacyDescriptor}: legacy replay requires an ordinary phase without a scaffold or exemption`,
    ] });
  });

  it.each([["fix-1"], ["phase", "fix-1"]])("rejects a non-ordinary ledger starting with %s", async (...labels) => {
    const replay = phaseFixture();
    replay.set("red-commits", labels.map((label) => `${label} ${replay.producer}`).join("\n"));
    expect(await replay.run()).toMatchObject({ status: "fail",
      problems: [`final tests on base: ${legacyDescriptor}: expected one ordinary phase red record`] });
  });

  it.each(["producer", "candidate"] as const)("rejects a base pinned to the %s", async (revision) => {
    const replay = phaseFixture();
    replay.set("base.sha", replay[revision]);
    expect(await replay.run()).toMatchObject({ status: "fail", problems: [invalidProducer] });
  });

  it("rejects a tests-only producer on an unrelated branch", async () => {
    const replay = phaseFixture();
    replay.history.delete(`${replay.producer}:${replay.candidate}`);
    expect(await replay.run()).toMatchObject({ status: "fail", problems: [invalidProducer] });
  });

  it("rejects a producer that also changed implementation code", async () => {
    const replay = phaseFixture();
    replay.state.nonTest = "packages/elements/src/dialog.ts\0";
    expect(await replay.run()).toMatchObject({ status: "fail", problems: [invalidProducer] });
  });

  it.each(["base", "producer"] as const)("rejects an invalid upstream at the %s when main includes the red", async (pin) => {
    const replay = phaseFixture();
    replay.state.main = replay.producer;
    replay.set(upstreamPin, replay[pin]);
    expect(await replay.run()).toMatchObject({ status: "fail", problems: [
      `final tests on base: ${legacyDescriptor}: replay-upstream.sha must pin main integrated into HEAD without the phase's red commits`,
    ] });
  });

  it("requires both original witnesses in the final declaration", async () => {
    const replay = phaseFixture();
    const replaced = [...finalScope.slice(1), { file: `${testRoot}/other.test.ts`, project: "elements (chromium)" }];
    replay.set("test-scope.txt", replay.scopeText(replaced));
    expect(await replay.run({ head: { selected: replaced } })).toMatchObject({ status: "fail",
      problems: [`final tests on base: ${legacyDescriptor}: committed head test-scope.txt omits a producer witness`] });
  });

  it("reports missing producer assertions before attempting any base overlay", async () => {
    const replay = phaseFixture();
    expect(await replay.run({ red: { evidence: { status: "red", assertions: assertions.slice(1) } } })).toMatchObject({
      status: "fail", problems: [`final tests on base: ${legacyDescriptor}: producer did not reach all four assertions in the committed scope`],
    });
    expect(replay.checks.map(({ mode }) => mode)).toEqual(["red", "head"]);
  });

  it("reports independent base and head failures when the expected outcomes are reversed", async () => {
    const replay = phaseFixture();
    expect(await replay.run({ base: { evidence: { status: "green", assertions: [] } },
      head: { evidence: { status: "red", assertions }, selected: witnesses } })).toMatchObject({
      status: "fail", final_tests_on_base_exit: 0, head_exit: 1,
      problems: ["final tests on base: no failing assertion", "final tests on HEAD: tests failed"],
    });
  });

  it.each([5, 6])("rejects five completed files under a declaration of %i", async (size) => {
    const replay = phaseFixture();
    replay.set("test-scope.txt", replay.scopeText(finalScope.slice(0, size)));
    expect(await replay.run({ head: { selected: finalScope.slice(0, 5) } })).toMatchObject({ status: "fail",
      final_tests_on_base_exit: 1, head_exit: 2, problems: ["final tests on HEAD: HEAD did not complete all six committed test-scope.txt entries"] });
  });
});

describe("independent legacy head identity", () => {
  it.each(["setup", "worker"])("rejects a tracked observer substitution by the head %s", async (boundary) => {
    const replace = (cwd: string) => { write(join(cwd, scenario), "export const observed = 'substituted';"); };
    const replay = replayFixture("valid", boundary === "setup" ? { headSetup: replace } : { headWorker: replace });
    await replay.run();
    expect(replay.outputs).toMatchObject([{ status: "fail", head_exit: 2, focused: { head: {
      evidence: { status: "invalid", problem: `replay worktree failed: legacy replay tracked snapshot differs at ${scenario}` },
    } } }]);
    expect(replay.observations.map(({ mode }) => mode)).toEqual(boundary === "setup" ? ["red", "base"] : ["red", "base", "head"]);
  });

  it("checks the committed head on each run even when the earlier green result was reusable", async () => {
    let setups = 0;
    const replay = replayFixture("valid", { cacheHead: true, headSetup: (cwd) => {
      if (++setups === 2) write(join(cwd, adapter), "export const observe = () => 'wrong';");
    } });
    await replay.run();
    await replay.run();
    expect(replay.outputs).toMatchObject([{ status: "pass", head_exit: 0 }, { status: "fail", head_exit: 2, focused: {
      head: { resumed: false, evidence: { status: "invalid", problem: `replay worktree failed: legacy replay tracked snapshot differs at ${adapter}` } },
    } }]);
  });

  it.each(controls)("rejects substituting a declared sibling for $file in a six-file scope", async ({ file }) => {
    const replay = phaseFixture();
    const selected = finalScope.map((row) => row.file === file ? { ...row, file: join(dirname(file), "alternate.test.ts") } : row);
    replay.set("test-scope.txt", replay.scopeText(selected));
    expect(await replay.run({ head: { selected } })).toMatchObject({ status: "fail", head_exit: 2,
      problems: ["final tests on HEAD: HEAD did not complete all six committed test-scope.txt entries"] });
  });

  it.each(finalScope)("rejects moving $file to another registered project", async ({ file }) => {
    const replay = phaseFixture();
    const selected = finalScope.map((row) => row.file === file ? { ...row, project: "unrelated" } : row);
    expect(await replay.run({ head: { selected } })).toMatchObject({ status: "fail", head_exit: 2,
      problems: ["final tests on HEAD: HEAD did not complete all six committed test-scope.txt entries"] });
  });

  it("keeps the original controls mandatory while the historical base fails independently", async () => {
    const replay = phaseFixture();
    const selected = finalScope.map((row) => ({ ...row, project: "another" }));
    expect(await replay.run({ base: { evidence: { status: "green", assertions: [] } }, head: { selected } }))
      .toMatchObject({ status: "fail", final_tests_on_base_exit: 0, head_exit: 2 });
  });

  it("compares registered controls to the submitted scope even when the worker reports the intended files", async () => {
    const replay = phaseFixture();
    replay.set("test-scope.txt", replay.scopeText([...finalScope.slice(0, 5), { file: "alternate.test.ts", project: "another" }]));
    expect(await replay.run()).toMatchObject({ status: "fail", final_tests_on_base_exit: 1, head_exit: 2 });
  });

  it("rejects a matching five-file report when no producer inventory could be verified", async () => {
    const replay = phaseFixture();
    replay.files.delete(`${replay.candidate}:${phase}/base.sha`);
    const selected = finalScope.slice(0, 5);
    replay.set("test-scope.txt", replay.scopeText(selected));
    expect(await replay.run({ head: { selected } })).toMatchObject({ status: "fail", final_tests_on_base_exit: 2, head_exit: 2 });
  });

  it("accepts the registered head in a different discovery order", async () => {
    const replay = phaseFixture();
    expect(await replay.run({ head: { selected: [...finalScope].reverse() } })).toMatchObject({ status: "pass", head_exit: 0 });
  });
});
