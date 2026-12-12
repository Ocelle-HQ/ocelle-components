import { execFileSync } from "node:child_process";
import {
  chmodSync, closeSync, constants, existsSync, fstatSync, linkSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync,
  readSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync, type Stats,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { TestSpecification } from "vitest/node";
import { replayStoryWorker, runCheck } from "../bin/story-evidence.ts";
import type { CheckTools } from "../bin/story-evidence.ts";
import type { ToolRun } from "../lib/spawn.ts";
import { storyEvidenceKey, type StoryEvidence, type TestFile } from "../lib/test-evidence.ts";

vi.mock("node:fs", { spy: true });

const root = "/workspace/story-replay";
const temp = "/tmp/ocelle-story-sample";
const tested = `${temp}/checkout`;
const cacheDir = `${root}/reports/story-evidence`;
const key = "tested-input";
const cache = `${cacheDir}/${key}.json`;
const pendingCache = `${cache}.42.tmp`;
const log = `${root}/specs/001-answer/reviews/phase-1/check-head.log`;
const inputFile = `${temp}/selection.json`;
const outputFile = `${temp}/result.json`;
const revision = "a".repeat(40);
const changed = "test/answer.test.ts";
const deleted = "test/obsolete.test.ts";
const selection = {
  changed: [changed], deleted: [deleted], extra: ["test/form.test.ts"],
  changedLines: { [changed]: [{ start: 4, end: 4 }] },
};
const setup = "pnpm run setup:offline";
const answerFile = { project: "gates", file: changed };
const selected = [answerFile];
const green: StoryEvidence = { status: "green", assertions: [] };
const red: StoryEvidence = { status: "red", assertions: [{
  ...answerFile, test: "keeps the answer", source: { line: 4, occurrence: 1, text: "expect(answer).toBe(value);" },
  diagnostic: "expected old value to be the answer",
}] };
const missing: StoryEvidence = { status: "missing-module", assertions: [] };

type Check = Parameters<typeof runCheck>[0];
const check: Check = { mode: "head", revision, expected: [], missingModules: [], selection, log };

function outcome(exitCode: number | null = 0, stdout = "", stderr = ""): ToolRun {
  return { exitCode, stdout, stderr };
}

function cacheRecord(evidence: StoryEvidence = green, mode: Check["mode"] = "head", input = key) {
  const header = { mode, revision, input, selected, evidence, seconds: 3 };
  return { key: input, evidence, selected, log: `${JSON.stringify(header)}\ncached log\n` };
}

interface Options {
  readonly reusable?: boolean;
  readonly setupRun?: ToolRun;
  readonly workerRun?: ToolRun;
  readonly workerReport?: unknown;
  readonly absentReport?: boolean;
  readonly gitAddError?: boolean;
  readonly gitRemoveError?: boolean;
  readonly setupError?: boolean;
  readonly workerError?: boolean;
  readonly workerReadError?: boolean;
  readonly cacheLogError?: boolean;
  readonly renameError?: boolean;
}

function fixture(options: Options = {}) {
  const records = new Map<string, unknown>();
  const logText = new Map<string, string>();
  const events: { operation: string; args: unknown[] }[] = [];
  const record = (operation: string, ...args: unknown[]) => { events.push({ operation, args }); };
  let linked = false;
  let time = 1_000;
  const tools: CheckTools = {
    root, pid: 42,
    now: () => { const previous = time; time += 750; return previous; },
    key: (item, command) => { record("key", item, command); return { key, reusable: options.reusable ?? true }; },
    git: (args, cwd) => {
      record("git", args, cwd);
      if (args[0] === "worktree" && args[1] === "add") {
        if (options.gitAddError === true) throw new Error("could not attach tree");
        linked = true;
      } else if (args[0] === "worktree" && args[1] === "remove") {
        if (options.gitRemoveError === true) throw new Error("could not detach tree");
        linked = false;
      }
      return "";
    },
    tempDir: () => { record("tempDir"); return temp; },
    exists: (filename) => filename === tested ? linked : records.has(filename),
    readJson: (filename) => {
      record("readJson", filename);
      if (filename === outputFile && options.workerReadError === true) throw new SyntaxError("malformed worker JSON");
      if (!records.has(filename)) throw new Error("no saved evidence");
      return records.get(filename);
    },
    writeJson: (filename, value) => { record("writeJson", filename, value); records.set(filename, value); },
    writeLog: (filename, text) => {
      record("writeLog", filename, text);
      if (options.cacheLogError === true && text.startsWith("Reused")) throw new Error("cannot restore old log");
      logText.set(filename, text);
    },
    mkdir: (directory) => { record("mkdir", directory); },
    remove: (target, recursive) => { record("remove", target, recursive); records.delete(target); },
    rename: (temporary, final) => {
      record("rename", temporary, final);
      if (options.renameError === true) throw new Error("cannot publish evidence");
      records.set(final, records.get(temporary));
      records.delete(temporary);
    },
    setup: (command, cwd) => {
      record("setup", command, cwd);
      return options.setupError === true ? Promise.reject(new Error("setup interrupted")) : Promise.resolve(options.setupRun ?? outcome());
    },
    worker: (cwd, input, output) => {
      record("worker", cwd, input, output);
      if (options.workerError === true) return Promise.reject(new Error("worker interrupted"));
      if (options.absentReport !== true) records.set(output, options.workerReport ?? { evidence: green, selected });
      return Promise.resolve(options.workerRun ?? outcome());
    },
  };
  return { tools, records, logText, events };
}

describe("replay reuse", () => {
  it.each([
    { mode: "head", evidence: green },
    { mode: "base", evidence: missing },
    { mode: "scaffold", evidence: red },
    { mode: "fix", evidence: red },
    { mode: "red", evidence: red },
  ] satisfies readonly { mode: Check["mode"]; evidence: StoryEvidence }[])("reuses matching validated $mode evidence without a worktree", async ({ mode, evidence }) => {
    const { tools, records, logText, events } = fixture();
    const saved = cacheRecord(evidence, mode);
    const request = { ...check, mode };
    records.set(cache, saved);
    const result = await runCheck(request, setup, tools);
    expect(result).toEqual({ evidence, selected, input: key, seconds: 0.75, resumed: true });
    expect(logText.get(log)).toBe(`Reused completed evidence ${key}\n${saved.log}`);
    expect(events.map(({ operation }) => operation)).toEqual(["key", "readJson", "writeLog"]);
    expect(events[0]?.args).toEqual([request, setup]);
    expect(records.get(cache)).toBe(saved);
  });

  it.each([
    { label: "an absent record", cached: undefined },
    { label: "a stale key", cached: cacheRecord(green, "head", "old-input") },
    { label: "a corrupted cached selection", cached: { ...cacheRecord(), selected: [null] } },
    { label: "a malformed log envelope", cached: { ...cacheRecord(), log: "{truncated" } },
    { label: "a red record at head", cached: cacheRecord(red, "red") },
    { label: "a missing-module record at head", cached: cacheRecord(missing, "base") },
  ])("reruns and publishes fresh evidence for $label", async ({ cached }) => {
    const { tools, records, events } = fixture();
    if (cached !== undefined) records.set(cache, cached);
    expect(await runCheck(check, setup, tools)).toEqual({ evidence: green, selected, input: key, seconds: 0.75, resumed: false });
    expect(events).toContainEqual({ operation: "worker", args: [tested, inputFile, outputFile] });
    expect(events).toContainEqual({ operation: "rename", args: [pendingCache, cache] });
    expect(records.get(cache)).toMatchObject({ key, evidence: green, selected });
  });

  it("reruns when the saved log cannot be restored", async () => {
    const { tools, records, events, logText } = fixture({ cacheLogError: true });
    records.set(cache, cacheRecord());
    expect(await runCheck(check, setup, tools)).toMatchObject({ resumed: false, evidence: green });
    expect(events.map(({ operation }) => operation).filter((operation) => operation === "writeLog")).toHaveLength(2);
    expect(logText.get(log)).not.toContain("Reused completed evidence");
  });

  it("does not read or replace cache data when the runtime could not be pinned", async () => {
    const { tools, records, events } = fixture({ reusable: false });
    const saved = cacheRecord();
    records.set(cache, saved);
    expect(await runCheck(check, setup, tools)).toMatchObject({ resumed: false, evidence: green });
    expect(events).not.toContainEqual({ operation: "readJson", args: [cache] });
    expect(events).not.toContainEqual({ operation: "rename", args: [pendingCache, cache] });
    expect(records.get(cache)).toBe(saved);
  });
});

describe("cold replay boundaries", () => {
  it("restores an overlay, passes its selection to the actual worker path, sanitizes logs and publishes atomically", async () => {
    const overlay = "b".repeat(40);
    const mode = "scaffold";
    const request: Check = { ...check, mode, overlay, expected: red.assertions, missingModules: ["src/answer.ts"] };
    const { tools, records, logText, events } = fixture({
      workerReport: { evidence: red, selected },
      workerRun: outcome(0, `using ${tested}/test\n`, `from ${root}/gates\n`),
    });
    const install = vi.fn<CheckTools["setup"]>(tools.setup);
    const worker = vi.fn<CheckTools["worker"]>(tools.worker);
    expect(await runCheck(request, setup, { ...tools, setup: install, worker }))
      .toEqual({ evidence: red, selected, input: key, seconds: 0.75, resumed: false });
    expect(install.mock.calls).toStrictEqual([[setup, tested]]);
    expect(worker.mock.calls).toStrictEqual([[tested, inputFile, outputFile]]);
    expect(events.slice(0, 8)).toEqual([
      { operation: "key", args: [request, setup] },
      { operation: "readJson", args: [cache] },
      { operation: "tempDir", args: [] },
      { operation: "git", args: [["worktree", "add", "--quiet", "--detach", tested, revision], undefined] },
      { operation: "git", args: [["restore", `--source=${overlay}`, "--worktree", "--", changed], tested] },
      { operation: "remove", args: [`${tested}/${deleted}`, undefined] },
      { operation: "setup", args: [setup, tested] },
      { operation: "writeJson", args: [inputFile, { ...selection, mode, expected: red.assertions, missingModules: ["src/answer.ts"] }] },
    ]);
    const header = { mode, revision, overlay, input: key, selected, evidence: red, seconds: 0.75 };
    const expectedLog = `${JSON.stringify(header)}\nusing <worktree>/test\nfrom <repository>/gates\n`;
    expect(logText.get(log)).toBe(expectedLog);
    expect(events.slice(-6)).toEqual([
      { operation: "git", args: [["worktree", "remove", "--force", tested], undefined] },
      { operation: "remove", args: [temp, true] },
      { operation: "writeLog", args: [log, expectedLog] },
      { operation: "mkdir", args: [cacheDir] },
      { operation: "writeJson", args: [pendingCache, { key, evidence: red, log: expectedLog, selected }] },
      { operation: "rename", args: [pendingCache, cache] },
    ]);
    expect(records.has(pendingCache)).toBe(false);
    expect(records.get(cache)).toEqual({ key, evidence: red, log: expectedLog, selected });
  });

  it("skips overlay restoration when there are no changed files, while still applying deletions", async () => {
    const { tools, events } = fixture();
    const request = { ...check, overlay: "b".repeat(40), selection: { ...selection, changed: [] } };
    await runCheck(request, setup, tools);
    expect(events.filter(({ operation }) => operation === "git").map(({ args }) => args)).toEqual([
      [["worktree", "add", "--quiet", "--detach", tested, revision], undefined],
      [["worktree", "remove", "--force", tested], undefined],
    ]);
    expect(events).toContainEqual({ operation: "remove", args: [`${tested}/${deleted}`, undefined] });
  });

  it("tests HEAD without restoring or deleting files from the phase selection", async () => {
    const { tools, events } = fixture();
    await runCheck(check, setup, tools);
    expect(events.filter(({ operation }) => operation === "git" || operation === "remove")).toEqual([
      { operation: "git", args: [["worktree", "add", "--quiet", "--detach", tested, revision], undefined] },
      { operation: "git", args: [["worktree", "remove", "--force", tested], undefined] },
      { operation: "remove", args: [temp, true] },
    ]);
  });

  it("still removes the scratch directory when git cleanup fails", async () => {
    const { tools, events, records } = fixture({ gitRemoveError: true });
    expect(await runCheck(check, setup, tools)).toMatchObject({ evidence: green });
    expect(events).toContainEqual({ operation: "git", args: [["worktree", "remove", "--force", tested], undefined] });
    expect(events).toContainEqual({ operation: "remove", args: [temp, true] });
    expect(records.has(cache)).toBe(true);
  });

  it("leaves the earlier committed cache unchanged if the atomic rename fails", async () => {
    const { tools, events, records, logText } = fixture({ renameError: true });
    const original = cacheRecord(green, "head", "older-cache");
    records.set(cache, original);
    await expect(runCheck(check, setup, tools)).rejects.toThrow("cannot publish evidence");
    expect(records.get(cache)).toBe(original);
    expect(records.get(pendingCache)).toMatchObject({ key, evidence: green });
    expect(events).toContainEqual({ operation: "remove", args: [temp, true] });
    expect(logText.has(log)).toBe(true);
  });
});

describe("failed subprocesses or worker evidence", () => {
  it("reports failed setup plus sanitized output and does not launch tests", async () => {
    const { tools, events, records, logText } = fixture({ setupRun: outcome(2, "installing\n", `cannot use ${tested}/node_modules`) });
    expect(await runCheck(check, setup, tools)).toMatchObject({
      evidence: { status: "invalid", assertions: [], problem: "worktree setup failed" }, selected: [],
    });
    expect(logText.get(log)).toContain("installing\ncannot use <worktree>/node_modules");
    expect(events.map(({ operation }) => operation)).not.toContain("worker");
    expect(records.has(cache)).toBe(false);
    expect(events).toContainEqual({ operation: "remove", args: [temp, true] });
  });

  it.each([
    { label: "a killed child", options: { workerRun: outcome(null, "", "terminated") }, problem: "focused Vitest worker failed (exit null)" },
    { label: "a failed child", options: { workerRun: outcome(1) }, problem: "focused Vitest worker failed (exit 1)" },
    { label: "an absent report", options: { absentReport: true }, problem: "focused Vitest worker failed (exit 0)" },
    { label: "a setup exception", options: { setupError: true }, problem: "replay worktree failed: setup interrupted" },
    { label: "a worker exception", options: { workerError: true }, problem: "replay worktree failed: worker interrupted" },
    { label: "malformed JSON", options: { workerReadError: true }, problem: "replay worktree failed: malformed worker JSON" },
  ] satisfies readonly { label: string; options: Options; problem: string }[])("cleans up and does not cache $label", async ({ options, problem }) => {
    const { tools, events, records } = fixture(options);
    expect(await runCheck(check, setup, tools)).toMatchObject({ evidence: { status: "invalid", assertions: [], problem } });
    expect(events).toContainEqual({ operation: "git", args: [["worktree", "remove", "--force", tested], undefined] });
    expect(events).toContainEqual({ operation: "remove", args: [temp, true] });
    expect(records.has(cache)).toBe(false);
  });

  it("removes the scratch directory even when the git checkout never attached", async () => {
    const { tools, events, records } = fixture({ gitAddError: true });
    expect(await runCheck(check, setup, tools)).toMatchObject({
      evidence: { status: "invalid", problem: "replay worktree failed: could not attach tree" },
    });
    expect(events).not.toContainEqual({ operation: "git", args: [["worktree", "remove", "--force", tested], undefined] });
    expect(events).toContainEqual({ operation: "remove", args: [temp, true] });
    expect(records.has(cache)).toBe(false);
  });

  it("writes structured evidence with empty subprocess output when checkout fails before setup", async () => {
    const { tools, logText } = fixture({ gitAddError: true });
    const { evidence } = await runCheck(check, setup, tools);
    const header = { mode: "head", revision, input: key, selected: [], evidence, seconds: 0.75 };
    expect(logText.get(log)).toBe(`${JSON.stringify(header)}\n`);
  });

  it.each([
    { label: "an empty successful selection", report: { evidence: green, selected: [] } },
    { label: "a missing selection", report: { evidence: green } },
    { label: "a duplicated selection", report: { evidence: green, selected: [...selected, ...selected] } },
    { label: "a red report with no assertion", report: { evidence: { status: "red", assertions: [] }, selected } },
    { label: "an assertion in an unreported file", report: { evidence: red, selected: [{ project: "gates", file: "other.test.ts" }] } },
    { label: "an unknown status", report: { evidence: { status: "queued", assertions: [] }, selected } },
    { label: "an invalid status without a diagnostic", report: { evidence: { status: "invalid", assertions: [] }, selected: [] } },
  ])("does not accept a worker that emits $label", async ({ report }) => {
    const { tools, records } = fixture({ workerReport: report });
    expect(await runCheck(check, setup, tools)).toMatchObject({
      evidence: { status: "invalid", assertions: [], problem: "focused Vitest worker returned incomplete evidence" }, selected: [],
    });
    expect(records.has(cache)).toBe(false);
  });

  it("retains a structured invalid diagnostic without publishing it", async () => {
    const evidence: StoryEvidence = { status: "invalid", assertions: [], problem: "the phase changed no runnable test file" };
    const { tools, records } = fixture({ workerReport: { evidence, selected: [] } });
    expect(await runCheck(check, setup, tools)).toMatchObject({ evidence, selected: [] });
    expect(records.has(cache)).toBe(false);
  });
});

describe("replay cache outcome matrix", () => {
  const invalid: StoryEvidence = { status: "invalid", assertions: [], problem: "unrelated collection failure" };
  const statuses = [green, red, missing, invalid];
  const eligible: Record<Check["mode"], readonly StoryEvidence["status"][]> = {
    head: ["green"],
    red: ["red"],
    base: ["red", "missing-module"],
    scaffold: ["red"],
    fix: ["red"],
  };
  const cases = (Object.keys(eligible) as Check["mode"][]).flatMap((mode) =>
    statuses.map((evidence) => ({ mode, evidence, status: evidence.status, cacheable: eligible[mode].includes(evidence.status) })));

  it.each(cases)("publishes completed $mode evidence with status $status only when reusable", async ({ mode, evidence, cacheable }) => {
    const { tools, records, events } = fixture({ workerReport: { evidence, selected } });
    const replay = await runCheck({ ...check, mode }, setup, tools);
    expect(replay).toMatchObject({ evidence, resumed: false });
    expect(records.has(cache)).toBe(cacheable);
    expect(events.some(({ operation }) => operation === "rename")).toBe(cacheable);
  });

  it.each([
    { mode: "base", saved: cacheRecord(green, "head") },
    { mode: "fix", saved: cacheRecord(green, "head") },
    { mode: "red", saved: cacheRecord(missing, "base") },
    { mode: "scaffold", saved: cacheRecord(missing, "base") },
  ] as const)("runs the worker if a completed cache contains an inadmissible $mode outcome", async ({ mode, saved }) => {
    const { tools, records, events } = fixture({ workerReport: { evidence: red, selected } });
    records.set(cache, saved);
    expect(await runCheck({ ...check, mode }, setup, tools)).toMatchObject({ evidence: red, resumed: false });
    expect(events).toContainEqual({ operation: "worker", args: [tested, inputFile, outputFile] });
  });
});

it("does not start any work when an execution request carries both replay modes", async () => {
  const { tools, events } = fixture();
  await expect(runCheck({ ...check, causal: { comparator: revision, fixtures: [] }, testHelperOverlays: [] }, setup, tools))
    .rejects.toThrow("a replay lane cannot combine causal inputs and historical test helpers");
  expect(events).toEqual([]);
});

describe("causal replay restoration boundary", () => {
  const data = "gates/test/fixtures/registry/gates.json";
  const ordinary = "test/answer.test.ts";
  const comparator = "b".repeat(40);
  const oldBlob = "8".repeat(40);
  const newBlob = "9".repeat(40);
  const ordinaryBlob = "c".repeat(40);
  const wrong = "d".repeat(40);
  const request = {
    ...check, mode: "red" as const, selection: { changed: [data], deleted: [], extra: [ordinary], changedLines: {}, causal: true as const },
    causal: { comparator, fixtures: [{ path: data, oldBlob, newBlob }] },
  };
  const tree = (blob: string, format: "index" | "tree") => ([[data, blob], [ordinary, ordinaryBlob]] as const)
    .map(([name, oid]) => format === "index" ? `100644 ${oid} 0\t${name}\0` : `100644 blob ${oid}\t${name}\0`).join("");

  it.each([
    { label: "wrong old object identity", parentBlob: wrong, candidateBlob: newBlob, restored: oldBlob, extra: false, problem: /object identity/i },
    { label: "wrong new object identity", parentBlob: oldBlob, candidateBlob: wrong, restored: oldBlob, extra: false, problem: /object identity/i },
    { label: "the omitted restoration", parentBlob: oldBlob, candidateBlob: newBlob, restored: newBlob, extra: false, problem: /tracked snapshot/i },
    { label: "an extra tracked path", parentBlob: oldBlob, candidateBlob: newBlob, restored: oldBlob, extra: true, problem: /tracked index/i },
  ])("rejects $label before executing tests", async ({ parentBlob, candidateBlob, restored, extra, problem }) => {
    const { tools: simulated, events } = fixture({ reusable: false });
    let restoredData = candidateBlob;
    const tools = {
      ...simulated,
      git: (args: readonly string[], cwd?: string) => {
        if (args[0] === "ls-tree") return tree(args.includes(comparator) ? parentBlob : candidateBlob, "tree");
        if (args[0] === "ls-files") return tree(candidateBlob, "index") + (extra ? `100644 ${wrong} 0\ttest/extra.ts\0` : "");
        if (args[0] === "--literal-pathspecs" && args[1] === "restore") restoredData = restored;
        return simulated.git(args, cwd);
      },
      workingBlob: (_cwd: string, target: string) => ({
        mode: "100644", oid: target === data ? restoredData : ordinaryBlob,
      }),
    };
    const result = await runCheck(request, setup, tools);
    expect({ evidence: result.evidence, workers: events.filter(({ operation }) => operation === "worker") })
      .toMatchObject({ evidence: { status: "invalid", assertions: [] }, workers: [] });
    expect(result.evidence.problem).toMatch(problem);
  });

  it("does not resume or publish ordinary cache evidence for a causal check", async () => {
    const { tools, records, events } = fixture();
    const cached = cacheRecord(red, "red");
    records.set(cache, cached);
    const result = await runCheck(request, setup, {
      ...tools,
      git: (args, cwd) => args[0] === "ls-tree" ? tree(newBlob, "tree") : tools.git(args, cwd),
    });
    expect(result).toMatchObject({ resumed: false, evidence: { status: "invalid", assertions: [] } });
    expect(result.evidence.problem).toMatch(/object identity/i);
    expect(events.filter(({ operation }) => ["key", "readJson", "worker", "rename"].includes(operation))).toEqual([]);
    expect(events).toContainEqual({ operation: "remove", args: [temp, true] });
    expect(records.get(cache)).toEqual(cached);
  });
});

describe("causal worker discovery and observation", () => {
  const inventory = [
    { project: "other-project", file: "test/a.test.ts" },
    { project: "gates", file: "test/z.test.ts" },
    { project: "gates", file: "test/a.test.ts" },
  ] as const;
  const sorted = [inventory[2], inventory[1], inventory[0]];
  type Runner = Parameters<typeof replayStoryWorker>[3];
  type WorkerContext = Parameters<Parameters<Runner>[1]>[0];

  async function replay(overrides: Readonly<Record<string, unknown>>, isolated: boolean, discovered: readonly TestFile[] = inventory) {
    const directory = mkdtempSync(join(tmpdir(), "ocelle-replay-worker-test-"));
    try {
      const pending = join(directory, "selection.json");
      const receipt = join(directory, "result.json");
      const cache = join(directory, "private-cache");
      mkdirSync(join(directory, "test"));
      for (const file of new Set(discovered.map((entry) => entry.file))) {
        writeFileSync(join(directory, file), "it('reads the fixture', () => {\n  expect(parsed).toBe(expected);\n});\n");
      }
      writeFileSync(pending, JSON.stringify({
        changed: [], deleted: [], extra: discovered.map(({ file }) => file), changedLines: {},
        mode: "red", causal: true, expected: [], missingModules: [], ...overrides,
        ...(isolated ? { cacheDir: cache } : {}),
      }));
      const specs = discovered.map((entry) => ({ moduleId: join(directory, entry.file), project: { name: entry.project } }));
      const dispatched: { project: string; file: string }[][] = [];
      const options: unknown[][] = [];
      const context = {
        globTestSpecifications: () => Promise.resolve(specs),
        runTestSpecifications: (picked: readonly TestSpecification[]) => {
          dispatched.push(picked.map((spec) => ({ project: spec.project.name, file: spec.moduleId.slice(directory.length + 1) })));
          const test = {
            fullName: "reads the fixture", location: { line: 1 },
            result: () => ({ state: "passed" }), diagnostic: () => ({ duration: 2 }),
          };
          return Promise.resolve({
            testModules: picked.map((spec) => ({
              project: spec.project, moduleId: spec.moduleId, state: () => "passed", errors: () => [],
              children: { allTests: () => [test] },
            })),
            unhandledErrors: [],
          });
        },
      } as unknown as WorkerContext;
      const run: Runner = (cwd, operation, ...settings) => {
        options.push([cwd, ...settings]);
        return operation(context);
      };
      await replayStoryWorker(directory, pending, receipt, run);
      const result: unknown = JSON.parse(readFileSync(receipt, "utf8"));
      return { result, dispatched, options, directory, cache };
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }

  it("requires a changed consumer for direct head proof even when the scope includes its file", async () => {
    const source = { line: 2, occurrence: 1, text: "expect(parsed).toBe(expected);" };
    const expected = [{ ...inventory[0], test: "reads the fixture", source }];
    const direct = (file: string) => replay({ mode: "head", causal: false, expected, changed: [file] }, false);
    expect((await direct(inventory[0].file)).result).toEqual({ evidence: green, selected: inventory });
    expect((await direct(inventory[1].file)).result).toEqual({
      evidence: { status: "invalid", assertions: [], problem: "expected assertion test or source missing or ambiguous in the replay" },
      selected: inventory,
    });
  });

  it("reads a helper outside the changed and expected consumer paths before accepting head", async () => {
    const source = { line: 2, occurrence: 1, text: "expect(parsed).toBe(expected);" };
    const assertion = { ...inventory[0], test: "reads the fixture", source };
    const helper = { ...source, file: inventory[1].file };
    const verify = async (text: string) => (await replay({
      mode: "head", expected: [{ ...assertion, helper: { ...helper, text } }],
    }, true)).result;
    expect(await verify(source.text)).toEqual({ evidence: green, selected: inventory });
    expect(await verify("expect(parsed).toBe(other);")).toMatchObject({
      evidence: { status: "invalid", problem: /source/i },
    });
  });

  it("discovers the exact inventory without dispatching any test and supplies the private cache", async () => {
    const { result, dispatched, options, directory, cache } = await replay({ capture: "discovery" }, true);
    expect(result).toEqual({ evidence: green, selected: inventory });
    expect(dispatched).toEqual([]);
    expect(options).toEqual([[directory, true, cache]]);
  });

  it("executes an observation in project and file order and preserves discovery identity order", async () => {
    const { result, dispatched, options, directory, cache } = await replay({ capture: "observation", expectedInventory: sorted }, true);
    expect(dispatched).toEqual([sorted]);
    expect(options).toEqual([[directory, true, cache]]);
    expect(result).toEqual({
      selected: inventory, sources: {}, run: {
        errors: [], files: sorted.map((file) => ({
          ...file, state: "passed", errors: [], durationMs: 2,
          tests: [{ name: "reads the fixture", state: "passed", startLine: 1, errors: [] }],
        })),
      },
    });
  });

  it("refuses a changed project identity before starting observation", async () => {
    const expectedInventory = inventory.map((file) => file.project === "other-project" ? { ...file, project: "formerly-assigned" } : file);
    const { result, dispatched } = await replay({ capture: "observation", expectedInventory }, true);
    expect(result).toEqual({
      selected: [], evidence: { status: "invalid", assertions: [], problem: "causal observation inventory differs from discovery" },
    });
    expect(dispatched).toEqual([]);
  });

  const composed = { project: 'gates ["caf\u00e9"]', file: "test/a.test.ts" };
  const decomposed = { ...composed, project: 'gates ["cafe\u0301"]' };
  const repeatedInventory = [composed, decomposed, composed];

  it("accepts an exact worker inventory permutation with repeated file identities", async () => {
    const expectedInventory = [decomposed, composed, composed];
    const { result, dispatched, options, directory, cache } = await replay({ capture: "observation", expectedInventory }, true, repeatedInventory);
    expect(result).toMatchObject({ selected: repeatedInventory, sources: {}, run: { errors: [] } });
    expect(dispatched).toHaveLength(1);
    expect(dispatched[0]).toHaveLength(repeatedInventory.length);
    expect(dispatched[0]?.filter(({ project }) => project === composed.project)).toEqual([composed, composed]);
    expect(dispatched[0]?.filter(({ project }) => project === decomposed.project)).toEqual([decomposed]);
    expect(options).toEqual([[directory, true, cache]]);
  });

  it.each([
    { label: "different Unicode code units", discovered: [composed], expected: [decomposed] },
    { label: "the same identities with different multiplicities", discovered: repeatedInventory, expected: [decomposed, composed, decomposed] },
    { label: "a missing occurrence of a known identity", discovered: repeatedInventory, expected: [composed, decomposed] },
  ])("rejects an exact worker inventory mismatch with $label", async ({ discovered, expected }) => {
    const { result, dispatched } = await replay({ capture: "observation", expectedInventory: expected }, true, discovered);
    expect(result).toEqual({ selected: [], evidence: { status: "invalid", assertions: [], problem: "causal observation inventory differs from discovery" } });
    expect(dispatched).toEqual([]);
  });

  it("keeps ordinary worker dispatch in inventory order with the normal cache option", async () => {
    const { result, dispatched, options, directory } = await replay({}, false);
    expect(result).toEqual({ evidence: green, selected: inventory });
    expect(dispatched).toEqual([inventory]);
    expect(options).toEqual([[directory, true]]);
  });
});

it("exposes exactly the historical helper file to setup and records its overlay identity", async () => {
  const scratch = mkdtempSync(join(tmpdir(), "story-helper-replay-"));
  const repository = join(scratch, "repository");
  const worktreeParent = join(scratch, "runner");
  const worktree = join(worktreeParent, "checkout");
  const file = "test/answer.test.ts";
  const source = (value: string) => `function answer(): string { return "${value}"; }\n`;
  const contents = source("historical");
  const candidate = source("final");
  const git = (args: readonly string[], cwd = repository) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  try {
    mkdirSync(join(repository, "test"), { recursive: true });
    mkdirSync(worktreeParent);
    git(["init", "--quiet"]);
    git(["config", "user.name", "Replay fixture"]);
    git(["config", "user.email", "replay-fixture@example.com"]);
    git(["config", "commit.gpgsign", "false"]);
    const commit = (text: string, value: string) => {
      writeFileSync(join(repository, file), text);
      git(["add", "--", file]);
      git(["commit", "--quiet", "-s", "-m", value]);
      return git(["rev-parse", "HEAD"]);
    };
    const base = commit(source("base"), "phase base");
    const producer = commit(contents, "signed historical helper");
    const final = commit(candidate, "signed final witness");
    const producerBlob = git(["rev-parse", `${producer}:${file}`]);
    const info = { label: "phase", path: file, helpers: ["answer"], producer,
      producerBlob, finalBlob: git(["rev-parse", `${final}:${file}`]), effectiveBlob: producerBlob,
    };
    const { tools, records, logText } = fixture({ reusable: false });
    let setupBytes = "";
    const historicalCheck = { ...check, mode: "base" as const, revision: base, overlay: final,
      expected: red.assertions, selection: { ...selection, deleted: [], extra: [] }, testHelperOverlays: [{ ...info, contents }],
    };
    const result = await runCheck(historicalCheck, setup, {
      ...tools, root: repository, git, tempDir: () => worktreeParent,
      exists: (path) => path === worktree ? existsSync(path) : records.has(path),
      remove: (path, recursive) => { rmSync(path, { force: true, ...(recursive === undefined ? {} : { recursive }) }); },
      setup: (_command, cwd) => {
        setupBytes = readFileSync(join(cwd, file), "utf8");
        return Promise.resolve(outcome());
      },
      worker: (_cwd, _input, output) => {
        records.set(output, { evidence: red, selected });
        return Promise.resolve(outcome());
      },
    });
    expect(result.evidence.status).toBe("red");
    expect(setupBytes).toBe(contents);
    const receipt = JSON.parse(logText.get(log)?.split("\n", 1)[0] ?? "{}") as { readonly testHelperOverlays?: unknown };
    expect(receipt).toMatchObject({ mode: "base", revision: base, overlay: final });
    expect(receipt.testHelperOverlays).toEqual([info]);
    expect(git(["show", `${final}:${file}`])).toBe(candidate.trim());
    expect(existsSync(worktree)).toBe(false);
  } finally {
    rmSync(scratch, { force: true, recursive: true });
  }
});

it("refuses a replay destination with two local inode links", async () => {
  const { createRequire } = await import("node:module");
  const require = createRequire(import.meta.url);
  const { materializeTestHelpers } = await import(require.resolve("../lib/story-test-overlay.ts")) as typeof import("../lib/story-test-overlay.ts");
  const worktree = mkdtempSync(join(tmpdir(), "story-helper-inode-"));
  const file = "test/answer.test.ts";
  const destination = join(worktree, file);
  const localAlias = join(worktree, "test/answer-local.txt");
  const contents = 'function answer(): string { return "fixture"; }\n';
  try {
    const blob = execFileSync("git", ["hash-object", "--stdin"], { cwd: worktree, encoding: "utf8", input: contents }).trim();
    const overlay = { label: "phase", path: file, helpers: ["answer"], producer: revision,
      producerBlob: blob, finalBlob: blob, effectiveBlob: blob, contents };
    mkdirSync(join(worktree, "test"));
    writeFileSync(destination, contents);
    linkSync(destination, localAlias);
    expect(statSync(destination).nlink).toBe(2);
    // Keep both fixture names on the same inert bytes even when running the unguarded writer.
    expect(() => { materializeTestHelpers(worktree, [overlay]); }).toThrow("single-link");
    expect(readFileSync(destination, "utf8")).toBe(contents);
    expect(readFileSync(localAlias, "utf8")).toBe(contents);
  } finally {
    rmSync(worktree, { force: true, recursive: true });
  }
});

describe("material used by a projected fix", () => {
  type ChangedMetadata = (stats: Stats) => Partial<Stats>;
  const openedMetadata: Partial<Record<string, ChangedMetadata>> = {
    "opened a non-regular file": () => ({ isFile: () => false }),
    "opened a different device": ({ dev }) => ({ dev: dev + 1 }),
    "opened a different inode": ({ ino }) => ({ ino: ino + 1 }),
  };
  const finalMetadata: Partial<Record<string, ChangedMetadata>> = {
    "path becomes non-regular": () => ({ isFile: () => false }),
    "path changes device": ({ dev }) => ({ dev: dev + 1 }),
    "path changes inode": ({ ino }) => ({ ino: ino + 1 }),
    "path changes size": ({ size }) => ({ size: size + 1 }),
    "path changes modification time": ({ mtimeMs }) => ({ mtimeMs: mtimeMs + 1 }),
    "path gains execute permission": ({ mode }) => ({ mode: mode | 0o100 }),
  };
  const refused = { point: "before setup", expectedSetup: 0, expectedWorker: 0 } as const;
  const cases = [
    { change: "none", point: "accepted", expectedSetup: 1, expectedWorker: 1, reads: 6, opens: 3 },
    { change: "overlay bytes", ...refused, reads: 2, opens: 1 },
    { change: "aliased parent", ...refused, reads: 0, opens: 0 },
    { change: "directory in place of material", ...refused, reads: 0, opens: 0 },
    { change: "unsupported declared material mode", ...refused, reads: 0, opens: 0 },
    { change: "executable file", ...refused, reads: 0, opens: 1 },
    { change: "missing file", ...refused, reads: 0, opens: 0 },
    { change: "setup bytes", point: "after setup", expectedSetup: 1, expectedWorker: 0, reads: 4, opens: 2 },
    { change: "setup HEAD", point: "after setup", expectedSetup: 1, expectedWorker: 0, reads: 2, opens: 1 },
    { change: "worker bytes", point: "after worker", expectedSetup: 1, expectedWorker: 1, reads: 6, opens: 3 },
    { change: "replacement at the size limit", point: "accepted", expectedSetup: 1, expectedWorker: 1, bytes: 512 * 1024, reads: 6, opens: 3 },
    { change: "replacement one byte over the size limit", ...refused, bytes: 512 * 1024 + 1, reads: 0, opens: 1 },
    ...Object.keys(openedMetadata).map((change) => ({ change, ...refused, reads: 0, opens: 1 })),
    ...Object.keys(finalMetadata).map((change) => ({ change, ...refused, reads: 2, opens: 1 })),
    { change: "path becomes an alias after reading", ...refused, reads: 2, opens: 1 },
    { change: "material grows into the extra byte", ...refused, reads: 1, opens: 1 },
    { change: "material is truncated during read", ...refused, reads: 1, opens: 1 },
  ] as const;

  it.each(cases)("$change yields $point", async (testCase) => {
    const { change, point, expectedSetup, expectedWorker } = testCase;
    const { createHash } = await import("node:crypto");
    const scratch = realpathSync(mkdtempSync(join(tmpdir(), "story-fix-material-")));
    const worktreeParent = join(scratch, "replay");
    const worktree = join(worktreeParent, "checkout");
    const path = change === "overlay bytes" ? changed : "src/progress.ts";
    const destination = join(worktree, path);
    const original = "bytes" in testCase ? `${"x".repeat(testCase.bytes - 1)}\n` : "reviewed\n";
    const different = "modified\n";
    const sha256 = createHash("sha256").update(change === "material is truncated during read" ? "" : original).digest("hex");
    const blob = createHash("sha1").update(`blob ${String(Buffer.byteLength(original))}\0`).update(original).digest("hex");
    const overlay = "b".repeat(40);
    let worktreeHead = revision;
    const { tools, records, logText, events } = fixture({ reusable: true });
    const install = vi.fn<CheckTools["setup"]>(() => {
      if (change === "setup bytes") writeFileSync(destination, different);
      if (change === "setup HEAD") worktreeHead = overlay;
      return Promise.resolve(outcome());
    });
    const worker = vi.fn<CheckTools["worker"]>((_cwd, _input, output) => {
      records.set(output, { evidence: red, selected });
      if (change === "worker bytes") writeFileSync(destination, different);
      return Promise.resolve(outcome(0, "observed worker output\n"));
    });
    const workerEnvironment = { CI: "true" };
    const replay: NonNullable<Check["replay"]> = {
      identity: "exact projected fix manifest",
      workerEnvironment,
      git: (args) => {
        if (args[0] !== "worktree") throw new Error("expected a replay worktree operation");
        if (args[1] === "add") {
          if (change === "aliased parent") {
            mkdirSync(join(worktree, "resolved"), { recursive: true });
            symlinkSync("resolved", dirname(destination), "dir");
          } else {
            mkdirSync(dirname(destination), { recursive: true });
          }
          if (change === "directory in place of material") mkdirSync(destination);
          else if (change !== "missing file") writeFileSync(destination, original, { mode: 0o600 });
          if (change === "executable file") chmodSync(destination, 0o700);
        } else if (args[1] === "remove") {
          rmSync(worktree, { recursive: true });
        } else {
          throw new Error("unexpected replay worktree operation");
        }
        return "";
      },
      workerGit: (args, cwd) => {
        if (cwd !== worktree) throw new Error("expected the projected worktree");
        if (args[0] === "restore" && change === "overlay bytes") {
          writeFileSync(destination, different);
          return "";
        }
        if (args.join(" ") !== "rev-parse --verify HEAD") throw new Error("expected an exact HEAD query");
        const opened = openedMetadata[change];
        const atPath = finalMetadata[change];
        if (opened !== undefined) {
          const stats = statSync(destination);
          vi.mocked(fstatSync).mockReturnValueOnce(Object.assign(stats, opened(stats)));
        }
        if (atPath !== undefined) {
          const stats = statSync(destination);
          vi.mocked(lstatSync).mockReturnValueOnce(statSync(destination)).mockReturnValueOnce(Object.assign(stats, atPath(stats)));
        }
        if (change === "path becomes an alias after reading") {
          vi.mocked(realpathSync).mockReturnValueOnce(destination).mockReturnValueOnce(`${destination}.alias`);
        }
        if (change === "material grows into the extra byte") vi.mocked(readSync).mockReturnValueOnce(Buffer.byteLength(original) + 1);
        if (change === "material is truncated during read") vi.mocked(readSync).mockReturnValueOnce(0);
        return `${worktreeHead}\n`;
      },
    };
    const request: Check = {
      ...check, mode: "fix", expected: red.assertions, replay,
      ...(change === "overlay bytes" ? { overlay } : {}),
      resolvedFixPaths: [{ path, file: "reviewed-progress.txt", mode: change === "unsupported declared material mode" ? "100755" : "100644", blob, sha256 }],
    };
    const input = storyEvidenceKey({ coldReplay: replay.identity, key });
    const cachedPath = join(scratch, "reports", "story-evidence", `${input}.json`);
    const seeded = cacheRecord(red, "fix", input);
    records.set(cachedPath, seeded);

    try {
      vi.clearAllMocks();
      const result = await runCheck(request, setup, {
        ...tools, root: scratch, tempDir: () => worktreeParent,
        exists: (file) => file === worktree ? existsSync(file) : records.has(file),
        remove: (file, recursive) => { rmSync(file, { force: true, ...(recursive === undefined ? {} : { recursive }) }); },
        setup: install, worker,
      });
      const logLine = logText.get(log)?.split("\n", 1)[0] ?? "{}";
      const receipt = JSON.parse(logLine) as unknown;
      const failure = change === "setup HEAD" ? "declared resolved fix snapshot" : `declared resolved file ${path}`;
      const expected = point === "accepted" ? { evidence: red, selected } : {
        evidence: { status: "invalid", assertions: [], problem: `replay worktree failed: ${failure} changed ${point}` },
        selected: [],
      };
      expect(result).toMatchObject({ ...expected, input, resumed: false });
      expect(receipt).toMatchObject({ ...expected, mode: "fix", revision, input });
      expect(install.mock.calls).toStrictEqual(expectedSetup === 0 ? [] : [[setup, worktree, workerEnvironment]]);
      expect(worker.mock.calls).toStrictEqual(expectedWorker === 0 ? [] : [
        [worktree, join(worktreeParent, "selection.json"), join(worktreeParent, "result.json"), workerEnvironment],
      ]);
      expect(logText.get(log)?.includes("observed worker output")).toBe(expectedWorker === 1);
      expect(events).not.toContainEqual({ operation: "readJson", args: [cachedPath] });
      expect(events.some(({ operation }) => operation === "rename")).toBe(false);
      expect(records.get(cachedPath)).toBe(seeded);
      expect(existsSync(worktree)).toBe(false);
      const descriptors = vi.mocked(openSync).mock.results.flatMap(({ type, value }) => {
        const descriptor: unknown = value;
        return type === "return" && typeof descriptor === "number" ? [[descriptor]] : [];
      });
      const readFlags = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;
      expect(vi.mocked(openSync).mock.calls.filter(([file, flags]) => file === destination && flags === readFlags)).toHaveLength(testCase.opens);
      expect(vi.mocked(readSync)).toHaveBeenCalledTimes(testCase.reads);
      expect(vi.mocked(closeSync).mock.calls).toEqual(descriptors);
    } finally {
      vi.resetAllMocks();
      rmSync(scratch, { force: true, recursive: true });
    }
  });
});

describe("final shared-data replay", () => {
  const data = "gates/test/fixtures/registry/gates.json";
  const assertionText = "expect(answer).toBe(value);";
  const testSource = `it("keeps the answer", () => {\n  const answer = readAnswer();\n  const value = readFixture();\n  ${assertionText}\n});\n`;

  it("verifies the unchanged consumer source on head without classifying it as a changed test", async () => {
    const directory = mkdtempSync(join(tmpdir(), "story-causal-green-"));
    try {
      const pending = join(directory, "input.json");
      const output = join(directory, "result.json");
      const path = join(directory, changed);
      mkdirSync(dirname(path));
      writeFileSync(pending, JSON.stringify({
        mode: "head", expected: red.assertions, missingModules: [], changed: [data], extra: [changed],
        causal: true, changedLines: {}, deleted: [],
      }));
      const spec = { moduleId: path, project: { name: answerFile.project } };
      type Runner = Parameters<typeof replayStoryWorker>[3];
      type Context = Parameters<Parameters<Runner>[1]>[0];
      const runner: Runner = (_cwd, operation) => operation({
        globTestSpecifications: () => Promise.resolve([spec]),
        runTestSpecifications: (picked: readonly TestSpecification[]) => Promise.resolve({
          testModules: picked.map(({ project, moduleId }) => ({
            project, moduleId, state: () => "passed", errors: () => [],
            children: { allTests: () => [{
              fullName: "keeps the answer", location: { line: 1 }, result: () => ({ state: "passed" }), diagnostic: () => ({ duration: 1 }),
            }] },
          })),
          unhandledErrors: [],
        }),
      } as unknown as Context);
      const verify = async (contents: string): Promise<unknown> => {
        writeFileSync(path, contents);
        await replayStoryWorker(directory, pending, output, runner);
        return JSON.parse(readFileSync(output, "utf8")) as unknown;
      };
      expect(await verify(testSource.replace(assertionText, "return;"))).toMatchObject({
        selected, evidence: { status: "invalid", assertions: [], problem: /source/i },
      });
      expect(await verify(testSource)).toEqual({ selected, evidence: green });
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  const removedHelper = "test/obsolete-helper.ts";
  interface Recreation {
    stage: "setup" | "discovery" | "observation";
    path: string;
    link: boolean;
  }

  async function replayOverlay(
    mode: "base" | "scaffold" | "fix", overlayCase: "changed" | "substituted" | "missing" | "already applied", recreate?: Recreation,
  ) {
    const { verifiedWorkingBlob, swapCausalFixture } = await import("../bin/story-evidence.ts");
    const scratch = mkdtempSync(join(tmpdir(), "story-causal-overlay-"));
    try {
      const repository = join(scratch, "repository");
      const attempt = join(scratch, "attempt");
      const git: CheckTools["git"] = (args, cwd = repository) => execFileSync("git", [
        "-c", "user.name=Replay fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgSign=false", ...args,
      ], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
      const write = (file: string, text: string) => {
        mkdirSync(dirname(join(repository, file)), { recursive: true });
        writeFileSync(join(repository, file), text);
      };
      const commit = (title: string) => {
        git(["add", "-A"]);
        git(["commit", "-qsm", title]);
        return git(["rev-parse", "HEAD"]).trim();
      };
      mkdirSync(attempt);
      mkdirSync(repository);
      git(["init", "-q"]);
      write("answer.ts", "old implementation");
      write(data, "A");
      write(changed, testSource.replace("readAnswer()", "readOriginalAnswer()"));
      write(deleted, "obsolete");
      const comparator = commit("before fixture change");
      write(data, "B");
      write(changed, testSource);
      rmSync(join(repository, deleted));
      const producer = commit("historical tests");
      write("answer.ts", "new implementation");
      if (overlayCase === "substituted") write(data, "C");
      if (overlayCase === "missing") rmSync(join(repository, changed));
      const overlay = commit("final implementation");
      const oldBlob = git(["rev-parse", `${comparator}:${data}`]).trim();
      const newBlob = git(["rev-parse", `${producer}:${data}`]).trim();
      const { tools, records } = fixture({ reusable: false });
      const inputs: object[] = [];
      const read = (cwd: string, file: string) => readFileSync(join(cwd, file), "utf8");
      const observe = (cwd: string) => {
        inputs.push({ fixture: read(cwd, data), consumer: read(cwd, changed), obsolete: existsSync(join(cwd, deleted)), implementation: read(cwd, "answer.ts") });
      };
      const revive = (stage: Recreation["stage"], cwd: string) => {
        if (recreate?.stage !== stage) return;
        const path = join(cwd, recreate.path);
        if (recreate.link) symlinkSync("absent-target", path);
        else writeFileSync(path, "unexpected test input");
      };
      const alreadyApplied = overlayCase === "already applied";
      const request: Check = {
        ...check, mode, revision: alreadyApplied || overlayCase === "substituted" ? producer : comparator, overlay, expected: red.assertions,
        selection: {
          changed: alreadyApplied ? [] : [data, changed], deleted: recreate === undefined ? [deleted] : [deleted, removedHelper],
          extra: alreadyApplied ? [changed] : [], causal: true, changedLines: alreadyApplied ? {} : { [changed]: [{ start: 2, end: 2 }] },
        },
        causal: { comparator, fixtures: [{ path: data, oldBlob, newBlob }] },
      };
      const result = await runCheck(request, setup, {
        ...tools, git, root: repository, tempDir: () => attempt,
        exists: (path) => existsSync(path) || records.has(path),
        remove: (path, recursive) => {
          records.delete(path);
          rmSync(path, { force: true, recursive: recursive === true });
        },
        workingBlob: verifiedWorkingBlob, swapFixture: swapCausalFixture, generatedInputs: () => new Map(),
        setup: (_command, cwd) => { observe(cwd); revive("setup", cwd); return Promise.resolve(outcome()); },
        worker: (cwd, pending, output) => {
          const { capture } = records.get(pending) as { capture: "discovery" | "observation" };
          if (capture === "discovery") records.set(output, { selected, evidence: green });
          else {
            observe(cwd);
            const state = read(cwd, data) === "B" ? "failed" : "passed";
            const errors = state === "failed" ? [{ name: "AssertionError", message: "expected old value to be the answer", line: 4 }] : [];
            const tests = [{ name: "keeps the answer", state, errors, startLine: 1 }];
            const files = [{ ...answerFile, state, tests, errors: [], durationMs: 1 }];
            records.set(output, { selected, sources: {}, run: { errors: [], files } });
          }
          if (capture === "discovery" || read(cwd, data) === "A") revive(capture, cwd);
          return Promise.resolve(outcome());
        },
      });
      return { result, inputs, current: read(repository, data), status: git(["status", "--porcelain"]) };
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }

  it.each(["base", "scaffold", "fix"] as const)("preserves final test edits and deletions on the %s implementation in both arms", async (mode) => {
    const replay = await replayOverlay(mode, "changed");
    expect(replay.result.evidence).toEqual(red);
    expect(replay.result.selected).toEqual(selected);
    expect(replay.inputs).toEqual(["A", "B", "B", "A"].map((fixture) => ({
      fixture, consumer: testSource, obsolete: false, implementation: "old implementation",
    })));
    expect({ fixture: replay.current, status: replay.status }).toEqual({ fixture: "B", status: "" });
  });

  it.each([
    { stage: "setup", path: deleted, link: false, observed: 1 },
    { stage: "setup", path: removedHelper, link: true, observed: 1 },
    { stage: "discovery", path: deleted, link: true, observed: 1 },
    { stage: "observation", path: removedHelper, link: false, observed: 4 },
  ] as const)("rejects $stage recreating deleted overlay input $path despite equal generated inputs", async (fault) => {
    const replay = await replayOverlay("fix", "changed", fault);
    expect(replay.result.evidence).toEqual({ status: "invalid", assertions: [],
      problem: `causal replay deleted path reappeared: ${fault.path}` });
    expect(replay.inputs).toHaveLength(fault.observed);
    expect({ fixture: replay.current, status: replay.status }).toEqual({ fixture: "B", status: "" });
  });

  it("rejects a missing changed consumer in the final overlay before setup", async () => {
    const replay = await replayOverlay("base", "missing");
    expect(replay.result.evidence).toEqual({ status: "invalid", assertions: [], problem: `missing causal overlay path ${changed}` });
    expect(replay.inputs).toEqual([]);
  });

  it("replays both arms without restoring any paths when the only overlay deletion is already absent", async () => {
    const replay = await replayOverlay("fix", "already applied");
    expect(replay.result.evidence).toEqual(red);
    expect(replay.inputs).toEqual(["A", "B", "B", "A"].map((fixture) => ({
      fixture, consumer: testSource, obsolete: false, implementation: "old implementation",
    })));
  });

  it("rejects a substituted final fixture even if the replay revision still contains the proven bytes", async () => {
    const replay = await replayOverlay("base", "substituted");
    expect(replay.result.evidence).toMatchObject({ status: "invalid", assertions: [], problem: /fixture|shared test input/i });
    expect(replay.result.evidence).toEqual({ status: "invalid", assertions: [], problem: `overlay changed shared fixture ${data}` });
    expect(replay.inputs).toEqual([]);
    expect({ fixture: replay.current, status: replay.status }).toEqual({ fixture: "C", status: "" });
  });
});
