// Focused red/green evidence for the repository's installed and source Spec Kit story extension.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { accessSync, closeSync, constants, existsSync, fstatSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { delimiter, dirname, isAbsolute, join, relative, resolve } from "node:path";
import type { Vitest } from "vitest/node";
import { runTool } from "../lib/spawn.ts";
import type { ToolRun } from "../lib/spawn.ts";
import { browserIdentity, checkKey as phaseCacheKey, testHelperIdentities } from "../lib/story-cache.ts";
import { collateralTestIdentity, exactStoryCases, plannedStoryResults, selectStoryTests } from "../lib/story-selection.ts";
import type { StoryMode } from "../lib/story-selection.ts";
import type { TestHelperDeclaration, TestHelperOverlay, TestHelperOverlayIdentity } from "../lib/story-test-overlay.ts";
import { assertionKey, classifyStoryEvidence, decodeCachedEvidence, decodeWorkerResult, storyEvidenceKey } from "../lib/test-evidence.ts";
import type { Assertion, AssertionSource, StoryEvidence } from "../lib/test-evidence.ts";
import { testFile, testRun, withVitest } from "../lib/vitest-run.ts";

interface Selection {
  readonly changed: readonly string[];
  readonly deleted: readonly string[];
  readonly extra: readonly string[];
  readonly ciOnly?: readonly string[];
  readonly changedLines: Readonly<Record<string, readonly { start: number; end: number }[]>>;
}

interface Check {
  readonly mode: StoryMode;
  readonly revision: string;
  readonly overlay?: string | undefined;
  readonly testHelperOverlays?: readonly TestHelperOverlay[];
  readonly testHelperDescriptor?: string;
  readonly testHelperParserVersion?: string;
  readonly exactProducerRevision?: boolean;
  readonly resolvedFixPaths?: readonly FixReplacement[];
  readonly replay?: {
    readonly identity: string;
    readonly git: PhaseTools["git"];
    readonly workerGit: (args: readonly string[], cwd: string) => string;
    readonly workerEnvironment: NodeJS.ProcessEnv;
  };
  readonly expected: readonly Assertion[];
  readonly missingModules: readonly string[];
  readonly selection: Selection;
  readonly log: string;
}

interface WorkerInput extends Selection {
  readonly mode: Check["mode"];
  readonly expected: readonly Assertion[];
  readonly missingModules: readonly string[];
}

interface CheckResult {
  readonly evidence: StoryEvidence;
  readonly input: string;
  readonly seconds: number;
  readonly resumed: boolean;
  readonly testHelperOverlays?: readonly TestHelperOverlayIdentity[];
  readonly selected: readonly { project: string; file: string }[];
}

type WorkerContext = Pick<Vitest, "globTestSpecifications" | "runTestSpecifications">;
type WorkerResult = Pick<CheckResult, "evidence" | "selected">;
type WorkerRunner = (root: string, operation: (context: WorkerContext) => Promise<WorkerResult>, includeTaskLocation: boolean) => Promise<WorkerResult>;

export interface PhaseRequest {
  readonly mode: "red" | "check";
  readonly feature: string;
  readonly phase: string;
  readonly setup: string;
  readonly patterns: readonly string[];
  readonly label?: string | undefined;
}

export interface PhaseTools {
  readonly root: string;
  readonly git: (args: readonly string[], input?: string) => string;
  readonly exists: (filename: string) => boolean;
  readonly read: (filename: string) => string;
  readonly hasCommittedHelperFile?: (revision: string, filename: string) => boolean;
  readonly readHelperWorking?: (filename: string) => string | undefined;
  readonly writeCheckLog?: CheckTools["writeLog"];
  readonly openFixReplay?: typeof openFixReplay;
  readonly write: (filename: string, content: string) => void;
  readonly mkdir: (directory: string) => void;
  readonly runCheck: (check: Check, setup: string) => Promise<CheckResult>;
  readonly emit: (value: object, filename?: string) => void;
}

export interface CheckTools {
  readonly root: string;
  readonly pid: number;
  readonly now: () => number;
  readonly key: (check: Check, setup: string) => { key: string; reusable: boolean };
  readonly git: (args: readonly string[], cwd?: string) => string;
  readonly tempDir: () => string;
  readonly exists: (filename: string) => boolean;
  readonly readJson: (filename: string) => unknown;
  readonly writeJson: (filename: string, value: object) => void;
  readonly writeLog: (filename: string, log: string) => void;
  readonly mkdir: (directory: string) => void;
  readonly remove: (target: string, recursive?: boolean) => void;
  readonly rename: (temporary: string, final: string) => void;
  readonly setup: (command: string, cwd: string, env?: NodeJS.ProcessEnv) => Promise<ToolRun>;
  readonly worker: (cwd: string, input: string, output: string, env?: NodeJS.ProcessEnv) => Promise<ToolRun>;
}

export interface StoryCommandTools extends Pick<PhaseTools, "root" | "git" | "emit"> {
  readonly phase: (request: PhaseRequest) => Promise<void>;
  readonly worker: (input: string, output: string) => Promise<void>;
  readonly failure: (message: string) => void;
}

export function storyEnvironment(inherited: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return { ...inherited, CI: "true" };
}

const root = process.cwd();
const path = import.meta.filename;
const environment = storyEnvironment(process.env);

export const storyFiles = {
  exists: existsSync,
  read: (filename: string) => readFileSync(filename, "utf8"),
  write: (filename: string, text: string): void => { writeFileSync(filename, text); },
  tempDir: () => mkdtempSync(join(tmpdir(), "ocelle-story-")),
  mkdir: (directory: string): void => { mkdirSync(directory, { recursive: true }); },
  remove: (target: string, recursive = false): void => { rmSync(target, { force: true, recursive }); },
};

