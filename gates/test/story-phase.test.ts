import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkPhase } from "../bin/story-evidence.ts";
import type { PhaseRequest, PhaseTools } from "../bin/story-evidence.ts";
import type { Assertion, StoryEvidence } from "../lib/test-evidence.ts";

const root = "/workspace/story-fixture";
const feature = "specs/001-answer";
const dir = join(root, feature, "reviews", "phase-1");
const verdict = join(dir, "tdd-check.json");
const anchor = "a".repeat(40);
const scaffold = "b".repeat(40);
const initial = "c".repeat(40);
const fix = "d".repeat(40);
const fixParent = "e".repeat(40);
const head = "f".repeat(40);
const file = "test/answer.test.ts";
const added = "src/answer.ts";
const patterns = [":(glob)**/*.test.ts"];
const setup = "pnpm run setup:offline";
const changedLines = { [file]: [{ start: 3, end: 4 }, { start: 7, end: 7 }] };
const request: PhaseRequest = { mode: "check", feature, phase: "1", setup, patterns };

const first: Assertion = {
  project: "gates", file, test: "keeps the answer", source: { text: "expect(value).toBe(answer);", occurrence: 1, line: 4 },
  diagnostic: "expected missing value to be the answer",
};
const second: Assertion = {
  ...first, test: "retains the edited answer", source: { text: "expect(value).toBe(edited);", occurrence: 1, line: 7 },
};

type Check = Parameters<PhaseTools["runCheck"]>[0];
type CheckResult = Awaited<ReturnType<PhaseTools["runCheck"]>>;

function result(status: StoryEvidence["status"], assertions: readonly Assertion[] = [], problem?: string): CheckResult {
  return {
    evidence: { status, assertions, ...(problem === undefined ? {} : { problem }) },
    input: "worktree", seconds: 0, resumed: false, selected: [{ project: "gates", file }],
  };
}

function fixture() {
  const files = new Map<string, string>([[join(dir, "base.sha"), ` ${anchor}\n`], [join(dir, "red-commits"), `phase ${initial}\n`]]);
  const outputs: { output: object; filename?: string }[] = [];
  const checks: { check: Check; setup: string }[] = [];
  const calls: (readonly string[])[] = [];
  const directories: string[] = [];
  const stale = new Set<string>();
  const dirty = new Set<string>();
  const statuses = new Map<string, CheckResult>();
  const known = new Set([anchor, scaffold, initial, fix, fixParent, head]);
  const tools: PhaseTools = {
    root,
    exists: (filename) => files.has(filename),
    read: (filename) => {
      const text = files.get(filename);
      if (text === undefined) throw new Error(`unexpected read of ${filename}`);
      return text;
    },
    write: (filename, text) => { files.set(filename, text); },
    mkdir: (directory) => { directories.push(directory); },
    emit: (output, filename) => { outputs.push({ output, ...(filename === undefined ? {} : { filename }) }); },
    git: (args) => {
      calls.push(args);
      const [verb, argument, from, to] = args;
      if (verb === "rev-parse") {
        if (argument === "HEAD") return `${head}\n`;
        if (argument === `${fix}^`) return `${fixParent}\n`;
        const sha = from?.replace(/\^\{commit\}$/, "") ?? "";
        if (argument === "--verify" && known.has(sha)) return `${sha}\n`;
        throw new Error("Git could not resolve the revision");
      }
      if (verb === "merge-base" && from !== undefined && to !== undefined) {
        if (stale.has(`${from}:${to}`)) throw new Error("not an ancestor");
        return "";
      }
      if (verb === "diff") {
        if (args.includes("--unified=0")) return "@@ -2 +3,2 @@\n@@ -5 +7 @@\n@@ -9 +10,0 @@\n";
        if (args.includes("--diff-filter=AMT")) return `${file}\0`;
        if (args.includes("--diff-filter=A")) return `${added}\0`;
        if (args.includes("--diff-filter=D")) return "";
        if (args.includes("--diff-filter=ACDMRTUXB")) return dirty.has(String(args[6])) ? "src/other.ts\0" : "";
      }
      throw new Error(`unexpected Git call: ${args.join(" ")}`);
    },
    runCheck: (check, setupCommand) => {
      checks.push({ check, setup: setupCommand });
      const proof = statuses.get(`${check.mode}:${check.revision}`);
      if (proof !== undefined) return Promise.resolve(proof);
      if (check.mode === "head") return Promise.resolve(result("green"));
      return Promise.resolve(result("red", check.revision === fix || check.mode === "fix" ? [second] : [first]));
    },
  };
  return { tools, files, outputs, checks, calls, directories, stale, dirty, statuses, known };
}

describe("phase record validation", () => {
  it.each([
    { feature, phase: "bad" },
    { feature: "../outside", phase: "1" },
  ])("does not write phase evidence outside a valid phase ($feature, $phase)", async (path) => {
    const { tools, directories, checks, outputs } = fixture();
    await expect(checkPhase({ ...request, ...path }, tools)).rejects.toThrow("invalid phase path");
    expect(directories).toEqual([]);
    expect(checks).toEqual([]);
    expect(outputs).toEqual([]);
  });

  it.each(["prefix12", "12suffix"])("requires the whole phase identifier to be numeric (%s)", async (phase) => {
    const { tools, directories } = fixture();
    await expect(checkPhase({ ...request, phase }, tools)).rejects.toThrow("invalid phase path");
    expect(directories).toEqual([]);
  });

  it("accepts a multi-digit phase and fix number", async () => {
    const { tools, files, outputs } = fixture();
    const phase = "12";
    const phaseDir = join(root, feature, "reviews", "phase-12");
    await checkPhase({ ...request, phase, mode: "red", label: "fix-12" }, tools);
    expect(files.get(join(phaseDir, "red-commits"))).toBe(`fix-12 ${head}\n`);
    expect(outputs).toMatchObject([{ output: { phase, label: "fix-12", recorded: true } }]);
  });

  it("emits a failure for a missing base even when an exemption file exists", async () => {
    const { tools, files, checks, outputs } = fixture();
    files.delete(join(dir, "base.sha"));
    files.set(join(dir, "tdd-exempt.md"), "documentation only");
    await checkPhase(request, tools);
    expect(outputs).toEqual([{ filename: verdict, output: {
      phase: "1", status: "fail", problems: ["no base.sha: the phase was not started by the story workflow"],
    } }]);
    expect(checks).toEqual([]);
  });

  it.each(["", "not-a-sha", "g".repeat(40), "a".repeat(39), "a".repeat(41)])("rejects a malformed phase base %s", async (sha) => {
    const { tools, files, checks } = fixture();
    files.set(join(dir, "base.sha"), sha);
    await expect(checkPhase(request, tools)).rejects.toThrow("expected a full commit SHA");
    expect(checks).toEqual([]);
  });

  it("recognizes full-length SHA-256 input and requires Git to resolve it", async () => {
    const { tools, files, known, outputs, calls } = fixture();
    const sha = "1".repeat(64);
    files.set(join(dir, "base.sha"), sha);
    await expect(checkPhase(request, tools)).rejects.toThrow("Git could not resolve the revision");
    known.add(sha);
    await checkPhase(request, tools);
    expect(calls).toContainEqual(["rev-parse", "--verify", `${sha}^{commit}`]);
    expect(outputs).toMatchObject([{ output: { status: "pass", base: sha }, filename: verdict }]);
  });

  it.each([
    `phase`, `special ${initial}`, `fix- ${initial}`, `phase ${initial} unexpected`, `phase ${initial}\nphase ${initial}\n`,
  ])("rejects malformed red history %s before checking worktrees", async (records) => {
    const { tools, files, checks } = fixture();
    files.set(join(dir, "red-commits"), records);
    await expect(checkPhase(request, tools)).rejects.toThrow("invalid red-commits entry");
    expect(checks).toEqual([]);
  });

  it.each(["prefixphase", "phase-extra"])("requires the whole recorded red label to match (%s)", async (label) => {
    const { tools, files, checks } = fixture();
    files.set(join(dir, "red-commits"), `${label} ${initial}\n`);
    await expect(checkPhase(request, tools)).rejects.toThrow("invalid red-commits entry");
    expect(checks).toEqual([]);
  });

  it("rejects an invalid revision under a valid red label", async () => {
    const { tools, files, checks } = fixture();
    files.set(join(dir, "red-commits"), "phase bad-sha\n");
    await expect(checkPhase(request, tools)).rejects.toThrow("expected a full commit SHA");
    expect(checks).toEqual([]);
  });

  it("emits an exemption only when there is no red history", async () => {
    const { tools, files, outputs, checks } = fixture();
    const exemption = join(dir, "tdd-exempt.md");
    files.set(exemption, "documentation only");
    files.delete(join(dir, "red-commits"));
    await checkPhase(request, tools);
    expect(outputs).toEqual([{ filename: verdict, output: { phase: "1", status: "exempt", reason_file: exemption, head } }]);
    expect(checks).toEqual([]);

    outputs.length = 0;
    files.set(join(dir, "red-commits"), `phase ${initial}\n`);
    await checkPhase(request, tools);
    expect(outputs).toMatchObject([{ output: { status: "pass" }, filename: verdict }]);
    expect(checks.map(({ check }) => check.mode)).toEqual(["red", "base", "head"]);
  });

  it("requires a red commit for a phase that is not exempt", async () => {
    const { tools, files, outputs } = fixture();
    files.delete(join(dir, "red-commits"));
    await checkPhase(request, tools);
    expect(outputs).toMatchObject([{ output: { status: "fail", problems: ["no red commit recorded (red.sh) and no tdd-exempt.md"] } }]);
  });
});

const upstream = "1".repeat(40);
const upstreamFile = join(dir, "replay-upstream.sha");
const virtualBase = "2".repeat(40);
const virtualScaffold = "3".repeat(40);
const virtualFix = "4".repeat(40);
const mergedTree = "5".repeat(40);

function pinnedFixture() {
  const test = fixture();
  test.known.add(upstream);
  test.files.set(upstreamFile, upstream + "\n");
  test.stale.add(`${initial}:${upstream}`);
  test.stale.add(`${fix}:${upstream}`);
  const git: PhaseTools["git"] = (args, input) => {
    if (args[0] === "merge-base" && args[1] === "--all" && args[2] === "HEAD" && args[3] === "refs/remotes/origin/main") {
      test.calls.push(args);
      if (test.stale.has(`${upstream}:refs/remotes/origin/main`) || test.stale.has(`${upstream}:${head}`)) return `${anchor}\n`;
      return `${upstream}\n`;
    }
    return test.tools.git(args, input);
  };
  return { ...test, tools: { ...test.tools, git } };
}

