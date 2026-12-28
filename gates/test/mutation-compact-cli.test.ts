import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, assert, describe, expect, it, vi } from "vitest";
import { changedFiles, mutateSpecs, scopePathspecs } from "../lib/mutation/ranges.ts";
import { compactElementShards, planShards, selectFiles } from "../lib/mutation/shards.ts";
import { commandFixture } from "./fixtures/mutation-compact-hosted.ts";
import { cleanUp } from "./integration/workspace.ts";

const element = "packages/elements/src/";
const receiptPrefix = "mutation shadow receipt: ";
const canvasSelectors = [element + "ocelle-workflow-canvas.ts:511-540", element + "workflow-canvas-viewport.ts:391-420"];
// Historical sample selector: the pinned button commit predates the colocation move (R-17).
const buttonSelector = element + "ocelle-button.ts:511-540";

afterEach(cleanUp);

function fixtureLines(lines: number): string[] {
  return Array.from({ length: lines }, (_, index) => `+// Fixture line ${String(index + 1)}`);
}

function addedFile(path: string, lines: number): string {
  return ["", `diff --git a/${path} b/${path}`, "new file mode 100644", "--- /dev/null",
    `+++ b/${path}`, `@@ -0,0 +1,${String(lines)} @@`, ...fixtureLines(lines), ""].join("\n");
}

function insertedLines(path: string, start: number, lines: number): string {
  return [`diff --git a/${path} b/${path}`, `--- a/${path}`, `+++ b/${path}`,
    `@@ -${String(start - 1)},0 +${String(start)},${String(lines)} @@`, ...fixtureLines(lines), ""].join("\n");
}

interface ComparisonOutput {
  readonly results: readonly {
    readonly matched: boolean;
    readonly reason?: string;
    readonly history?: readonly unknown[];
  }[];
}

function buttonOutcome(result: { readonly code: number; readonly stdout: string; readonly stderr: string }) {
  const { results } = JSON.parse(result.stdout) as ComparisonOutput;
  return { code: result.code, stderr: result.stderr, results: results.map(({ matched, reason }) => [matched, reason]),
    diagnostic: results[2]?.history?.[0] };
}

const incompleteButton = { code: 2, stderr: "", results: [[true, undefined], [true, undefined], [false, "button"]] };
const firstButton = { arm: "button-first", attempt: 1, jobId: 106, artifactId: 212, elapsedMs: 20_000 };

