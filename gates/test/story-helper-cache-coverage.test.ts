import { createHash } from "node:crypto";
import { mkdtempSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { runCheck, storyFiles } from "../bin/story-evidence.ts";
import type { CheckTools } from "../bin/story-evidence.ts";
import type { TestHelperOverlayIdentity } from "../lib/story-test-overlay.ts";
import type { Assertion, StoryEvidence } from "../lib/test-evidence.ts";

const input = "historical-cache-fixture";
const setup = "pnpm run setup:offline";
const target = { project: "gates", file: "test/offset.test.ts" };
const extra = { project: "gates", file: "test/neighbor.test.ts" };
const selected = [target, extra];
const first = {
  ...target, test: "keeps the approved offset", source: { text: "expect(offset()).toBe(10);", occurrence: 1, line: 4 },
  diagnostic: "expected the approved offset after the change",
} satisfies Assertion;
const second = {
  ...target, test: "keeps the adjusted offset", source: { text: "expect(offset() + 1).toBe(11);", occurrence: 1, line: 7 },
  diagnostic: "expected the adjusted offset after the change",
} satisfies Assertion;
const red: StoryEvidence = { status: "red", assertions: [first, second] };
const green: StoryEvidence = { status: "green", assertions: [] };
const selection = {
  changed: [target.file], deleted: [], extra: [extra.file], changedLines: { [target.file]: [{ start: 3, end: 8 }] },
};
const source = (value: number) => `import { expect, it } from "vitest";
function offset(): number { return ${String(value)}; }
it("keeps the approved offset", () => {
  ${first.source.text}
});
it("keeps the adjusted offset", () => {
  ${second.source.text}
});
`;
const historicalText = source(5);
const candidateText = source(10);

type Check = Parameters<typeof runCheck>[0];
type Header = Pick<Check, "mode" | "revision" | "overlay"> & {
  readonly testHelperOverlays?: readonly TestHelperOverlayIdentity[];
};

function writeJson(file: string, value: object): void {
  storyFiles.write(file, JSON.stringify(value));
}

function readJson(file: string): unknown {
  return JSON.parse(storyFiles.read(file)) as unknown;
}

function cacheFixture(scratch: string, workerEvidence: StoryEvidence) {
  const root = join(scratch, "repository");
  const temporary = join(scratch, "runner");
  const cache = join(root, "reports/story-evidence", `${input}.json`);
  const checkout = join(temporary, "checkout");
  const base = "a".repeat(40);
  const producer = "b".repeat(40);
  const final = "c".repeat(40);
  const sameTree = "d".repeat(40);
  const committed = new Map([
    [base, 'export const initial = "base";\n'], [producer, historicalText],
    [final, candidateText], [sameTree, candidateText],
  ]);
  const committedSource = (revision: string) => {
    const contents = committed.get(revision);
    if (contents === undefined) throw new Error("unknown fixture revision");
    return contents;
  };
  const gitCalls: (readonly string[])[] = [];
  const git: CheckTools["git"] = (args, cwd) => {
    gitCalls.push(args);
    const [operation, command] = args;
    if (operation === "worktree" && command === "add" && args[4] === checkout) {
      storyFiles.mkdir(join(checkout, "test"));
      storyFiles.write(join(checkout, target.file), committedSource(args[5] ?? ""));
      storyFiles.write(join(checkout, extra.file), 'import { expect, it } from "vitest";\nit("keeps its neighbor", () => expect(true).toBe(true));\n');
    } else if (operation === "restore" && cwd === checkout && command?.startsWith("--source=") === true) {
      storyFiles.write(join(checkout, target.file), committedSource(command.slice("--source=".length)));
    } else if (operation === "worktree" && command === "remove" && args[3] === checkout) {
      storyFiles.remove(checkout, true);
    } else {
      throw new Error("unexpected fixture Git call");
    }
    return "";
  };
  const blob = (contents: string) => {
    const bytes = Buffer.from(contents);
    return createHash("sha1").update(`blob ${String(bytes.length)}\0`).update(bytes).digest("hex");
  };
  const producerBlob = blob(historicalText);
  const finalBlob = blob(candidateText);
  const identity = { label: "phase", path: target.file, helpers: ["offset"], producer, producerBlob, finalBlob, effectiveBlob: producerBlob };
  const ordinary: Check = { mode: "head", revision: final, expected: [], missingModules: [], selection, log: join(scratch, "check.log") };
  const historical = {
    ...ordinary, mode: "base", revision: base, overlay: final, expected: red.assertions,
    testHelperOverlays: [{ ...identity, contents: historicalText }],
  } satisfies Check;
  const observations: { readonly contents: string; readonly selection: unknown }[] = [];
  const tools: CheckTools = {
    ...storyFiles, root, pid: 42, now: () => 1_000,
    key: () => ({ key: input, reusable: true }),
    git, tempDir: () => temporary, readJson, writeJson, writeLog: storyFiles.write, rename: renameSync,
    setup: () => Promise.resolve({ exitCode: 0, stdout: "", stderr: "" }),
    worker: (cwd, inputFile, output) => {
      observations.push({ contents: storyFiles.read(join(cwd, target.file)), selection: readJson(inputFile) });
      writeJson(output, { evidence: workerEvidence, selected });
      return Promise.resolve({ exitCode: 0, stdout: "Fresh fixture worker\n", stderr: "" });
    },
  };
  function seed(header: Header, evidence: StoryEvidence): void {
    // Hold the adapter's input key fixed while varying one receipt field under test.
    const log = `${JSON.stringify({ ...header, input, selected, evidence, seconds: 1 })}\nPrior fixture worker\n`;
    storyFiles.mkdir(dirname(cache));
    writeJson(cache, { key: input, evidence, selected, log });
  }
  return { tools, gitCalls, observations, seed, cache, producer, sameTree, identity, ordinary, historical };
}

type Fixture = ReturnType<typeof cacheFixture>;

async function withCache(workerEvidence: StoryEvidence, check: (fixture: Fixture) => Promise<void>): Promise<void> {
  const scratch = mkdtempSync(join(tmpdir(), "story-helper-cache-boundary-"));
  try {
    await check(cacheFixture(scratch, workerEvidence));
  } finally {
    rmSync(scratch, { force: true, recursive: true });
  }
}

function historicalHeader({ historical, identity }: Fixture): Header {
  return { mode: historical.mode, revision: historical.revision, overlay: historical.overlay, testHelperOverlays: [identity] };
}

async function observeHistorical({ historical, tools, observations, gitCalls, cache }: Fixture) {
  const result = await runCheck(historical, setup, tools);
  return {
    result,
    restores: gitCalls.filter(([operation]) => operation === "restore"),
    observations,
    cache: readJson(cache),
    freshLog: storyFiles.read(cache).includes("Fresh fixture worker"),
  };
}

function freshHistorical({ historical, identity }: Fixture) {
  return {
    result: { evidence: red, selected, input, seconds: 0, resumed: false, testHelperOverlays: [identity] },
    restores: [["restore", `--source=${historical.overlay}`, "--worktree", "--", `:(literal)${target.file}`]],
    observations: [{ contents: historicalText, selection: { ...selection, mode: "base", expected: red.assertions, missingModules: [] } }],
    cache: { key: input, evidence: red, selected },
    freshLog: true,
  };
}

describe("historical helper cache receipts", () => {
  it("reuses a matching helper receipt with the same distinct assertion set in a different order", async () => {
    await withCache(red, async (fixture) => {
      const reversed = { ...red, assertions: [second, first] };
      fixture.seed(historicalHeader(fixture), reversed);
      expect(await runCheck(fixture.historical, setup, fixture.tools)).toEqual({
        evidence: reversed, selected, input, seconds: 0, resumed: true, testHelperOverlays: [fixture.identity],
      });
      expect(fixture.observations).toEqual([]);
    });
  });

  it.each([
    { field: "revision", change: ({ producer }) => ({ revision: producer }) },
    { field: "overlay", change: ({ producer }) => ({ overlay: producer }) },
    { field: "mode", change: () => ({ mode: "fix" as const }) },
    { field: "effective blob", change: ({ identity }) => ({ testHelperOverlays: [{ ...identity, effectiveBlob: identity.finalBlob }] }) },
  ] satisfies readonly { readonly field: string; readonly change: (fixture: Fixture) => Partial<Header> }[])(
    "runs a fresh historical worker after a cached $field change", async ({ change }) => {
      await withCache(red, async (fixture) => {
        fixture.seed({ ...historicalHeader(fixture), ...change(fixture) }, red);
        expect(await observeHistorical(fixture)).toMatchObject(freshHistorical(fixture));
      });
    },
  );

  it.each([
    { kind: "missing assertion", assertions: [first] },
    { kind: "wrong assertion with matching count", assertions: [first, { ...second, test: "keeps a different offset" }] },
  ])("runs a fresh historical worker for a cached $kind", async ({ assertions }) => {
    await withCache(red, async (fixture) => {
      fixture.seed(historicalHeader(fixture), { ...red, assertions });
      expect(await observeHistorical(fixture)).toMatchObject(freshHistorical(fixture));
    });
  });

  it("requires exact producer revision without an overlay when the check requests it", async () => {
    await withCache(red, async ({ ordinary, producer, sameTree, seed, tools, observations }) => {
      const exact: Check = { ...ordinary, mode: "red", revision: producer, exactProducerRevision: true };
      seed({ mode: "red", revision: producer }, red);
      expect(await runCheck(exact, setup, tools)).toMatchObject({ resumed: true, evidence: red, selected });
      expect(observations).toEqual([]);
      seed({ mode: "red", revision: sameTree }, red);
      expect(await runCheck(exact, setup, tools)).toMatchObject({ resumed: false, evidence: red, selected });
      expect(observations).toEqual([{ contents: historicalText, selection: { ...selection, mode: "red", expected: [], missingModules: [] } }]);
    });
  });

  it("reuses an ordinary green head from the same tree and runs the full head when cold", async () => {
    await withCache(green, async ({ ordinary, sameTree, seed, tools, observations, cache }) => {
      seed({ mode: "head", revision: sameTree }, green);
      expect(await runCheck(ordinary, setup, tools)).toEqual({ evidence: green, selected, input, seconds: 0, resumed: true });
      expect(observations).toEqual([]);
      storyFiles.remove(cache);
      expect(await runCheck(ordinary, setup, tools)).toEqual({ evidence: green, selected, input, seconds: 0, resumed: false });
      expect(observations).toEqual([{ contents: candidateText, selection: { ...selection, mode: "head", expected: [], missingModules: [] } }]);
    });
  });
});