describe("phase replay pinned to integrated main", () => {
  it("retains historical red revisions and uses integrated snapshots for base, scaffold, fix and selection", async () => {
    const { tools, files, calls, checks, outputs, stale } = pinnedFixture();
    files.set(join(dir, "scaffold.sha"), scaffold);
    files.set(join(dir, "red-commits"), `phase ${initial}\nfix-1 ${fix}\n`);
    for (const original of [anchor, scaffold, fixParent]) stale.add(`${upstream}:${original}`);
    const snapshots = new Map([[anchor, virtualBase], [scaffold, virtualScaffold], [fixParent, virtualFix]]);
    const merged: string[] = [];
    const objects: string[] = [];
    const git: PhaseTools["git"] = (args, input) => {
      if (args[0] === "merge-tree") {
        merged.push(String(args[2]));
        calls.push(args);
        return mergedTree + "\n";
      }
      if (args[0] === "hash-object") {
        objects.push(String(input));
        calls.push(args);
        return (snapshots.get(merged.at(-1) ?? "") ?? "") + "\n";
      }
      return tools.git(args, input);
    };
    await checkPhase(request, { ...tools, git });

    const identities = checks.map(({ check }) => [check.mode, check.revision]);
    expect(identities).toEqual([["red", initial], ["red", fix], ["base", virtualBase],
      ["scaffold", virtualScaffold], ["fix", virtualFix], ["head", head]]);
    expect(calls.filter((args) => args[0] === "merge-tree")).toEqual([anchor, scaffold, fixParent]
      .map((commit) => ["merge-tree", "--write-tree", commit, upstream]));
    expect(calls.filter((args) => args[0] === "hash-object")).toEqual(Array.from({length: 3}, () =>
      ["hash-object", "-t", "commit", "-w", "--stdin"]));
    const identity = "Ocelle Spec Kit <spec-kit@ocelle.invalid> 0 +0000";
    expect(objects).toEqual([anchor, scaffold, fixParent].map((commit) =>
      `tree ${mergedTree}\nparent ${commit}\nparent ${upstream}\nauthor ${identity}\ncommitter ${identity}\n\nSpec Kit replay snapshot\n`));
    expect(calls).toContainEqual(["diff", "--no-renames", "--name-only", "-z", "--diff-filter=AMT", virtualBase, head, "--", ...patterns]);
    expect(calls).toContainEqual(["diff", "--no-renames", "--name-only", "-z", "--diff-filter=A", virtualBase, virtualScaffold, "--"]);
    expect(outputs).toMatchObject([{ output: { base: anchor, replay_base: virtualBase, replay_upstream: upstream, status: "pass" } }]);
    expect(files.get(join(dir, "base.sha"))?.trim()).toBe(anchor);
  });

  it("reuses a historical revision when it already includes the upstream", async () => {
    const { tools, calls, checks, outputs } = pinnedFixture();
    await checkPhase(request, tools);
    expect(calls.map(([command]) => command)).not.toContain("merge-tree");
    expect(checks.map(({ check }) => check.revision)).toEqual([initial, anchor, head]);
    expect(outputs).toMatchObject([{ output: { base: anchor, replay_base: anchor, replay_upstream: upstream, status: "pass" } }]);
  });

  it.each([
    { label: "an older shared pin", mergeBases: `${scaffold}\n` },
    { label: "multiple best common ancestors", mergeBases: `${upstream}\n${scaffold}\n` },
    { label: "no common ancestor", mergeBases: "" },
    { label: "a Git inspection error", mergeBases: undefined },
  ])("refuses $label before running any replay", async ({ mergeBases }) => {
    const { tools, checks } = pinnedFixture();
    const git: PhaseTools["git"] = (args, input) => {
      if (args[0] === "merge-base" && args[1] === "--all" && args[2] === "HEAD" && args[3] === "refs/remotes/origin/main") {
        if (mergeBases === undefined) throw new Error("cannot inspect remote main");
        return mergeBases;
      }
      return tools.git(args, input);
    };
    await expect(checkPhase(request, { ...tools, git })).rejects.toThrow("replay-upstream.sha must pin main integrated into HEAD without the phase's red commits");
    expect(checks).toEqual([]);
  });

  it.each([[`${upstream}:refs/remotes/origin/main`, false], [`${upstream}:${head}`, false], [`${initial}:${upstream}`, true]])(
    "fails closed on bad replay ancestry %s", async (blocked, isRed) => {
      const { tools, stale, checks } = pinnedFixture();
      if (isRed) stale.delete(blocked);
      else stale.add(blocked);
      await expect(checkPhase(request, tools)).rejects.toThrow("replay-upstream.sha must pin main integrated into HEAD without the phase's red commits");
      expect(checks).toEqual([]);
    },
  );

  it("rejects a replay pin containing any recorded red even if another red is still separate", async () => {
    const { tools, stale, checks, files } = pinnedFixture();
    files.set(join(dir, "red-commits"), `phase ${initial}\nfix-1 ${fix}\n`);
    stale.delete(`${fix}:${upstream}`);
    await expect(checkPhase(request, tools)).rejects.toThrow("replay-upstream.sha must pin main integrated into HEAD without the phase's red commits");
    expect(checks).toEqual([]);
  });

  it("omits integrated metadata for a phase without a main pin", async () => {
    const { tools, outputs } = fixture();
    await checkPhase(request, tools);
    expect(outputs[0]?.output).not.toHaveProperty("replay_base");
  });

  it("requires the pinned SHA to identify a real commit", async () => {
    const { tools, known, checks } = pinnedFixture();
    known.delete(upstream);
    await expect(checkPhase(request, tools)).rejects.toThrow("Git could not resolve the revision");
    expect(checks).toEqual([]);
  });

  it("reports a replay merge conflict and never runs final tests on an incorrect base", async () => {
    const { tools, stale, checks } = pinnedFixture();
    stale.add(`${upstream}:${anchor}`);
    await expect(checkPhase(request, tools)).rejects.toThrow(
      `cannot integrate pinned main ${upstream} into replay revision ${anchor}; resolve the replay conflict before proceeding`,
    );
    expect(checks.map(({ check }) => check.mode)).toEqual(["red"]);
  });
});

describe("red capture", () => {
  it.each([undefined, "", "other", "fix-", "phase-extra"])("rejects invalid red capture labels (%s)", async (label) => {
    const { tools, checks } = fixture();
    await expect(checkPhase({ ...request, mode: "red", label }, tools)).rejects.toThrow("invalid red label");
    expect(checks).toEqual([]);
  });

  it("replaces one matching red label while preserving normalized prior records", async () => {
    const { tools, files, outputs, checks, calls, directories } = fixture();
    files.set(join(dir, "red-commits"), `phase ${initial}\n\nfix-1\t${fix}\n`);
    await checkPhase({ ...request, mode: "red", label: "fix-1" }, tools);
    expect(files.get(join(dir, "red-commits"))).toBe(`phase ${initial}\nfix-1 ${head}\n`);
    expect(checks).toEqual([{ setup, check: {
      mode: "red", revision: head, selection: { changed: [file], deleted: [], extra: [], changedLines }, expected: [],
      missingModules: [], log: join(dir, "red-fix-1.log"),
    } }]);
    expect(calls).toContainEqual(["diff", "--no-renames", "--name-only", "-z", "--diff-filter=ACDMRTUXB",
      `${head}^`, head, "--", ":(exclude,glob)**/*.test.ts", `:(exclude)${feature}`]);
    expect(directories).toEqual([dir]);
    expect(outputs).toMatchObject([{ output: { phase: "1", label: "fix-1", sha: head, tests_only: true, red: true, recorded: true, exit_code: 1 } }]);
  });

  it("rejects a red label with a valid name as its suffix", async () => {
    const { tools, checks } = fixture();
    await expect(checkPhase({ ...request, mode: "red", label: "prefixfix-12" }, tools)).rejects.toThrow("invalid red label");
    expect(checks).toEqual([]);
  });

  it("normalizes indented records and interprets pathspec magic only at the start of an argument", async () => {
    const { tools, files, calls } = fixture();
    files.set(join(dir, "red-commits"), `\n\tphase  ${initial}\n \tfix-12\t  ${fix} \n\n`);
    const literal = "test/fixtures/:(glob)/answer.test.ts";
    await checkPhase({ ...request, patterns: [...patterns, literal], mode: "red", label: "fix-12" }, tools);
    expect(files.get(join(dir, "red-commits"))).toBe(`phase ${initial}\nfix-12 ${head}\n`);
    expect(calls).toContainEqual(["diff", "--no-renames", "--name-only", "-z", "--diff-filter=ACDMRTUXB",
      `${head}^`, head, "--", ":(exclude,glob)**/*.test.ts", literal, `:(exclude)${feature}`]);
  });

  it.each([
    { label: "green", evidence: result("green"), dirtyTree: false, code: 0 },
    { label: "invalid", evidence: result("invalid"), dirtyTree: false, code: 2 },
    { label: "missing module", evidence: result("missing-module"), dirtyTree: false, code: 3 },
    { label: "product changes", evidence: result("red", [first]), dirtyTree: true, code: 1 },
  ])("does not write a red record for $label", async ({ evidence, dirtyTree, code }) => {
    const { tools, files, outputs, statuses, dirty } = fixture();
    statuses.set(`red:${head}`, evidence);
    if (dirtyTree) dirty.add(head);
    await checkPhase({ ...request, mode: "red", label: "phase" }, tools);
    expect(files.get(join(dir, "red-commits"))).toBe(`phase ${initial}\n`);
    expect(outputs).toMatchObject([{ output: {
      tests_only: !dirtyTree, red: code === 1, recorded: false, exit_code: code,
    } }]);
  });
});