describe("advisory Mutation CLI source and event checks", () => {
  it("accepts the canonical attempt and rejects its decimal spelling", async () => {
    const fixture = commandFixture();
    const args = ["matrix", fixture.runtime];
    const canonical = await fixture.run(args);
    expect([canonical.code, canonical.stderr]).toEqual([0, ""]);
    expect(JSON.parse(canonical.stdout)).toHaveLength(8);
    const decimal = await fixture.run(args, { env: { GITHUB_RUN_ATTEMPT: "1.0" } });
    expect([decimal.code, decimal.stdout, decimal.stderr]).toEqual([2, "", "invalid numeric workflow input\n"]);
  });

  it.each(["head", "base"] as const)("rejects a same-repository event with only the PR %s SHA changed", async (side) => {
    const fixture = commandFixture();
    const repository = { full_name: fixture.inputs.GITHUB_REPOSITORY };
    const changedSha = "d".repeat(40);
    fixture.put("event.json", { pull_request: {
      number: Number(fixture.inputs.PR_NUMBER),
      head: { sha: side === "head" ? changedSha : fixture.inputs.PR_HEAD, repo: repository },
      base: { sha: side === "base" ? changedSha : fixture.inputs.PR_BASE, repo: repository },
    } });
    const result = await fixture.run(["matrix", fixture.runtime]);
    expect([result.code, result.stdout, result.stderr]).toEqual([2, "", "pull request event pins differ\n"]);
    expect(result.requests.map(({ args }) => args[0])).toEqual(["rev-parse", "show"]);
  });

  it("rejects a tracked TypeScript filename containing a comma in the historical diff", async () => {
    const fixture = commandFixture();
    const result = await fixture.run(["matrix", fixture.runtime], { git: ({ args }, fallback) => args[0] === "diff" && args.includes(fixture.canvas.head)
      ? fallback() + addedFile(element + "labels,old.ts", 1) : fallback() });
    expect([result.code, result.stdout, result.stderr]).toEqual([2, "", "historical source has unusable selectors\n"]);
    expect(result.spawned).toEqual([]);
  });

  it.each([
    { name: "canvas", selectors: canvasSelectors, lines: 31, diagnostic: "changed shard plan for canvas" },
    { name: "button", selectors: [buttonSelector], lines: 91, diagnostic: "historical button selector is no longer a standalone standard shard" },
  ])("rejects the changed $name compact grouping with every standard arm unchanged", async ({ name, selectors, lines, diagnostic }) => {
    const fixture = commandFixture();
    const source = fixture.sources.find((item) => item.name === name);
    assert(source !== undefined);
    const diff = source.diff + addedFile(element + "a-review.ts", lines);
    const standard = planShards(changedFiles(diff));
    const standalone = standard.flatMap(({ files }) => files.length === 1 ? files : []);
    expect(standalone.filter((selector) => selectors.includes(selector))).toEqual(selectors);
    expect(compactElementShards(standard).map(({ files }) => files)).not.toContainEqual(selectors);
    const result = await fixture.run(["matrix", fixture.runtime], { git: ({ args }, fallback) =>
      args[0] === "diff" && args.includes(source.head) ? diff : fallback() });
    expect([result.code, result.stdout, result.stderr]).toEqual([2, "", `${diagnostic}\n`]);
    expect(result.spawned).toEqual([]);
  });

  it("refuses a combined canvas grouping when both original standard arms disappear", async () => {
    const fixture = commandFixture();
    const diff = insertedLines(element + "ocelle-workflow-canvas.ts", 481, 60)
      + insertedLines(element + "workflow-canvas-viewport.ts", 391, 60);
    const standard = planShards(changedFiles(diff));
    expect(standard.map(({ files }) => files)).toEqual([
      [element + "ocelle-workflow-canvas.ts:481-510"], canvasSelectors, [element + "workflow-canvas-viewport.ts:421-450"],
    ]);
    expect(compactElementShards(standard).map(({ files }) => files)).toContainEqual(canvasSelectors);
    const result = await fixture.run(["matrix", fixture.runtime], { git: ({ args }, fallback) =>
      args[0] === "diff" && args.includes(fixture.canvas.head) ? diff : fallback() });
    expect([result.code, result.stdout, result.stderr]).toEqual([2, "", "changed shard plan for canvas\n"]);
  });
});

