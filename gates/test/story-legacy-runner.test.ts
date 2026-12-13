import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runCheck, type CheckTools } from "../bin/story-evidence.ts";
import { checkKey, type StoryCacheRuntime } from "../lib/story-cache.ts";
import type { LegacyCheckIdentity } from "../lib/story-legacy-inputs.ts";
import type { StoryEvidence, TestFile } from "../lib/test-evidence.ts";

const witnesses = ["dialog.test.ts", "drawer.test.ts"] as const;
const dialog = { project: "elements", file: witnesses[0] };
const drawer = { project: "browser", file: witnesses[1] };
const selected: TestFile[] = [dialog, drawer];
const assertions = selected.flatMap((entry) => ["entry", "toggle"].map((test, index) => ({
  ...entry, test, diagnostic: "expected an active animation",
  source: { text: "expect(active).toBe(true);", occurrence: index + 1, line: index + 2 },
})));
const red: StoryEvidence = { status: "red", assertions };
const base = "a".repeat(40);
const producer = "b".repeat(40);
const candidate = "c".repeat(40);
const key = "legacy-key";
const setup = "pnpm run setup:offline";

function blob(text: string) {
  return createHash("sha1").update(`blob ${String(Buffer.byteLength(text))}\0${text}`).digest("hex");
}

function support(path: string, existing: boolean) {
  return { path, producerBlob: blob(path), finalBlob: blob(`new ${path}`), effectiveMode: "100644" as const,
    effectiveBlob: blob(path), baseBlob: existing ? blob(path) : null };
}

const legacy: LegacyCheckIdentity = {
  inputs: {
    producer, candidate, base, replayBase: base, descriptorBlob: blob("descriptor"), producerScopeBlob: blob("scope"),
    witnessPaths: witnesses, support: [support("observer.ts", true), support("adapter.ts", false)],
  },
  witnesses: witnesses.map((path) => ({ path, blob: blob(path), mode: "100644" })),
  selected,
};
const historical = { inputs: legacy.inputs, witnesses: legacy.witnesses };
const selection = { changed: witnesses, deleted: [], changedLines: {}, extra: witnesses };
const producerCheck = { mode: "red" as const, revision: producer, selection, legacy: historical, missingModules: [], expected: [], log: "red.log" };
const check = { mode: "base" as const, revision: base, overlay: candidate, selection, legacy, missingModules: [], expected: assertions, log: "base.log" };

it("fingerprints the legacy validator only for legacy checks", () => {
  const runtime: StoryCacheRuntime = {
    browser: null, environment: {}, node: "26", platform: "linux", architecture: "x64", pnpm: "12",
    tree: () => "tree", blob: () => "content", runnerFile: (path) => path,
  };
  const updated = { ...runtime, runnerFile: (path: string) => path === "gates/lib/story-legacy-inputs.ts" ? "updated" : path };
  const ordinary = { mode: check.mode, revision: base, selection, missingModules: [], expected: assertions };
  expect(checkKey(check, setup, updated).key).not.toBe(checkKey(check, setup, runtime).key);
  expect(checkKey(ordinary, setup, updated).key).toBe(checkKey(ordinary, setup, runtime).key);
});

const roots: string[] = [];
afterEach(() => {
  for (const path of roots.splice(0)) rmSync(path, { recursive: true, force: true });
});

