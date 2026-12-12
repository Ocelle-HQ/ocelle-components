import { describe, expect, it } from "vitest";
import { runCheck } from "../bin/story-evidence.ts";
import type { CheckTools } from "../bin/story-evidence.ts";
import { storyEvidenceKey } from "../lib/test-evidence.ts";

const data = "gates/test/fixtures/registry/gates.json";
const consumer = { project: "gates", file: "test/registry.test.ts" };
const oldBlob = "8".repeat(64);
const newBlob = "9".repeat(64);
const source = "c".repeat(64);
const fixture = { path: data, oldBlob, newBlob };
const comparator = "b".repeat(64);
const revision = "a".repeat(64);
const request = {
  mode: "red", revision, expected: [], missingModules: [], log: "receipt.log",
  selection: { changed: [data], deleted: [], extra: [consumer.file], changedLines: {}, causal: true },
  causal: { comparator, fixtures: [fixture] },
} as const;
const success = { exitCode: 0, stdout: "", stderr: "" };
const discovery = { selected: [consumer], evidence: { status: "green", assertions: [] } };
const tree = (oid: string) => [`100644 blob ${oid}\t${data}`, `100644 blob ${source}\t${consumer.file}`, ""].join("\0");
const index = [`100644 ${newBlob} 0\t${data}`, `100644 ${source} 0\t${consumer.file}`, ""].join("\0");

function harness(commonFailure = false, additionalFile?: string) {
  const additional = additionalFile === undefined ? [] : [{ project: consumer.project, file: additionalFile }];
  const selected = [consumer, ...additional];
  const calls: string[] = [];
  const records = new Map<string, unknown>();
  let working = newBlob;
  let time = 500;
  let checkout = false;
  const tools: CheckTools = {
    root: "/repository", pid: 7, tempDir: () => "/attempt", now: () => { time += 125; return time; },
    key: () => { throw new Error("ordinary cache key"); },
    git: (args) => {
      if (args[0] === "ls-tree") {
        return tree(args.includes(comparator) ? oldBlob : newBlob) + additional.map(({ file }) => `100644 blob ${source}\t${file}\0`).join("");
      }
      if (args[0] === "ls-files") return index + additional.map(({ file }) => `100644 ${source} 0\t${file}\0`).join("");
      if (args[0] === "cat-file") return "it('registry', () => {\n  expect(registry).toEqual(values);\n});";
      if (args[0] === "worktree") {
        checkout = args[1] === "add";
        working = newBlob;
      }
      if (args[1] === "restore") working = oldBlob;
      return "";
    },
    workingBlob: (_cwd, path) => ({ mode: "100644", oid: path === data ? working : source }),
    generatedInputs: (_cwd, _tracked, held) => new Map([["profile", { fingerprint: held ? "held" : "setup" }]]),
    swapFixture: () => { working = oldBlob; },
    exists: (file) => file === "/attempt/checkout" ? checkout : records.has(file),
    remove: (file, recursive) => { calls.push(`remove ${file} ${String(recursive)}`); records.delete(file); },
    readJson: (file) => records.get(file),
    writeJson: (file, value) => { records.set(file, value); },
    writeLog: (file, value) => { records.set(file, value); },
    mkdir: () => { throw new Error("ordinary cache directory"); },
    rename: () => { throw new Error("ordinary cache publication"); },
    setup: () => { calls.push("setup"); return Promise.resolve(success); },
    worker: (_cwd, pending, output) => {
      const { capture } = records.get(pending) as { capture: string };
      calls.push(capture);
      const errors = commonFailure || working === newBlob ? [{ name: "AssertionError", message: "registry changed", line: 2 }] : [];
      const state = errors.length === 0 ? "passed" : "failed";
      const tests = [{ name: "registry", startLine: 1, state, errors }];
      const files = [{ ...consumer, tests, state, durationMs: 1, errors: [] }];
      for (const file of additional) {
        files.push({ ...file, state: "passed", durationMs: 1, errors: [], tests: [{ name: "registry", startLine: 1, state: "passed", errors: [] }] });
      }
      records.set(output, capture === "discovery" ? { ...discovery, selected } : { selected, sources: {}, run: { files, errors: [] } });
      return Promise.resolve(success);
    },
  };
  return { tools, calls, records };
}