describe("phase verdict", () => {
  it("uses the initial proof for base/scaffold, each fix's own parent, and all assertions at head", async () => {
    const { tools, files, checks, statuses, outputs } = fixture();
    files.set(join(dir, "scaffold.sha"), `${scaffold}\n`);
    files.set(join(dir, "red-commits"), `phase ${initial}\nfix-1 ${fix}\n`);
    files.set(join(dir, "test-scope.txt"), "# supporting consumer\r\ntest/extra.test.ts\r\n\r\n test/extra.test.ts\r\n");
    statuses.set(`base:${anchor}`, result("missing-module"));
    await checkPhase(request, tools);
    expect(checks.map(({ check }) => [check.mode, check.revision, check.overlay, check.expected, check.missingModules])).toEqual([
      ["red", initial, undefined, [], []],
      ["red", fix, undefined, [], []],
      ["base", anchor, head, [first], [added]],
      ["scaffold", scaffold, head, [first], [added]],
      ["fix", fixParent, head, [second], [added]],
      ["head", head, undefined, [first, second], [added]],
    ]);
    expect(checks.at(-1)?.check.selection).toEqual({ changed: [file], deleted: [], extra: ["test/extra.test.ts"], changedLines });
    expect(outputs).toMatchObject([{ filename: verdict, output: {
      status: "pass", phase: "1", base: anchor, head, problems: [], final_tests_on_base_exit: 3,
      final_tests_on_scaffold_exit: 1, head_exit: 0,
      red_commits: [{ label: "phase", sha: initial, exit_code: 1 }, { label: "fix-1", sha: fix, exit_code: 1 }],
      focused: { fixes: [{ label: "fix-1", base: fixParent, evidence: { status: "red" } }] },
    } }]);
  });

  it("handles an unscaffolded phase and a fix-only record", async () => {
    const { tools, files, checks, outputs } = fixture();
    files.set(join(dir, "red-commits"), `fix-1 ${fix}\n`);
    await checkPhase(request, tools);
    expect(checks.map(({ check }) => [check.mode, check.expected])).toEqual([
      ["red", []], ["base", [second]], ["fix", [second]], ["head", [second]],
    ]);
    expect(outputs).toMatchObject([{ output: { status: "pass", final_tests_on_base_exit: 1, final_tests_on_scaffold_exit: null } }]);
  });

  it("names each stage log and checks ancestry and scaffold additions with Git", async () => {
    const { tools, files, checks, calls } = fixture();
    files.set(join(dir, "scaffold.sha"), scaffold);
    files.set(join(dir, "red-commits"), `phase ${initial}\nfix-12 ${fix}\n`);
    await checkPhase(request, tools);
    expect(checks.map(({ check }) => check.log)).toEqual([
      join(dir, "check-red-phase.log"),
      join(dir, "check-red-fix-12.log"),
      join(dir, "check-final-tests-on-base.log"),
      join(dir, "check-final-tests-on-scaffold.log"),
      join(dir, "check-final-tests-on-fix-12-base.log"),
      join(dir, "check-head.log"),
    ]);
    expect(calls.filter(([verb]) => verb === "merge-base")).toEqual([
      ["merge-base", "--is-ancestor", anchor, head],
      ["merge-base", "--is-ancestor", anchor, scaffold],
      ["merge-base", "--is-ancestor", scaffold, head],
      ["merge-base", "--is-ancestor", initial, head],
      ["merge-base", "--is-ancestor", fix, head],
    ]);
    expect(calls).toContainEqual(["diff", "--no-renames", "--name-only", "-z", "--diff-filter=A", anchor, scaffold, "--"]);
    for (const red of [initial, fix]) {
      expect(calls).toContainEqual(["diff", "--no-renames", "--name-only", "-z", "--diff-filter=ACDMRTUXB",
        `${red}^`, red, "--", ":(exclude,glob)**/*.test.ts", `:(exclude)${feature}`]);
      expect(calls).toContainEqual(["diff", "--no-renames", "--name-only", "-z", "--diff-filter=AMT",
        `${red}^`, red, "--", ...patterns]);
    }
  });

  it("selects the full changed-line ranges and parses a multiline scope without a scaffold", async () => {
    const { tools, files, checks, calls } = fixture();
    const patch = ["@@ -16,11 +120,12 @@", '+const example = "@@ -18,11 +240,12 @@";', "@@ -33 +141 @@", "@@ -35,4 +145,0 @@"].join("\n");
    files.set(join(dir, "test-scope.txt"), "# supporting consumers\ntest/extra.test.ts\n\n test/other.test.ts\ntest/extra.test.ts\n");
    await checkPhase(request, {
      ...tools,
      git: (args) => {
        const result = tools.git(args);
        return args.includes("--unified=0") ? patch : result;
      },
    });
    const headDiff = calls.find((args) => args.includes("--unified=0") && args.includes(anchor) && args.includes(head));
    expect(headDiff?.slice(0, -1)).toEqual(["diff", "--no-renames", "--no-color", "--no-ext-diff", "--unified=0", anchor, head, "--"]);
    expect(headDiff?.at(-1)?.replace(/^:\(literal\)/, "")).toBe(file);
    expect(checks.at(-1)?.check.selection).toEqual({
      changed: [file], deleted: [], extra: ["test/extra.test.ts", "test/other.test.ts"],
      changedLines: { [file]: [{ start: 120, end: 131 }, { start: 141, end: 141 }] },
    });
    expect(checks.map(({ check }) => check.missingModules)).toEqual([[], [], []]);
  });

  it.each([
    { pair: `${anchor}:${head}`, problem: "base is not in the history of HEAD" },
    { pair: `${anchor}:${scaffold}`, problem: "scaffold is not between base and HEAD" },
    { pair: `${scaffold}:${head}`, problem: "scaffold is not between base and HEAD" },
    { pair: `${initial}:${head}`, problem: "red commit phase is outside HEAD or changes non-test files" },
  ])("blocks the phase for an invalid ancestry relationship ($pair)", async ({ pair, problem }) => {
    const { tools, files, stale, outputs } = fixture();
    files.set(join(dir, "scaffold.sha"), scaffold);
    stale.add(pair);
    await checkPhase(request, tools);
    expect(outputs).toMatchObject([{ output: { status: "fail", problems: [problem] } }]);
  });

  it("does not run a red proof for a commit with product changes", async () => {
    const { tools, dirty, checks, outputs } = fixture();
    dirty.add(initial);
    await checkPhase(request, tools);
    expect(checks.map(({ check }) => check.mode)).toEqual(["base", "head"]);
    expect(outputs).toMatchObject([{ output: { status: "fail", problems: ["red commit phase is outside HEAD or changes non-test files"], red_commits: [] } }]);
  });

  it.each(["/tmp/outside.test.ts", "-option", "test/../other.test.ts"])("rejects a traversal or option in declared scope (%s)", async (path) => {
    const { tools, files, checks } = fixture();
    files.set(join(dir, "test-scope.txt"), path);
    await expect(checkPhase(request, tools)).rejects.toThrow("test-scope.txt must contain repository-relative test paths");
    expect(checks).toEqual([]);
  });

  it("rejects an invalid scope entry alongside a valid test path", async () => {
    const { tools, files, checks } = fixture();
    files.set(join(dir, "test-scope.txt"), "test/answer.test.ts\ntest/../outside.test.ts\n");
    await expect(checkPhase(request, tools)).rejects.toThrow("test-scope.txt must contain repository-relative test paths");
    expect(checks).toEqual([]);
  });

  it.each([
    { modes: `red:${initial}`, proof: result("green"), problem: "red commit phase: no failing assertion" },
    { modes: `red:${initial}`, proof: result("invalid", [], "collection error"), problem: "red commit phase: collection error" },
    { modes: `base:${anchor}`, proof: result("green"), problem: "final tests on base: no failing assertion" },
    { modes: `base:${anchor}`, proof: result("invalid", [], "unrelated failure"), problem: "final tests on base: unrelated failure" },
    { modes: `fix:${fixParent}`, proof: result("green"), problem: "final tests on fix-1 base: no failing assertion" },
    { modes: `fix:${fixParent}`, proof: result("invalid", [], "wrong assertion"), problem: "final tests on fix-1 base: wrong assertion" },
    { modes: `scaffold:${scaffold}`, proof: result("green"), problem: "final tests on scaffold: no failing assertion" },
    { modes: `scaffold:${scaffold}`, proof: result("invalid", [], "no collection"), problem: "final tests on scaffold: no collection" },
    { modes: `head:${head}`, proof: result("red", [first]), problem: "final tests on HEAD: tests failed" },
    { modes: `head:${head}`, proof: result("invalid", [], "environment error"), problem: "final tests on HEAD: environment error" },
  ])("fails closed for an unproven stage ($problem)", async ({ modes, proof, problem }) => {
    const { tools, files, statuses, outputs } = fixture();
    files.set(join(dir, "scaffold.sha"), scaffold);
    files.set(join(dir, "red-commits"), `phase ${initial}\nfix-1 ${fix}\n`);
    statuses.set(modes, proof);
    await checkPhase(request, tools);
    expect(outputs).toMatchObject([{ output: { status: "fail", problems: [problem] } }]);
  });

  it.each([false, true])("requires a red scaffold when the base cannot load the module (scaffold=%s)", async (withScaffold) => {
    const { tools, files, statuses, outputs } = fixture();
    if (withScaffold) {
      files.set(join(dir, "scaffold.sha"), scaffold);
      statuses.set(`scaffold:${scaffold}`, result("green"));
    }
    statuses.set(`base:${anchor}`, result("missing-module"));
    await checkPhase(request, tools);
    const output = outputs[0]?.output as { status?: string; problems?: readonly string[] } | undefined;
    expect(output?.status).toBe("fail");
    expect(output?.problems).toContain("final tests on base: no failing assertion");
  });
});

describe("phase CI collateral declarations", () => {
  const visual = "gates/test/integration/visual.test.ts";

  it("cannot exempt a phase that declares a changed runnable CI-only test", async () => {
    const { tools, files, checks, outputs } = fixture();
    files.delete(join(dir, "red-commits"));
    files.set(join(dir, "tdd-exempt.md"), "documentation only");
    files.set(join(dir, "test-scope.txt"), "ci-only " + visual + "\n");
    await expect(checkPhase(request, tools)).rejects.toThrow("ci-only scope requires recorded local proof");
    expect(checks).toEqual([]);
    expect(outputs).toEqual([]);
  });

  it("reports the deferred CI project and path alongside the focused head", async () => {
    const { tools, files, checks, outputs } = fixture();
    files.set(join(dir, "test-scope.txt"), "ci-only " + visual + "\n");
    await checkPhase(request, {
      ...tools,
      git: (args) => {
        const output = tools.git(args);
        return args.includes("--diff-filter=AMT") && args.includes(anchor) ? output + visual + "\0" : output;
      },
    });
    expect(checks.at(-1)?.check).toMatchObject({ mode: "head", selection: { ciOnly: [visual], extra: [] } });
    expect(checks.filter(({ check }) => check.mode !== "head").map(({ check }) => check.selection)).not.toContainEqual(
      expect.objectContaining({ ciOnly: [visual] }),
    );
    expect(outputs).toMatchObject([{ filename: verdict, output: {
      status: "pass", head, deferred_ci: [{ project: "gates-integration", file: visual }],
    } }]);
  });

  it.each(["ci-only", "ci-only /tmp/outside.test.ts", "ci-only test/../other.test.ts"])("rejects a malformed CI-only declaration (%s)", async (line) => {
    const { tools, files, checks } = fixture();
    files.set(join(dir, "test-scope.txt"), line + "\n");
    await expect(checkPhase(request, tools)).rejects.toThrow("test-scope.txt must contain repository-relative test paths");
    expect(checks).toEqual([]);
  });
});

