import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, existsSync, linkSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import * as story from "../bin/story-evidence.ts";
import type { CheckTools } from "../bin/story-evidence.ts";
import type { Failure, StoryObservation, TestCaseResult, TestFile } from "../lib/test-evidence.ts";

const fixturePath = "gates/test/fixtures/registry/gates.json";
const consumer = { project: "fixture", file: "test/registry.test.ts" };
const testName = "matches the selected registry";
const assertion = "expect(actual).toBe(expected);";
const original = '{"expected":"old"}\n';
const updated = '{"expected":"a newer value"}\n';
const success = { exitCode: 0, stdout: "", stderr: "" };
const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function write(path: string, contents: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}

type Fault = "generated drift" | "held drift" | "discovery drift" | "absent observation" | "untracked helper";

function replayFixture(fault?: Fault) {
  const root = mkdtempSync(join(tmpdir(), "ocelle-causal-replay-"));
  roots.push(root);
  const repository = join(root, "repository");
  const attempt = join(root, "attempt");
  const checkout = join(attempt, "checkout");
  const log = join(root, "receipt.log");
  const installed = join(root, "deps", "node_modules");
  const dependency = "pinned-input.txt";
  mkdirSync(repository);
  mkdirSync(attempt);
  write(join(installed, dependency), "a stable dependency\n");
  const git: CheckTools["git"] = (args, cwd = repository) => execFileSync("git", [
    "-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgSign=false", ...args,
  ], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  git(["init", "-q"]);
  write(join(repository, consumer.file), `it(${JSON.stringify(testName)}, () => {\n  ${assertion}\n});\n`);
  write(join(repository, fixturePath), original);
  git(["add", "-A"]);
  git(["commit", "-qm", "original fixture"]);
  const comparator = git(["rev-parse", "HEAD"]).trim();
  const oldBlob = git(["rev-parse", `HEAD:${fixturePath}`]).trim();
  write(join(repository, fixturePath), updated);
  git(["add", fixturePath]);
  git(["commit", "-qm", "updated fixture"]);
  const revision = git(["rev-parse", "HEAD"]).trim();
  const newBlob = git(["rev-parse", `HEAD:${fixturePath}`]).trim();
  const declared = { path: fixturePath, oldBlob, newBlob };
  const fixtureBytes = (cwd: string): string => readFileSync(join(cwd, fixturePath), "utf8");
  const describeArm = (cwd: string): string => fixtureBytes(cwd) === original ? "control" : "candidate";
  const events: string[] = [];
  const observations: {
    readonly arm: string;
    readonly checkoutInode: number;
    readonly fixtureInode: number;
    readonly dependencyInode: number;
    readonly bytes: string;
    readonly index: string;
    readonly expectedInventory: readonly TestFile[] | undefined;
  }[] = [];
  const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8")) as unknown;
  const writeJson = (path: string, value: object): void => { writeFileSync(path, JSON.stringify(value)); };
  let ticks = 0;
  const tools: CheckTools = {
    ...story.storyFiles,
    root: repository,
    pid: process.pid,
    now: () => { ticks += 50; return ticks; },
    key: () => { events.push("ordinary cache"); return { key: "unused", reusable: true }; },
    git: (args, cwd) => {
      if (args[0] === "worktree" && args[1] === "remove") events.push("remove checkout");
      return git(args, cwd);
    },
    workingBlob: story.verifiedWorkingBlob,
    generatedInputs: (cwd, tracked, held) => story.generatedInputManifest(cwd, tracked, installed, held),
    swapFixture: (cwd, change) => { events.push("replace approved bytes"); story.swapCausalFixture(cwd, change); },
    tempDir: () => attempt,
    readJson,
    writeJson,
    writeLog: (path, contents) => { writeFileSync(path, contents); },
    rename: renameSync,
    setup: (_command, cwd) => {
      const arm = describeArm(cwd);
      events.push(`setup ${arm}`);
      write(join(cwd, "profile.txt"), fault === "generated drift" && arm === "candidate" ? "different\n" : "stable\n");
      symlinkSync(installed, join(cwd, "node_modules"));
      return Promise.resolve(success);
    },
    worker: (cwd, input, output) => {
      const { capture, expectedInventory } = readJson(input) as { readonly capture: string; readonly expectedInventory?: readonly TestFile[] };
      const arm = describeArm(cwd);
      events.push(`${capture} ${arm}`);
      if (capture === "discovery") {
        const selected = arm === "candidate" && fault === "discovery drift" ? [{ ...consumer, project: "other project" }] : [consumer];
        writeJson(output, { selected, evidence: { status: "green", assertions: [] } });
        return Promise.resolve(success);
      }
      observations.push({ arm, checkoutInode: statSync(cwd).ino, fixtureInode: statSync(join(cwd, fixturePath)).ino,
        dependencyInode: statSync(join(cwd, "node_modules", dependency)).ino, bytes: fixtureBytes(cwd),
        index: git(["rev-parse", `:${fixturePath}`], cwd).trim(), expectedInventory });
      if (arm === "candidate" && fault === "absent observation") return Promise.resolve(success);
      const errors: Failure[] = arm === "control" ? [] : [{
        name: "AssertionError", message: "expected the old fixture value", line: 2,
        ...(fault === "untracked helper" ? { helperFile: "test/untracked-helper.ts", helperLine: 1 } : {}),
      }];
      const state: TestCaseResult["state"] = errors.length === 0 ? "passed" : "failed";
      const report: StoryObservation = {
        selected: [consumer], sources: { [consumer.file]: ["a different worker-supplied assertion"] },
        run: { errors: [], files: [{ ...consumer, state, durationMs: 1, errors: [], tests: [{ name: testName, state, errors, startLine: 1 }] }] },
      };
      writeJson(output, report);
      if (arm === "candidate" && fault === "held drift") utimesSync(join(cwd, "profile.txt"), 1_700_000_000, 1_700_000_000);
      return Promise.resolve(success);
    },
  };
  const check: Parameters<typeof story.runCheck>[0] = {
    mode: "red", revision, expected: [], missingModules: [], log,
    selection: { changed: [fixturePath], deleted: [], extra: [consumer.file], changedLines: {}, causal: true },
    causal: { comparator, fixtures: [declared] },
  };
  return { run: () => story.runCheck(check, "isolated fixture setup", tools), git, events, observations, checkout, attempt, log, comparator, declared };
}

const discovery = ["setup control", "discovery control", "remove checkout", "setup candidate", "discovery candidate"];

describe("causal replay over real tracked and generated inputs", () => {
  it("pairs completed observations on one held checkout and binds the assertion to Git", async () => {
    const fixture = replayFixture();
    const result = await fixture.run();
    expect(result.evidence).toEqual({ status: "red", assertions: [{
      ...consumer, test: testName, source: { text: assertion, line: 2, occurrence: 1 }, diagnostic: "expected the old fixture value",
    }] });
    expect(result).toMatchObject({ resumed: false, selected: [consumer], causal: {
      comparator: fixture.comparator, fixtures: [fixture.declared], snapshots: [
        { arm: "candidate", cases: [{ ...consumer, cases: [{ name: testName, startLine: 1, state: "failed" }] }] },
        { arm: "control", cases: [{ ...consumer, cases: [{ name: testName, startLine: 1, state: "passed" }] }] },
      ],
    } });
    expect(result.causal?.snapshots[0]?.tree).not.toBe(result.causal?.snapshots[1]?.tree);
    expect(fixture.events).toEqual([...discovery, "observation candidate", "replace approved bytes", "observation control", "remove checkout"]);
    expect(fixture.observations.map(({ arm, bytes, index, expectedInventory }) => ({ arm, bytes, index, expectedInventory }))).toEqual([
      { arm: "candidate", bytes: updated, index: fixture.declared.newBlob, expectedInventory: [consumer] },
      { arm: "control", bytes: original, index: fixture.declared.newBlob, expectedInventory: [consumer] },
    ]);
    expect(new Set(fixture.observations.map(({ checkoutInode, fixtureInode, dependencyInode }) => JSON.stringify([checkoutInode, fixtureInode, dependencyInode]))).size).toBe(1);
    expect(readFileSync(fixture.log, "utf8")).toContain("observation (control)");
    expect({ checkout: existsSync(fixture.checkout), attempt: existsSync(fixture.attempt), status: fixture.git(["status", "--porcelain"]) })
      .toEqual({ checkout: false, attempt: false, status: "" });
  });

  it.each([
    { fault: "generated drift", problem: "causal generated setup inputs differ at profile.txt", observations: [] },
    { fault: "discovery drift", problem: "causal discovery candidate and control inventories differ", observations: [] },
    { fault: "held drift", problem: "causal held inputs differ at profile.txt", observations: ["observation candidate"] },
    { fault: "absent observation", problem: "causal replay candidate observation did not complete", observations: ["observation candidate"] },
    { fault: "untracked helper", problem: "causal assertion source test/untracked-helper.ts must be a tracked regular source file", observations: ["observation candidate"] },
  ] as const)("stops on $fault at the observed stage and cleans up", async ({ fault, problem, observations }) => {
    const fixture = replayFixture(fault);
    const result = await fixture.run();
    expect(result.evidence).toEqual({ status: "invalid", assertions: [], problem });
    expect(result.causal).toBeUndefined();
    expect(fixture.events).toEqual([...discovery, ...observations, "remove checkout"]);
    expect(fixture.observations).toHaveLength(observations.length);
    expect(readFileSync(fixture.log, "utf8")).toContain(problem);
    expect({ checkout: existsSync(fixture.checkout), attempt: existsSync(fixture.attempt), status: fixture.git(["status", "--porcelain"]) })
      .toEqual({ checkout: false, attempt: false, status: "" });
  });
});

describe("in-place causal fixture restoration", () => {
  function checkout() {
    const parent = mkdtempSync(join(tmpdir(), "ocelle-causal-swap-"));
    roots.push(parent);
    const cwd = join(parent, "checkout");
    write(join(cwd, fixturePath), updated);
    execFileSync("git", ["init", "-q"], { cwd });
    const blob = (input: string) => execFileSync("git", ["hash-object", "-w", "--stdin"], { input, cwd, encoding: "utf8" }).trim();
    return { cwd, blob, newBlob: blob(updated) };
  }

  it("releases the fixture descriptor after replacement and after refusing a hard link", () => {
    const { cwd, blob, newBlob } = checkout();
    const target = join(cwd, fixturePath);
    const change = { path: fixturePath, oldBlob: blob(original), newBlob };
    const { dev, ino } = statSync(target);
    const openFixture = () => readdirSync("/dev/fd").some((name) => {
      // The directory descriptor used to list /dev/fd may already be closed.
      const info = statSync(join("/dev/fd", name), { throwIfNoEntry: false });
      return info?.dev === dev && info.ino === ino;
    });
    const witness = openSync(target, "r");
    try {
      expect(openFixture()).toBe(true);
    } finally {
      closeSync(witness);
    }
    expect(openFixture()).toBe(false);
    story.swapCausalFixture(cwd, change);
    expect(openFixture()).toBe(false);
    linkSync(target, join(cwd, "other.json"));
    expect(() => { story.swapCausalFixture(cwd, change); }).toThrow("cannot substitute an aliased fixture");
    expect(openFixture()).toBe(false);
  });

  it("writes the complete control blob when it exceeds the usual process output buffer", () => {
    const { cwd, blob, newBlob } = checkout();
    const contents = JSON.stringify({ fixture: "x".repeat(1024 * 1024) });
    const target = join(cwd, fixturePath);
    const inode = statSync(target).ino;
    story.swapCausalFixture(cwd, { path: fixturePath, oldBlob: blob(contents), newBlob });
    expect(statSync(target).ino).toBe(inode);
    expect(readFileSync(target, "utf8")).toBe(contents);
  });

  it("leaves all bytes intact when a fixture has an aliased parent, an escaping path or an extra hard link", () => {
    const { cwd, blob, newBlob } = checkout();
    const oldBlob = blob(original);
    const target = join(cwd, fixturePath);
    const outside = "../external.json";
    write(join(cwd, outside), updated);
    symlinkSync(dirname(target), join(cwd, "alias"));
    const swap = (path: string) => { story.swapCausalFixture(cwd, { path, oldBlob, newBlob }); };
    expect(() => { swap(outside); }).toThrow(`causal replay cannot substitute an aliased fixture: ${outside}`);
    expect(readFileSync(join(cwd, outside), "utf8")).toBe(updated);
    expect(() => { swap("alias/gates.json"); }).toThrow("causal replay cannot substitute an aliased fixture: alias/gates.json");
    expect(readFileSync(target, "utf8")).toBe(updated);
    const linked = join(cwd, "linked.json");
    linkSync(target, linked);
    expect(() => { swap(fixturePath); }).toThrow(`causal replay cannot substitute an aliased fixture: ${fixturePath}`);
    expect(readFileSync(linked, "utf8")).toBe(updated);
  });
});

describe("setup clock fingerprint boundaries", () => {
  const modules = "node_modules/.modules.yaml";
  const workspace = "node_modules/.pnpm-workspace-state-v1.json";
  const nested = '    "recordedAtNs": ';
  const timestamp = '  "lastValidatedTimestamp": ';
  const pruned = '  "prunedAt": ';
  it("keeps each normalized clock field and its key in the setup digest", () => {
    const root = mkdtempSync(join(tmpdir(), "ocelle-setup-digest-"));
    roots.push(root);
    write(join(root, modules), `${pruned}"today"\n`);
    write(join(root, workspace), `${timestamp}1234,\n${nested}5678\n`);
    const inputs = story.generatedInputManifest(root, new Set(), join(root, "absent"), false);
    const digest = (text: string) => createHash("sha256").update(text).digest("hex");
    expect(inputs.get(modules)?.fingerprint).toContain(digest(`${pruned}"<clock>"\n`));
    expect(inputs.get(workspace)?.fingerprint).toContain(digest(`${timestamp}0,\n${nested}0\n`));
  });

  it.each([
    { file: modules, text: `${pruned}"100"`, ignored: true },
    { file: modules, text: `  ${pruned}"100"`, ignored: false },
    { file: modules, text: `${pruned}"100" # annotation`, ignored: false },
    { file: workspace, text: `${timestamp}100`, ignored: true },
    { file: workspace, text: `  ${timestamp}100`, ignored: false },
    { file: workspace, text: `${timestamp}100.5`, ignored: false },
    { file: workspace, text: `${nested}100,`, ignored: true },
    { file: workspace, text: `  ${nested}100,`, ignored: false },
    { file: workspace, text: `${nested}100.5`, ignored: false },
    { file: "node_modules/other.json", text: `${timestamp}100`, ignored: false },
  ])("restricts clock normalization in $file for '$text'", ({ file, text, ignored }) => {
    const root = mkdtempSync(join(tmpdir(), "ocelle-setup-clock-"));
    roots.push(root);
    const snapshot = (value: string) => {
      write(join(root, file), value);
      return story.generatedInputManifest(root, new Set(), join(root, "absent"), false);
    };
    expect(story.changedInput(snapshot(text), snapshot(text.replace("100", "200")))).toBe(ignored ? undefined : file);
  });
});

describe("generated setup input types", () => {
  it("refuses a named pipe before reading any bytes from it", () => {
    const root = mkdtempSync(join(tmpdir(), "ocelle-setup-pipe-"));
    roots.push(root);
    execFileSync("mkfifo", [join(root, "fifo")]);
    expect(() => story.generatedInputManifest(root, new Set(["fifo"]), join(root, "absent"), false))
      .toThrow("causal generated setup input is not a regular file, directory, or link: fifo");
  });

  it("records the link to an absent installed workspace without traversing it", () => {
    const root = mkdtempSync(join(tmpdir(), "ocelle-setup-absent-"));
    roots.push(root);
    const checkout = join(root, "checkout");
    const modules = join(root, "node_modules");
    mkdirSync(checkout);
    mkdirSync(modules);
    symlinkSync(join(root, "packages", "absent"), join(checkout, "workspace"));
    const inputs = story.generatedInputManifest(checkout, new Set(), modules, false);
    expect([...inputs.keys()]).toEqual([".", "workspace"]);
  });

  it("fingerprints shared dependency bytes independently of a similarly named tracked path", () => {
    const root = mkdtempSync(join(tmpdir(), "ocelle-setup-shared-"));
    roots.push(root);
    const checkout = join(root, "checkout");
    const modules = join(root, "node_modules");
    const name = "<installed dependencies>/data";
    mkdirSync(checkout);
    write(join(modules, "data"), "original");
    symlinkSync(modules, join(checkout, "node_modules"));
    const snapshot = () => story.generatedInputManifest(checkout, new Set([name]), modules, false);
    const before = snapshot();
    write(join(modules, "data"), "modified");
    expect(story.changedInput(before, snapshot())).toBe(name);
    expect(before.get("<installed dependencies>")?.fingerprint).toContain('"directory"');
    expect(before.get(name)?.fingerprint).toContain('"file"');
  });
});
