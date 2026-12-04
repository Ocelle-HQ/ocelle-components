import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, assert, describe, expect, it, vi } from "vitest";
import { changedFiles } from "../lib/mutation/ranges.ts";
import { compactElementShards, planShards } from "../lib/mutation/shards.ts";
import { commandFixture } from "./fixtures/mutation-compact-hosted.ts";
import { cleanUp } from "./integration/workspace.ts";

const element = "packages/elements/src/";
const receiptPrefix = "mutation shadow receipt: ";
const canvasSelectors = [element + "ocelle-workflow-canvas.ts:511-540", element + "workflow-canvas-viewport.ts:391-420"];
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