describe("phase implementation story declarations", () => {
  const implementation = "storybook/stories/Workflow_Studio-2.0/plan_v2.1.stories.ts";
  const removed = "storybook/stories/retired.stories.ts";
  const support = implementation + "-support.stories.ts";
  const removedSupport = "storybook/stories/removed-support.stories.ts";
  const scopeFile = join(dir, "test-scope.txt");
  const scopeError = "implementation-story requires an exact .stories.ts path under storybook/stories/";

  it("cannot exempt a phase that declares an implementation story", async () => {
    const { tools, files, checks, outputs } = fixture();
    files.delete(join(dir, "red-commits"));
    files.set(join(dir, "tdd-exempt.md"), "documentation only");
    files.set(scopeFile, "implementation-story " + implementation);
    await expect(checkPhase(request, tools)).rejects.toThrow("implementation-story scope requires recorded local proof");
    expect(checks).toEqual([]);
    expect(outputs).toEqual([]);
  });

  it("keeps only ordinary changed and deleted stories in the overlay and runs the focused head", async () => {
    const { tools, files, checks, outputs } = fixture();
    files.set(scopeFile, "  implementation-story \t" + implementation + "\nimplementation-story " + removed + "\n" + file);
    const git: PhaseTools["git"] = (args) => {
      const output = tools.git(args);
      if (args[5] !== anchor || args[6] !== head) return output;
      if (args.includes("--diff-filter=AMT")) return output + implementation + "\0" + support + "\0";
      if (args.includes("--diff-filter=D")) return removed + "\0" + removedSupport + "\0";
      return output;
    };
    await checkPhase(request, { ...tools, git });
    expect(checks.filter(({ check }) => check.mode !== "red").map(({ check }) => check.selection)).toEqual([
      { changed: [file, support], deleted: [removedSupport], extra: [file], changedLines: { ...changedLines, [support]: changedLines[file] } },
      { changed: [file, support], deleted: [removedSupport], extra: [file], changedLines: { ...changedLines, [support]: changedLines[file] } },
    ]);
    expect(outputs).toMatchObject([{ output: { status: "pass", problems: [] } }]);
  });

  it("checks exact declared paths before recording a red, preserving an unrelated story change", async () => {
    const { tools, files, checks, outputs } = fixture();
    files.set(scopeFile, "implementation-story " + implementation);
    const git: PhaseTools["git"] = (args) =>
      args.includes("--diff-filter=ACDMRTUXB") && args.length === 8 ? file + "\0" + support + "\0" : tools.git(args);
    await checkPhase({ ...request, mode: "red", label: "phase" }, { ...tools, git });
    expect(checks.map(({ check }) => check.mode)).toEqual(["red"]);
    expect(checks[0]?.check.selection.extra).toEqual([]);
    expect(outputs).toMatchObject([{ output: { tests_only: true, red: true, recorded: true } }]);
    expect(files.get(join(dir, "red-commits"))).toBe("phase " + head + "\n");
  });

  it("rejects a red that edits a declared story before running the test worker", async () => {
    const { tools, files, checks, outputs } = fixture();
    files.set(scopeFile, "implementation-story " + implementation);
    const git: PhaseTools["git"] = (args) =>
      args.includes("--diff-filter=ACDMRTUXB") && args.length === 8 ? file + "\0" + implementation + "\0" : tools.git(args);
    await checkPhase({ ...request, mode: "red", label: "phase" }, { ...tools, git });
    expect(checks).toEqual([]);
    expect(outputs).toMatchObject([{ output: {
      sha: head, tests_only: false, red: false, recorded: false,
      problem: "red commit changes a declared implementation story: " + implementation,
    } }]);
    expect(files.get(join(dir, "red-commits"))).toBe("phase " + initial + "\n");
  });

  it("rejects a declared story in recorded red history", async () => {
    const { tools, files, checks, outputs } = fixture();
    files.set(scopeFile, "implementation-story " + implementation);
    const git: PhaseTools["git"] = (args) =>
      args.includes("--diff-filter=ACDMRTUXB") && args.length === 8 ? implementation + "\0" : tools.git(args);
    await checkPhase(request, { ...tools, git });
    expect(checks.map(({ check }) => check.mode)).toEqual(["base", "head"]);
    expect(outputs).toMatchObject([{ output: {
      status: "fail", red_commits: [],
      problems: ["red commit phase changes a declared implementation story: " + implementation],
    } }]);
  });

  it.each([
    "", "/storybook/stories/plan.stories.ts", "packages/storybook/stories/plan.stories.ts",
    "storybook/stories/../plan.stories.ts", "storybook/stories/./plan.stories.ts", "storybook/stories//plan.stories.ts",
    "storybook/stories/*.stories.ts", ":(glob)storybook/stories/plan.stories.ts", "storybook/stories/plan.test.ts",
    "storybook/stories/sub\\plan.stories.ts", "storybook/stories/.stories.ts", "storybook/stories/a.stories.tsx",
    "storybook/stories/my plan.stories.ts",
  ])("rejects malformed implementation story scope (%s)", async (path) => {
    const { tools, files, checks } = fixture();
    files.set(scopeFile, "implementation-story " + path);
    await expect(checkPhase(request, tools)).rejects.toThrow(scopeError);
    expect(checks).toEqual([]);
  });

  it.each([implementation, "ci-only " + implementation])("rejects competing declarations for a story (%s)", async (other) => {
    const { tools, files, checks } = fixture();
    files.set(scopeFile, other + "\nimplementation-story " + implementation);
    await expect(checkPhase(request, tools)).rejects.toThrow("conflicting test scope for implementation story: " + implementation);
    expect(checks).toEqual([]);
  });

  it("does not interpret the directive inside an ordinary test path", async () => {
    const { tools, files, calls, checks } = fixture();
    const path = "test/implementation-story support.test.ts";
    files.set(scopeFile, path);
    await checkPhase(request, tools);
    expect(checks.at(-1)?.check.selection.extra).toEqual([path]);
    expect(calls.filter((args) => args.includes("--diff-filter=ACDMRTUXB") && args.length === 8)).toEqual([]);
  });
});

describe("Story file syntax boundaries", () => {
  it("does not interpret ci-only as a directive inside a local scope path", async () => {
    const { tools, files, checks, outputs } = fixture();
    const localPath = "test/ci-only support.test.ts";
    files.set(join(dir, "test-scope.txt"), localPath + "\n");
    await checkPhase(request, tools);
    expect(checks.at(-1)?.check.selection.extra).toEqual([localPath]);
    expect(outputs[0]?.output).not.toHaveProperty("deferred_ci");
  });

  it("rewrites prior red records with trailing whitespace-only lines", async () => {
    const { tools, files, outputs } = fixture();
    const history = join(dir, "red-commits");
    files.set(history, "phase " + initial + "\n \t\n\t");
    await checkPhase({ ...request, mode: "red", label: "fix-1" }, tools);
    expect(files.get(history)).toBe("phase " + initial + "\nfix-1 " + head + "\n");
    expect(outputs).toMatchObject([{ output: { recorded: true } }]);
  });
});