describe("advisory Mutation CLI dispatch", () => {
  it("collects the exact later sample and candidate arm in ordered child arguments", async () => {
    const fixture = commandFixture();
    const source = fixture.sources.find(({ name }) => name === "chrome");
    assert(source !== undefined);
    const name = "chrome-candidate";
    const args = ["collect", fixture.runtime, name, fixture.collectRoot, fixture.output];
    const result = await fixture.run(args, {
      git: ({ cwd, args }, fallback) => {
        if (cwd !== fixture.collectRoot || args[0] !== "rev-parse") return fallback();
        if (args[1] === "HEAD") return source.head;
        if (args[1] === "HEAD^{tree}") return source.tree;
        return fallback();
      },
      child: { status: 0, stdout: "ordinary gate output\n", stderr: `${receiptPrefix}{"testSelection":"full"}\n` },
    });
    expect([result.code, result.stdout, result.stderr]).toEqual([0, "ordinary gate output\n", ""]);
    expect(result.spawned).toEqual([{
      executable: process.execPath,
      args: [expect.stringMatching(/\/gates\/bin\/mutation\.ts$/u) as unknown, "--root", fixture.collectRoot, "--base", source.base,
        "--shadow-compact-elements", "--files", `${element}icons.ts:24-134,${element}ocelle-button.ts:224-253`],
      cwd: fixture.collectRoot, encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
    }]);
    const output = fixture.collected();
    assert(output !== undefined);
    expect(JSON.parse(output)).toMatchObject({ arm: name, verdict: 0, testSelection: "full", pins: {
      sourceHead: source.head, sourceBase: source.base, sourceTree: source.tree,
    } });
  });

  it("rejects an unsupported command with all ordinary collection arguments before touching Git", async () => {
    const fixture = commandFixture();
    const [, ...argumentsAfterCommand] = fixture.collectArgs;
    const result = await fixture.run(["preview", ...argumentsAfterCommand]);
    expect(result).toEqual({ code: 2, stdout: "", stderr: "expected compact shadow matrix, collect, or compare\n",
      requests: [], spawned: [],
    });
    expect(fixture.collected()).toBeUndefined();
  });

  it("reports an unknown arm before touching the collection checkout", async () => {
    const fixture = commandFixture();
    const result = await fixture.run(["collect", fixture.runtime, "chrome-summary", fixture.collectRoot, fixture.output]);
    expect([result.code, result.stdout, result.stderr]).toEqual([2, "", "unknown sample arm\n"]);
    expect(result.requests.some(({ cwd }) => cwd === fixture.collectRoot)).toBe(false);
    expect([result.spawned, fixture.collected()]).toEqual([[], undefined]);
  });

  it("leaves the caller's process state alone when importing the dispatcher", async () => {
    const argv = process.argv;
    const exitCode = process.exitCode;
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    process.argv = [process.execPath, "advisory-import.ts"];
    process.exitCode = undefined;
    try {
      vi.resetModules();
      const entry = await import("../bin/mutation-compact-shadow.ts");
      expect(typeof entry.runMutationCompactShadow).toBe("function");
      expect([process.exitCode, log.mock.calls, error.mock.calls]).toEqual([undefined, [], []]);
    } finally {
      process.argv = argv;
      process.exitCode = exitCode;
      error.mockRestore();
      log.mockRestore();
    }
  });

  it("prints the same complete comparison from the direct executable and dispatcher", async () => {
    const fixture = commandFixture();
    const entry = await fixture.compare(fixture.jobs);
    const ordinary = await fixture.run(fixture.compareArgs);
    expect([entry.code, entry.stderr, ordinary.code, ordinary.stderr]).toEqual([0, [], 0, ""]);
    expect(entry.stdout.join("\n")).toBe(ordinary.stdout.trimEnd());
    expect((JSON.parse(ordinary.stdout) as ComparisonOutput).results.map(({ matched }) => matched)).toEqual([true, true, true]);
  });
});

describe("advisory Mutation CLI historical diagnostics", () => {
  it("records missing prior jobs when their metadata is not an array", async () => {
    const fixture = commandFixture(2);
    fixture.put("jobs-1.json", { jobs: fixture.history[0] });
    const result = await fixture.run(fixture.compareArgs);
    expect(buttonOutcome(result)).toEqual({ ...incompleteButton,
      diagnostic: { ...firstButton, jobId: null, elapsedMs: null, verdict: null, problem: "hosted" },
    });
  });

  it("holds an upload for a different head out of the prior button comparison", async () => {
    const fixture = commandFixture(2);
    fixture.put("artifacts.json", fixture.artifacts.map((artifact) => artifact.name === "mutation-compact-button-first-1"
      ? { ...artifact, workflow_run: { ...artifact.workflow_run, head_sha: "d".repeat(40) } } : artifact));
    const result = await fixture.run(fixture.compareArgs);
    expect(buttonOutcome(result)).toEqual({ ...incompleteButton,
      diagnostic: { ...firstButton, verdict: null, problem: "hosted" },
    });
  });

  it("preserves prior hosted identities when a receipt is unreadable JSON", async () => {
    const fixture = commandFixture(2);
    writeFileSync(join(fixture.root, "receipts/mutation-compact-button-first-1/receipt.json"), "{\n");
    const result = await fixture.run(fixture.compareArgs);
    expect(buttonOutcome(result)).toEqual({ ...incompleteButton,
      diagnostic: { ...firstButton, verdict: null, problem: "receipts" },
    });
  });

  it("preserves the exact validation reason of a prior receipt with a different measured runtime", async () => {
    const fixture = commandFixture(2);
    fixture.changeReceipt("button-first", 1, (receipt) => ({ ...receipt,
      pins: { ...(receipt.pins as Record<string, unknown>), runtime: "another fixture runner" },
    }));
    const result = await fixture.run(fixture.compareArgs);
    expect(buttonOutcome(result)).toEqual({ ...incompleteButton,
      diagnostic: { ...firstButton, verdict: null, problem: "provenance" },
    });
  });

  it("keeps a correctly reported blocking verdict distinct from invalid receipt evidence", async () => {
    const fixture = commandFixture(2);
    for (const arm of ["button-first", "button-second"]) {
      fixture.changeReceipt(arm, 1, (receipt) => ({ ...receipt, verdict: 1,
        mutants: (receipt.mutants as readonly Record<string, unknown>[]).map((mutant) => ({ ...mutant, status: "Survived" })),
      }));
    }
    const result = await fixture.run(fixture.compareArgs);
    expect(buttonOutcome(result)).toEqual({ ...incompleteButton,
      diagnostic: { ...firstButton, verdict: 1, problem: "gate-verdict" },
    });
  });
});