function fixture(report = { selected, evidence: red }, corrupt?: "checkout" | "setup" | "worker") {
  const root = mkdtempSync(join(tmpdir(), "legacy-check-"));
  roots.push(root);
  const tested = join(root, "checkout");
  const records = new Map<string, unknown>();
  const ok = { exitCode: 0, stdout: "", stderr: "" };
  const cache = join(root, "reports/story-evidence", `${key}.json`);
  const restores: string[][] = [];
  const damage = () => { writeFileSync(join(tested, "observer.ts"), "wrong bytes"); };
  const install = vi.fn(() => {
    if (corrupt === "setup") damage();
    return Promise.resolve(ok);
  });
  const tools: CheckTools = {
    root, pid: 1, now: () => 0, key: () => ({ key, reusable: true }), tempDir: () => root,
    git: (args) => {
      if (args[0] === "worktree" && args[1] === "add") {
        mkdirSync(tested, { recursive: true });
        for (const path of [...witnesses, "observer.ts", "adapter.ts"]) writeFileSync(join(tested, path), path);
        if (corrupt === "checkout") damage();
      }
      if (args[1] === "restore") restores.push([...args]);
      return "";
    },
    exists: (name) => records.has(name), readJson: (name) => records.get(name),
    writeJson: (name, data) => { records.set(name, data); }, writeLog: () => undefined,
    mkdir: () => undefined, remove: () => undefined,
    rename: (from, to) => { records.set(to, records.get(from)); },
    setup: install,
    worker: (_cwd, _input, output) => {
      if (corrupt === "worker") damage();
      records.set(output, report);
      return Promise.resolve(ok);
    },
  };
  return { tools, records, cache, install, restores, input: join(root, "selection.json") };
}

describe("legacy replay handoff", () => {
  it("discovers a producer without restoring candidate files or reading or publishing base evidence", async () => {
    const { tools, records, cache, restores, input } = fixture();
    const read = vi.spyOn(tools, "readJson");
    const result = await runCheck(producerCheck, setup, tools);
    expect(result).toMatchObject({ evidence: red, legacy: historical, resumed: false });
    expect(records.get(input)).toMatchObject({ legacyWitnessPaths: witnesses });
    expect(restores).toEqual([]);
    expect(read).not.toHaveBeenCalledWith(cache);
    expect(records.has(cache)).toBe(false);
  });

  it.each(["checkout", "setup", "worker"] as const)("rejects a modified observer at %s", async (stage) => {
    const { tools, records, cache, install } = fixture(undefined, stage);
    const result = await runCheck(check, setup, tools);
    expect(result.evidence).toEqual({ status: "invalid", assertions: [],
      problem: "replay worktree failed: materialized legacy replay identity differs at observer.ts" });
    expect(install).toHaveBeenCalledTimes(stage === "checkout" ? 0 : 1);
    expect(records.has(cache)).toBe(false);
  });

  it("reuses a complete matching base with the legacy identity in the receipt, log and cache", async () => {
    const { tools, records, cache, install, restores } = fixture();
    expect(await runCheck(check, setup, tools)).toMatchObject({ evidence: red, legacy, resumed: false });
    expect(restores).toEqual([
      ["--literal-pathspecs", "restore", `--source=${candidate}`, "--worktree", "--", ...witnesses],
      ["--literal-pathspecs", "restore", `--source=${producer}`, "--worktree", "--", "observer.ts", "adapter.ts"],
    ]);
    expect(records.get(cache)).toMatchObject({ evidence: red, legacy, selected });
    expect(await runCheck(check, setup, tools)).toMatchObject({ evidence: red, legacy, resumed: true });
    expect(install).toHaveBeenCalledTimes(1);
  });

  it.each(["green", "missing-module"] as const)("keeps a %s base report out of the legacy cache", async (status) => {
    const evidence = { status, assertions: [] };
    const { tools, records, cache } = fixture({ selected, evidence });
    expect((await runCheck(check, setup, tools)).evidence).toEqual(evidence);
    expect(records.has(cache)).toBe(false);
  });
});