describe("causal red checkpoints", () => {
  const data = "gates/test/fixtures/registry/gates.json";
  const oldBlob = "8".repeat(40);
  const newBlob = "9".repeat(40);
  const scopePath = join(dir, "test-scope.txt");
  const committedScope = `shared-test-input phase ${data}\n${file}\n`;

  function causalFixture(current: string, committed: string, mode = "100644", after = newBlob) {
    const base = fixture();
    base.files.set(scopePath, current);
    const git = base.tools.git;
    const tools: PhaseTools = {
      ...base.tools,
      git: (args) => {
        if (args[0] === "show" && args[1]?.endsWith("/test-scope.txt") === true) return committed;
        if (args[0] === "rev-parse" && args[1] === `${head}^`) return anchor;
        if (args[0] === "ls-tree") {
          const side = args.includes(head);
          return `${side ? mode : "100644"} blob ${side ? after : oldBlob}\t${data}\0`;
        }
        if (args.includes("--diff-filter=AMT")) return data + "\0";
        return git(args);
      },
    };
    return { ...base, tools };
  }

  it("binds the committed red declaration and consumers to the exact old and new blobs", async () => {
    const { tools, checks, outputs } = causalFixture(`shared-test-input phase ${data}\ntest/later.test.ts\n`, committedScope);
    await checkPhase({ ...request, mode: "red", label: "phase" }, tools);
    expect({
      check: checks[0]?.check, output: outputs[0]?.output,
    }).toMatchObject({
      check: { revision: head, selection: { changed: [data], extra: [file], causal: true },
        causal: { comparator: anchor, fixtures: [{ path: data, oldBlob, newBlob }] } },
      output: { tests_only: true, recorded: true },
    });
  });

  it("refuses a mixed causal and helper red before running or changing its ledger", async () => {
    const { tools, files, checks } = causalFixture(committedScope, committedScope);
    const ledger = `phase ${initial}\n`;
    const descriptor = helperDeclarationText();
    const descriptorPath = join(root, helperDeclaration);
    const ledgerPath = join(root, helperLedger);
    files.set(descriptorPath, descriptor);
    files.set(ledgerPath, ledger);
    const git: PhaseTools["git"] = (args, input) => {
      if (args[0] === "show" && args[1] === `${head}:${helperDeclaration}`) return descriptor;
      if (args[0] === "show" && args[1] === `${head}:${helperLedger}`) return ledger;
      return tools.git(args, input);
    };
    const writes: string[] = [];
    const write: PhaseTools["write"] = (path, content) => { writes.push(path); tools.write(path, content); };
    const red = { ...request, mode: "red", label: "phase" } as const;
    const result = await checkPhase(red, { ...tools, git, write }).then(() => null, (error: unknown) => error);
    expect({ result, checks, writes, ledger: files.get(ledgerPath) }).toEqual({
      result: new Error("a replay lane cannot combine causal inputs and historical test helpers"), checks: [], writes: [], ledger,
    });
  });

  it.each([
    { label: "an unchanged blob", mode: "100644", after: oldBlob },
    { label: "a symlink blob", mode: "120000", after: newBlob },
    { label: "an executable blob", mode: "100755", after: newBlob },
  ])("refuses $label before starting either arm", async ({ mode, after }) => {
    const { tools, checks } = causalFixture(committedScope, committedScope, mode, after);
    await expect(checkPhase({ ...request, mode: "red", label: "phase" }, tools)).rejects.toThrow(/shared test input.*modified regular blob/i);
    expect(checks).toEqual([]);
  });

  it.each([
    { label: "an unknown fix label", declaration: `shared-test-input fix-99 ${data}
`, problem: /unknown red label/i },
    { label: "a duplicate data path", declaration: committedScope + `shared-test-input phase ${data}
`, problem: /duplicate shared test input/i },
    { label: "an extra path argument", declaration: `shared-test-input phase ${data} unexpected
`, problem: /exact audited fixture path/i },
  ])("refuses $label before starting either arm", async ({ declaration, problem }) => {
    const { tools, checks } = causalFixture(declaration, declaration);
    await expect(checkPhase({ ...request, mode: "red", label: "phase" }, tools)).rejects.toThrow(problem);
    expect(checks).toEqual([]);
  });

  it("refuses an uncommitted causal declaration before starting either arm", async () => {
    const { tools, checks } = causalFixture(committedScope, `${file}\n`);
    await expect(checkPhase({ ...request, mode: "red", label: "phase" }, tools)).rejects.toThrow(/committed causal scope/i);
    expect(checks).toEqual([]);
  });

  it("binds a new causal label and an earlier listed label within a multi-entry committed ledger", async () => {
    const ledger = join(dir, "red-commits");
    const declaration = `shared-test-input\tphase  ${data}\nshared-test-input  fix-2\t${data}\n${file}\n`;
    const { tools, files, checks, outputs } = causalFixture(declaration, declaration);
    files.set(ledger, `phase ${initial}\nfix-1 ${fix}\n`);
    const git: PhaseTools["git"] = (args) => args[0] === "rev-parse" && args[1] === `${head}^`
      ? ` ${anchor}\n`
      : tools.git(args);
    await checkPhase({ ...request, mode: "red", label: "fix-2" }, { ...tools, git });
    expect(checks).toHaveLength(1);
    expect(checks[0]?.check.causal).toEqual({ comparator: anchor, fixtures: [{ path: data, oldBlob, newBlob }] });
    expect(outputs[0]?.output).toMatchObject({ label: "fix-2", sha: head, tests_only: true, red: true, recorded: true, exit_code: 1 });
    expect(files.get(ledger)).toBe(`phase ${initial}\nfix-1 ${fix}\nfix-2 ${head}\n`);
  });

  it("refuses a declared causal red that also edits product code without running either arm", async () => {
    const { tools, files, dirty, checks, outputs } = causalFixture(committedScope, committedScope);
    dirty.add(head);
    await checkPhase({ ...request, mode: "red", label: "phase" }, tools);
    expect(checks).toEqual([]);
    expect(outputs).toEqual([{ output: {
      phase: "1", label: "phase", sha: head, tests_only: false, red: false, recorded: false,
      exit_code: 2, problem: "causal red commit changes non-test files",
    } }]);
    expect(files.get(join(dir, "red-commits"))).toBe(`phase ${initial}\n`);
  });

  it.each([
    { line: "shared-test-input", diagnostic: "shared-test-input requires a red label and one exact audited fixture path" },
    { line: `shared-test-input fix-2suffix ${data}`, diagnostic: "shared-test-input requires a red label and one exact audited fixture path" },
    { line: `shared-test-input prefix-fix-2 ${data}`, diagnostic: "shared-test-input requires a red label and one exact audited fixture path" },
    { line: "shared-test-input phase gates/test/fixtures/registry/another.json", diagnostic: "unaudited shared test input: gates/test/fixtures/registry/another.json" },
  ])("rejects the malformed or unaudited declaration $line", async ({ line, diagnostic }) => {
    const { tools, checks } = causalFixture(line, line);
    await expect(checkPhase({ ...request, mode: "red", label: "phase" }, tools)).rejects.toThrow(diagnostic);
    expect(checks).toEqual([]);
  });

  it("requires committed scope when the historical scope cannot be read", async () => {
    const { tools, files, checks } = fixture();
    files.set(scopePath, committedScope);
    await expect(checkPhase({ ...request, mode: "red", label: "phase" }, tools)).rejects.toThrow("red requires committed causal scope");
    expect(checks).toEqual([]);
  });

  it("keeps an ordinary scope path containing the directive text even when an older ordinary scope exists", async () => {
    const { tools, files, checks, outputs } = fixture();
    const embedded = "test/shared-test-input local.test.ts";
    files.set(scopePath, embedded);
    const git: PhaseTools["git"] = (args) => args[0] === "show" ? "test/older.test.ts\n" : tools.git(args);
    await checkPhase({ ...request, mode: "red", label: "phase" }, { ...tools, git });
    expect(checks[0]?.check.selection.extra).toEqual([embedded]);
    expect(outputs[0]?.output).toMatchObject({ tests_only: true, red: true, recorded: true });
  });
});

it("attributes changed lines to the exact Git test file when a lookalike is also changed", async () => {
  const repository = mkdtempSync(join(tmpdir(), "story-literal-hunks-"));
  const literal = "test/ranges[ab].test.ts";
  const lookalike = "test/rangesa.test.ts";
  const git = (args: readonly string[], input?: string) =>
    execFileSync("git", ["-c", "user.name=Replay fixture", "-c", "user.email=replay-fixture@example.com",
      "-c", "commit.gpgsign=false", ...args], { cwd: repository, encoding: "utf8", input });
  const source = (edited?: number) => Array.from({ length: 10 }, (_, index) => {
    const line = index + 1;
    const value = line === edited ? "new" : "old";
    return `const row${String(line)} = "${value}";\n`;
  }).join("");
  try {
    git(["init", "--quiet"]);
    mkdirSync(join(repository, "test"));
    for (const path of [literal, lookalike]) writeFileSync(join(repository, path), source());
    git(["add", "--", "test"]);
    git(["commit", "--quiet", "-s", "-m", "record baseline test sources"]);
    writeFileSync(join(repository, literal), source(3));
    writeFileSync(join(repository, lookalike), source(8));
    git(["add", "--", "test"]);
    git(["commit", "--quiet", "-s", "-m", "change separate source lines"]);

    const { tools, checks } = fixture();
    await checkPhase({ ...request, mode: "red", label: "phase" }, { ...tools, root: repository, git });
    expect(checks).toHaveLength(1);
    expect(checks[0]?.check.selection.changed).toEqual([literal, lookalike]);
    expect(checks[0]?.check.selection.changedLines).toEqual({
      [literal]: [{ start: 3, end: 3 }],
      [lookalike]: [{ start: 8, end: 8 }],
    });
  } finally {
    rmSync(repository, { force: true, recursive: true });
  }
});

const helperDeclaration = `${feature}/reviews/phase-1/replay-test-helpers.json`;
const helperLedger = `${feature}/reviews/phase-1/red-commits`;
const declaredHelper = {
  label: "phase", path: file, helpers: ["settledOffset"],
  producerBlob: "1".repeat(40), finalBlob: "2".repeat(40), effectiveBlob: "3".repeat(40),
};
const helperDeclarationText = (entry = declaredHelper) => JSON.stringify({ version: 1, entries: [entry] }) + "\n";

it.each([
  { name: "uncommitted helper descriptor", committed: undefined },
  { name: "changed working-tree helper descriptor", committed: helperDeclarationText({ ...declaredHelper, effectiveBlob: "4".repeat(40) }) },
])("does not grant historical replay from a $name", async ({ committed }) => {
  const { tools, files, outputs, checks } = fixture();
  files.set(join(root, helperDeclaration), helperDeclarationText());
  const ledger = `phase ${initial}\n`;
  files.set(join(root, helperLedger), ledger);
  const committedFiles = new Map<string, string>([[helperLedger, ledger]]);
  if (committed !== undefined) committedFiles.set(helperDeclaration, committed);
  const lookup = (args: readonly string[], input?: string) => {
    const spec = args.find((entry) => entry.includes(":") && entry.includes("/reviews/phase-1/"));
    const path = spec?.slice(spec.indexOf(":") + 1);
    if (path === undefined) return tools.git(args, input);
    const value = committedFiles.get(path);
    if (value === undefined) throw new Error("path does not exist in the committed tree");
    return value;
  };
  await checkPhase(request, { ...tools, git: lookup });
  expect(outputs.at(-1)?.output).toMatchObject({ status: "fail", head,
    problems: expect.arrayContaining([expect.stringContaining("replay-test-helpers.json")]) as unknown,
  });
  expect(checks.filter(({ check }) => check.mode === "base" || check.mode === "fix")).toEqual([]);
});

it("declines a committed lane that declares both a causal input and a historical helper", async () => {
  const { tools, files, checks } = fixture();
  const scope = `${feature}/reviews/phase-1/test-scope.txt`;
  const committed = new Map([
    [helperDeclaration, helperDeclarationText()],
    [helperLedger, `phase ${initial}\n`],
    [scope, `shared-test-input phase gates/test/fixtures/registry/gates.json\n${file}\n`],
  ]);
  for (const [path, content] of committed) files.set(join(root, path), content);
  const git: PhaseTools["git"] = (args, input) => {
    const spec = args[0] === "show" ? args[1] : undefined;
    const content = spec === undefined ? undefined : committed.get(spec.slice(spec.indexOf(":") + 1));
    return content ?? tools.git(args, input);
  };
  await expect(checkPhase(request, { ...tools, git })).rejects.toThrow("a replay lane cannot combine causal inputs and historical test helpers");
  expect(checks).toEqual([]);
});

type DecodedPhaseReplay = NonNullable<ReturnType<NonNullable<PhaseTools["openFixReplay"]>>>;
type FixRoleFixture = "eligible" | "protected scaffold" | "fix parent outside scaffold"
  | "different sign-off" | "malformed author prefix" | "malformed author suffix" | "different upstream"
  | "empty red ledger" | "missing producer red" | "changed verified producer" | "changed verified parent"
  | "declared producer differs from the ledger" | "declared parent differs from Git's parent";