describe("advisory Mutation CLI historical selection boundaries", () => {
  it("uses the same workspace and separates the exact Git revisions from pathspecs in both entry modes", async () => {
    const fixture = commandFixture();
    const args = ["matrix", fixture.runtime];
    const explicit = await fixture.run(args);
    const argv = await fixture.run(undefined, { argv: args });
    expect([explicit.code, explicit.stderr, explicit.spawned]).toEqual([0, "", []]);
    expect(argv).toEqual(explicit);
    expect(JSON.parse(explicit.stdout)).toHaveLength(8);
    expect(explicit.requests.filter((request) => request.args[0] === "diff")).toEqual(fixture.sources.map(({ base, head }) => ({
      executable: "/usr/bin/git", cwd: resolve(), encoding: "utf8", maxBuffer: 16 * 1024 * 1024,
      args: ["diff", "--unified=0", "--no-color", "--no-ext-diff", base, head, "--", ...scopePathspecs],
    })));
    expect(explicit.requests.map(({ cwd }) => cwd)).toEqual(explicit.requests.map(() => resolve()));
  });

  it("retains the terminal Git hunk and preserves the exact matrix with or without a terminal newline", async () => {
    const fixture = commandFixture();
    for (const { diff } of fixture.sources) {
      const trimmed = diff.trimEnd();
      const files = changedFiles(trimmed);
      expect(files.length).toBeGreaterThan(0);
      expect(changedFiles(`${trimmed}\n`)).toEqual(files);
    }
    const original = await fixture.run(["matrix", fixture.runtime]);
    const trimmed = await fixture.run(["matrix", fixture.runtime], {
      git: ({ args }, fallback) => args[0] === "diff" ? fallback().trimEnd() : fallback(),
    });
    expect([original.code, original.stderr]).toEqual([0, ""]);
    expect(trimmed).toEqual(original);
  });

  it("rejects the same unusable terminal filename whether Git supplies a trailing newline", async () => {
    const fixture = commandFixture();
    const invalid = fixture.canvas.diff.trimEnd() + addedFile(element + "labels,terminal.ts", 1).trimEnd();
    const run = (diff: string) => fixture.run(["matrix", fixture.runtime], {
      git: ({ args }, fallback) => args[0] === "diff" && args.includes(fixture.canvas.head) ? diff : fallback(),
    });
    const bare = await run(invalid);
    const ended = await run(`${invalid}\n`);
    expect([bare.code, bare.stdout, bare.stderr, bare.spawned]).toEqual([2, "", "historical source has unusable selectors\n", []]);
    expect(ended).toEqual(bare);
  });

  it.each([
    {
      name: "second",
      diff: insertedLines(element + "ocelle-workflow-canvas.ts", 481, 90)
        + insertedLines(element + "workflow-canvas-viewport.ts", 391, 31),
      standardArms: [true, false],
    },
    {
      name: "first",
      diff: addedFile(element + "a-before.ts", 1)
        + insertedLines(element + "ocelle-workflow-canvas.ts", 511, 60)
        + insertedLines(element + "workflow-canvas-viewport.ts", 361, 90),
      standardArms: [false, true],
    },
  ])("rejects the incomplete ordered canvas pair when only the $name standard arm is absent", async ({ diff, standardArms }) => {
    const fixture = commandFixture();
    const standard = planShards(changedFiles(diff));
    expect(canvasSelectors.map((selector) => standard.some(({ files }) => files.length === 1 && files[0] === selector))).toEqual(standardArms);
    expect(compactElementShards(standard).map(({ files }) => files)).not.toContainEqual(canvasSelectors);
    const result = await fixture.run(["matrix", fixture.runtime], { git: ({ args }, fallback) =>
      args[0] === "diff" && args.includes(fixture.canvas.head) ? diff : fallback() });
    expect([result.code, result.stdout, result.stderr, result.spawned]).toEqual([2, "", "changed shard plan for canvas\n", []]);
  });

  const chromeIcons = element + "icons.ts";
  // Historical sample selector: the pinned chrome commit predates the colocation move (R-17).
  const chromeButton = element + "ocelle-button.ts:224-253";
  const iconSelector = `${chromeIcons}:24-134`;
  const iconRanges = [`${chromeIcons}:24-29`, `${chromeIcons}:111-134`];
  it.each([
    { sourceName: "canvas", name: "canvas-first", selectors: canvasSelectors.slice(0, 1), ranges: canvasSelectors.slice(0, 1) },
    { sourceName: "canvas", name: "canvas-second", selectors: canvasSelectors.slice(1), ranges: canvasSelectors.slice(1) },
    { sourceName: "canvas", name: "canvas-candidate", selectors: canvasSelectors, ranges: canvasSelectors },
    { sourceName: "chrome", name: "chrome-first", selectors: [iconSelector], ranges: iconRanges },
    { sourceName: "chrome", name: "chrome-second", selectors: [chromeButton], ranges: [chromeButton] },
    { sourceName: "chrome", name: "chrome-candidate", selectors: [iconSelector, chromeButton], ranges: [...iconRanges, chromeButton] },
    { sourceName: "button", name: "button-first", selectors: [buttonSelector], ranges: [buttonSelector] },
    { sourceName: "button", name: "button-second", selectors: [buttonSelector], ranges: [buttonSelector] },
  ])("collects the admitted $name selectors and their exact effective ranges", async ({ sourceName, name, selectors, ranges }) => {
    const fixture = commandFixture();
    const source = fixture.sources.find(({ name }) => name === sourceName);
    assert(source !== undefined);
    const selected = selectFiles(changedFiles(source.diff), selectors.join(","));
    assert("files" in selected);
    expect(selected.files.map(({ entry }) => entry)).toEqual(selectors);
    expect(selected.files.every(({ path }) => path.startsWith(element))).toBe(true);
    expect(mutateSpecs(selected.files)).toEqual(ranges);
    const result = await fixture.run(["collect", fixture.runtime, name, fixture.collectRoot, fixture.output], {
      git: ({ cwd, args }, fallback) => {
        if (cwd !== fixture.collectRoot || args[0] !== "rev-parse") return fallback();
        if (args[1] === "HEAD") return source.head;
        if (args[1] === "HEAD^{tree}") return source.tree;
        return fallback();
      },
      child: { status: 0, stdout: "ordinary gate output\n", stderr: `${receiptPrefix}{"testSelection":"full"}\n` },
    });
    expect([result.code, result.stdout, result.stderr]).toEqual([0, "ordinary gate output\n", ""]);
    expect(result.spawned.map(({ args }) => args.slice(-2))).toEqual([["--files", selectors.join(",")]]);
  });

  it("keeps public selector refusals distinct from a legitimate non-element selection", () => {
    const fixture = commandFixture();
    const gatePath = "gates/lib/selection-control.ts";
    const changed = changedFiles(fixture.canvas.diff + addedFile(gatePath, 1));
    const malformed = element + "ocelle-workflow-canvas.ts:0-1";
    const absent = element + "untracked-selection-control.ts";
    const empty = element + "ocelle-workflow-canvas.ts:999999-999999";
    const repeated = element + "ocelle-workflow-canvas.ts:511-540";
    expect(selectFiles(changed, malformed)).toEqual({ malformed: [malformed] });
    expect(selectFiles(changed, absent)).toEqual({ missing: [absent] });
    expect(selectFiles(changed, empty)).toEqual({ empty: [empty] });
    expect(selectFiles(changed, `${repeated},${repeated}`)).toEqual({ repeated: [repeated, repeated] });
    expect(selectFiles(changed, gatePath)).toEqual({
      files: [{ path: gatePath, entry: gatePath, lines: 1, ranges: [{ start: 1, end: 1 }] }],
    });
  });
});