function git(args: readonly string[], cwd = root, input?: string): string {
  // Stryker disable next-line all: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
  return execFileSync("git", args, { cwd, encoding: "utf8", input, stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"] });
}

/** The repository's redaction script (op 023, FR-007): the one copy of the sandbox-path rule's redaction. */
// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/story-redaction.test.ts "exits 2 with a story-evidence: cause on stderr, and writes no log, red-commits or tdd-check.json, for red and check"
const redactionScript = "tooling/speckit/bin/redact-sandbox-paths.sh";

/**
 * Passes a log or record through the redaction script, run from the repository root (stdin to stdout), so the focused
 * path writes and prints only the op's placeholders, as the shell path does (operator round 4, O4-01). It throws when
 * the script is missing or fails, before anything is written; the command then exits 2 with this cause.
 */
// Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/story-redaction.test.ts "red.sh 1 fix-4 writes red-fix-4.log and prints a JSON line, each with <pnpm store> and <repo> and no line that matches the rule"
function redact(text: string): string {
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/story-redaction.test.ts "red.sh 1 fix-4 writes red-fix-4.log and prints a JSON line, each with <pnpm store> and <repo> and no line that matches the rule"
  try {
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/story-redaction.test.ts "red.sh 1 fix-4 writes red-fix-4.log and prints a JSON line, each with <pnpm store> and <repo> and no line that matches the rule"
    return execFileSync(join(root, redactionScript), [], { cwd: root, input: text, encoding: "utf8", maxBuffer: 1 << 30, stdio: ["pipe", "pipe", "ignore"] });
  // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/story-redaction.test.ts "exits 2 with a story-evidence: cause on stderr, and writes no log, red-commits or tdd-check.json, for red and check"
  } catch {
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/story-redaction.test.ts "exits 2 with a story-evidence: cause on stderr, and writes no log, red-commits or tdd-check.json, for red and check"
    throw new Error(`story-evidence: ${redactionScript} is missing or failed; it redacts the logs and records this runner writes`);
  }
}

function trackedDiff(git: PhaseTools["git"], from: string, to: string, filter: string, patterns: readonly string[] = []): string[] {
  return git(["diff", "--no-renames", "--name-only", "-z", `--diff-filter=${filter}`, from, to, "--", ...patterns])
    .split("\0").filter(Boolean);
}

const revisionPattern = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;

function revision(git: PhaseTools["git"], value: string): string {
  if (!revisionPattern.test(value)) throw new Error("expected a full commit SHA");
  return git(["rev-parse", "--verify", `${value}^{commit}`]).trim();
}

function head(git: PhaseTools["git"]): string {
  return git(["rev-parse", "HEAD"]).trim();
}

function readJson(filename: string): unknown {
  // Stryker disable next-line all: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
  return JSON.parse(readFileSync(filename, "utf8")) as unknown;
}

function writeJson(filename: string, value: object): void {
  // Stryker disable next-line all: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
  writeFileSync(filename, `${JSON.stringify(value)}\n`);
}

function invalid(problem: string): StoryEvidence {
  return { status: "invalid", assertions: [], problem };
}

export async function replayStoryWorker(root: string, inputPath: string, outputPath: string, runVitest: WorkerRunner): Promise<void> {
  const input = readJson(inputPath) as WorkerInput;
  const result = await runVitest(root, async (context) => {
    const specs = await context.globTestSpecifications();
    const inventory = specs.map((spec) => ({ ...testFile(root, spec), spec }));
    const plan = selectStoryTests(inventory, input);
    if ("problem" in plan) return { evidence: invalid(plan.problem), selected: [] };
    const selectedSpecs = plan.files.map(({ test, cases }) => {
      if (cases !== undefined) test.spec.testNamePattern = exactStoryCases(cases);
      return test.spec;
    });
    const selected = selectedSpecs.map((spec) => testFile(root, spec));
    const run = await context.runTestSpecifications(selectedSpecs);
    const reported = testRun(root, run.testModules, run.unhandledErrors, true);
    const tested = plannedStoryResults(reported, plan.files);
    const { changedTests } = plan;
    const knownHelpers = [
      ...input.expected.map((assertion) => assertion.helper?.file),
      ...tested.files.flatMap((file) => file.tests.flatMap((test) => test.errors.map(({ helperFile }) => helperFile))),
    ].filter((file) => file !== undefined);
    const sources = [...new Set([...changedTests, ...knownHelpers])].flatMap((file) => {
      const path = resolve(root, file);
      return path.startsWith(`${root}/`) && storyFiles.exists(path) ? [[file, storyFiles.read(path).split(/\r?\n/)] as const] : [];
    });
    const evidence = classifyStoryEvidence({
      run: tested,
      selected,
      changedTests,
      expected: input.expected,
      allowMissingModule: input.mode === "base",
      missingModules: input.missingModules,
      changedLines: input.changedLines,
      sources: Object.fromEntries(sources),
    });
    return { evidence, selected };
  }, true);
  writeJson(outputPath, result);
}

interface PhaseScope {
  readonly extra: readonly string[];
  readonly ciOnly: readonly string[];
  readonly implementationStories: ReadonlySet<string>;
}

const implementationStoryPath = /^storybook\/stories\/(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)*[A-Za-z0-9_-][A-Za-z0-9._-]*\.stories\.ts$/;

function scope(dir: string, tools: PhaseTools): PhaseScope {
  const filename = join(dir, "test-scope.txt");
  return parseScope(tools.exists(filename) ? tools.read(filename) : undefined);
}

function parseScope(contents: string | undefined): PhaseScope {
  const implementationStories = new Set<string>();
  if (contents === undefined) return { extra: [], ciOnly: [], implementationStories };
  const paths = contents.split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== "" && !line.startsWith("#"));
  const extra = new Set<string>();
  const ciOnly = new Set<string>();
  for (const line of paths) {
    const directive = /^(ci-only|implementation-story)(?:\s|$)/.exec(line)?.[1];
    const path = directive === undefined ? line : line.slice(directive.length).trim();
    if (directive === "implementation-story") {
      if (!implementationStoryPath.test(path)) {
        throw new Error("implementation-story requires an exact .stories.ts path under storybook/stories/");
      }
      implementationStories.add(path);
      continue;
    }
    if (path === "" || isAbsolute(path) || path.startsWith("-") || path.split("/").includes("..")) {
      throw new Error("test-scope.txt must contain repository-relative test paths");
    }
    (directive === "ci-only" ? ciOnly : extra).add(path);
  }
  const conflict = [...implementationStories].find((path) => extra.has(path) || ciOnly.has(path));
  if (conflict !== undefined) throw new Error(`conflicting test scope for implementation story: ${conflict}`);
  return { extra: [...extra], ciOnly: [...ciOnly], implementationStories };
}

function selection(from: string, to: string, patterns: readonly string[], phaseScope: PhaseScope, tools: PhaseTools): Selection {
  const selected = (filter: string): string[] => trackedDiff(tools.git, from, to, filter, patterns)
    .filter((file) => !phaseScope.implementationStories.has(file));
  const changed = selected("AMT");
  const changedLines = Object.fromEntries(changed.map((file) => {
    const diff = tools.git(["diff", "--no-renames", "--no-color", "--no-ext-diff", "--unified=0", from, to, "--", `:(literal)${file}`]);
    const ranges = [...diff.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)].flatMap((match) => {
      const start = Number(match[1]);
      const count = Number(match[2] ?? 1);
      return count > 0 ? [{ start, end: start + count - 1 }] : [];
    });
    return [file, ranges];
  }));
  return { changed, changedLines, deleted: selected("D"), extra: phaseScope.extra };
}

function safeLog(value: string, tested: string, root: string): string {
  return value.replaceAll(tested, "<worktree>").replaceAll(root, "<repository>");
}

function checkKey(check: Check, setup: string): { key: string; reusable: boolean } {
  const browser = browserIdentity(environment.OCELLE_CHROMIUM_PATH, {
    bundledChromium: () => {
      // Stryker disable next-line all: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
      const require = createRequire(join(root, "package.json"));
      // Stryker disable next-line all: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
      const playwright = require("playwright") as typeof import("playwright");
      return playwright.chromium.executablePath();
    },
    file: (filename) => {
      const path = realpathSync(filename);
      const stat = statSync(path);
      return { path, regular: stat.isFile(), size: stat.size, modified: stat.mtimeMs };
    },
    // Stryker disable next-line all: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
    version: (filename) => execFileSync(filename, ["--version"], { encoding: "utf8" }),
  });
  // Stryker disable next-line all: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
  const pnpm = execFileSync("pnpm", ["--version"], { encoding: "utf8" }).trim();
  return phaseCacheKey(check, setup, {
    browser,
    environment,
    node: process.version,
    platform: process.platform,
    architecture: process.arch,
    pnpm,
    // Stryker disable next-line all: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
    tree: (revision) => (check.replay?.git ?? git)(["rev-parse", `${revision}^{tree}`]).trim(),
    // Stryker disable next-line all: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
    blob: (revision, file) => git(["rev-parse", `${revision}:${file}`]).trim(),
    // Stryker disable next-line all: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
    runnerFile: (file) => readFileSync(join(root, file), "utf8"),
  });
}

function canReuse(check: Check, evidence: StoryEvidence): boolean {
  return check.mode === "head" ? evidence.status === "green"
    : evidence.status === "red" || (check.mode === "base" && check.testHelperOverlays === undefined && evidence.status === "missing-module");
}

function matchesResolvedFixFile(filename: string, replacement: FixReplacement): boolean {
  const working = lstatSync(filename);
  if (!working.isFile() || replacement.mode !== "100644" || realpathSync(filename) !== filename) return false;

  const descriptor = openSync(filename, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const opened = fstatSync(descriptor);
    if (!opened.isFile() || opened.dev !== working.dev || opened.ino !== working.ino
      || (opened.mode & 0o111) !== 0 || opened.size > replacementLimit) return false;
    const bytes = Buffer.alloc(opened.size + 1);
    let used = 0;
    while (used < bytes.length) {
      const count = readSync(descriptor, bytes, used, bytes.length - used, used);
      if (count === 0) break;
      used += count;
    }
    const current = lstatSync(filename);
    return current.isFile() && current.dev === opened.dev && current.ino === opened.ino
      && current.size === opened.size && current.mtimeMs === opened.mtimeMs
      && (current.mode & 0o111) === 0 && realpathSync(filename) === filename
      && used === opened.size && digest(bytes.subarray(0, used)) === replacement.sha256;
  } finally {
    closeSync(descriptor);
  }
}