function declaredFixFixture(change: FixRoleFixture) {
  const test = pinnedFixture();
  const actualAuthor = "Replay Fixture <fixture@example.test>";
  const otherSigner = "Other Fixture <other@example.test>";
  const changedProducer = "ab".repeat(20);
  const path = "src/progress.ts";
  const entry: DecodedPhaseReplay["fixes"][number] = {
    label: "fix-1", producer: change === "declared producer differs from the ledger" ? changedProducer : fix,
    original: fixParent, rawTree: mergedTree, resolvedTree: "6".repeat(40),
    stages: [1, 2, 3].map((stage) => ({ mode: "100644", blob: "7".repeat(40), stage, path })),
    replacements: [{ mode: "100644", blob: "8".repeat(40), sha256: "9".repeat(64), path,
      file: `${feature}/reviews/phase-1/replay-resolution-files/0.txt` }],
  };
  test.files.set(join(dir, "red-commits"), change === "empty red ledger" ? "" : `phase ${initial}\nfix-1 ${fix}\n`);
  if (change === "protected scaffold") test.files.set(join(dir, "scaffold.sha"), fixParent + "\n");
  if (change === "fix parent outside scaffold") {
    test.files.set(join(dir, "scaffold.sha"), scaffold + "\n");
    test.stale.add(`${scaffold}:${fixParent}`);
  }
  if (change === "missing producer red") test.statuses.set(`red:${fix}`, result("green"));
  if (change === "changed verified producer") test.statuses.set(`red:${changedProducer}`, result("red", [second]));

  const events: string[] = [];
  const git: PhaseTools["git"] = (args, input) => {
    const command = args.join(" ");
    if (command === `rev-list --parents -1 ${entry.producer}`) {
      const observedParent = change === "declared parent differs from Git's parent" ? anchor : fixParent;
      return `${entry.producer} ${observedParent}\n`;
    }
    if (command === `show -s --format=%an <%ae>%x00%(trailers:key=Signed-off-by,valueonly,unfold) ${entry.producer}`) {
      let author = actualAuthor;
      if (change === "malformed author prefix") author = `<> ${actualAuthor}`;
      if (change === "malformed author suffix") author = `${actualAuthor} extra`;
      const signer = change === "different sign-off" ? otherSigner : author;
      return `${author}\0${signer}\n`;
    }
    if (change === "changed verified producer" && command === `rev-parse --verify ${fix}^{commit}` && events.includes("red")) {
      return `${changedProducer}\n`;
    }
    if (command === `rev-parse ${changedProducer}^`) return `${fixParent}\n`;
    if (change === "changed verified parent" && command === `rev-parse ${fix}^`) return `${anchor}\n`;
    return test.tools.git(args, input);
  };
  const declaredUpstream = change === "different upstream" ? "a".repeat(40) : upstream;
  const context: DecodedPhaseReplay["context"] = {
    identity: "ordinary reviewed phase fixture",
    git,
    workerGit: () => { throw new Error("phase fixture does not start a worker"); },
    workerEnvironment: { CI: "true" },
  };
  const provenance = { executable: "fixture-git", origin: "fixture-origin", sha256: "b".repeat(64), version: "fixture-version" };
  const replay: DecodedPhaseReplay = {
    git, context, provenance, upstream: declaredUpstream, fixes: [entry],
    project: (declared) => {
      events.push("project");
      return { ...declared, snapshot: virtualFix, upstream: declaredUpstream, status: "admitted",
        conflict: { exit: 1, sha256: "c".repeat(64) } };
    },
    assertLive: () => { events.push("verify live"); },
    dispose: () => { events.push("dispose"); },
  };
  const tools: PhaseTools = {
    ...test.tools,
    openFixReplay: () => replay,
    runCheck: (check, command) => {
      events.push(check.mode);
      return test.tools.runCheck(check, command);
    },
  };
  return { ...test, tools, events, entry, context, provenance };
}

describe("phase checks with decoded ordinary fix resolutions", () => {
  it("uses the verified producer and dispatches only declared material to the projected fix", async () => {
    const { tools, checks, outputs, events, entry, context, provenance } = declaredFixFixture("eligible");

    await checkPhase(request, tools);

    expect(events).toEqual(["red", "red", "project", "base", "fix", "head", "verify live", "dispose"]);
    expect(checks.map(({ check }) => [check.mode, check.revision, check.resolvedFixPaths])).toEqual([
      ["red", initial, undefined], ["red", fix, undefined], ["base", anchor, undefined],
      ["fix", virtualFix, entry.replacements], ["head", head, undefined],
    ]);
    expect(checks.map(({ check }) => check.replay)).toEqual([context, context, context, context, context]);
    expect(checks.find(({ check }) => check.mode === "fix")?.check).toMatchObject({ overlay: head, expected: [second] });
    expect(outputs).toMatchObject([{ filename: verdict, output: {
      status: "pass", problems: [], replay_upstream: upstream, replayProvenance: provenance,
      replayResolutions: [{ ...entry, status: "admitted", snapshot: virtualFix }],
      focused: { fixes: [{ label: "fix-1", base: fixParent }], head: { evidence: { status: "green" } } },
    } }]);
  });

  async function checkMixedFixOrder(projectedFirst: boolean) {
    const { tools, files, known, stale, statuses, checks, events, outputs, entry, context } = declaredFixFixture("eligible");
    const ordinary = "ab".repeat(20);
    const ordinaryParent = "cd".repeat(20);
    const projectedLabel = projectedFirst ? "fix-1" : "fix-2";
    const fixesInLedgerOrder: readonly [string, string] = projectedFirst ? [fix, ordinary] : [ordinary, fix];
    const ordinaryAssertion: Assertion = {
      ...first, test: "keeps the ordinary fix", source: { text: "expect(value).toBe(ordinary);", occurrence: 1, line: 3 },
    };
    known.add(ordinary);
    known.add(ordinaryParent);
    stale.add(`${ordinary}:${upstream}`);
    files.set(join(dir, "red-commits"), `phase ${initial}\nfix-1 ${fixesInLedgerOrder[0]}\nfix-2 ${fixesInLedgerOrder[1]}\n`);
    statuses.set(`red:${ordinary}`, result("red", [ordinaryAssertion]));
    statuses.set(`fix:${ordinaryParent}`, result("red", [ordinaryAssertion]));

    await checkPhase(request, {
      ...tools,
      openFixReplay: (cwd, phaseDir, current) => {
        const replay = tools.openFixReplay?.(cwd, phaseDir, current);
        if (replay === undefined) throw new Error("expected the declared replay fixture");
        return {
          ...replay,
          fixes: [{ ...entry, label: projectedLabel }],
          git: (args, input) => args.join(" ") === `rev-parse ${ordinary}^`
            ? `${ordinaryParent}\n`
            : replay.git(args, input),
        };
      },
    });

    expect(events).toEqual(["red", "red", "red", "project", "base", "fix", "fix", "head", "verify live", "dispose"]);
    expect(checks.filter(({ check }) => check.mode === "red").map(({ check }) => check.revision))
      .toEqual([initial, ...fixesInLedgerOrder]);
    const projectedCheck = [virtualFix, head, entry.replacements, [second], context];
    const ordinaryCheck = [ordinaryParent, head, undefined, [ordinaryAssertion], context];
    expect(checks.filter(({ check }) => check.mode === "fix").map(({ check }) =>
      [check.revision, check.overlay, check.resolvedFixPaths, check.expected, check.replay]))
      .toEqual(projectedFirst ? [projectedCheck, ordinaryCheck] : [ordinaryCheck, projectedCheck]);
    return { outputs, ordinaryParent };
  }

  it("dispatches a declared projection and an ordinary fix to their respective parents", async () => {
    const { outputs, ordinaryParent } = await checkMixedFixOrder(true);
    expect(outputs).toMatchObject([{ filename: verdict, output: {
      status: "pass", problems: [],
      replayResolutions: [{ label: "fix-1", snapshot: virtualFix }],
      focused: { fixes: [{ label: "fix-1", base: fixParent }, { label: "fix-2", base: ordinaryParent }] },
    } }]);
  });

  it("dispatches an ordinary fix before a later declared projection", async () => {
    const { outputs, ordinaryParent } = await checkMixedFixOrder(false);
    expect(outputs).toMatchObject([{ filename: verdict, output: {
      status: "pass", problems: [],
      replayResolutions: [{ label: "fix-2", snapshot: virtualFix }],
      focused: { fixes: [{ label: "fix-1", base: ordinaryParent }, { label: "fix-2", base: fixParent }] },
    } }]);
  });

  it.each([
    { change: "protected scaffold", reason: "declared replay resolution does not target an eligible exact fix parent" },
    { change: "fix parent outside scaffold", reason: "declared replay resolution does not target an eligible exact fix parent" },
    { change: "declared producer differs from the ledger", reason: "declared replay resolution does not target an eligible exact fix parent" },
    { change: "declared parent differs from Git's parent", reason: "declared replay resolution does not target an eligible exact fix parent" },
    { change: "different sign-off", reason: "declared replay resolution producer is missing its exact author sign-off" },
    { change: "malformed author prefix", reason: "declared replay resolution producer is missing its exact author sign-off" },
    { change: "malformed author suffix", reason: "declared replay resolution producer is missing its exact author sign-off" },
    { change: "different upstream", reason: "replay resolutions require a committed main pin and red ledger" },
    { change: "empty red ledger", reason: "replay resolutions require a committed main pin and red ledger" },
  ] as const)("refuses $change before running any lane and disposes admission", async ({ change, reason }) => {
    const { tools, checks, outputs, events } = declaredFixFixture(change);

    await expect(checkPhase(request, tools)).rejects.toThrow(reason);

    expect(checks).toEqual([]);
    expect(outputs).toEqual([]);
    expect(events).toEqual(["dispose"]);
  });

  it("refuses projection when the exact fix producer did not reproduce a red", async () => {
    const { tools, checks, outputs, events } = declaredFixFixture("missing producer red");

    await expect(checkPhase(request, tools)).rejects.toThrow("declared replay resolution does not match an exact verified fix parent");

    expect(checks.map(({ check }) => [check.mode, check.revision])).toEqual([["red", initial], ["red", fix]]);
    expect(outputs).toEqual([]);
    expect(events).toEqual(["red", "red", "dispose"]);
  });

  it.each(["changed verified producer", "changed verified parent"] as const)("refuses projection after %s", async (change) => {
    const { tools, checks, outputs, events } = declaredFixFixture(change);

    await expect(checkPhase(request, tools)).rejects.toThrow("declared replay resolution does not match an exact verified fix parent");

    expect(checks.map(({ check }) => check.mode)).toEqual(["red", "red"]);
    expect(outputs).toEqual([]);
    expect(events).toEqual(["red", "red", "dispose"]);
  });
});