describe("advisory Mutation CLI current and historical attempt separation", () => {
  it("records only current Button jobs and artifacts on the first attempt", async () => {
    const fixture = commandFixture(1);
    const current = await fixture.run(fixture.compareArgs);
    const { results } = JSON.parse(current.stdout) as ComparisonOutput;
    expect([current.code, current.stderr, results.map(({ matched }) => matched)]).toEqual([0, "", [true, true, true]]);
    expect(results[2]?.history).toEqual([
      { ...firstButton, artifactId: 206, verdict: 0 },
      { arm: "button-second", attempt: 1, jobId: 107, artifactId: 207, elapsedMs: 5_000, verdict: 0 },
    ]);
  });

  it("requires the earlier Button artifacts and records their original order on attempt two", async () => {
    const fixture = commandFixture(2);
    const complete = await fixture.run(fixture.compareArgs);
    const { results } = JSON.parse(complete.stdout) as ComparisonOutput;
    expect([complete.code, complete.stderr, results.map(({ matched }) => matched)]).toEqual([0, "", [true, true, true]]);
    expect(results[2]?.history).toEqual([
      { ...firstButton, verdict: 0 },
      { arm: "button-second", attempt: 1, jobId: 107, artifactId: 214, elapsedMs: 5_000, verdict: 0 },
      { arm: "button-first", attempt: 2, jobId: 116, artifactId: 213, elapsedMs: 5_000, verdict: 0 },
      { arm: "button-second", attempt: 2, jobId: 117, artifactId: 215, elapsedMs: 5_000, verdict: 0 },
    ]);

    fixture.put("artifacts.json", fixture.artifacts.filter(({ name }) => name !== "mutation-compact-button-first-1"));
    const missing = await fixture.run(fixture.compareArgs);
    expect(buttonOutcome(missing)).toEqual({ ...incompleteButton,
      diagnostic: { ...firstButton, artifactId: null, verdict: null, problem: "hosted" },
    });
  });

  it.each(["0", "-1", "01", "9007199254740992"])("rejects invalid attempt %s before planning historical source", async (attempt) => {
    const fixture = commandFixture();
    const result = await fixture.run(["matrix", fixture.runtime], { env: { GITHUB_RUN_ATTEMPT: attempt } });
    expect([result.code, result.stdout, result.stderr, result.spawned]).toEqual([2, "", "invalid numeric workflow input\n", []]);
    expect(result.requests.map(({ args }) => args[0])).toEqual(["rev-parse", "show"]);
  });

  it("admits a positive maximum safe integer to matrix planning", async () => {
    const fixture = commandFixture();
    const args = ["matrix", fixture.runtime];
    const ordinary = await fixture.run(args);
    const largest = await fixture.run(args, { env: { GITHUB_RUN_ATTEMPT: String(Number.MAX_SAFE_INTEGER) } });
    expect([ordinary.code, ordinary.stderr]).toEqual([0, ""]);
    expect(largest).toEqual(ordinary);
  });
});