function verifyResolvedFix(check: Check, tested: string, boundary: "before setup" | "after setup" | "after worker"): void {
  if (check.resolvedFixPaths === undefined) return;
  if (check.replay?.workerGit(["rev-parse", "--verify", "HEAD"], tested).trim() !== check.revision) {
    throw new Error(`declared resolved fix snapshot changed ${boundary}`);
  }
  for (const replacement of check.resolvedFixPaths) {
    let matches: boolean;
    try {
      matches = matchesResolvedFixFile(join(tested, replacement.path), replacement);
    } catch {
      matches = false;
    }
    if (!matches) throw new Error(`declared resolved file ${replacement.path} changed ${boundary}`);
  }
}

export async function runCheck(check: Check, setup: string, tools: CheckTools): Promise<CheckResult> {
  const { root, git, readJson, writeJson } = tools;
  const started = tools.now();
  const helpers = check.testHelperOverlays;
  const receipt = helpers === undefined ? {} : { testHelperOverlays: testHelperIdentities(helpers) };
  const helperReplay = helpers === undefined ? undefined : {
    overlays: helpers, files: await import("../lib/story-test-overlay.ts"),
  };
  const { key, reusable: ordinaryCache } = tools.key(check, setup);
  const input = check.replay === undefined ? key : storyEvidenceKey({ coldReplay: check.replay.identity, key });
  const reusable = check.replay === undefined && ordinaryCache;
  const worktreeGit = check.replay?.git ?? git;
  const cache = join(root, "reports/story-evidence", `${input}.json`);
  try {
    const record = reusable ? readJson(cache) : null;
    const evidence = decodeCachedEvidence(record, input);
    if (evidence !== undefined && canReuse(check, evidence)) {
      // The decoder validates both fields before returning evidence.
      const { log, selected } = record as Pick<CheckResult, "selected"> & { log: string };
      if (helpers !== undefined || check.exactProducerRevision === true) {
        const header = JSON.parse(log.split("\n", 1)[0] ?? "") as
          Pick<Check, "revision" | "overlay" | "mode"> & Pick<CheckResult, "testHelperOverlays">;
        if (header.revision !== check.revision || header.overlay !== check.overlay || header.mode !== check.mode
          || JSON.stringify(header.testHelperOverlays) !== JSON.stringify(receipt.testHelperOverlays)) {
          throw new Error();
        }
        if (helpers !== undefined) {
          const expected = new Set(check.expected.map(assertionKey));
          if (evidence.assertions.length !== expected.size || evidence.assertions.some((assertion) => !expected.has(assertionKey(assertion)))) {
            throw new Error();
          }
        }
      }
      tools.writeLog(check.log, `Reused completed evidence ${input}\n${log}`);
      return { evidence, input, seconds: (tools.now() - started) / 1000, resumed: true, selected, ...receipt };
    }
  } catch {
    // A missing or interrupted cache entry has no evidentiary value.
  }

  const temporary = tools.tempDir();
  const tested = join(temporary, "checkout");
  let evidence: StoryEvidence;
  let selected: CheckResult["selected"] = [];
  let log = "";
  try {
    worktreeGit(["worktree", "add", "--quiet", "--detach", tested, check.revision]);
    if (check.overlay !== undefined) {
      const changed = helpers === undefined ? check.selection.changed : check.selection.changed.map((file) => `:(literal)${file}`);
      if (changed.length > 0) {
        const restore = check.replay?.workerGit ?? git;
        restore(["restore", `--source=${check.overlay}`, "--worktree", "--", ...changed], tested);
      }
      for (const deleted of check.selection.deleted) tools.remove(join(tested, deleted));
    }
    if (helperReplay !== undefined) helperReplay.files.materializeTestHelpers(tested, helperReplay.overlays);
    verifyResolvedFix(check, tested, "before setup");
    const workerEnvironment = check.replay?.workerEnvironment;
    const setupRun = workerEnvironment === undefined ? await tools.setup(setup, tested) : await tools.setup(setup, tested, workerEnvironment);
    if (setupRun.exitCode !== 0) {
      evidence = invalid("worktree setup failed");
      log = setupRun.stdout + setupRun.stderr;
    } else {
      verifyResolvedFix(check, tested, "after setup");
      if (helperReplay !== undefined) helperReplay.files.verifyMaterializedTestHelpers(tested, helperReplay.overlays);
      const pending = join(temporary, "selection.json");
      const report = join(temporary, "result.json");
      writeJson(pending, { ...check.selection, mode: check.mode, expected: check.expected, missingModules: check.missingModules });
      const ran = workerEnvironment === undefined
        ? await tools.worker(tested, pending, report) : await tools.worker(tested, pending, report, workerEnvironment);
      log = ran.stdout + ran.stderr;
      verifyResolvedFix(check, tested, "after worker");
      if (helperReplay !== undefined) helperReplay.files.verifyMaterializedTestHelpers(tested, helperReplay.overlays);
      if (ran.exitCode !== 0 || !tools.exists(report)) {
        evidence = invalid(`focused Vitest worker failed (exit ${String(ran.exitCode)})`);
      } else {
        const result = decodeWorkerResult(readJson(report));
        if (result === undefined) evidence = invalid("focused Vitest worker returned incomplete evidence");
        else ({ evidence, selected } = result);
      }
    }
  } catch (error) {
    evidence = invalid(`replay worktree failed: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    if (tools.exists(tested)) {
      try {
        worktreeGit(["worktree", "remove", "--force", tested]);
      } catch {
        // Git may need to prune this worktree after an interrupted install.
      }
    }
    tools.remove(temporary, true);
  }
  const seconds = (tools.now() - started) / 1000;
  evidence = JSON.parse(safeLog(JSON.stringify(evidence), tested, root)) as StoryEvidence;
  log = `${JSON.stringify({ mode: check.mode, revision: check.revision, overlay: check.overlay, input, selected, evidence, seconds, ...receipt })}\n${safeLog(log, tested, root)}`;
  tools.writeLog(check.log, log);
  if (reusable && canReuse(check, evidence)) {
    tools.mkdir(dirname(cache));
    const pending = `${cache}.${String(tools.pid)}.tmp`;
    writeJson(pending, { key: input, evidence, log, selected });
    tools.rename(pending, cache);
  }
  return { evidence, input, seconds, resumed: false, selected, ...receipt };
}

function expectedStatus(result: CheckResult): number {
  if (result.evidence.status === "green") return 0;
  if (result.evidence.status === "red") return 1;
  if (result.evidence.status === "missing-module") return 3;
  return 2;
}

function testsOnly(git: PhaseTools["git"], from: string, to: string, patterns: readonly string[], feature: string): boolean {
  return trackedDiff(git, from, to, "ACDMRTUXB", [...patterns.map((item) => item.replace(/^:\(glob\)/, ":(exclude,glob)")),
    `:(exclude)${feature}`]).length === 0;
}

function changedImplementationStory(git: PhaseTools["git"], from: string, to: string, stories: ReadonlySet<string>): string | undefined {
  if (stories.size === 0) return undefined;
  return trackedDiff(git, from, to, "ACDMRTUXB").find((file) => stories.has(file));
}

function ancestor(git: PhaseTools["git"], older: string, newer: string): boolean {
  try {
    git(["merge-base", "--is-ancestor", older, newer]);
    return true;
  } catch {
    return false;
  }
}

function matchesSharedMain(git: PhaseTools["git"], pin: string): boolean {
  try {
    return git(["merge-base", "--all", "HEAD", "refs/remotes/origin/main"]).trim() === pin;
  } catch {
    return false;
  }
}

// Intern an unreferenced, deterministic replay snapshot. The historical red and scaffold records stay intact.
function replayRevision(git: PhaseTools["git"], original: string, upstream: string | undefined): string {
  if (upstream === undefined || ancestor(git, upstream, original)) return original;
  let tree: string;
  try {
    tree = git(["merge-tree", "--write-tree", original, upstream]).trim();
  } catch {
    throw new Error(`cannot integrate pinned main ${upstream} into replay revision ${original}; resolve the replay conflict before proceeding`);
  }
  return replaySnapshot(git, tree, original, upstream);
}

function replaySnapshot(git: PhaseTools["git"], tree: string, original: string, upstream: string): string {
  const identity = "Ocelle Spec Kit <spec-kit@ocelle.invalid> 0 +0000";
  return git(["hash-object", "-t", "commit", "-w", "--stdin"],
    `tree ${tree}\nparent ${original}\nparent ${upstream}\nauthor ${identity}\ncommitter ${identity}\n\nSpec Kit replay snapshot\n`).trim();
}

function records(dir: string, tools: PhaseTools): { name: string; sha: string }[] {
  const file = join(dir, "red-commits");
  return parseRecords(tools.exists(file) ? tools.read(file) : "");
}

function parseRecords(contents: string): { name: string; sha: string }[] {
  const seen = new Set<string>();
  return contents.trim().split("\n").filter(Boolean).map((line) => {
    const [name, sha, surplus] = line.trim().split(/\s+/);
    if (name === undefined || !/^(?:phase|fix-\d+)$/.test(name) || sha === undefined || surplus !== undefined || seen.has(name)) {
      throw new Error("invalid red-commits entry");
    }
    seen.add(name);
    return { name, sha };
  });
}

/** Probes a literal committed entry. Regular-file and content validation happen when it is read. */
export function hasCommittedStoryHelperFile(git: PhaseTools["git"], revision: string, filename: string): boolean {
  return git(["ls-tree", "--full-tree", "-z", revision, "--", `:(literal)${filename}`]) !== "";
}

/** Preserves the distinction between an absent working entry and an invalid supplied file. */
export function readWorkingStoryHelperFile(filename: string): string | undefined {
  const file = lstatSync(filename, { throwIfNoEntry: false });
  if (file === undefined) return undefined;
  if (!file.isFile()) throw new Error("expected a regular working file");
  const bytes = readFileSync(filename);
  const contents = bytes.toString("utf8");
  if (!bytes.equals(Buffer.from(contents))) throw new Error("working file is not valid UTF-8");
  return contents;
}

const helperDescriptorName = "replay-test-helpers.json";
const helperScopeName = "test-scope.txt";
const redLedgerName = "red-commits";

const fixReplayFile = "replay-resolutions.json";
const fixReplayLimit = 128 * 1024;
const replacementLimit = 512 * 1024;
const literalReplayPath = /^(?:[A-Za-z0-9_][A-Za-z0-9._-]*\/)*[A-Za-z0-9_][A-Za-z0-9._-]*$/;

interface FixStage { readonly mode: string; readonly blob: string; readonly stage: number; readonly path: string }
interface FixReplacement { readonly mode: string; readonly blob: string; readonly sha256: string; readonly path: string; readonly file: string }
interface FixResolution {
  readonly label: string;
  readonly producer: string;
  readonly original: string;
  readonly rawTree: string;
  readonly resolvedTree: string;
  readonly stages: readonly FixStage[];
  readonly replacements: readonly FixReplacement[];
}
interface FixReplay {
  readonly git: PhaseTools["git"];
  readonly context: NonNullable<Check["replay"]>;
  readonly upstream: string;
  readonly provenance: { readonly executable: string; readonly sha256: string; readonly version: string; readonly origin: string };
  readonly fixes: readonly FixResolution[];
  readonly project: (entry: FixResolution) => FixResolution & {
    upstream: string; snapshot: string; status: "admitted"; conflict: { readonly exit: 1; readonly sha256: string };
  };
  readonly assertLive: () => void;
  readonly dispose: () => void;
}

function fixedFields<T extends object>(value: unknown, fields: readonly (keyof T)[]): T {
  if (typeof value !== "object" || value === null || Array.isArray(value)
    || Object.keys(value).length !== fields.length || !fields.every((field) => Object.hasOwn(value, field))) {
    throw new Error("unexpected replay resolution fields");
  }
  return value as T;
}

function parseFixResolution(value: unknown, oid: RegExp, dir: string): FixResolution {
  const fix = fixedFields<FixResolution>(value, ["label", "producer", "original", "rawTree", "resolvedTree", "stages", "replacements"]);
  if (typeof fix.label !== "string" || !/^fix-[1-9][0-9]*$/.test(fix.label)
    || ![fix.producer, fix.original, fix.rawTree, fix.resolvedTree].every((id) => typeof id === "string" && oid.test(id))
    || !Array.isArray(fix.replacements) || fix.replacements.length === 0 || fix.replacements.length > 4
    || !Array.isArray(fix.stages) || fix.stages.length !== fix.replacements.length * 3) {
    throw new Error("invalid replay resolution pair");
  }
  const paths = new Set<string>();
  const files = new Set<string>();
  for (const value of fix.replacements as readonly unknown[]) {
    const replacement = fixedFields<FixReplacement>(value, ["mode", "blob", "sha256", "path", "file"]);
    const { mode, blob, sha256, path, file } = replacement;
    if (mode !== "100644" || typeof blob !== "string" || !oid.test(blob) || typeof sha256 !== "string" || !/^[a-f0-9]{64}$/.test(sha256)
      || typeof path !== "string" || !literalReplayPath.test(path) || paths.has(path)
      || typeof file !== "string" || !literalReplayPath.test(file) || !file.startsWith(`${dir}/replay-resolution-files/`) || files.has(file)) {
      throw new Error("invalid or duplicate replay resolution replacement");
    }
    paths.add(path);
    files.add(file);
  }
  const seen = new Set<string>();
  for (const value of fix.stages as readonly unknown[]) {
    const { mode, blob, stage, path } = fixedFields<FixStage>(value, ["mode", "blob", "stage", "path"]);
    const key = `${path}\t${String(stage)}`;
    if (mode !== "100644" || typeof blob !== "string" || !oid.test(blob) || ![1, 2, 3].includes(stage)
      || !paths.has(path) || seen.has(key)) throw new Error("invalid or duplicate replay resolution stage");
    seen.add(key);
  }
  return fix;
}

function replayGitExecutable(): string {
  for (const entry of (process.env.PATH ?? "").split(delimiter)) {
    if (!isAbsolute(entry)) throw new Error("replay resolutions require an absolute Git search path");
    const candidate = join(entry, "git");
    try {
      accessSync(candidate, constants.X_OK);
      const executable = realpathSync(candidate);
      if (statSync(executable).isFile()) return executable;
    } catch {
      // Continue through the stock command search order.
    }
  }
  throw new Error("cannot identify Git for private replay");
}

function replayGitEnvironment(): NodeJS.ProcessEnv {
  const safe = { GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null", GIT_ATTR_NOSYSTEM: "1", GIT_NO_REPLACE_OBJECTS: "1" };
  for (const [key, value] of Object.entries(process.env)) {
    if (key.startsWith("GIT_") && key !== "GIT_PAGER" && safe[key as keyof typeof safe] !== value) {
      throw new Error("inherited Git overrides are not allowed for replay resolutions");
    }
  }
  return { PATH: process.env.PATH, LC_ALL: "C", ...safe };
}

function canonicalReplayJson(text: string): unknown {
  const value = JSON.parse(text) as unknown;
  if (text !== `${JSON.stringify(value)}\n`) throw new Error("replay resolutions require canonical UTF-8 JSON with no repeated keys");
  return value;
}

function gitRecord(output: Buffer): string[] {
  const text = output.toString("utf8");
  if (!Buffer.from(text).equals(output) || !text.endsWith("\0")) throw new Error("invalid Git NUL record");
  return text.slice(0, -1).split("\0");
}

function digest(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

interface ProjectionGit {
  readonly git: PhaseTools["git"];
  readonly bytes: (args: readonly string[], input?: string) => Buffer;
  readonly execute: (args: readonly string[], status: number, input?: string, index?: string) => Buffer;
}

function projectionGit(executable: string, cwd: string, env: NodeJS.ProcessEnv): ProjectionGit {
  const execute: ProjectionGit["execute"] = (args, status, input, index) => {
    const result = spawnSync(executable, args, { cwd, env: index === undefined ? env : { ...env, GIT_INDEX_FILE: index },
      input, timeout: 15_000, maxBuffer: 8 * 1024 * 1024, windowsHide: true });
    if (result.error !== undefined || result.signal !== null || result.status !== status || result.stderr.length !== 0) {
      throw new Error(`private replay Git ${args[0] ?? "command"} failed (expected exit ${String(status)}, got ${String(result.status ?? "unavailable")})`);
    }
    return result.stdout;
  };
  return { execute, bytes: (args, input) => execute(args, 0, input), git: (args, input) => execute(args, 0, input).toString("utf8") };
}

function committedReplayBytes(tools: ProjectionGit, revision: string, path: string, limit: number, expectedBlob?: string): Buffer {
  const [entry, surplus] = gitRecord(tools.bytes(["ls-tree", "--full-tree", "-z", revision, "--", `:(literal)${path}`]));
  const match = /^(100644) blob ([a-f0-9]+)\t(.+)$/.exec(entry ?? "");
  const blob = match?.[2];
  if (surplus !== undefined || match?.[3] !== path || blob === undefined || (expectedBlob !== undefined && blob !== expectedBlob)) {
    throw new Error("replay resolution input must be an exact committed regular file");
  }
  const size = Number(tools.git(["cat-file", "-s", blob]).trim());
  if (!Number.isSafeInteger(size) || size < 0 || size > limit) throw new Error("replay resolution input exceeds byte limit");
  return tools.bytes(["cat-file", "blob", blob]);
}

function matchingWorkingReplay(root: string, path: string, committed: Buffer): void {
  const filename = join(root, path);
  const stats = lstatSync(filename, { throwIfNoEntry: false });
  if (stats === undefined || !stats.isFile() || stats.size !== committed.length || realpathSync(filename) !== filename
    || !readFileSync(filename).equals(committed)) throw new Error("working replay resolution input differs from committed HEAD");
}

function verifyReplayTree(
  tools: ProjectionGit, cwd: string, dir: string, current: string, upstream: string, entry: FixResolution,
): { snapshot: string; conflict: { exit: 1; sha256: string } } {
  const { original, rawTree, resolvedTree, replacements, stages } = entry;
  if (ancestor(tools.git, upstream, original)) throw new Error("redundant fix-parent resolution");
  for (const replacement of replacements) {
    for (const tree of [original, upstream]) {
      if (tools.git(["check-attr", `--source=${tree}`, "--all", "-z", "--", replacement.path]) !== "") {
        throw new Error("declared conflict path has Git attributes");
      }
    }
  }
  const transcript = tools.execute(["merge-tree", "--write-tree", "--no-messages", "-z", original, upstream], 1);
  if (transcript.length > 64 * 1024) throw new Error("raw merge transcript exceeds byte limit");
  const [observedTree, ...observedStages] = gitRecord(transcript);
  if (rawTree !== observedTree || stages.length !== observedStages.length
    || !stages.every(({ mode, blob, stage, path }, index) => observedStages[index] === `${mode} ${blob} ${String(stage)}\t${path}`)) {
    throw new Error("declared raw merge tree or exact conflict stages disagree");
  }
  const index = join(dir, "index");
  tools.execute(["read-tree", rawTree], 0, undefined, index);
  for (const { path, file, mode, blob, sha256 } of replacements) {
    const bytes = committedReplayBytes(tools, current, file, replacementLimit, blob);
    matchingWorkingReplay(cwd, file, bytes);
    if (digest(bytes) !== sha256) throw new Error("committed replacement byte digest disagrees");
    tools.execute(["update-index", "--add", "--cacheinfo", `${mode},${blob},${path}`], 0, undefined, index);
  }
  const tree = tools.execute(["write-tree"], 0, undefined, index).toString("utf8").trim();
  const changedPaths = trackedDiff(tools.git, rawTree, tree, "ACDMRTUXB");
  if (tree !== resolvedTree || changedPaths.length !== replacements.length
    || !replacements.every(({ path }) => changedPaths.includes(path))) throw new Error("resolved tree or changed paths disagree");
  return { snapshot: replaySnapshot(tools.git, tree, original, upstream), conflict: { exit: 1, sha256: digest(transcript) } };
}

function openFixReplay(cwd: string, dir: string, current: string): FixReplay | undefined {
  const path = relative(cwd, join(dir, fixReplayFile));
  const filename = join(cwd, path);
  // Preserve the ordinary route and its existing Git behavior when there is no declaration.
  const working = lstatSync(filename, { throwIfNoEntry: false });
  if (working === undefined && !hasCommittedStoryHelperFile((args) => git(args, cwd), current, path)) return undefined;
  const executable = replayGitExecutable();
  const env = replayGitEnvironment();
  const source = projectionGit(executable, cwd, env);
  if (head(source.git) !== current) throw new Error("replay resolution HEAD does not match the controlled Git context");
  const objectFormat = source.git(["rev-parse", "--show-object-format"]).trim();
  const oid = objectFormat === "sha1" ? /^[a-f0-9]{40}$/ : /^[a-f0-9]{64}$/;
  if (objectFormat !== "sha1" && objectFormat !== "sha256") throw new Error("unsupported repository object format");
  const sourcePath = (name: string) => source.git(["rev-parse", "--path-format=absolute", "--git-path", name]).trim();
  const objects = sourcePath("objects");
  if (!isAbsolute(objects) || /[\r\n]/.test(objects) || realpathSync(objects) !== objects || !statSync(objects).isDirectory()
    || lstatSync(sourcePath("objects/info/alternates"), { throwIfNoEntry: false }) !== undefined
    || ["info/attributes", "info/grafts", "shallow"].some((name) =>
      lstatSync(sourcePath(name), { throwIfNoEntry: false }) !== undefined)
    || source.git(["for-each-ref", "--format=%(refname)", "refs/replace"]) !== ""
    || /(?:^|\0)(?:merge\.|filter\.|include(?:if)?\.|url\.|http\.|credential\.|core\.attributesfile\0)/i.test(
      source.git(["config", "--local", "--null", "--name-only", "--list"]),
    )) throw new Error("uncontrolled source Git object or merge configuration");
  const committed = committedReplayBytes(source, current, path, fixReplayLimit);
  matchingWorkingReplay(cwd, path, committed);
  const text = committed.toString("utf8");
  if (!Buffer.from(text).equals(committed)) throw new Error("replay resolutions must be UTF-8");
  const manifest = fixedFields<{ version: number; upstream: string; fixes: readonly unknown[] }>(canonicalReplayJson(text), ["version", "upstream", "fixes"]);
  const { upstream } = manifest;
  if (manifest.version !== 1 || typeof upstream !== "string" || !oid.test(upstream)
    || !Array.isArray(manifest.fixes) || manifest.fixes.length === 0 || manifest.fixes.length > 3) {
    throw new Error("invalid replay resolution manifest");
  }
  const fixes = manifest.fixes.map((entry) => parseFixResolution(entry, oid, relative(cwd, dir)));
  if (new Set(fixes.map(({ label }) => label)).size !== fixes.length
    || new Set(fixes.map(({ original }) => original)).size !== fixes.length
    || new Set(fixes.map(({ producer }) => producer)).size !== fixes.length) throw new Error("duplicate replay resolution pair");
  if (source.git(["rev-parse", "refs/remotes/origin/main"]).trim() !== upstream
    || !matchesSharedMain(source.git, upstream)) throw new Error("replay resolutions must pin current main integrated into HEAD");
  for (const name of ["base.sha", "scaffold.sha", helperScopeName, redLedgerName, "replay-upstream.sha", helperDescriptorName]) {
    const file = relative(cwd, join(dir, name));
    if (hasCommittedStoryHelperFile(source.git, current, file) || lstatSync(join(cwd, file), { throwIfNoEntry: false }) !== undefined) {
      matchingWorkingReplay(cwd, file, committedReplayBytes(source, current, file, fixReplayLimit));
    }
  }
  const origin = source.git(["remote", "get-url", "origin"]).trim();
  if (isAbsolute(origin)) {
    if (realpathSync(origin) !== origin || !statSync(origin).isDirectory()) throw new Error("invalid local replay origin");
    const local = projectionGit(executable, origin, env);
    const originCommon = local.git(["rev-parse", "--path-format=absolute", "--git-common-dir"]).trim();
    const sourceCommon = source.git(["rev-parse", "--path-format=absolute", "--git-common-dir"]).trim();
    if (originCommon !== origin || originCommon === realpathSync(sourceCommon) || local.git(["rev-parse", "--is-bare-repository"]).trim() !== "true") {
      throw new Error("local replay origin must be a distinct bare repository");
    }
  } else {
    const url = new URL(origin);
    if (url.protocol !== "https:" || url.username !== "" || url.password !== "" || url.search !== "" || url.hash !== "") {
      throw new Error("replay resolutions require an HTTPS or exact local origin");
    }
  }
  const assertLive = (): void => {
    const ref = source.git(["-c", "protocol.allow=never", "-c", "protocol.https.allow=always", "-c", "protocol.file.allow=always",
      "-c", "http.followRedirects=false", "ls-remote", "--refs", "--exit-code", origin, "refs/heads/main"]);
    if (ref !== `${upstream}\trefs/heads/main\n` || head(source.git) !== current
      || source.git(["rev-parse", "refs/remotes/origin/main"]).trim() !== upstream) {
      throw new Error("replay resolutions must match the live origin main and exact source HEAD");
    }
  };
  assertLive();
  const provenance = { executable, origin, sha256: digest(readFileSync(executable)), version: source.git(["version", "--build-options"]).trim() };
  const privateRoot = mkdtempSync(join(tmpdir(), "ocelle-fix-replay-"));
  const projected = projectionGit(executable, privateRoot, env);
  const dispose = (): void => { rmSync(privateRoot, { recursive: true, force: true }); };
  try {
    projected.git(["-c", "init.templateDir=", "init", "--quiet", `--object-format=${objectFormat}`]);
    projected.git(["config", "gc.auto", "0"]);
    projected.git(["config", "maintenance.auto", "false"]);
    writeFileSync(join(privateRoot, ".git/objects/info/alternates"), `${objects}\n`, { flag: "wx" });
    projected.git(["update-ref", "refs/remotes/origin/main", upstream]);
    projected.git(["update-ref", "--no-deref", "HEAD", current]);
    const workerEnvironment = Object.fromEntries(Object.entries(environment).filter(([key]) => !key.startsWith("GIT_")));
    const context: FixReplay["context"] = {
      identity: storyEvidenceKey({ head: current, upstream, provenance, declaration: digest(committed) }),
      git: projected.git,
      workerGit: (args, workerRoot) => projectionGit(executable, workerRoot, env).git(args),
      workerEnvironment: { ...workerEnvironment, ...env },
    };
    return {
      git: projected.git, context, upstream, provenance, fixes, assertLive, dispose,
      project: (entry) => ({
        ...entry, upstream, ...verifyReplayTree(projected, cwd, privateRoot, current, upstream, entry), status: "admitted",
      }),
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

interface HelperReplay {
  readonly entries: readonly TestHelperDeclaration[];
  readonly records: ReturnType<typeof parseRecords>;
  readonly scope: string | undefined;
  readonly committed: (revision: string, name: string) => string | undefined;
  readonly descriptor: string;
  readonly problem?: string;
}

async function helperReplay(current: string, dir: string, tools: PhaseTools): Promise<HelperReplay | undefined> {
  const descriptor = join(dir, helperDescriptorName);
  const readWorking = tools.readHelperWorking ?? ((filename: string) => tools.exists(filename) ? tools.read(filename) : undefined);
  const problems: string[] = [];
  let workingDescriptor: string | undefined;
  try {
    workingDescriptor = readWorking(descriptor);
  } catch (error) {
    problems.push(`working descriptor: ${errorMessage(error)}`);
  }
  if (!(tools.hasCommittedHelperFile?.(current, relative(tools.root, descriptor)) ?? false)
    && workingDescriptor === undefined && problems.length === 0) return undefined;
  const { committedStoryFile, testHelperDeclarations } = await import("../lib/story-test-overlay.ts");
  const committed = (revision: string, name: string): string | undefined => {
    const file = relative(tools.root, join(dir, name));
    if (tools.hasCommittedHelperFile !== undefined) return committedStoryFile(tools.git, revision, file)?.contents;
    try {
      return tools.git(["show", `${revision}:${file}`]);
    }
    // Stryker disable next-line BlockStatement: equivalent, an empty catch also returns undefined.
    catch {
      return undefined;
    }
  };
  const checked = (name: string): string | undefined => {
    let expected: string | undefined;
    try {
      expected = committed(current, name);
      const working = name === helperDescriptorName ? workingDescriptor : readWorking(join(dir, name));
      if (working !== undefined && working !== expected) problems.push(`working ${name} differs from the committed candidate`);
    } catch (error) {
      problems.push(`${name}: ${errorMessage(error)}`);
    }
    return expected;
  };
  const descriptorText = checked(helperDescriptorName);
  const scopeText = checked(helperScopeName);
  const ledger = checked(redLedgerName);
  let entries: readonly TestHelperDeclaration[] = [];
  let redRecords: ReturnType<typeof parseRecords> = [];
  try {
    if (descriptorText === undefined) throw new Error("the candidate must commit the descriptor");
    entries = testHelperDeclarations(descriptorText);
  } catch (error) {
    problems.push(errorMessage(error));
  }
  try {
    redRecords = parseRecords(ledger ?? "");
    if (redRecords.some(({ sha }) => !revisionPattern.test(sha))) {
      redRecords = [];
      throw new Error("the committed red ledger must contain full producer commit IDs");
    }
    const labels = new Set(redRecords.map(({ name }) => name));
    if (entries.some(({ label }) => !labels.has(label))) throw new Error("entry has no committed producer label");
  } catch (error) {
    problems.push(errorMessage(error));
  }
  return { entries, records: redRecords, scope: scopeText, committed, descriptor: storyEvidenceKey({ descriptor: descriptorText }),
    ...(problems.length === 0 ? {} : { problem: `${helperDescriptorName}: ${problems.join(". ")}` }) };
}

interface HelperProducer {
  readonly revision: string;
  readonly selection: Selection;
  readonly result: CheckResult;
}

async function helperCheck(
  check: Check, entries: readonly TestHelperDeclaration[], producer: HelperProducer | undefined,
  candidate: string, phaseScope: PhaseScope, descriptor: string, git: PhaseTools["git"],
): Promise<Check> {
  if (producer === undefined) throw new Error("no verified ordinary producer and matching committed phase scope");
  if (new Set(entries.map(({ path }) => path)).size !== entries.length) throw new Error("duplicate test helper path for this red label");
  const { composeTestHelperOverlay } = await import("../lib/story-test-overlay.ts");
  const { default: parser } = await import("typescript");
  const changedLines = { ...check.selection.changedLines };
  const overlays = entries.map((entry) => {
    const { path } = entry;
    if (!producer.selection.changed.includes(path) || !check.selection.changed.includes(path)
      || phaseScope.ciOnly.includes(path) || phaseScope.implementationStories.has(path)) {
      throw new Error("helper path is outside the changed local producer and final test selections");
    }
    const assertions = producer.result.evidence.assertions.filter(({ file }) => file === path);
    if (assertions.length === 0 || assertions.some(({ project }) => !producer.result.selected.some((selected) => selected.project === project && selected.file === path))) {
      throw new Error("no registered producer project and reached assertion for the helper test");
    }
    const sites: AssertionSource[] = [];
    for (const { source } of assertions) {
      if (source === undefined) throw new Error("producer did not record an exact assertion source for the helper test");
      sites.push(source);
    }
    for (const { helper } of producer.result.evidence.assertions) {
      if (helper?.file === path) sites.push(helper);
    }
    const composed = composeTestHelperOverlay(parser, entry, producer.revision, candidate, git, sites, changedLines[path] ?? []);
    changedLines[path] = composed.changedLines;
    return composed.overlay;
  });
  return { ...check, selection: { ...check.selection, changedLines }, missingModules: [],
    testHelperOverlays: overlays, testHelperDescriptor: descriptor, testHelperParserVersion: parser.version };
}

/** Writes the record (when a file is named) and prints it: the serialised JSON, redacted once, is used for both. */
export function emitStoryReport(value: object, filename: string | undefined, print: (message: string) => void, redactText = (text: string) => text): void {
  const text = redactText(JSON.stringify(value));
  if (filename !== undefined) storyFiles.write(filename, `${text}\n`);
  print(text);
}

export async function checkPhase(request: PhaseRequest, tools: PhaseTools): Promise<void> {
  const { mode, feature, phase, setup, patterns, label } = request;
  const { root, git, emit, runCheck } = tools;
  const dir = join(root, feature, "reviews", `phase-${phase}`);
  if (!/^\d+$/.test(phase) || !resolve(dir).startsWith(`${root}/`)) throw new Error("invalid phase path");
  tools.mkdir(dir);
  const current = head(git);
  if (mode === "red") {
    const phaseScope = scope(dir, tools);
    const { implementationStories } = phaseScope;
    if (label === undefined || !/^(?:phase|fix-\d+)$/.test(label)) throw new Error("invalid red label");
    const old = `${current}^`;
    const changedStory = changedImplementationStory(git, old, current, implementationStories);
    if (changedStory !== undefined) {
      emit({ phase, label, sha: current, tests_only: false, red: false, recorded: false, exit_code: 2,
        problem: `red commit changes a declared implementation story: ${changedStory}` });
      return;
    }
    const tests = testsOnly(git, old, current, patterns, feature);
    const log = join(dir, `red-${label}.log`);
    const result = await runCheck({ mode, revision: current, selection: selection(old, current, patterns, phaseScope, tools), expected: [], missingModules: [], log }, setup);
    const code = expectedStatus(result);
    const recorded = tests && code === 1;
    if (recorded) {
      const lines = records(dir, tools).filter(({ name }) => name !== label).map(({ name, sha }) => `${name} ${sha}`);
      tools.write(join(dir, "red-commits"), `${[...lines, `${label} ${current}`].join("\n")}\n`);
    }
    emit({ phase, label, sha: current, tests_only: tests, red: code === 1, recorded, exit_code: code, log, ...result });
    return;
  }

  const replay = tools.openFixReplay?.(root, dir, current);
  try {
    await checkReplayPhase(request, replay === undefined ? tools : { ...tools, git: replay.git }, dir, current, replay);
  } finally {
    replay?.dispose();
  }
}

function checkFixProducerRoles(
  git: PhaseTools["git"], replay: FixReplay, redRecords: readonly { name: string; sha: string }[],
  base: string, scaffold: string | undefined, current: string,
): void {
  const producers = new Map(redRecords.map(({ name, sha }) => [name, revision(git, sha)]));
  const prohibited = new Set([base, scaffold, current, ...producers.values()]);
  for (const { label, producer, original } of replay.fixes) {
    if (producers.get(label) !== producer || prohibited.has(original)
      || !ancestor(git, base, original) || (scaffold !== undefined && !ancestor(git, scaffold, original))
      || !ancestor(git, producer, current)
      || git(["rev-list", "--parents", "-1", producer]).trim() !== `${producer} ${original}`) {
      throw new Error("declared replay resolution does not target an eligible exact fix parent");
    }
    const [author, signoffs] = git(["show", "-s", "--format=%an <%ae>%x00%(trailers:key=Signed-off-by,valueonly,unfold)", producer]).split("\0");
    if (author === undefined || !/^[^<>\r\n]+ <[^<>\s]+>$/.test(author) || signoffs?.split("\n").includes(author) !== true) {
      throw new Error("declared replay resolution producer is missing its exact author sign-off");
    }
  }
}

async function checkReplayPhase(
  { phase, feature, setup, patterns }: PhaseRequest, tools: PhaseTools, dir: string, current: string, replay: FixReplay | undefined,
): Promise<void> {
  const { git, emit, runCheck } = tools;
  const cold = replay === undefined ? {} : { replay: replay.context };
  const out = join(dir, "tdd-check.json");
  const baseFile = join(dir, "base.sha");
  if (!tools.exists(baseFile)) {
    emit({ phase, status: "fail", problems: ["no base.sha: the phase was not started by the story workflow"] }, out);
    return;
  }
  const base = revision(git, tools.read(baseFile).trim());
  const helpers = await helperReplay(current, dir, tools);
  const phaseScope = helpers === undefined ? scope(dir, tools) : parseScope(helpers.scope);
  const { ciOnly, implementationStories } = phaseScope;
  const redRecords = helpers === undefined ? records(dir, tools) : helpers.records;
  const upstreamFile = join(dir, "replay-upstream.sha");
  const pin = tools.exists(upstreamFile) ? tools.read(upstreamFile).trim() : undefined;
  const upstream = pin === undefined ? undefined : revision(git, pin);
  if (pin !== undefined && (!matchesSharedMain(git, pin)
    || redRecords.some(({ sha }) => ancestor(git, helpers === undefined ? revision(git, sha) : sha, pin)))) {
    throw new Error("replay-upstream.sha must pin main integrated into HEAD without the phase's red commits");
  }
  const exemption = join(dir, "tdd-exempt.md");
  if (replay !== undefined && (upstream !== replay.upstream || redRecords.length === 0)) {
    throw new Error("replay resolutions require a committed main pin and red ledger");
  }
  if (helpers === undefined && tools.exists(exemption) && redRecords.length === 0) {
    if (ciOnly.length > 0) throw new Error("ci-only scope requires recorded local proof");
    if (implementationStories.size > 0) throw new Error("implementation-story scope requires recorded local proof");
    emit({ phase, status: "exempt", reason_file: exemption, head: current }, out);
    return;
  }
  const scaffoldFile = join(dir, "scaffold.sha");
  const scaffold = tools.exists(scaffoldFile) ? revision(git, tools.read(scaffoldFile).trim()) : undefined;
  if (replay !== undefined) checkFixProducerRoles(git, replay, redRecords, base, scaffold, current);
  const problems: string[] = [];
  if (!ancestor(git, base, current)) problems.push("base is not in the history of HEAD");
  if (scaffold !== undefined && (!ancestor(git, base, scaffold) || !ancestor(git, scaffold, current))) problems.push("scaffold is not between base and HEAD");
  if (redRecords.length === 0) problems.push("no red commit recorded (red.sh) and no tdd-exempt.md");
  const reds = [];
  const fixProofs: { label: string; producer: string; base: string; expected: readonly Assertion[]; verified: boolean }[] = [];
  let phaseAssertions: readonly Assertion[] = [];
  const discovered = new Map<string, Assertion>();
  const producers = new Map<string, HelperProducer>();
  for (const { name, sha } of redRecords) {
    let red: string;
    try {
      red = revision(git, sha);
    } catch (error) {
      if (helpers === undefined) throw error;
      problems.push(`red commit ${name}: committed producer is unavailable`);
      continue;
    }
    const old = `${red}^`;
    if (!ancestor(git, red, current) || !testsOnly(git, old, red, patterns, feature)) {
      problems.push(`red commit ${name} is outside HEAD or changes non-test files`);
      continue;
    }
    let producerScope = phaseScope;
    // Stryker disable next-line BooleanLiteral: equivalent, only labels with a helper entry read the map, and their scope comparison overwrites this value.
    let helperScopeMatches = false;
    const suppliesHelper = helpers?.entries.some((entry) => entry.label === name) === true;
    if (suppliesHelper) {
      try {
        const originalScope = helpers.committed(red, helperScopeName);
        producerScope = parseScope(originalScope);
        helperScopeMatches = originalScope === helpers.scope;
      } catch (error) {
        problems.push(`red commit ${name}: cannot read its committed phase scope: ${errorMessage(error)}`);
        continue;
      }
    }
    const changedStory = changedImplementationStory(git, old, red, producerScope.implementationStories);
    if (changedStory !== undefined) {
      problems.push(`red commit ${name} changes a declared implementation story: ${changedStory}`);
      continue;
    }
    const redSelection = selection(old, red, patterns, producerScope, tools);
    const result = await runCheck({ mode: "red", revision: red, selection: redSelection,
      ...cold, ...(suppliesHelper ? { exactProducerRevision: true } : {}),
      expected: [], missingModules: [], log: join(dir, `check-red-${name}.log`) }, setup);
    const code = expectedStatus(result);
    if (code !== 1) problems.push(`red commit ${name}: ${result.evidence.problem ?? "no failing assertion"}`);
    else if (helperScopeMatches) producers.set(name, { revision: red, selection: redSelection, result });
    const assertions = result.evidence.assertions;
    if (name === "phase") phaseAssertions = assertions;
    else fixProofs.push({ label: name, producer: red, base: git(["rev-parse", `${red}^`]).trim(), expected: assertions, verified: code === 1 });
    for (const assertion of assertions) discovered.set(assertionKey(assertion), assertion);
    reds.push({ label: name, sha: red, exit_code: code, ...result });
  }

  const replayResolutions = replay?.fixes.map((entry) => {
    const proof = fixProofs.find(({ label }) => label === entry.label);
    if (proof?.verified !== true || proof.producer !== entry.producer || proof.base !== entry.original) {
      throw new Error("declared replay resolution does not match an exact verified fix parent");
    }
    return replay.project(entry);
  });
  const replayBase = replayRevision(git, base, upstream);
  const replayScaffold = scaffold === undefined ? undefined : replayRevision(git, scaffold, upstream);
  const finalSelection = selection(replayBase, current, patterns, phaseScope, tools);
  const headSelection = ciOnly.length === 0 ? finalSelection : { ...finalSelection, ciOnly };
  const expected = [...discovered.values()];
  const missingModules = replayScaffold === undefined ? [] : trackedDiff(git, replayBase, replayScaffold, "A");
  const settled = async (
    kind: Check["mode"], tested: string, name: string, assertions: readonly Assertion[], redLabel?: string,
    resolvedFixPaths?: readonly FixReplacement[],
  ): Promise<CheckResult> => {
    let check: Check = {
      mode: kind, revision: tested, overlay: kind === "head" ? undefined : current,
      selection: kind === "head" ? headSelection : finalSelection, expected: assertions,
      missingModules, ...cold, log: join(dir, name),
      ...(resolvedFixPaths === undefined ? {} : { resolvedFixPaths }),
    };
    if (helpers !== undefined && redLabel !== undefined) {
      try {
        if (helpers.problem !== undefined) throw new Error(helpers.problem);
        const entries = helpers.entries.filter((entry) => entry.label === redLabel);
        if (entries.length > 0) check = await helperCheck(check, entries, producers.get(redLabel), current, phaseScope, helpers.descriptor, git);
      } catch (error) {
        const message = errorMessage(error);
        const evidence = invalid(helpers.problem ?? `${helperDescriptorName}: ${redLabel}: ${message}`);
        const result: CheckResult = { evidence, input: storyEvidenceKey({ kind, tested, current, redLabel, descriptor: helpers.descriptor }),
          seconds: 0, resumed: false, selected: [] };
        (tools.writeCheckLog ?? tools.write)(check.log, `${JSON.stringify({ mode: kind, revision: tested, overlay: current, ...result })}\n`);
        return result;
      }
    }
    return runCheck(check, setup);
  };
  const initialAssertions = phaseAssertions.length > 0 ? phaseAssertions : expected;
  const onBase = await settled("base", replayBase, "check-final-tests-on-base.log", initialAssertions, "phase");
  const onScaffold = replayScaffold === undefined ? undefined : await settled("scaffold", replayScaffold, "check-final-tests-on-scaffold.log", initialAssertions);
  const fixes = [];
  for (const proof of fixProofs) {
    const resolved = replayResolutions?.find(({ label }) => label === proof.label);
    const tested = resolved?.snapshot ?? replayRevision(git, proof.base, upstream);
    const result = await settled("fix", tested, `check-final-tests-on-${proof.label}-base.log`, proof.expected, proof.label, resolved?.replacements);
    if (expectedStatus(result) !== 1) problems.push(`final tests on ${proof.label} base: ${result.evidence.problem ?? "no failing assertion"}`);
    fixes.push({ label: proof.label, base: proof.base, ...result });
  }
  const atHead = await settled("head", current, "check-head.log", expected);
  const baseExit = expectedStatus(onBase);
  const scaffoldExit = onScaffold === undefined ? null : expectedStatus(onScaffold);
  const headExit = expectedStatus(atHead);
  if (baseExit !== 1 && !(baseExit === 3 && scaffoldExit === 1)) problems.push(`final tests on base: ${onBase.evidence.problem ?? "no failing assertion"}`);
  if (scaffoldExit !== null && scaffoldExit !== 1) problems.push(`final tests on scaffold: ${onScaffold?.evidence.problem ?? "no failing assertion"}`);
  if (headExit !== 0) problems.push(`final tests on HEAD: ${atHead.evidence.problem ?? "tests failed"}`);
  replay?.assertLive();
  emit({
    phase, status: problems.length === 0 ? "pass" : "fail", base, head: current, red_commits: reds,
    ...(upstream === undefined ? {} : { replay_upstream: upstream, replay_base: replayBase }),
    ...(replay === undefined ? {} : { replayResolutions, replayProvenance: replay.provenance }),
    ...(ciOnly.length === 0 ? {} : { deferred_ci: ciOnly.map(collateralTestIdentity) }),
    final_tests_on_base_exit: baseExit, final_tests_on_scaffold_exit: scaffoldExit, head_exit: headExit, problems,
    focused: { base: onBase, scaffold: onScaffold, head: atHead, fixes },
  }, out);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function runStoryCommand(args: readonly string[], tools: StoryCommandTools): Promise<void> {
  const [mode, arg, phase, setup, patterns, label] = args;
  const { root, git, emit } = tools;
  try {
    if (mode === "worker" && arg !== undefined && phase !== undefined) {
      await tools.worker(arg, phase);
    } else if ((mode === "red" || mode === "check") && arg !== undefined && phase !== undefined && setup !== undefined && patterns !== undefined) {
      await tools.phase({ mode, feature: arg, phase, setup, patterns: patterns.match(/\S+/g) ?? [], label });
    } else {
      throw new Error("invalid focused story evidence arguments");
    }
  } catch (error) {
    const message = errorMessage(error);
    try {
      if (mode === "check" && arg !== undefined && phase !== undefined) {
        emit({ phase, status: "fail", head: head(git), problems: [message] }, join(root, arg, "reviews", `phase-${phase}`, "tdd-check.json"));
      } else if (mode === "red") {
        emit({ phase, status: "fail", red: false, recorded: false, problem: message });
      } else {
        tools.failure(message);
      }
    } catch (unwritten) {
      // A failure record that cannot be redacted is not written either (O4-01): its cause goes to the error output.
      tools.failure(errorMessage(unwritten));
    }
  }
}

// Stryker disable next-line ConditionalExpression: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "prints invalid red labels and sends invalid worker commands to stderr with exit 2"
if (import.meta.main) {
  const checkTools: CheckTools = {
    ...storyFiles, root, pid: process.pid, now: Date.now, key: checkKey, git, readJson, writeJson, rename: renameSync,
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/story-redaction.test.ts "tdd-check.sh 1 after a green commit writes every check log and tdd-check.json, and prints it, with the placeholders and no line that matches the rule"
    writeLog: (filename, log) => { storyFiles.write(filename, redact(log)); },
    // Stryker disable next-line all: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
    setup: (command, cwd, env = environment) => runTool("bash", ["-c", command], cwd, env),
    // Stryker disable next-line all: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
    worker: (cwd, input, output, env = environment) => runTool(process.execPath, [path, "worker", input, output], cwd, env),
  };
  // Stryker disable next-line BlockStatement,CallExpression: process stdout boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "prints invalid red labels and sends invalid worker commands to stderr with exit 2"
  const emit: PhaseTools["emit"] = (value, filename) => { emitStoryReport(value, filename, console.log, redact); };
  const [, , ...args] = process.argv;
  await runStoryCommand(args, {
    root, git, emit,
    phase: (request) => checkPhase(request, {
      ...storyFiles, root, emit, git: (args, input) => git(args, root, input), writeCheckLog: checkTools.writeLog, openFixReplay,
      hasCommittedHelperFile: (revision, filename) => hasCommittedStoryHelperFile(git, revision, filename),
      readHelperWorking: readWorkingStoryHelperFile,
      runCheck: (check, command) => runCheck(check, command, checkTools),
    }),
    // Stryker disable next-line BlockStatement: subprocess entry, checked by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
    worker: async (input, output) => {
      await replayStoryWorker(root, input, output, withVitest);
      process.exitCode = 0; // A red assertion is represented in the result, not as a crashed worker.
    },
    // Stryker disable next-line BlockStatement: process exit boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "prints invalid red labels and sends invalid worker commands to stderr with exit 2"
    failure: (message) => {
      // Stryker disable next-line CallExpression: process stderr boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "prints invalid red labels and sends invalid worker commands to stderr with exit 2"
      console.error(message);
      process.exitCode = 2;
    },
  });
}