describe("tracked causal snapshot parsing", () => {
  const invalid = { status: "invalid", assertions: [], problem: "invalid tracked snapshot entry" };
  it.each([
    { label: "prefixed mode", path: data, prefix: "x", suffix: "" },
    { label: "trailing metadata", path: data, prefix: "", suffix: "x" },
    { label: "absolute path", path: "/dir/file", prefix: "", suffix: "" },
    { label: "empty path", path: "", prefix: "", suffix: "" },
    { label: "dot", path: "dir/./file", prefix: "", suffix: "" },
    { label: "parent", path: "dir/../file", prefix: "", suffix: "" },
    { label: "empty component", path: "dir//file", prefix: "", suffix: "" },
    { label: "duplicate path", path: consumer.file, prefix: "", suffix: "" },
  ])("rejects $label in either the tree or the index before setup", async ({ path, prefix, suffix }) => {
    const { tools, calls } = harness();
    for (const command of ["ls-tree", "ls-files"]) {
      const result = await runCheck(request, "setup", {
        ...tools,
        git: (args, cwd) => {
          const output = tools.git(args, cwd);
          if (args[0] !== command) return output;
          const metadata = command === "ls-tree" ? `100644 blob ${newBlob}` : `100644 ${newBlob} 0`;
          return output.replace(`${metadata}\t${data}`, `${prefix}${metadata}${suffix}\t${path}`);
        },
      });
      expect(result.evidence).toEqual(invalid);
    }
    expect(calls).toEqual(["remove /attempt true", "remove /attempt true"]);
  });

  it.each([
    { label: "missing tab", entry: `100644 blob ${newBlob}x` },
    { label: "short object", entry: "100644 blob 9\tfile" },
    { label: "non-hexadecimal object", entry: `100644 blob ${"z".repeat(64)}\tfile` },
  ])("rejects a $label entry", async ({ entry }) => {
    const { tools } = harness();
    const result = await runCheck(request, "setup", { ...tools, git: () => entry });
    expect(result.evidence).toEqual(invalid);
  });

  it.each([
    { label: "comparator", mismatch: { ...fixture, oldBlob: source } },
    { label: "candidate", mismatch: { ...fixture, newBlob: source } },
  ])("rejects a mismatched $label object without creating or removing a checkout", async ({ mismatch }) => {
    const { tools, records } = harness();
    const commands: string[][] = [];
    const result = await runCheck({ ...request, causal: { comparator, fixtures: [mismatch] } }, "setup", {
      ...tools,
      git: (args, cwd) => {
        if (args[0] === "worktree") commands.push([...args]);
        return tools.git(args, cwd);
      },
    });
    expect(result.evidence).toEqual({ status: "invalid", assertions: [], problem: `causal replay fixture object identity differs at ${data}` });
    expect(commands).toEqual([]);
    expect(result).not.toHaveProperty("causal");
    expect(records.get(request.log)).toBe(`${JSON.stringify({ mode: "red", revision, ...result })}\n`);
  });

  it("accepts a tracked executable consumer and binds its assertion to the tracked source", async () => {
    const { tools } = harness();
    const result = await runCheck(request, "setup", {
      ...tools,
      git: (args, cwd) => tools.git(args, cwd)
        .replace(`100644 blob ${source}`, `100755 blob ${source}`)
        .replace(`100644 ${source}`, `100755 ${source}`),
      workingBlob: (cwd, file, length) => file === consumer.file ? { mode: "100755", oid: source } : tools.workingBlob?.(cwd, file, length),
    });
    expect(result.evidence).toEqual({ status: "red", assertions: [{
      ...consumer, test: "registry", diagnostic: "registry changed",
      source: { line: 2, text: "expect(registry).toEqual(values);", occurrence: 1 },
    }] });
  });

  it("detects one changed index object without a change in entry count", async () => {
    const { tools } = harness();
    const result = await runCheck(request, "setup", {
      ...tools, git: (args, cwd) => args[0] === "ls-files" ? index.replace(source, oldBlob) : tools.git(args, cwd),
    });
    expect(result.evidence).toEqual({ status: "invalid", assertions: [], problem: "causal replay tracked index differs from the candidate" });
  });

  it.each([
    { label: "no fixture", fixtures: [], problem: "causal replay has no shared test inputs" },
    { label: "duplicate fixture", fixtures: [fixture, fixture], problem: `causal replay fixture object identity differs at ${data}` },
    { label: "unchanged bytes", fixtures: [{ ...fixture, oldBlob: newBlob }], problem: `causal replay fixture object identity differs at ${data}` },
    { label: "unapproved input", fixtures: [{ ...fixture, path: "other.json" }], problem: "causal replay fixture object identity differs at other.json" },
  ])("rejects $label before checkout", async ({ fixtures, problem }) => {
    const { tools, calls } = harness();
    const result = await runCheck({ ...request, causal: { comparator, fixtures } }, "setup", {
      ...tools,
      git: (args, cwd) => {
        const output = tools.git(args, cwd);
        if (fixtures[0]?.oldBlob === newBlob) return output.replace(oldBlob, newBlob);
        return output.replace(data, fixtures[0]?.path ?? data);
      },
    });
    expect(result.evidence).toEqual({ status: "invalid", assertions: [], problem });
    expect(calls).toEqual(["remove /attempt true"]);
  });
});

