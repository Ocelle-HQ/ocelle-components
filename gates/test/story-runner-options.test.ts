import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { checkPhase, type PhaseTools } from "../bin/story-evidence.ts";
import { withVitest } from "../lib/vitest-run.ts";

async function withRunnerFixture(use: (root: string, runner: string, receipt: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "ocelle-runner-options-"));
  try {
    const dependency = join(root, "node_modules", "vitest");
    const runner = join(dependency, "node.mjs");
    const receipt = join(dependency, "receipt.json");
    await mkdir(dependency, { recursive: true });
    await writeFile(join(root, "package.json"), "{}");
    await writeFile(join(dependency, "package.json"), JSON.stringify({ exports: { "./node": "./node.mjs" } }));
    await writeFile(runner, `
      import { writeFile } from "node:fs/promises";

      export async function createVitest(options, overrides) {
        const receipt = new URL("receipt.json", import.meta.url);
        const details = { module: import.meta.url, options, overrides: overrides ?? null };
        await writeFile(receipt, JSON.stringify({ ...details, closed: false }));
        return {
          async close() {
            await writeFile(receipt, JSON.stringify({ ...details, closed: true }));
          },
        };
      }
    `);
    await use(root, runner, receipt);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

describe("story Vitest construction", () => {
  it("uses the ordinary checkout runner with its usual config loading and cache settings", async () => {
    await withRunnerFixture(async (root, runner, receipt) => {
      expect(await withVitest(root, () => Promise.resolve("ordinary run"))).toBe("ordinary run");
      const actual: unknown = JSON.parse(await readFile(receipt, "utf8"));
      expect(actual).toEqual({
        module: pathToFileURL(runner).href,
        options: { root, run: true, watch: false, reporters: [], includeTaskLocation: false },
        overrides: null,
        closed: true,
      });
    });
  });

  it("uses native config loading and the supplied private cache for isolated replay", async () => {
    await withRunnerFixture(async (root, runner, receipt) => {
      const cache = join(root, "private-runner-cache");
      expect(await withVitest(root, () => Promise.resolve("isolated run"), true, cache)).toBe("isolated run");
      const actual: unknown = JSON.parse(await readFile(receipt, "utf8"));
      expect(actual).toEqual({
        module: pathToFileURL(runner).href,
        options: {
          root, run: true, watch: false, reporters: [], includeTaskLocation: true,
          cache: false, fsModuleCache: false, configLoader: "native",
        },
        overrides: { cacheDir: cache },
        closed: true,
      });
    });
  });

  it("closes the resolved checkout runner after the operation rejects", async () => {
    await withRunnerFixture(async (root, runner, receipt) => {
      await expect(withVitest(root, () => Promise.reject(new Error("operation interrupted")), true)).rejects.toThrow(
        "operation interrupted",
      );
      const actual: unknown = JSON.parse(await readFile(receipt, "utf8"));
      expect(actual).toEqual({
        module: pathToFileURL(runner).href,
        options: { root, run: true, watch: false, reporters: [], includeTaskLocation: true },
        overrides: null,
        closed: true,
      });
    });
  });
});

describe("story runner selection by committed red label", () => {
  const request = { feature: "specs/001-registry", phase: "1", setup: "pnpm run setup:offline", patterns: [":(glob)gates/test/**"] };
  const root = "/workspace/registry";
  const dir = join(root, request.feature, "reviews", "phase-1");
  const base = "a".repeat(40);
  const producer = "b".repeat(40);
  const head = "c".repeat(40);
  const file = "gates/test/registry.test.ts";
  const inputs = ["gates/test/fixtures/registry/ci.yml", "gates/test/fixtures/registry/gates.json"];
  const causal = inputs.map((path) => `shared-test-input phase ${path}\n`).join("") + file + "\n";
  const red = { ...request, mode: "red", label: "phase" } as const;

  function fixture(scope: string, labels: string[], originalScope = scope) {
    const entries = labels.map((label) => ({
      label, path: file, helpers: ["readRegistry"],
      producerBlob: "1".repeat(40), finalBlob: "2".repeat(40), effectiveBlob: "3".repeat(40),
    }));
    const files = new Map([
      [join(dir, "base.sha"), base],
      [join(dir, "test-scope.txt"), scope],
      [join(dir, "replay-test-helpers.json"), JSON.stringify({ version: 1, entries })],
      [join(dir, "red-commits"), `phase ${producer}\n` + (labels.includes("fix-1") ? `fix-1 ${"d".repeat(40)}\n` : "")],
    ]);
    const read = (path: string) => {
      const value = files.get(path);
      if (value === undefined) throw new Error(`missing file: ${path}`);
      return value;
    };
    const checks: Parameters<PhaseTools["runCheck"]>[0][] = [];
    const writes: string[] = [];
    const outputs: object[] = [];
    const tools: PhaseTools = {
      root, read, exists: (path) => files.has(path), mkdir: () => undefined,
      write: (path) => { writes.push(path); },
      emit: (value) => { outputs.push(value); },
      git: (args) => {
        const [verb, ref, spec] = args;
        if (verb === "rev-parse" && ref === "HEAD") return head;
        if (verb === "rev-parse" && ref === `${head}^`) return producer;
        if (verb === "rev-parse" && ref === "--verify" && spec !== undefined) return spec.replace(/\^\{commit\}$/, "");
        if (verb === "merge-base" && ref === "--is-ancestor") return "";
        if (verb === "show" && ref === `${producer}:${request.feature}/reviews/phase-1/test-scope.txt`) return originalScope;
        if (verb === "show" && ref?.startsWith(head + ":") === true) return read(join(root, ref.slice(head.length + 1)));
        if (verb === "ls-tree") return inputs.map((path, index) =>
          `100644 blob ${String((args.includes(head) ? 5 : 3) + index).repeat(40)}\t${path}\0`).join("");
        if (verb === "diff") return args.includes("--diff-filter=AMT") ? (scope === causal ? inputs : [file]).join("\0") + "\0" : "";
        throw new Error(`unexpected Git call: ${args.join(" ")}`);
      },
      runCheck: (check) => {
        checks.push(check);
        return Promise.resolve({ evidence: { status: "green", assertions: [] }, input: "worktree", seconds: 0, resumed: false, selected: [] });
      },
    };
    return { tools, checks, writes, outputs };
  }

  it("skips the Git read when the producer tree has no scope and retains ordinary working selections", async () => {
    const { tools, checks } = fixture(file, []);
    const probes: string[] = [];
    const reads: (readonly string[])[] = [];
    await checkPhase(red, {
      ...tools,
      hasCommittedHelperFile: (revision, path) => { probes.push(`${revision}:${path}`); return false; },
      git: (args) => {
        if (args[0] === "show") reads.push(args);
        return tools.git(args);
      },
    });
    expect(probes).toEqual([`${head}:${request.feature}/reviews/phase-1/test-scope.txt`]);
    expect(reads).toEqual([]);
    expect(checks.map(({ selection }) => selection.extra)).toEqual([[file]]);
  });

  it("propagates the read failure for an existing committed scope before dispatch or recording", async () => {
    const { tools, checks, writes, outputs } = fixture(file, []);
    const failure = new Error("committed scope object unavailable");
    await expect(checkPhase(red, {
      ...tools,
      hasCommittedHelperFile: () => true,
      git: (args) => {
        if (args[0] === "show" && args[1] === `${head}:${request.feature}/reviews/phase-1/test-scope.txt`) throw failure;
        return tools.git(args);
      },
    })).rejects.toBe(failure);
    expect({ checks, writes, outputs }).toEqual({ checks: [], writes: [], outputs: [] });
  });

  it("keeps an ordinary red on its normal runner even with a helper for that label", async () => {
    const { tools, checks } = fixture(file, ["phase"]);
    await checkPhase(red, tools);
    expect(checks.map(({ mode, selection, causal }) => [mode, selection.changed, causal])).toEqual([["red", [file], undefined]]);
  });

  it("runs both audited causal inputs when the only helper belongs to another label", async () => {
    const { tools, checks } = fixture(causal, ["fix-1"]);
    await checkPhase(red, tools);
    expect(checks.map((check) => check.causal?.fixtures.map(({ path }) => path))).toEqual([inputs]);
  });

  it("rejects a matching helper after an unrelated helper before checking or writing", async () => {
    const { tools, checks, writes } = fixture(causal, ["fix-1", "phase"]);
    await expect(checkPhase(red, tools)).rejects.toThrow("a replay lane cannot combine causal inputs and historical test helpers");
    expect({ checks, writes }).toEqual({ checks: [], writes: [] });
  });

  it("rejects a historical helper whose producer alone declared causal inputs", async () => {
    const { tools, checks, outputs } = fixture(file, ["phase"], causal);
    await checkPhase({ ...request, mode: "check" }, tools);
    expect(checks.map(({ mode }) => mode)).toEqual(["head"]);
    expect(outputs).toMatchObject([{ status: "fail", red_commits: [], problems: [
      "red commit phase: cannot read its committed phase scope: the helper producer declares causal inputs for this replay lane",
      "final tests on base: replay-test-helpers.json: phase: no verified ordinary producer and matching committed phase scope",
    ] }]);
  });
});