it("binds two declared projections to their own fix proofs in ledger order", async () => {
  const { tools, files, known, stale, statuses, checks, events, outputs, entry, context } = declaredFixFixture("eligible");
  const otherProducer = "ab".repeat(20);
  const otherParent = "cd".repeat(20);
  const otherSnapshot = "ef".repeat(20);
  const otherPath = "src/settings.ts";
  const otherEntry: DecodedPhaseReplay["fixes"][number] = {
    label: "fix-2", producer: otherProducer, original: otherParent,
    rawTree: "12".repeat(20), resolvedTree: "23".repeat(20),
    stages: [1, 2, 3].map((stage) => ({ mode: "100644", blob: "34".repeat(20), stage, path: otherPath })),
    replacements: [{ mode: "100644", blob: "45".repeat(20), sha256: "56".repeat(32), path: otherPath,
      file: `${feature}/reviews/phase-1/replay-resolution-files/1.txt` }],
  };
  const otherAssertion: Assertion = {
    ...first, test: "retains the edited settings", source: { text: "expect(value).toBe(settings);", occurrence: 1, line: 9 },
  };
  const firstEvidence = { ...result("red", [second]), input: "first projected evidence" };
  const otherEvidence = { ...result("red", [otherAssertion]), input: "second projected evidence" };
  const projectedLabels: string[] = [];
  known.add(otherProducer);
  known.add(otherParent);
  stale.add(`${otherProducer}:${upstream}`);
  files.set(join(dir, "red-commits"), `phase ${initial}\nfix-1 ${fix}\nfix-2 ${otherProducer}\n`);
  statuses.set(`red:${otherProducer}`, result("red", [otherAssertion]));
  statuses.set(`fix:${virtualFix}`, firstEvidence);
  statuses.set(`fix:${otherSnapshot}`, otherEvidence);

  await checkPhase(request, {
    ...tools,
    openFixReplay: (cwd, phaseDir, current) => {
      const replay = tools.openFixReplay?.(cwd, phaseDir, current);
      if (replay === undefined) throw new Error("expected the declared replay fixture");
      const git: PhaseTools["git"] = (args, input) => {
        if (args.join(" ") === `rev-list --parents -1 ${otherProducer}`) return `${otherProducer} ${otherParent}\n`;
        if (args.join(" ") === `show -s --format=%an <%ae>%x00%(trailers:key=Signed-off-by,valueonly,unfold) ${otherProducer}`) {
          return replay.git([...args.slice(0, -1), fix], input);
        }
        if (args.join(" ") === `rev-parse ${otherProducer}^`) return `${otherParent}\n`;
        return replay.git(args, input);
      };
      return {
        ...replay,
        git,
        fixes: [otherEntry, entry],
        project: (declared) => {
          projectedLabels.push(declared.label);
          const projection = replay.project(declared);
          return declared.label === otherEntry.label
            ? { ...projection, snapshot: otherSnapshot, conflict: { exit: 1, sha256: "78".repeat(32) } }
            : projection;
        },
      };
    },
  });

  expect(projectedLabels).toEqual(["fix-2", "fix-1"]);
  expect(events).toEqual(["red", "red", "red", "project", "project", "base", "fix", "fix", "head", "verify live", "dispose"]);
  expect(checks.filter(({ check }) => check.mode === "red").map(({ check }) => check.revision))
    .toEqual([initial, fix, otherProducer]);
  expect(checks.filter(({ check }) => check.mode === "fix").map(({ check }) =>
    [check.revision, check.overlay, check.log, check.resolvedFixPaths, check.expected, check.replay]))
    .toEqual([
      [virtualFix, head, join(dir, "check-final-tests-on-fix-1-base.log"), entry.replacements, [second], context],
      [otherSnapshot, head, join(dir, "check-final-tests-on-fix-2-base.log"), otherEntry.replacements, [otherAssertion], context],
    ]);
  expect(outputs).toMatchObject([{ filename: verdict, output: {
    status: "pass", problems: [],
    replayResolutions: [
      { ...otherEntry, status: "admitted", snapshot: otherSnapshot, conflict: { exit: 1, sha256: "78".repeat(32) } },
      { ...entry, status: "admitted", snapshot: virtualFix, conflict: { exit: 1, sha256: "c".repeat(64) } },
    ],
    focused: { fixes: [
      { label: "fix-1", base: fixParent, ...firstEvidence },
      { label: "fix-2", base: otherParent, ...otherEvidence },
    ] },
  } }]);
});