describe("causal worker boundaries", () => {
  it("binds the proof to both complete trees and both manifests and starts each worker with a private empty cache", async () => {
    const { tools, calls, records } = harness();
    const result = await runCheck(request, "setup", tools);
    const digest = (oid: string) => storyEvidenceKey([
      [data, { mode: "100644", oid }], [consumer.file, { mode: "100644", oid: source }],
    ]);
    expect(result).toMatchObject({
      input: storyEvidenceKey({ revision, selection: request.selection, causal: request.causal, setup: "setup" }),
      seconds: 0.125, selected: [consumer], evidence: { status: "red" },
      causal: {
        generatedInputs: storyEvidenceKey([["profile", { fingerprint: "setup" }]]),
        heldInputs: storyEvidenceKey([["profile", { fingerprint: "held" }]]),
        snapshots: [{ arm: "candidate", tree: digest(newBlob) }, { arm: "control", tree: digest(oldBlob) }],
      },
    });
    const clean = ["remove /attempt/result.json undefined", "remove /attempt/cache true"];
    expect(calls).toEqual([
      "setup", ...clean, "discovery", "setup", ...clean, "discovery", ...clean, "observation", ...clean, "observation",
      "remove /attempt true",
    ]);
    expect(records.get("/attempt/selection.json")).toEqual({
      ...request.selection, mode: "red", expected: [], missingModules: [], capture: "observation",
      expectedInventory: [consumer], cacheDir: "/attempt/cache",
    });
    expect(records.get(request.log)).toBe([
      JSON.stringify({ mode: "red", revision, ...result }),
      "setup (control)", "", "discovery (control)", "", "setup (candidate)", "", "discovery (candidate)", "",
      "observation (candidate)", "", "observation (control)", "",
    ].join("\n"));
  });

  it.each([
    { label: "missing snapshot reader", missing: "generatedInputs", problem: "causal replay could not verify generated setup inputs" },
    { label: "missing swap", missing: "swapFixture", problem: "causal replay could not substitute verified fixture blobs" },
  ] as const)("returns an invalid receipt for $label", async ({ missing, problem }) => {
    const { tools } = harness();
    const available = { ...tools };
    if (missing === "generatedInputs") delete available.generatedInputs;
    else delete available.swapFixture;
    const result = await runCheck(request, "setup", available);
    expect(result.evidence).toEqual({ status: "invalid", assertions: [], problem });
    expect(result.causal).toBeUndefined();
  });

  it.each([
    { label: "unreadable checkout", tools: { workingBlob: () => { throw new Error("blocked"); } }, problem: `cannot verify causal replay tracked snapshot: ${data}` },
    { label: "failed setup", tools: { setup: () => Promise.resolve({ ...success, exitCode: 1 }) }, problem: "causal replay control setup failed" },
  ])("returns an invalid receipt for $label", async ({ tools: changes, problem }) => {
    const { tools } = harness();
    const result = await runCheck(request, "setup", { ...tools, ...changes });
    expect(result.evidence).toEqual({ status: "invalid", assertions: [], problem });
    expect(result.causal).toBeUndefined();
  });

  const failure = { selected: [], evidence: { status: "invalid", assertions: [], problem: "runner stopped" } };
  it.each([
    { stage: "discovery", report: {}, problem: "causal discovery did not produce a selection" },
    { stage: "discovery", report: failure, problem: "runner stopped" },
    { stage: "observation", report: failure, problem: "runner stopped" },
    { stage: "observation", report: {}, problem: "causal replay candidate observation differs from discovery" },
    { stage: "discovery", report: { ...discovery, selected: [{ ...consumer, file: "generated.ts" }] },
      problem: "causal consumer generated.ts must be a tracked regular source file" },
  ])("rejects a $stage report with $problem", async ({ stage, report, problem }) => {
    const { tools, records } = harness();
    const result = await runCheck(request, "setup", {
      ...tools,
      worker: async (cwd, input, output) => {
        const run = await tools.worker(cwd, input, output);
        if ((records.get(input) as { capture: string }).capture === stage) records.set(output, report);
        return run;
      },
    });
    expect(result.evidence).toEqual({ status: "invalid", assertions: [], problem });
    expect(result.causal).toBeUndefined();
  });

  it("binds expected helper sources even if neither worker names them in its errors", async () => {
    const { tools } = harness();
    const location = { text: "expect(registry).toEqual(values);", line: 2, occurrence: 1 };
    const assertion = { ...consumer, test: "registry", source: location, diagnostic: "registry changed" };
    const expected = [{ ...assertion, helper: { ...location, file: "test/helper.ts" } }];
    const result = await runCheck({ ...request, expected }, "setup", tools);
    expect(result.evidence).toEqual({
      status: "invalid", assertions: [], problem: "causal assertion source test/helper.ts must be a tracked regular source file",
    });
    const direct = await runCheck({ ...request, expected: [assertion] }, "setup", harness().tools);
    expect(direct.evidence).toEqual({ status: "red", assertions: [assertion] });
  });

  it("preserves a common direct failure in a changed consumer alongside a changed fixture", async () => {
    const { tools } = harness(true);
    const selection = {
      ...request.selection, changed: [data, consumer.file], changedLines: { [consumer.file]: [{ start: 2, end: 2 }] },
    };
    const result = await runCheck({ ...request, selection }, "setup", tools);
    expect(result.evidence).toEqual({ status: "red", assertions: [{
      ...consumer, test: "registry", diagnostic: "registry changed",
      source: { line: 2, text: "expect(registry).toEqual(values);", occurrence: 1 },
    }] });
  });

  it("keeps a direct failure when only one of two selected files has a changed assertion", async () => {
    const other = "test/other.test.ts";
    const { tools } = harness(true, other);
    const selection = {
      ...request.selection, changed: [data, consumer.file], extra: [other], changedLines: { [consumer.file]: [{ start: 2, end: 2 }] },
    };
    const result = await runCheck({ ...request, selection }, "setup", tools);
    expect(result.selected).toEqual([consumer, { project: consumer.project, file: other }]);
    expect(result.evidence).toEqual({ status: "red", assertions: [{
      ...consumer, test: "registry", diagnostic: "registry changed",
      source: { line: 2, text: "expect(registry).toEqual(values);", occurrence: 1 },
    }] });
  });

  it("rejects a nonzero worker even when it leaves a valid report", async () => {
    const { tools } = harness();
    const result = await runCheck(request, "setup", {
      ...tools,
      worker: async (...args) => ({ ...await tools.worker(...args), exitCode: 2 }),
    });
    expect(result.evidence).toEqual({ status: "invalid", assertions: [], problem: "causal replay control discovery did not complete" });
  });

  it.each(["checkout", "setup", "discovery"] as const)("detects a tracked write after %s before the next stage", async (stage) => {
    const { tools, calls } = harness();
    let changed = stage === "checkout";
    const result = await runCheck(request, "setup", {
      ...tools,
      // A detached checkout starts clean. Writes in the control checkout disappear when it is removed.
      git: (args, cwd) => {
        if (args[0] === "worktree" && args[1] === "remove") changed = false;
        return tools.git(args, cwd);
      },
      workingBlob: (...args) => changed ? undefined : tools.workingBlob?.(...args),
      setup: (...args) => { changed = stage === "setup"; return tools.setup(...args); },
      worker: (...args) => { changed = true; return tools.worker(...args); },
    });
    expect(result.evidence).toEqual({ status: "invalid", assertions: [], problem: `causal replay tracked snapshot differs at ${data}` });
    expect(calls.filter((call) => !call.startsWith("remove"))).toEqual(
      { checkout: [], setup: ["setup"], discovery: ["setup", "discovery"] }[stage],
    );
  });

  it("rejects a tracked source edit during observation even if generated inputs remain identical", async () => {
    const { tools, calls, records } = harness();
    let edited = false;
    const result = await runCheck(request, "setup", {
      ...tools,
      worker: async (cwd, input, output) => {
        const run = await tools.worker(cwd, input, output);
        if ((records.get(input) as { capture: string }).capture === "observation") edited = true;
        return run;
      },
      workingBlob: (cwd, file, length) => edited && file === consumer.file
        ? { mode: "100644", oid: oldBlob } : tools.workingBlob?.(cwd, file, length),
    });
    expect(result.evidence).toEqual({
      status: "invalid", assertions: [], problem: `causal replay tracked snapshot differs at ${consumer.file}`,
    });
    expect(calls.filter((call) => call === "observation")).toHaveLength(1);
    expect(result).not.toHaveProperty("causal");
  });

  it("checks held metadata again before dispatch when a generated input changes after discovery", async () => {
    const { tools, calls } = harness();
    let reads = 0;
    const result = await runCheck(request, "setup", {
      ...tools,
      generatedInputs: (_cwd, _tracked, held) => {
        if (held) reads++;
        return new Map([["profile", { fingerprint: String(reads) }]]);
      },
    });
    expect(result.evidence).toEqual({ status: "invalid", assertions: [], problem: "causal held inputs differ at profile" });
    expect(calls).not.toContain("observation");
  });

  it("rejects a simultaneous generated change during the approved fixture swap", async () => {
    const { tools, calls } = harness();
    let profile = "initial";
    const result = await runCheck(request, "setup", {
      ...tools,
      generatedInputs: () => new Map([["profile", { fingerprint: profile }]]),
      swapFixture: (...args) => { tools.swapFixture?.(...args); profile = "different"; },
    });
    expect(result.evidence).toEqual({ status: "invalid", assertions: [], problem: "causal held inputs differ at profile" });
    expect(calls.filter((call) => call === "observation")).toHaveLength(1);
  });
});