describe("legacy proof boundaries", () => {
  it("keeps legacy fields absent from ordinary results and cache records", async () => {
    const { tools, records, cache } = fixture();
    const result = await runCheck({ mode: "base", revision: base, selection, expected: assertions, missingModules: [], log: "base.log" }, setup, tools);
    expect(result.evidence).toEqual(red);
    expect(result).not.toHaveProperty("legacy");
    expect(records.get(cache)).toMatchObject({ selected, evidence: red });
    expect(records.get(cache)).not.toHaveProperty("legacy");
  });

  const incomplete = { status: "missing-module", assertions };
  it.each([
    { label: "missing-module evidence carrying all four assertions", header: { evidence: incomplete }, entry: { evidence: incomplete } },
    { label: "the wrong mode", header: { mode: "fix" } },
    { label: "an old revision", header: { revision: candidate } },
    { label: "a missing identity in the log", header: { legacy: undefined } },
    { label: "a missing identity in the cache", header: {}, entry: { legacy: undefined } },
    { label: "a reordered project inventory", header: { selected: [...selected].reverse() }, entry: { selected: [...selected].reverse() } },
  ])("reruns a stale base with $label", async ({ header, entry }) => {
    const { tools, records, cache, install } = fixture();
    const envelope = { mode: "base", revision: base, input: key, seconds: 1, evidence: red, selected, legacy, ...header };
    records.set(cache, { key, evidence: red, selected, legacy, log: JSON.stringify(envelope), ...entry });
    expect(await runCheck(check, setup, tools)).toMatchObject({ evidence: red, resumed: false });
    expect(install).toHaveBeenCalledTimes(1);
  });

  const extra = { project: "browser", file: "other.test.ts" };
  const extraCases = assertions.slice(0, 2).map((assertion) => ({ ...assertion, ...extra }));
  const wrongBalance = assertions.map((a, i) => i === 0 ? { ...a, ...drawer, test: "unexpected" } : a);
  const wrongFile = assertions.map((a) => a.file === witnesses[0] ? { ...a, ...extra } : a);
  const wrongCase = assertions.map((a, i) => i === 0 ? { ...a, test: "unrelated" } : a);
  it.each([
    { label: "three assertions in one project", actual: wrongBalance, files: selected },
    { label: "one missing assertion", actual: assertions.slice(1), files: selected },
    { label: "a substituted witness", actual: wrongFile, files: [extra, drawer] },
    { label: "a third registration", actual: [...assertions, ...extraCases], files: [...selected, extra] },
  ])("rejects a producer with $label before a base inventory exists", async ({ actual, files }) => {
    const { tools } = fixture({ selected: files, evidence: { status: "red", assertions: actual } });
    expect((await runCheck(producerCheck, setup, tools)).evidence).toEqual({ status: "invalid", assertions: [],
      problem: "legacy registered test or assertion inventory differs from the committed proof" });
  });

  it("counts independent witnesses even when their project is shared", async () => {
    const files = selected.map((entry) => ({ ...entry, project: "shared" }));
    const evidence: StoryEvidence = { status: "red", assertions: assertions.map((a) => ({ ...a, project: "shared" })) };
    const { tools } = fixture({ selected: files, evidence });
    expect((await runCheck(producerCheck, setup, tools)).evidence).toEqual(evidence);
  });

  it.each([
    { label: "a missing assertion", actual: assertions.slice(1) },
    { label: "too many assertions", actual: [...assertions, ...assertions.slice(0, 1).map((a) => ({ ...a, test: "unexpected" }))] },
    { label: "three assertions in one project", actual: wrongBalance },
    { label: "a substituted case", actual: wrongCase },
    { label: "a substituted witness", actual: wrongFile, files: [extra, drawer] },
    { label: "a third registration", actual: assertions, files: [...selected, extra] },
    { label: "a missing producer case", actual: assertions, expected: assertions.slice(1) },
  ])("rejects a worker report with $label", async ({ actual, files, expected }) => {
    const { tools, records, cache } = fixture({ selected: files ?? selected, evidence: { status: "red", assertions: actual } });
    const result = await runCheck({ ...check, expected: expected ?? assertions }, setup, tools);
    expect(result.evidence).toEqual({ status: "invalid", assertions: [],
      problem: "legacy registered test or assertion inventory differs from the committed proof" });
    expect(records.has(cache)).toBe(false);
  });
});