describe("independent replay of shared-data checkpoints", () => {
  const data = "gates/test/fixtures/registry/gates.json";
  const oldBlob = "8".repeat(40);
  const newBlob = "9".repeat(40);
  const replacement = "7".repeat(40);
  const change = { path: data, oldBlob, newBlob };
  const consumer = { project: first.project, file };
  const later = { project: "gates", file: "test/later.test.ts" };
  const scopedRequest = { ...request, patterns: [...patterns, ":(glob)**/test/**"] };
  const failed = { name: first.test, startLine: 1, state: "failed" as const };
  const passed = { ...failed, state: "passed" as const };
  const candidate = { arm: "candidate", tree: "1".repeat(64), cases: [{ ...consumer, cases: [failed] }] };
  const control = { arm: "control", tree: "2".repeat(64), cases: [{ ...consumer, cases: [passed] }] };
  const proof = {
    comparator: scaffold, fixtures: [change], snapshots: [candidate, control],
    generatedInputs: "3".repeat(64), heldInputs: "4".repeat(64),
  };
  const observed = { ...result("red", [first]), input: "5".repeat(64), causal: proof };

  function history(options: { integrated?: boolean; label?: "phase" | "fix-1"; headBlob?: string; committed?: string; mixed?: boolean } = {}) {
    const base = options.integrated === true ? pinnedFixture() : fixture();
    const isFix = options.label === "fix-1";
    const producer = isFix ? fix : initial;
    const parent = isFix ? fixParent : scaffold;
    const declaration = `shared-test-input ${options.label ?? "phase"} ${data}\n`;
    const committed = options.committed ?? declaration + file + "\n";
    base.files.set(join(dir, "test-scope.txt"), declaration + later.file + "\n");
    base.files.set(join(dir, "scaffold.sha"), scaffold);
    base.files.set(join(dir, "red-phase.log"), "stale local transcript\n");
    const fresh = { ...observed, causal: { ...proof, comparator: parent } };
    base.statuses.set(`red:${producer}`, fresh);
    base.statuses.set(`head:${head}`, { ...result("green"), selected: [later, consumer] });
    if (isFix) {
      base.files.set(join(dir, "red-commits"), `phase ${initial}\nfix-1 ${fix}\n`);
      base.statuses.set(`red:${initial}`, result("red", [second]));
      base.statuses.set(`base:${anchor}`, result("red", [second]));
      base.statuses.set(`scaffold:${scaffold}`, result("red", [second]));
      base.statuses.set(`fix:${fixParent}`, fresh);
    } else {
      base.statuses.set(`base:${options.integrated === true ? virtualBase : anchor}`, fresh);
      base.statuses.set(`scaffold:${options.integrated === true ? virtualScaffold : scaffold}`, fresh);
    }
    if (options.integrated === true) {
      base.stale.add(`${upstream}:${anchor}`);
      base.stale.add(`${upstream}:${scaffold}`);
    }
    const git: PhaseTools["git"] = (args, input) => {
      if (args[0] === "show" && args[1]?.endsWith("/test-scope.txt") === true) {
        if (args[1].startsWith(`${producer}:`)) return committed;
        if (args[1].startsWith(`${head}:`)) return declaration + later.file + "\n";
        throw new Error("no historical scope");
      }
      if (args[0] === "rev-parse" && args[1] === `${initial}^`) return scaffold;
      if (args[0] === "ls-tree") {
        const blob = args.includes(head) ? options.headBlob ?? newBlob : args.includes(producer) ? newBlob : oldBlob;
        return [`100644 blob ${blob}\t${data}`, `100644 blob ${anchor}\t${file}`, `100644 blob ${fix}\t${later.file}`, ""].join("\0");
      }
      if (args[0] === "merge-tree") return mergedTree;
      if (args[0] === "hash-object") return input?.includes(`parent ${scaffold}`) === true ? virtualScaffold : virtualBase;
      if (args.includes("--diff-filter=AMT")) {
        if (options.mixed === true && (args.includes(producer) || args.includes(head))) return `${data}\0${file}\0`;
        if (args.includes(producer)) return data + "\0";
        if (args.includes(head)) return isFix ? `${data}\0${file}\0` : data + "\0";
      }
      return base.tools.git(args, input);
    };
    return { ...base, run: () => checkPhase(scopedRequest, { ...base.tools, git }) };
  }

  it.each([false, true])("retains the original consumer and parent while extending head scope, with integrated main=%s", async (integrated) => {
    const direct = fixture();
    await checkPhase(request, direct.tools);
    expect(direct.outputs).toMatchObject([{ output: { status: "pass", final_tests_on_base_exit: 1, head_exit: 0 } }]);
    expect(direct.checks.map(({ check }) => check.causal)).toEqual([undefined, undefined, undefined]);
    expect(direct.checks.map(({ check }) => check.selection.causal)).toEqual([undefined, undefined, undefined]);

    const phase = history({ integrated });
    await phase.run();
    const checks = phase.checks.map(({ check }) => check);
    const causal = { comparator: scaffold, fixtures: [change] };
    expect(checks).toMatchObject([
      { mode: "red", revision: initial, causal, selection: { causal: true, changed: [data], extra: [file] } },
      { mode: "base", revision: integrated ? virtualBase : anchor, overlay: head, causal, expected: [first] },
      { mode: "scaffold", revision: integrated ? virtualScaffold : scaffold, overlay: head, causal, expected: [first] },
      { mode: "head", revision: head, selection: { causal: true }, expected: [first] },
    ]);
    expect(checks.at(-1)?.selection.extra).toEqual(expect.arrayContaining([file, later.file]));
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: {
      status: "pass", problems: [], final_tests_on_base_exit: 1, final_tests_on_scaffold_exit: 1, head_exit: 0,
      red_commits: [{ sha: initial, label: "phase", causal: proof, selected: [consumer] }],
    } }]);
  });

  it("uses the actual fix parent for the comparison and preserves the earlier direct red record", async () => {
    const phase = history({ label: "fix-1" });
    await phase.run();
    const causal = { comparator: fixParent, fixtures: [change] };
    const checks = phase.checks.map(({ check }) => check);
    expect(checks[0]?.causal).toBeUndefined();
    expect(checks[1]).toMatchObject({ mode: "red", revision: fix, causal, selection: { changed: [data], extra: [file], causal: true } });
    expect(checks.find(({ mode }) => mode === "fix")).toMatchObject({ revision: fixParent, overlay: head, expected: [first], causal });
    expect(checks.at(-1)?.expected).toEqual(expect.arrayContaining([first, second]));
    expect(phase.outputs).toMatchObject([{ output: { status: "pass", problems: [], head_exit: 0 } }]);
  });

  it.each([
    { label: "missing causal result", value: result("red", [first]) },
    { label: "cached observation", value: { ...observed, resumed: true } },
    { label: "different comparator", value: { ...observed, causal: { ...proof, comparator: anchor } } },
    { label: "wrong old blob", value: { ...observed, causal: { ...proof, fixtures: [{ ...change, oldBlob: replacement }] } } },
    { label: "wrong new blob", value: { ...observed, causal: { ...proof, fixtures: [{ ...change, newBlob: replacement }] } } },
    { label: "omitted fixture", value: { ...observed, causal: { ...proof, fixtures: [] } } },
    { label: "unselected consumer", value: { ...observed, selected: [later] } },
    { label: "assertion from a different case", value: { ...observed, evidence: { ...observed.evidence, assertions: [second] } } },
    { label: "candidate case that passed", value: { ...observed, causal: { ...proof, snapshots: [{ ...candidate, cases: control.cases }, control] } } },
    { label: "absent control", value: { ...observed, causal: { ...proof, snapshots: [candidate] } } },
    { label: "still failing control", value: { ...observed, causal: { ...proof, snapshots: [candidate, { ...control, cases: candidate.cases }] } } },
    { label: "wrong case", value: { ...observed, causal: { ...proof, snapshots: [
      candidate, { ...control, cases: [{ ...consumer, cases: [{ ...passed, name: second.test }] }] },
    ] } } },
    { label: "different project", value: { ...observed, causal: { ...proof, snapshots: [
      candidate, { ...control, cases: [{ ...consumer, project: "other", cases: [passed] }] },
    ] } } },
    { label: "different case location", value: { ...observed, causal: { ...proof, snapshots: [
      candidate, { ...control, cases: [{ ...consumer, cases: [{ ...passed, startLine: 3 }] }] },
    ] } } },
    { label: "missing companion case", value: { ...observed, causal: { ...proof, snapshots: [
      { ...candidate, cases: [{ ...consumer, cases: [failed, { ...passed, name: "also selected", startLine: 9 }] }] }, control,
    ] } } },
  ])("rejects a fresh red verdict with $label despite a green head", async ({ value }) => {
    const phase = history();
    phase.statuses.set(`red:${initial}`, value);
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: { status: "fail" } }]);
    expect(phase.outputs[0]?.output).toHaveProperty("problems", expect.arrayContaining([expect.stringMatching(/red|causal|fixture|shared/i)]));
  });

  it.each([
    { label: "changed final fixture", options: { headBlob: replacement } },
    { label: "committed scope with a different consumer", options: { committed: `shared-test-input phase ${data}\n${later.file}\n` } },
  ])("rejects $label even when the assertion text remains the same", async ({ options }) => {
    const phase = history(options);
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: { status: "fail" } }]);
    expect(phase.outputs[0]?.output).toHaveProperty("problems", expect.arrayContaining([expect.stringMatching(/causal|fixture|shared|consumer|selection/i)]));
  });

  it("does not accept a green head that selected only the later scope", async () => {
    const phase = history();
    phase.statuses.set(`head:${head}`, { ...result("green"), selected: [later] });
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: { status: "fail" } }]);
    expect(phase.outputs[0]?.output).toHaveProperty("problems", expect.arrayContaining([expect.stringMatching(/head|consumer|selection|inventory/i)]));
  });

  function mixedHistory(line: number) {
    const phase = history({ mixed: true });
    const direct = { ...first, source: { text: "expect(value).toBe(answer);", occurrence: 1, line } };
    const repeated = {
      ...observed, evidence: { ...observed.evidence, assertions: [direct] },
      causal: { ...proof, snapshots: [candidate, { ...control, cases: candidate.cases }] },
    };
    phase.statuses.set(`red:${initial}`, repeated);
    phase.statuses.set(`base:${anchor}`, repeated);
    phase.statuses.set(`scaffold:${scaffold}`, repeated);
    return phase;
  }

  it.each([3, 4, 7])("retains a direct assertion at historical hunk boundary %i even when the control fails there", async (line) => {
    const phase = mixedHistory(line);
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: { status: "pass", problems: [],
      red_commits: [{ evidence: { assertions: [{ source: { line } }] } }], final_tests_on_base_exit: 1, final_tests_on_scaffold_exit: 1,
    } }]);
  });

  it.each([2, 5, 8])("requires a passing control for an assertion at line %i outside all historical hunks", async (line) => {
    const phase = mixedHistory(line);
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: { status: "fail", problems: [
      "red commit phase: unverified causal assertion", "shared fixture declaration differs for phase",
    ] } }]);
  });

  const both = `shared-test-input phase ${data}\n${file}\n${later.file}\n`;

  it("reconciles all historical consumers even when the control reports them in the reverse order", async () => {
    const phase = history({ committed: both });
    const companion = { ...later, cases: [{ ...passed, name: "checks the same fixture" }] };
    phase.statuses.set(`red:${initial}`, {
      ...observed, selected: [later, consumer], causal: { ...proof, snapshots: [
        { ...candidate, cases: [...candidate.cases, companion] }, { ...control, cases: [companion, ...control.cases] },
      ] },
    });
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: { status: "pass", problems: [] } }]);
    expect(phase.checks[0]?.check.selection.extra).toEqual([file, later.file]);
  });

  it("refuses a matched pair of observations that silently drops one historical consumer", async () => {
    const phase = history({ committed: both });
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: { status: "fail", problems: [
      "red commit phase: missing historical consumer", "shared fixture declaration differs for phase",
    ] } }]);
  });

  it("rejects a replacement fixture declaration in the current scope independently of the original proof", async () => {
    const phase = history();
    phase.files.set(join(dir, "test-scope.txt"), `shared-test-input phase gates/test/fixtures/registry/ci.yml\n${later.file}\n`);
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: {
      status: "fail", problems: ["shared fixture declaration differs for phase"], head_exit: 0,
      red_commits: [{ causal: proof, selected: [consumer] }],
    } }]);
  });

  it("rejects an overlay assertion substitution in the same case despite a passing control", async () => {
    const phase = history();
    const forged = { ...first, source: { text: "expect(value).toBe(other);", occurrence: 1, line: 4 } };
    phase.statuses.set(`base:${anchor}`, { ...observed, evidence: { ...observed.evidence, assertions: [forged] } });
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: {
      status: "fail", problems: ["causal base: causal overlay assertion identities differ"], final_tests_on_base_exit: 1,
    } }]);
  });

  it("does not grant direct credit when a data-only failure persists in the scaffold control", async () => {
    const phase = history();
    phase.statuses.set(`scaffold:${scaffold}`, {
      ...observed, causal: { ...proof, snapshots: [candidate, { ...control, cases: candidate.cases }] },
    });
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: {
      status: "fail", problems: ["causal scaffold: unverified causal assertion"], final_tests_on_scaffold_exit: 1,
    } }]);
  });

  it("reports an unexpected green overlay as a missing failure without demanding a red comparison", async () => {
    const phase = history();
    phase.statuses.set(`base:${anchor}`, result("green"));
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: {
      status: "fail", problems: ["final tests on base: no failing assertion"], final_tests_on_base_exit: 0,
    } }]);
  });

  it("requires the historical consumer on head in its original project even if the file still runs", async () => {
    const phase = history();
    phase.statuses.set(`head:${head}`, { ...result("green"), selected: [later, { ...consumer, project: "other" }] });
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: {
      status: "fail", problems: ["HEAD omitted a historical causal consumer"], head_exit: 0,
    } }]);
  });

  it("rejects a red comparison with no observed assertion despite complete candidate and control snapshots", async () => {
    const phase = history();
    phase.statuses.set(`red:${initial}`, { ...observed, evidence: { status: "red", assertions: [] } });
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: { status: "fail", problems: [
      "red commit phase: missing or stale causal fixture comparison", "shared fixture declaration differs for phase",
    ] } }]);
  });

  it.each([
    { label: "a mislabeled candidate", snapshots: [{ ...candidate, arm: "control" }, control] },
    { label: "a mislabeled control", snapshots: [candidate, { ...control, arm: "candidate" }] },
    { label: "a third observation", snapshots: [candidate, control, candidate] },
    { label: "a missing candidate file", snapshots: [{ ...candidate, cases: [] }, control] },
    { label: "a missing control file", snapshots: [candidate, { ...control, cases: [] }] },
  ])("diagnoses $label before comparing test cases", async ({ snapshots }) => {
    const phase = history();
    phase.statuses.set(`red:${initial}`, { ...observed, causal: { ...proof, snapshots } });
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: { status: "fail", problems: [
      "red commit phase: incomplete causal snapshot inventory", "shared fixture declaration differs for phase",
    ] } }]);
  });

  const otherCase = { ...passed, name: "checks the result twice", startLine: 10 };
  it.each([
    { label: "a duplicate candidate name", redCases: [failed, failed], controlCases: [passed, otherCase] },
    { label: "a duplicate control name", redCases: [failed, otherCase], controlCases: [passed, passed] },
    { label: "a renamed companion case", redCases: [failed, otherCase], controlCases: [passed, { ...otherCase, name: "unrelated" }] },
    { label: "an extra control case", redCases: [failed], controlCases: [passed, otherCase] },
    { label: "a missing location in both arms", redCases: [{ ...failed, startLine: undefined }], controlCases: [{ ...passed, startLine: undefined }] },
  ])("refuses an ambiguous comparison with $label", async ({ redCases, controlCases }) => {
    const phase = history();
    phase.statuses.set(`red:${initial}`, { ...observed, causal: { ...proof, snapshots: [
      { ...candidate, cases: [{ ...consumer, cases: redCases }] }, { ...control, cases: [{ ...consumer, cases: controlCases }] },
    ] } });
    await phase.run();
    expect(phase.outputs).toMatchObject([{ filename: verdict, output: { status: "fail", problems: [
      "red commit phase: causal control case inventory differs", "shared fixture declaration differs for phase",
    ] } }]);
  });
});
