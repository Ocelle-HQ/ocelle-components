// Focused red/green evidence for the repository's installed and source Spec Kit story extension.
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import type { Vitest } from "vitest/node";
import { runTool } from "../lib/spawn.ts";
import type { ToolRun } from "../lib/spawn.ts";
import { browserIdentity, checkKey as phaseCacheKey, testHelperIdentities } from "../lib/story-cache.ts";
import type { LegacyCheckIdentity } from "../lib/story-legacy-inputs.ts";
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
  readonly legacy?: LegacyCheckIdentity;
  readonly exactProducerRevision?: boolean;
  readonly expected: readonly Assertion[];
  readonly missingModules: readonly string[];
  readonly selection: Selection;
  readonly log: string;
}

interface WorkerInput extends Selection {
  readonly legacyWitnessPaths?: readonly string[];
  readonly mode: Check["mode"];
  readonly expected: readonly Assertion[];
  readonly missingModules: readonly string[];
}

interface CheckResult {
  readonly evidence: StoryEvidence;
  readonly input: string;
  readonly seconds: number;
  readonly resumed: boolean;
  readonly legacy?: LegacyCheckIdentity;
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
  readonly setup: (command: string, cwd: string) => Promise<ToolRun>;
  readonly worker: (cwd: string, input: string, output: string) => Promise<ToolRun>;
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

function exactLegacyFiles(files: readonly TestFile[], paths: readonly string[]): boolean {
  return files.length === paths.length && paths.every((path) => files.filter(({ file }) => file === path).length === 1);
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
    if (input.legacyWitnessPaths !== undefined && !exactLegacyFiles(selected, input.legacyWitnessPaths)) {
      return { evidence: invalid("legacy registered test inventory differs from the committed scope"), selected };
    }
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
    tree: (revision) => git(["rev-parse", `${revision}^{tree}`]).trim(),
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

function exactLegacyProof(identity: LegacyCheckIdentity, evidence: StoryEvidence, selected: readonly TestFile[], expected: readonly Assertion[]): boolean {
  if (evidence.status !== "red" || !exactLegacyFiles(selected, identity.inputs.witnessPaths) || evidence.assertions.length !== 4
    || !selected.every(({ file, project }) => evidence.assertions.filter((assertion) => assertion.file === file && assertion.project === project).length === 2)) {
    return false;
  }
  const keys = new Set(evidence.assertions.map(assertionKey));
  if (keys.size !== 4) return false;
  if (identity.selected === undefined) return true;
  return JSON.stringify(selected) === JSON.stringify(identity.selected) && keys.size === expected.length
    && expected.every((assertion) => keys.has(assertionKey(assertion)));
}

function cachedLegacyProof(check: Check, record: Pick<CheckResult, "selected" | "legacy"> & { log: string }, evidence: StoryEvidence): boolean {
  if (check.legacy === undefined) return true;
  const header = JSON.parse(record.log.split("\n", 1)[0] ?? "") as { mode?: unknown; revision?: unknown; overlay?: unknown; legacy?: unknown };
  const identity = JSON.stringify(check.legacy);
  return header.mode === check.mode && header.revision === check.revision && header.overlay === check.overlay
    && identity === JSON.stringify(header.legacy)
    && identity === JSON.stringify(record.legacy) && exactLegacyProof(check.legacy, evidence, record.selected, check.expected);
}

export async function runCheck(check: Check, setup: string, tools: CheckTools): Promise<CheckResult> {
  const { root, git, readJson, writeJson } = tools;
  const started = tools.now();
  const helpers = check.testHelperOverlays;
  const { legacy } = check;
  const receipt = {
    ...(helpers === undefined ? {} : { testHelperOverlays: testHelperIdentities(helpers) }),
    ...(legacy === undefined ? {} : { legacy }),
  };
  const legacyReplay = legacy === undefined ? undefined : {
    identity: legacy, files: await import("../lib/story-legacy-inputs.ts"),
  };
  const helperReplay = helpers === undefined ? undefined : {
    overlays: helpers, files: await import("../lib/story-test-overlay.ts"),
  };
  const { key: input, reusable: cacheAvailable } = tools.key(check, setup);
  const reusable = cacheAvailable && (legacy === undefined || check.mode === "base");
  const cache = join(root, "reports/story-evidence", `${input}.json`);
  try {
    const record = reusable ? readJson(cache) : null;
    const evidence = decodeCachedEvidence(record, input);
    if (evidence !== undefined && canReuse(check, evidence)) {
      // The decoder validates both fields before returning evidence.
      const cached = record as Pick<CheckResult, "selected" | "legacy"> & { log: string };
      const { log, selected } = cached;
      if (!cachedLegacyProof(check, cached, evidence)) throw new Error();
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
    git(["worktree", "add", "--quiet", "--detach", tested, check.revision]);
    if (legacyReplay !== undefined) {
      if (check.mode === "base") legacyReplay.files.restoreLegacyInputs(tested, (args) => git(args, tested), legacyReplay.identity);
      legacyReplay.files.verifyLegacyInputs(tested, legacyReplay.identity);
    } else if (check.overlay !== undefined) {
      const changed = helpers === undefined ? check.selection.changed : check.selection.changed.map((file) => `:(literal)${file}`);
      if (changed.length > 0) git(["restore", `--source=${check.overlay}`, "--worktree", "--", ...changed], tested);
      for (const deleted of check.selection.deleted) tools.remove(join(tested, deleted));
    }
    if (helperReplay !== undefined) helperReplay.files.materializeTestHelpers(tested, helperReplay.overlays);
    const setupRun = await tools.setup(setup, tested);
    if (setupRun.exitCode !== 0) {
      evidence = invalid("worktree setup failed");
      log = setupRun.stdout + setupRun.stderr;
    } else {
      if (helperReplay !== undefined) helperReplay.files.verifyMaterializedTestHelpers(tested, helperReplay.overlays);
      if (legacyReplay !== undefined) legacyReplay.files.verifyLegacyInputs(tested, legacyReplay.identity);
      const pending = join(temporary, "selection.json");
      const report = join(temporary, "result.json");
      writeJson(pending, { ...check.selection, mode: check.mode, expected: check.expected, missingModules: check.missingModules,
        ...(legacy === undefined ? {} : { legacyWitnessPaths: legacy.inputs.witnessPaths }) });
      const ran = await tools.worker(tested, pending, report);
      log = ran.stdout + ran.stderr;
      if (helperReplay !== undefined) helperReplay.files.verifyMaterializedTestHelpers(tested, helperReplay.overlays);
      if (legacyReplay !== undefined) legacyReplay.files.verifyLegacyInputs(tested, legacyReplay.identity);
      if (ran.exitCode !== 0 || !tools.exists(report)) {
        evidence = invalid(`focused Vitest worker failed (exit ${String(ran.exitCode)})`);
      } else {
        const result = decodeWorkerResult(readJson(report));
        if (result === undefined) evidence = invalid("focused Vitest worker returned incomplete evidence");
        else {
          ({ evidence, selected } = result);
          if (legacy !== undefined && !exactLegacyProof(legacy, evidence, selected, check.expected)) {
            evidence = invalid(evidence.problem ?? "legacy registered test or assertion inventory differs from the committed proof");
          }
        }
      }
    }
  } catch (error) {
    evidence = invalid(`replay worktree failed: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    if (tools.exists(tested)) {
      try {
        git(["worktree", "remove", "--force", tested]);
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
  if (reusable && canReuse(check, evidence) && (legacy === undefined || evidence.status === "red")) {
    tools.mkdir(dirname(cache));
    const pending = `${cache}.${String(tools.pid)}.tmp`;
    writeJson(pending, { key: input, evidence, log, selected, ...(legacy === undefined ? {} : { legacy }) });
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

const legacyInputsName = "replay-legacy-inputs.json";

function legacyPhaseFileExists(tools: PhaseTools, current: string, dir: string, name: string): boolean {
  const filename = join(dir, name);
  if (tools.exists(filename) || tools.hasCommittedHelperFile?.(current, relative(tools.root, filename)) === true) return true;
  try {
    return tools.readHelperWorking?.(filename) !== undefined;
  } catch {
    // A supplied entry that cannot be read still requires legacy admission.
    return true;
  }
}

async function checkLegacyPhase(request: PhaseRequest, current: string, dir: string, tools: PhaseTools): Promise<void> {
  const { feature, phase, setup, patterns } = request;
  const { root, git, runCheck, emit } = tools;
  const { committedLegacyFile, legacyProducerWitnesses, resolveLegacyInputs, resolveLegacyWitnesses } = await import("../lib/story-legacy-inputs.ts");
  const phaseFile = (name: string, at = current) => committedLegacyFile(git, at, join(relative(root, dir), name));
  const committed = (name: string, at = current) => {
    const file = phaseFile(name, at);
    if (file === undefined) throw new Error(`expected committed ${name}`);
    return file;
  };
  const matchesCheckout = (name: string, contents: string | undefined) => {
    const file = join(dir, name);
    const working = tools.readHelperWorking === undefined
      ? (tools.exists(file) ? tools.read(file) : undefined) : tools.readHelperWorking(file);
    if (working !== contents) throw new Error(`working ${name} differs from the committed candidate`);
  };
  const rejected = (problem: string): CheckResult => ({ evidence: invalid(problem), input: storyEvidenceKey({ current, phase, problem }),
    seconds: 0, resumed: false, selected: [] });
  const scopeText = committed("test-scope.txt").contents;
  const causalDirective = /^[\t ]*shared-test-input(?:[\t ]|$).*$/mu;
  const headScope = parseScope(scopeText);
  const problems: string[] = [];
  let base: string | undefined;
  let upstream: string | undefined;
  let replayBase: string | undefined;
  const reds: (CheckResult & { label: string; sha: string; exit_code: number })[] = [];
  let onBase: CheckResult;

  try {
    const baseText = committed("base.sha").contents;
    base = revision(git, baseText.trim());
    matchesCheckout("base.sha", baseText);
    matchesCheckout("test-scope.txt", scopeText);
    const descriptor = committed(legacyInputsName);
    matchesCheckout(legacyInputsName, descriptor.contents);
    if (legacyPhaseFileExists(tools, current, dir, helperDescriptorName)
      || legacyPhaseFileExists(tools, current, dir, "replay-resolutions.json") || causalDirective.test(scopeText)
      || headScope.ciOnly.length !== 0 || headScope.implementationStories.size !== 0) {
      throw new Error("legacy replay requires ordinary scope without overlapping replay declarations");
    }
    const headEntries = scopeText.split(/\r?\n/u).map((line) => line.trim())
      .filter((line) => line !== "" && !line.startsWith("#"));
    if (headEntries.length !== new Set(headEntries).size) throw new Error("duplicate legacy head test-scope entry");
    if (legacyPhaseFileExists(tools, current, dir, "scaffold.sha") || legacyPhaseFileExists(tools, current, dir, "tdd-exempt.md")) {
      throw new Error("legacy replay requires an ordinary phase without a scaffold or exemption");
    }
    const history = committed("red-commits").contents;
    matchesCheckout("red-commits", history);
    const redRecords = parseRecords(history);
    const [record] = redRecords;
    if (redRecords.length !== 1 || record?.name !== "phase") throw new Error("expected one ordinary phase red record");
    const red = revision(git, record.sha);
    const { checkCommits, logFormat, parseLog } = await import("./signoff.ts");
    const commits = parseLog(git(["log", "-1", "--no-show-signature", `--format=${logFormat}`, red, "--"]));
    const [producer] = commits;
    const old = producer?.parents[0];
    if (commits.length !== 1 || producer?.hash !== red || producer.parents.length !== 1 || old === undefined) {
      throw new Error("legacy producer must have exactly one parent");
    }
    if (checkCommits([producer]).length !== 0) throw new Error("legacy producer needs exact author sign-off");
    if (base === red || !ancestor(git, base, red) || !ancestor(git, red, current) || !testsOnly(git, old, red, patterns, feature)) {
      throw new Error("legacy producer must be a tests-only red between the original base and candidate");
    }
    const pin = phaseFile("replay-upstream.sha")?.contents;
    matchesCheckout("replay-upstream.sha", pin);
    if (pin !== undefined) {
      upstream = revision(git, pin.trim());
      if (!matchesSharedMain(git, upstream) || ancestor(git, red, upstream)) {
        throw new Error("replay-upstream.sha must pin main integrated into HEAD without the phase's red commits");
      }
    }
    replayBase = replayRevision(git, base, upstream);
    const inputs = resolveLegacyInputs(git, { producer: red, candidate: current, base, replayBase, upstream }, descriptor, committed("test-scope.txt", red));
    if (headScope.extra.length !== 6 || !headScope.extra.every((path) => /^packages\/[\w.-]+\/test\/(?:[\w.-]+\/)*[\w.-]+\.(?:test|spec)\.[cm]?[jt]sx?$/u.test(path))
      || !inputs.witnessPaths.every((path) => headScope.extra.includes(path))) {
      throw new Error("committed head test-scope.txt must name six ordinary files including the producer witnesses");
    }
    const producerScope: PhaseScope = { extra: inputs.witnessPaths, ciOnly: [], implementationStories: new Set() };
    const legacy = { inputs, witnesses: legacyProducerWitnesses(git, inputs) };
    const result = await runCheck({ mode: "red", revision: red, selection: selection(old, red, patterns, producerScope, tools),
      expected: [], missingModules: [], log: join(dir, "check-red-phase.log"), legacy }, setup);
    reds.push({ label: "phase", sha: red, exit_code: expectedStatus(result), ...result });
    if (!exactLegacyProof(legacy, result.evidence, result.selected, [])) {
      throw new Error(result.evidence.problem ?? "producer did not reach all four assertions in the committed scope");
    }
    const witnesses = resolveLegacyWitnesses(git, inputs);
    const scopedPaths = inputs.witnessPaths.map((path) => `:(literal)${path}`);
    const finalLegacy = { inputs, witnesses, selected: result.selected };
    onBase = await runCheck({ mode: "base", revision: replayBase, overlay: current, selection: selection(replayBase, current, scopedPaths, producerScope, tools),
      expected: result.evidence.assertions, missingModules: [], log: join(dir, "check-final-tests-on-base.log"),
      legacy: finalLegacy }, setup);
    if (!exactLegacyProof(finalLegacy, onBase.evidence, onBase.selected, result.evidence.assertions)) {
      onBase = { ...onBase, evidence: invalid(onBase.evidence.problem ?? "base did not reproduce all four committed producer assertions") };
    }
  } catch (error) {
    onBase = rejected(`${legacyInputsName}: ${errorMessage(error)}`);
    tools.writeCheckLog?.(join(dir, "check-final-tests-on-base.log"), `${JSON.stringify({ mode: "base", revision: replayBase, ...onBase })}\n`);
  }
  const finalPaths = headScope.extra.map((path) => `:(literal)${path}`);
  const headSelection = base === undefined ? { changed: headScope.extra, deleted: [], changedLines: {}, extra: headScope.extra }
    : selection(base, current, finalPaths, headScope, tools);
  const head = await runCheck({ mode: "head", revision: current, selection: headSelection,
    expected: [], missingModules: [], log: join(dir, "check-head.log") }, setup);
  const atHead = head.evidence.status === "green" && (headScope.extra.length !== 6 || !exactLegacyFiles(head.selected, headScope.extra))
    ? { ...head, evidence: invalid("HEAD did not complete all six committed test-scope.txt entries") } : head;
  const baseExit = expectedStatus(onBase);
  const headExit = expectedStatus(atHead);
  if (baseExit !== 1) problems.push(`final tests on base: ${onBase.evidence.problem ?? "no failing assertion"}`);
  if (headExit !== 0) problems.push(`final tests on HEAD: ${atHead.evidence.problem ?? "tests failed"}`);
  emit({ phase, status: problems.length === 0 ? "pass" : "fail", base, head: current, red_commits: reds,
    ...(upstream === undefined ? {} : { replay_upstream: upstream, replay_base: replayBase }),
    final_tests_on_base_exit: baseExit, final_tests_on_scaffold_exit: null, head_exit: headExit, problems,
    focused: { base: onBase, scaffold: null, head: atHead, fixes: [] },
  }, join(dir, "tdd-check.json"));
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

  if (legacyPhaseFileExists(tools, current, dir, legacyInputsName)) {
    await checkLegacyPhase(request, current, dir, tools);
    return;
  }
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
  if (helpers === undefined && tools.exists(exemption) && redRecords.length === 0) {
    if (ciOnly.length > 0) throw new Error("ci-only scope requires recorded local proof");
    if (implementationStories.size > 0) throw new Error("implementation-story scope requires recorded local proof");
    emit({ phase, status: "exempt", reason_file: exemption, head: current }, out);
    return;
  }
  const scaffoldFile = join(dir, "scaffold.sha");
  const scaffold = tools.exists(scaffoldFile) ? revision(git, tools.read(scaffoldFile).trim()) : undefined;
  const problems: string[] = [];
  if (!ancestor(git, base, current)) problems.push("base is not in the history of HEAD");
  if (scaffold !== undefined && (!ancestor(git, base, scaffold) || !ancestor(git, scaffold, current))) problems.push("scaffold is not between base and HEAD");
  if (redRecords.length === 0) problems.push("no red commit recorded (red.sh) and no tdd-exempt.md");
  const reds = [];
  const fixProofs: { label: string; base: string; expected: readonly Assertion[] }[] = [];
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
      ...(suppliesHelper ? { exactProducerRevision: true } : {}),
      expected: [], missingModules: [], log: join(dir, `check-red-${name}.log`) }, setup);
    const code = expectedStatus(result);
    if (code !== 1) problems.push(`red commit ${name}: ${result.evidence.problem ?? "no failing assertion"}`);
    else if (helperScopeMatches) producers.set(name, { revision: red, selection: redSelection, result });
    const assertions = result.evidence.assertions;
    if (name === "phase") phaseAssertions = assertions;
    else fixProofs.push({ label: name, base: git(["rev-parse", `${red}^`]).trim(), expected: assertions });
    for (const assertion of assertions) discovered.set(assertionKey(assertion), assertion);
    reds.push({ label: name, sha: red, exit_code: code, ...result });
  }

  const replayBase = replayRevision(git, base, upstream);
  const replayScaffold = scaffold === undefined ? undefined : replayRevision(git, scaffold, upstream);
  const finalSelection = selection(replayBase, current, patterns, phaseScope, tools);
  const headSelection = ciOnly.length === 0 ? finalSelection : { ...finalSelection, ciOnly };
  const expected = [...discovered.values()];
  const missingModules = replayScaffold === undefined ? [] : trackedDiff(git, replayBase, replayScaffold, "A");
  const settled = async (kind: Check["mode"], tested: string, name: string, assertions: readonly Assertion[], redLabel?: string): Promise<CheckResult> => {
    let check: Check = {
      mode: kind, revision: tested, overlay: kind === "head" ? undefined : current,
      selection: kind === "head" ? headSelection : finalSelection, expected: assertions,
      missingModules, log: join(dir, name),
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
    const result = await settled("fix", replayRevision(git, proof.base, upstream), `check-final-tests-on-${proof.label}-base.log`, proof.expected, proof.label);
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
  emit({
    phase, status: problems.length === 0 ? "pass" : "fail", base, head: current, red_commits: reds,
    ...(upstream === undefined ? {} : { replay_upstream: upstream, replay_base: replayBase }),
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
    setup: (command, cwd) => runTool("bash", ["-c", command], cwd, environment),
    // Stryker disable next-line all: process boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "runs real clean-worktree red, base and green checks and refuses malformed cache reuse"
    worker: (cwd, input, output) => runTool(process.execPath, [path, "worker", input, output], cwd, environment),
  };
  // Stryker disable next-line BlockStatement,CallExpression: process stdout boundary, covered by gates/test/integration/test-workflow-evidence.test.ts "prints invalid red labels and sends invalid worker commands to stderr with exit 2"
  const emit: PhaseTools["emit"] = (value, filename) => { emitStoryReport(value, filename, console.log, redact); };
  const [, , ...args] = process.argv;
  await runStoryCommand(args, {
    root, git, emit,
    phase: (request) => checkPhase(request, {
      ...storyFiles, root, emit, git: (args, input) => git(args, root, input), writeCheckLog: checkTools.writeLog,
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
