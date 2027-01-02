// Focused red/green evidence for the repository's installed and source Spec Kit story extension.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { accessSync, closeSync, constants, existsSync, fstatSync, ftruncateSync, lstatSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, readlinkSync, readSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import type { BigIntStats } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { delimiter, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import type { Vitest } from "vitest/node";
import { runTool } from "../lib/spawn.ts";
import type { ToolRun } from "../lib/spawn.ts";
import { browserIdentity, checkKey as phaseCacheKey, testHelperIdentities } from "../lib/story-cache.ts";
import type { LegacyCheckIdentity } from "../lib/story-legacy-inputs.ts";
import {
  decodeReplayDeclaration,
  matchesReplayLiveMainRecord,
  requireCommittedReplayBlob,
  requireCommittedReplayBlobSize,
  requireReplayConflictTranscript,
  requireReplayHttpsOrigin,
} from "../lib/story-replay-resolution.ts";
import type { FixReplacement, FixResolution } from "../lib/story-replay-resolution.ts";
import { collateralTestIdentity, exactStoryCases, plannedStoryResults, selectStoryTests } from "../lib/story-selection.ts";
import type { StoryMode } from "../lib/story-selection.ts";
import type { TestHelperDeclaration, TestHelperOverlay, TestHelperOverlayIdentity } from "../lib/story-test-overlay.ts";
import { assertionKey, classifyStoryEvidence, decodeCachedEvidence, decodeStoryObservation, decodeWorkerResult, sameInventory, storyEvidenceKey } from "../lib/test-evidence.ts";
import type { Assertion, AssertionSource, StoryEvidence, StoryObservation, TestFile } from "../lib/test-evidence.ts";
import { projectLineage } from "../lib/story-lineage.ts";
import { testFile, testRun, withVitest } from "../lib/vitest-run.ts";

interface Selection {
  readonly changed: readonly string[];
  readonly deleted: readonly string[];
  readonly extra: readonly string[];
  readonly ciOnly?: readonly string[];
  readonly causal?: true;
  readonly changedLines: Readonly<Record<string, readonly { start: number; end: number }[]>>;
}

interface FixtureChange {
  readonly path: string;
  readonly oldBlob: string;
  readonly newBlob: string;
}

interface CausalCheck {
  readonly comparator: string;
  readonly fixtures: readonly FixtureChange[];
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
  readonly legacy?: LegacyCheckIdentity;
  readonly trackedHead?: "legacy";
  readonly causal?: CausalCheck;
}

interface WorkerInput extends Selection {
  readonly mode: Check["mode"];
  readonly capture?: "discovery" | "observation";
  readonly expectedInventory?: readonly TestFile[];
  readonly cacheDir?: string;
  readonly expected: readonly Assertion[];
  readonly missingModules: readonly string[];
  readonly legacyWitnessPaths?: readonly string[];
}

interface CheckResult {
  readonly evidence: StoryEvidence;
  readonly input: string;
  readonly seconds: number;
  readonly resumed: boolean;
  readonly testHelperOverlays?: readonly TestHelperOverlayIdentity[];
  readonly selected: readonly TestFile[];
  readonly legacy?: LegacyCheckIdentity;
  readonly causal?: {
    readonly comparator: string;
    readonly fixtures: readonly FixtureChange[];
    readonly generatedInputs: string;
    readonly heldInputs: string;
    readonly snapshots: readonly { readonly arm: string; readonly tree: string; readonly cases: ReturnType<typeof observedCases> }[];
  };
}

type WorkerContext = Pick<Vitest, "globTestSpecifications" | "runTestSpecifications">;
type WorkerResult = Pick<CheckResult, "evidence" | "selected"> | StoryObservation;
type WorkerRunner = (root: string, operation: (context: WorkerContext) => Promise<WorkerResult>, includeTaskLocation: boolean, cacheDir?: string) => Promise<WorkerResult>;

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
  readonly workingBlob?: (cwd: string, file: string, oidLength: number) => TrackedBlob | undefined;
  readonly generatedInputs?: (cwd: string, tracked: ReadonlySet<string>, held: boolean) => InputManifest;
  readonly swapFixture?: (cwd: string, fixture: FixtureChange) => void;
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
const legacyInputsName = "replay-legacy-inputs.json";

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
  return execFileSync("/usr/bin/git", args, { cwd, encoding: "utf8", input, maxBuffer: 32 * 1024 * 1024, stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"] });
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
  // Runner-only env must not leak into the vitest workers: checkReplayPhase reads
  // process.env.OCELLE_STORY_FULL_CI and the forced-lineage branch provokes git calls the
  // suite's strict doubles reject, and Spec Kit's feature resolution honours the
  // SPECIFY_FEATURE_* overrides, which would redirect the suite's temporary-repository
  // story scripts out of their fixtures. Capture the flag for the diagnostic, then scrub.
  const fullCI = process.env.OCELLE_STORY_FULL_CI === "1";
  delete process.env.OCELLE_STORY_FULL_CI;
  delete process.env.SPECIFY_FEATURE_DIRECTORY;
  delete process.env.SPECIFY_FEATURE_NO_PERSIST;
  const result = await runVitest(root, async (context) => {
    const specs = await context.globTestSpecifications();
    const inventory = specs.map((spec) => ({ ...testFile(root, spec), spec }));
    const plan = selectStoryTests(inventory, input);
    if ("problem" in plan) return { evidence: invalid(plan.problem), selected: [] };
    // Vitest discovers projects concurrently. Dispatch both historical runs in committed witness order.
    const paths = input.legacyWitnessPaths;
    const ordered = paths === undefined ? plan.files : [...plan.files].sort((first, second) =>
      paths.indexOf(first.test.file) - paths.indexOf(second.test.file));
    const selected = ordered.map(({ test: { project, file } }) => ({ project, file }));
    if (input.capture === "discovery") return { evidence: { status: "green", assertions: [] }, selected };
    if (input.expectedInventory !== undefined && !sameInventory(input.expectedInventory, selected)) {
      return { evidence: invalid("causal observation inventory differs from discovery"), selected: [] };
    }
    const runnable = input.capture === "observation" ? [...plan.files].sort((first, second) =>
      first.test.project.localeCompare(second.test.project) || first.test.file.localeCompare(second.test.file)) : ordered;
    const selectedSpecs = runnable.map(({ test, cases }) => {
      if (cases !== undefined) test.spec.testNamePattern = exactStoryCases(cases);
      return test.spec;
    });
    if (paths !== undefined && !exactLegacyFiles(selected, paths)) {
      return { evidence: invalid("legacy registered test inventory differs from the committed scope"), selected };
    }
    const run = await context.runTestSpecifications(selectedSpecs);
    const reported = testRun(root, run.testModules, run.unhandledErrors, true);
    const tested = plannedStoryResults(reported, plan.files);
    if (input.capture === "observation") return { run: tested, selected, sources: {} };
    const { changedTests } = plan;
    const knownHelpers = [
      ...input.expected.map((assertion) => assertion.helper?.file),
      ...tested.files.flatMap((file) => file.tests.flatMap((test) => test.errors.map(({ helperFile }) => helperFile))),
    ].filter((file) => file !== undefined);
    const sourceFiles = new Set(changedTests);
    if (input.causal) {
      for (const { file } of input.expected) sourceFiles.add(file);
    }
    for (const helper of knownHelpers) sourceFiles.add(helper);
    const sources = [...sourceFiles].flatMap((file) => {
      const path = resolve(root, file);
      if (!path.startsWith(`${root}/`) || !storyFiles.exists(path)) return [];
      return [[file, storyFiles.read(path).split(/\r?\n/)] as const];
    });
    const classification = {
      run: tested,
      selected,
      changedTests,
      expected: input.expected,
      allowMissingModule: input.mode === "base",
      missingModules: input.missingModules,
      changedLines: input.changedLines,
      sources: Object.fromEntries(sources),
    };
    const evidence = classifyStoryEvidence(classification);
    if (fullCI && evidence.status === "invalid" && input.expected.length > 0) {
      // Diagnostic only: a second classification of the same observation, not a second execution
      // or a permissive verdict. It helps construct the exact projection for an independent review.
      const observed = classifyStoryEvidence({ ...classification, expected: [] });
      console.log("post-red diagnostic (not a verdict): " + JSON.stringify(observed));
    }
    return { evidence, selected };
  }, true, ...(input.cacheDir === undefined ? [] : [input.cacheDir]));
  writeJson(outputPath, result);
}

interface PhaseScope {
  readonly extra: readonly string[];
  readonly ciOnly: readonly string[];
  readonly implementationStories: ReadonlySet<string>;
  readonly shared: ReadonlyMap<string, readonly string[]>;
}

const implementationStoryPath = /^storybook\/stories\/(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)*[A-Za-z0-9_-][A-Za-z0-9._-]*\.stories\.ts$/;

const auditedInputs = new Set(["gates/test/fixtures/registry/ci.yml", "gates/test/fixtures/registry/gates.json"]);

function parseScope(contents: string | undefined): PhaseScope {
  const implementationStories = new Set<string>();
  const shared = new Map<string, string[]>();
  if (contents === undefined) return { extra: [], ciOnly: [], implementationStories, shared };
  const paths = contents.split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== "" && !line.startsWith("#"));
  const extra = new Set<string>();
  const ciOnly = new Set<string>();
  for (const line of paths) {
    if (/^shared-test-input(?:\s|$)/.test(line)) {
      const [, label, path, surplus] = line.split(/\s+/);
      if (label === undefined || !/^(?:phase|fix-\d+)$/.test(label) || path === undefined || surplus !== undefined) {
        throw new Error("shared-test-input requires a red label and one exact audited fixture path");
      }
      if (!auditedInputs.has(path)) throw new Error(`unaudited shared test input: ${path}`);
      const files = shared.get(label) ?? [];
      if (files.includes(path)) throw new Error(`duplicate shared test input: ${path}`);
      shared.set(label, [...files, path]);
      continue;
    }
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
  return { extra: [...extra], ciOnly: [...ciOnly], implementationStories, shared };
}

function scope(dir: string, tools: PhaseTools): PhaseScope {
  const filename = join(dir, "test-scope.txt");
  return parseScope(tools.exists(filename) ? tools.read(filename) : undefined);
}

function committedScope(dir: string, revision: string, tools: PhaseTools): PhaseScope {
  const file = relative(tools.root, join(dir, helperScopeName));
  const present = tools.hasCommittedHelperFile?.(revision, file);
  if (present === false) return parseScope(undefined);
  let recorded: string;
  try {
    recorded = tools.git(["show", `${revision}:${file}`]);
  } catch (error) {
    if (present === true) throw error;
    return parseScope(undefined);
  }
  return parseScope(recorded);
}

function redScope(dir: string, current: string, workingScope: PhaseScope, tools: PhaseTools): PhaseScope {
  const committed = committedScope(dir, current, tools);
  if (workingScope.shared.size !== 0 && committed.shared.size === 0) throw new Error("red requires committed causal scope");
  return committed.shared.size === 0 ? workingScope : committed;
}

function causalInput(paths: readonly string[], previous: string, current: string, git: PhaseTools["git"]): CausalCheck {
  const comparator = git(["rev-parse", previous]).trim();
  const before = trackedTree(git, comparator);
  const after = trackedTree(git, current);
  const fixtures = paths.map((path) => {
    const old = before.get(path);
    const next = after.get(path);
    if (old?.mode !== "100644" || next?.mode !== "100644" || old.oid === next.oid) {
      throw new Error(`shared test input must be an existing modified regular blob: ${path}`);
    }
    return { path, oldBlob: old.oid, newBlob: next.oid };
  });
  return { comparator, fixtures };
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

interface TrackedBlob {
  readonly mode: string;
  readonly oid: string;
}

type TrackedTree = ReadonlyMap<string, TrackedBlob>;

function trackedEntries(output: string, index = false): TrackedTree {
  const entries = new Map<string, TrackedBlob>();
  for (const entry of output.split("\0").filter(Boolean)) {
    const separator = entry.indexOf("\t");
    const path = entry.slice(separator + 1);
    const metadata = entry.slice(0, separator);
    const pattern = index
      ? /^(100644|100755|120000) ([a-f0-9]{40}|[a-f0-9]{64}) 0$/
      : /^(100644|100755|120000) blob ([a-f0-9]{40}|[a-f0-9]{64})$/;
    const match = pattern.exec(metadata);
    if (separator === -1 || match === null || isAbsolute(path)
      || path.split("/").some((part) => part === "." || part === ".." || part === "") || entries.has(path)) {
      throw new Error("invalid tracked snapshot entry");
    }
    // Both Git record formats require exactly two non-optional captures.
    const [, mode, oid] = match as RegExpExecArray & [string, string, string];
    entries.set(path, { mode, oid });
  }
  return entries;
}

function trackedTree(git: PhaseTools["git"], revision: string): TrackedTree {
  return trackedEntries(git(["ls-tree", "-rz", "--full-tree", revision]));
}

function sameBlob(actual: TrackedBlob | undefined, expected: TrackedBlob): boolean {
  return actual?.mode === expected.mode && actual.oid === expected.oid;
}

export function verifiedWorkingBlob(cwd: string, file: string, length: number): TrackedBlob | undefined {
  const path = resolve(cwd, file);
  if (!path.startsWith(`${cwd}/`) || realpathSync(dirname(path)) !== dirname(path)) return undefined;
  const stat = lstatSync(path);
  let mode: string;
  let bytes: Buffer;
  if (stat.isSymbolicLink()) {
    mode = "120000";
    bytes = readlinkSync(path, { encoding: "buffer" });
  } else if (stat.isFile()) {
    mode = stat.mode & 0o100 ? "100755" : "100644";
    bytes = readFileSync(path);
  } else return undefined;
  const oid = createHash(length === 64 ? "sha256" : "sha1").update(`blob ${String(bytes.length)}\0`).update(bytes).digest("hex");
  return { mode, oid };
}

function verifyTrackedInput(
  tools: CheckTools, cwd: string, index: TrackedTree, working: TrackedTree, deleted: readonly string[],
  kind: "causal" | "legacy" = "causal",
): void {
  const staged = trackedEntries(tools.git(["ls-files", "--stage", "-z"], cwd), true);
  if (staged.size !== index.size || [...index].some(([path, blob]) => !sameBlob(staged.get(path), blob))) {
    throw new Error(`${kind} replay tracked index differs from the candidate`);
  }
  // A deleted overlay path can be absent from both the tested revision and the final tree.
  for (const file of deleted) {
    if (lstatSync(join(cwd, file), { throwIfNoEntry: false }) !== undefined) {
      throw new Error(`${kind} replay deleted path reappeared: ${file}`);
    }
  }
  for (const [path, blob] of working) {
    let actual: TrackedBlob | undefined;
    try {
      actual = tools.workingBlob?.(cwd, path, blob.oid.length);
    } catch {
      throw new Error(`cannot verify ${kind} replay tracked snapshot: ${path}`);
    }
    if (!sameBlob(actual, blob)) throw new Error(`${kind} replay tracked snapshot differs at ${path}`);
  }
}

/** Compare only the pinned pnpm clock fields across independent installs. Keep the installed bytes intact. */
function setupComparisonBytes(path: string, bytes: Buffer): Buffer {
  if (path === "node_modules/.modules.yaml") {
    return Buffer.from(bytes.toString().replace(/^( {2}"prunedAt": )"[^"\r\n]+"(?=,?$)/m, '$1"<clock>"'));
  }
  if (path === "node_modules/.pnpm-workspace-state-v1.json") {
    return Buffer.from(bytes.toString()
      .replace(/^( {2}"lastValidatedTimestamp": )\d+(?=,?$)/m, (_field, prefix: string) => `${prefix}0`)
      .replace(/^( {4}"recordedAtNs": | {8}"(?:mtimeNs|ctimeNs)": )\d+(?=,?$)/gm, (_field, prefix: string) => `${prefix}0`));
  }
  return bytes;
}

interface InputStamp {
  readonly identity?: string;
  readonly fingerprint: string;
}

type InputManifest = ReadonlyMap<string, InputStamp>;

export function changedInput(before: InputManifest, after: InputManifest, swapped?: ReadonlySet<string>): string | undefined {
  const paths = new Set([...before.keys(), ...after.keys()]);
  return [...paths].find((path) => {
    const first = before.get(path);
    const second = after.get(path);
    return first?.identity !== second?.identity || (!swapped?.has(path) && first?.fingerprint !== second?.fingerprint);
  });
}

export function repositoryInputs(repository: string, cwd: string, tracked: ReadonlySet<string>, held: boolean): InputManifest {
  return generatedInputManifest(cwd, tracked, join(repository, "node_modules"), held);
}

export function generatedInputManifest(cwd: string, tracked: ReadonlySet<string>, installedModules: string, held: boolean): InputManifest {
  const dependencies = existsSync(installedModules) ? realpathSync(installedModules) : undefined;
  const workspacePackages = dependencies === undefined ? undefined : join(dirname(dependencies), "packages");
  const workspaceStorybook = dependencies === undefined ? undefined : join(dirname(dependencies), "storybook");
  const entries = new Map<string, InputStamp>();
  const sharedRoots = new Map<string, string>();
  const inside = (root: string, path: string): boolean => path === root || path.startsWith(`${root}/`);
  const registerLinkTarget = (target: string, file: string): void => {
    if (inside(cwd, target)) return;
    if (dependencies !== undefined && inside(dependencies, target)) {
      sharedRoots.set(dependencies, "<installed dependencies>");
      return;
    }
    if (workspacePackages !== undefined && inside(workspacePackages, target)) {
      const name = relative(workspacePackages, target).split("/", 1).join();
      sharedRoots.set(join(workspacePackages, name), `<installed workspace packages>/${name}`);
      return;
    }
    if (workspaceStorybook !== undefined && inside(workspaceStorybook, target)) {
      sharedRoots.set(workspaceStorybook, "<installed workspace storybook>");
      return;
    }
    throw new Error(`causal generated setup link leaves the checkout and installed dependencies: ${file}`);
  };
  const entry = (file: string, info: BigIntStats, type: string, bytes?: Buffer): void => {
    const mode = Number(info.mode & 0o7777n);
    const content = bytes === undefined ? undefined : createHash("sha256").update(bytes).digest("hex");
    const identity = held ? JSON.stringify([type, mode, ...[info.dev, info.ino, info.nlink, info.uid, info.gid].map(String)]) : undefined;
    const data = held ? [info.size, info.mtimeNs, info.ctimeNs].map(String) : [];
    entries.set(file, { fingerprint: JSON.stringify([mode, type, content, ...data]), ...(identity === undefined ? {} : { identity }) });
  };
  const walk = (directory: string, prefix: string, shared: boolean): void => {
    for (const name of readdirSync(directory).sort()) {
      if (!held && prefix === "" && name === ".git") continue;
      const path = join(directory, name);
      const file = prefix === "" ? name : `${prefix}/${name}`;
      const info = lstatSync(path, { bigint: true });
      const untracked = shared || !tracked.has(file);
      if (info.isDirectory()) {
        entry(file, info, "directory");
        walk(path, file, shared);
      } else if (info.isSymbolicLink()) {
        const target = existsSync(path) ? realpathSync(path) : resolve(dirname(path), readlinkSync(path));
        registerLinkTarget(target, file);
        entry(file, info, "link", untracked ? readlinkSync(path, { encoding: "buffer" }) : undefined);
      } else if (info.isFile()) {
        const bytes = untracked ? readFileSync(path) : undefined;
        entry(file, info, "file", held || bytes === undefined ? bytes : setupComparisonBytes(file, bytes));
      } else throw new Error(`causal generated setup input is not a regular file, directory, or link: ${file}`);
    }
  };
  entry(".", lstatSync(cwd, { bigint: true }), "directory");
  walk(cwd, "", false);
  for (const [path, label] of sharedRoots) {
    if (existsSync(path)) {
      entry(label, lstatSync(path, { bigint: true }), "directory");
      walk(path, label, true);
    }
  }
  return entries;
}

/** Replace the approved bytes in place without changing the index, path, or parent directory. */
export function swapCausalFixture(cwd: string, fixture: FixtureChange): void {
  const path = resolve(cwd, fixture.path);
  if (!path.startsWith(`${cwd}/`) || realpathSync(dirname(path)) !== dirname(path)) {
    throw new Error(`causal replay cannot substitute an aliased fixture: ${fixture.path}`);
  }
  const bytes = execFileSync("/usr/bin/git", ["--no-replace-objects", "cat-file", "blob", fixture.oldBlob], {
    cwd, maxBuffer: 32 * 1024 * 1024,
  });
  const fd = openSync(path, constants.O_WRONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = fstatSync(fd);
    if (!info.isFile() || info.nlink !== 1) throw new Error(`causal replay cannot substitute an aliased fixture: ${fixture.path}`);
    writeFileSync(fd, bytes);
    ftruncateSync(fd, bytes.length);
  } finally {
    closeSync(fd);
  }
}

function changedFixture(final: TrackedTree, causal: CausalCheck): string | undefined {
  return causal.fixtures.find(({ path, newBlob }) => !sameBlob(final.get(path), { mode: "100644", oid: newBlob }))?.path;
}

function controlTree(candidate: TrackedTree, parent: TrackedTree, causal: CausalCheck): TrackedTree {
  if (causal.fixtures.length === 0) throw new Error("causal replay has no shared test inputs");
  const control = new Map(candidate);
  for (const { path, oldBlob, newBlob } of causal.fixtures) {
    const before = parent.get(path);
    // A repeated path sees the already restored parent blob and fails the new-blob check.
    const after = control.get(path);
    if (!auditedInputs.has(path) || oldBlob === newBlob || before?.mode !== "100644" || after?.mode !== "100644"
      || before.oid !== oldBlob || after.oid !== newBlob) {
      throw new Error(`causal replay fixture object identity differs at ${path}`);
    }
    control.set(path, before);
  }
  return control;
}

function trackedSource(tree: TrackedTree, file: string, purpose: "consumer" | "assertion source"): TrackedBlob {
  const blob = tree.get(file);
  if (blob?.mode !== "100644" && blob?.mode !== "100755") {
    throw new Error(`causal ${purpose} ${file} must be a tracked regular source file`);
  }
  return blob;
}

function boundSources(
  observation: StoryObservation, tree: TrackedTree, expected: readonly Assertion[], shared: readonly string[], git: CheckTools["git"],
): StoryObservation {
  const files = new Set([
    ...observation.selected.map(({ file }) => file),
    ...expected.flatMap(({ helper }) => helper === undefined ? [] : [helper.file]),
    ...observation.run.files.flatMap(({ tests }) => tests.flatMap(({ errors }) => errors.flatMap(({ helperFile }) => helperFile === undefined ? [] : [helperFile]))),
    ...shared,
  ]);
  const sources = Object.fromEntries([...files].map((file) => {
    const blob = trackedSource(tree, file, "assertion source");
    return [file, git(["cat-file", "blob", blob.oid]).split(/\r?\n/)] as const;
  }));
  return { ...observation, sources };
}

function observedCases(observation: StoryObservation) {
  return observation.run.files.map(({ project, file, tests }) => ({
    project, file, cases: tests.map(({ name, startLine, state }) => ({ name, startLine, state })),
  }));
}

async function runCausalCheck(check: Check, causal: CausalCheck, setup: string, supplied: CheckTools): Promise<CheckResult> {
  const { replay } = check;
  const tools: CheckTools = replay === undefined ? supplied : {
    ...supplied, git: (args, cwd) => cwd === undefined ? replay.git(args) : replay.workerGit(args, cwd),
  };
  const started = tools.now();
  const input = storyEvidenceKey({ revision: check.revision, overlay: check.overlay, selection: check.selection, causal, setup });
  const temporary = tools.tempDir();
  const cwd = join(temporary, "checkout");
  const pending = join(temporary, "selection.json");
  const report = join(temporary, "result.json");
  const cacheDir = join(temporary, "cache");
  const transcript: string[] = [];
  let selected: readonly TestFile[] = [];
  let evidence: StoryEvidence;
  let proof: CheckResult["causal"];
  const removeCheckout = (): void => {
    tools.git(["worktree", "remove", "--force", cwd]);
  };
  try {
    const index = trackedTree(tools.git, check.revision);
    const candidate = new Map(index);
    if (check.overlay !== undefined) {
      const final = trackedTree(tools.git, check.overlay);
      const mismatch = changedFixture(final, causal);
      if (mismatch !== undefined) throw new Error(`overlay changed shared fixture ${mismatch}`);
      for (const file of check.selection.changed) {
        const blob = final.get(file);
        if (blob === undefined) throw new Error(`missing causal overlay path ${file}`);
        candidate.set(file, blob);
      }
      for (const file of check.selection.deleted) candidate.delete(file);
    }
    const comparator = trackedTree(tools.git, causal.comparator);
    const control = controlTree(candidate, comparator, causal);
    const tracked = new Set(candidate.keys());
    const fixturePaths = new Set(causal.fixtures.map(({ path }) => path));
    const manifest = (held: boolean): InputManifest => {
      const inputs = tools.generatedInputs?.(cwd, tracked, held);
      if (inputs === undefined) throw new Error("causal replay could not verify generated setup inputs");
      return inputs;
    };
    const heldManifest = (tree: TrackedTree): InputManifest => {
      verifyTrackedInput(tools, cwd, index, tree, check.selection.deleted);
      return manifest(true);
    };
    const verifyHeld = (before: InputManifest, after: InputManifest, swapped?: ReadonlySet<string>): void => {
      const changed = changedInput(before, after, swapped);
      if (changed !== undefined) throw new Error(`causal held inputs differ at ${changed}`);
    };

    const worker = async (
      name: string, capture: NonNullable<WorkerInput["capture"]>, expectedInventory?: readonly TestFile[],
    ): Promise<unknown> => {
      tools.remove(report);
      tools.remove(cacheDir, true);
      const workerInput: WorkerInput = {
        ...check.selection, capture, cacheDir, mode: check.mode, expected: check.expected, missingModules: check.missingModules,
        ...(expectedInventory === undefined ? {} : { expectedInventory }),
      };
      tools.writeJson(pending, workerInput);
      const ran = await tools.worker(cwd, pending, report, replay?.workerEnvironment);
      verifyResolvedFix(check, cwd, "after worker");
      transcript.push(`${capture} (${name})\n${ran.stdout}${ran.stderr}`);
      if (ran.exitCode !== 0 || !tools.exists(report)) throw new Error(`causal replay ${name} ${capture} did not complete`);
      return tools.readJson(report);
    };

    const prepare = async (name: "candidate" | "control", tree: TrackedTree) => {
      tools.git(["worktree", "add", "--quiet", "--detach", cwd, check.revision]);
      if (check.overlay !== undefined) {
        const paths = [...check.selection.changed, ...check.selection.deleted.filter((file) => index.has(file))];
        if (paths.length > 0) tools.git(["--literal-pathspecs", "restore", `--source=${check.overlay}`, "--worktree", "--", ...paths], cwd);
      }
      if (name === "control") {
        tools.git(["--literal-pathspecs", "restore", `--source=${causal.comparator}`, "--worktree", "--", ...causal.fixtures.map(({ path }) => path)], cwd);
      }
      verifyTrackedInput(tools, cwd, index, tree, check.selection.deleted);
      verifyResolvedFix(check, cwd, "before setup");
      const prepared = await tools.setup(setup, cwd, replay?.workerEnvironment);
      verifyResolvedFix(check, cwd, "after setup");
      transcript.push(`setup (${name})\n${prepared.stdout}${prepared.stderr}`);
      if (prepared.exitCode !== 0) throw new Error(`causal replay ${name} setup failed`);
      verifyTrackedInput(tools, cwd, index, tree, check.selection.deleted);
      const result = decodeWorkerResult(await worker(name, "discovery"));
      verifyTrackedInput(tools, cwd, index, tree, check.selection.deleted);
      if (result?.evidence.status !== "green") throw new Error(result?.evidence.problem ?? "causal discovery did not produce a selection");
      for (const { file } of result.selected) trackedSource(tree, file, "consumer");
      return { selected: result.selected, generated: manifest(false) };
    };

    const observe = async (
      name: "candidate" | "control", tree: TrackedTree, held: InputManifest, inventory: readonly TestFile[], sources: readonly string[],
    ): Promise<StoryObservation> => {
      verifyHeld(held, heldManifest(tree));
      const raw = await worker(name, "observation", inventory);
      verifyHeld(held, heldManifest(tree));
      const observation = decodeStoryObservation(raw);
      if (observation === undefined || !sameInventory(inventory, observation.selected)) {
        throw new Error(decodeWorkerResult(raw)?.evidence.problem ?? `causal replay ${name} observation differs from discovery`);
      }
      return boundSources(observation, tree, check.expected, sources, tools.git);
    };

    // Establish independent setup and discovery parity before either worker runs the cases.
    const firstControl = await prepare("control", control);
    removeCheckout();
    const preparedCandidate = await prepare("candidate", candidate);
    const changed = changedInput(firstControl.generated, preparedCandidate.generated);
    if (changed !== undefined) throw new Error(`causal generated setup inputs differ at ${changed}`);
    if (!sameInventory(firstControl.selected, preparedCandidate.selected)) {
      throw new Error("causal discovery candidate and control inventories differ");
    }

    const heldCandidate = heldManifest(candidate);
    const red = await observe("candidate", candidate, heldCandidate, preparedCandidate.selected, []);
    if (tools.swapFixture === undefined) throw new Error("causal replay could not substitute verified fixture blobs");
    for (const fixture of causal.fixtures) tools.swapFixture(cwd, fixture);
    const heldControl = heldManifest(control);
    verifyHeld(heldCandidate, heldControl, fixturePaths);
    const baseline = await observe("control", control, heldControl, firstControl.selected, Object.keys(red.sources));
    selected = red.selected;
    evidence = classifyStoryEvidence({
      ...red,
      control: baseline,
      // Classification checks membership only for files in the verified selection.
      changedTests: check.selection.changed,
      changedLines: check.selection.changedLines,
      expected: check.expected,
    });
    proof = {
      ...causal,
      generatedInputs: storyEvidenceKey([...preparedCandidate.generated]),
      heldInputs: storyEvidenceKey([...heldCandidate]),
      snapshots: [
        { arm: "candidate", tree: storyEvidenceKey([...candidate]), cases: observedCases(red) },
        { arm: "control", tree: storyEvidenceKey([...control]), cases: observedCases(baseline) },
      ],
    };
  } catch (error) {
    evidence = invalid(errorMessage(error));
  } finally {
    if (tools.exists(cwd)) {
      try {
        removeCheckout();
      } catch {
        // An interrupted setup may leave a worktree entry to prune.
      }
    }
    tools.remove(temporary, true);
  }
  const seconds = (tools.now() - started) / 1000;
  const fields = { evidence, input, seconds, resumed: false, selected, causal: proof };
  const safe = JSON.parse(safeLog(JSON.stringify(fields), temporary, tools.root)) as CheckResult;
  tools.writeLog(check.log, `${JSON.stringify({ mode: check.mode, revision: check.revision, ...safe })}\n${safeLog(transcript.join("\n"), temporary, tools.root)}`);
  return safe;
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

function exactLegacyProof(identity: LegacyCheckIdentity, evidence: StoryEvidence, selected: readonly TestFile[], expected: readonly Assertion[]): boolean {
  // The committed scope has two distinct witnesses. Require each selected project/file pair twice,
  // so the inventory comparison also proves the total of four assertions.
  if (evidence.status !== "red" || !exactLegacyFiles(selected, identity.inputs.witnessPaths)
    || !sameInventory([...selected, ...selected], evidence.assertions)) {
    return false;
  }
  if (identity.selected === undefined) return true;
  const keys = new Set(evidence.assertions.map(assertionKey));
  return JSON.stringify(selected) === JSON.stringify(identity.selected) && keys.size === expected.length
    && expected.every((assertion) => keys.has(assertionKey(assertion)));
}

function cachedLegacyProof(check: Check, record: Pick<CheckResult, "selected" | "legacy"> & { log: string }, evidence: StoryEvidence): boolean {
  if (check.legacy === undefined) return true;
  const header = JSON.parse(record.log.split("\n", 1)[0] ?? "") as { mode?: unknown; revision?: unknown; legacy?: unknown };
  const identity = JSON.stringify(check.legacy);
  return header.mode === check.mode && header.revision === check.revision && identity === JSON.stringify(header.legacy)
    && identity === JSON.stringify(record.legacy) && exactLegacyProof(check.legacy, evidence, record.selected, check.expected);
}

export async function runCheck(check: Check, setup: string, tools: CheckTools): Promise<CheckResult> {
  if (check.causal !== undefined) {
    if (check.testHelperOverlays !== undefined) throw new Error("a replay lane cannot combine causal inputs and historical test helpers");
    return runCausalCheck(check, check.causal, setup, tools);
  }
  const { root, git, readJson, writeJson } = tools;
  const started = tools.now();
  const helpers = check.testHelperOverlays;
  const { legacy } = check;
  const legacyReplay = legacy === undefined ? undefined : { identity: legacy, files: await import("../lib/story-legacy-inputs.ts") };
  const receipt = {
    ...(helpers === undefined ? {} : { testHelperOverlays: testHelperIdentities(helpers) }),
    ...(legacy === undefined ? {} : { legacy }),
  };
  const helperReplay = helpers === undefined ? undefined : {
    overlays: helpers, files: await import("../lib/story-test-overlay.ts"),
  };
  const { key, reusable: ordinaryCache } = tools.key(check, setup);
  const input = check.replay === undefined ? key : storyEvidenceKey({ coldReplay: check.replay.identity, key });
  // Discover the legacy producer's project names and assertion keys before reusing any base receipt.
  const verifyHead = check.selection.causal ?? (check.trackedHead !== undefined);
  const reusable = process.env.OCELLE_STORY_FULL_CI !== "1" && check.replay === undefined && !verifyHead && ordinaryCache && (legacy === undefined || check.mode === "base");
  const worktreeGit = check.replay?.git ?? git;
  const cache = join(root, "reports/story-evidence", `${input}.json`);
  try {
    const record = reusable ? readJson(cache) : null;
    const evidence = decodeCachedEvidence(record, input);
    if (evidence !== undefined && canReuse(check, evidence)) {
      // The decoder validates both fields before returning evidence.
      const cached = record as Pick<CheckResult, "selected" | "legacy"> & { log: string };
      if (!cachedLegacyProof(check, cached, evidence)) throw new Error();
      const { log, selected } = cached;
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
    if (legacyReplay !== undefined) {
      if (check.mode === "base") legacyReplay.files.restoreLegacyInputs(tested, (args) => git(args, tested), legacyReplay.identity);
      legacyReplay.files.verifyLegacyInputs(tested, legacyReplay.identity);
    } else if (check.overlay !== undefined) {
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
      const headTree = verifyHead ? trackedTree(git, check.revision) : undefined;
      if (headTree !== undefined) verifyTrackedInput(tools, tested, headTree, headTree, check.selection.deleted, check.trackedHead);
      verifyResolvedFix(check, tested, "after setup");
      if (helperReplay !== undefined) helperReplay.files.verifyMaterializedTestHelpers(tested, helperReplay.overlays);
      if (legacyReplay !== undefined) legacyReplay.files.verifyLegacyInputs(tested, legacyReplay.identity);
      const pending = join(temporary, "selection.json");
      const report = join(temporary, "result.json");
      writeJson(pending, { ...check.selection, mode: check.mode, expected: check.expected, missingModules: check.missingModules,
        ...(legacy === undefined ? {} : { legacyWitnessPaths: legacy.inputs.witnessPaths }) });
      const ran = workerEnvironment === undefined
        ? await tools.worker(tested, pending, report) : await tools.worker(tested, pending, report, workerEnvironment);
      log = ran.stdout + ran.stderr;
      if (headTree !== undefined) verifyTrackedInput(tools, tested, headTree, headTree, check.selection.deleted, check.trackedHead);
      verifyResolvedFix(check, tested, "after worker");
      if (helperReplay !== undefined) helperReplay.files.verifyMaterializedTestHelpers(tested, helperReplay.overlays);
      if (legacyReplay !== undefined) legacyReplay.files.verifyLegacyInputs(tested, legacyReplay.identity);
      if (ran.exitCode !== 0 || !tools.exists(report)) {
        evidence = invalid(`focused Vitest worker failed (exit ${String(ran.exitCode)})`);
      } else {
        const result = decodeWorkerResult(readJson(report));
        if (result === undefined) evidence = invalid("focused Vitest worker returned incomplete evidence");
        else ({ evidence, selected } = result);
        if (legacy !== undefined && evidence.status === "red" && !exactLegacyProof(legacy, evidence, selected, check.expected)) {
          evidence = invalid("legacy registered test or assertion inventory differs from the committed proof");
        }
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

function replayGitExecutable(): string {
  const searchPath = process.env.PATH;
  const invalidPath = "replay resolutions require an absolute Git search path";
  if (searchPath === undefined) throw new Error(invalidPath);
  for (const entry of searchPath.split(delimiter)) {
    if (!isAbsolute(entry)) throw new Error(invalidPath);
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
  const blob = requireCommittedReplayBlob(
    tools.bytes(["ls-tree", "--full-tree", "-z", revision, "--", `:(literal)${path}`]), path, expectedBlob,
  );
  requireCommittedReplayBlobSize(tools.git(["cat-file", "-s", blob]), limit);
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
  requireReplayConflictTranscript(transcript, rawTree, stages);
  const index = join(dir, "index");
  tools.execute(["read-tree", rawTree], 0, undefined, index);
  for (const { path, file, mode, blob, sha256 } of replacements) {
    const bytes = committedReplayBytes(tools, current, file, replacementLimit, blob);
    matchingWorkingReplay(cwd, file, bytes);
    if (digest(bytes) !== sha256) throw new Error("committed replacement byte digest disagrees");
    tools.execute(["update-index", "--add", "--cacheinfo", `${mode},${blob},${path}`], 0, undefined, index);
  }
  const tree = tools.execute(["write-tree"], 0, undefined, index).toString("utf8").trim();
  const comparePaths = (first: string, second: string): number => first.localeCompare(second, "en");
  const changedPaths = trackedDiff(tools.git, rawTree, tree, "").toSorted(comparePaths);
  const expectedPaths = replacements.map(({ path }) => path).toSorted(comparePaths);
  if (tree !== resolvedTree || !isDeepStrictEqual(changedPaths, expectedPaths)) {
    throw new Error("resolved tree or changed paths disagree");
  }
  return { snapshot: replaySnapshot(tools.git, tree, original, upstream), conflict: { exit: 1, sha256: digest(transcript) } };
}

export function openFixReplay(cwd: string, dir: string, current: string): FixReplay | undefined {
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
  const { upstream, fixes } = decodeReplayDeclaration(committed, objectFormat, relative(cwd, dir));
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
    requireReplayHttpsOrigin(origin);
  }
  const assertLive = (): void => {
    const ref = source.git(["-c", "protocol.allow=never", "-c", "protocol.https.allow=always", "-c", "protocol.file.allow=always",
      "-c", "http.followRedirects=false", "ls-remote", "--refs", "--exit-code", origin, "refs/heads/main"]);
    if (!matchesReplayLiveMainRecord(ref, upstream) || head(source.git) !== current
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

function legacyPhaseFileExists(tools: PhaseTools, current: string, dir: string, name: string): boolean {
  const filename = join(dir, name);
  return tools.exists(filename) || tools.hasCommittedHelperFile?.(current, relative(tools.root, filename)) === true;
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
    if ((tools.exists(file) ? tools.read(file) : undefined) !== contents) throw new Error(`working ${name} differs from the committed candidate`);
  };
  const rejected = (problem: string): CheckResult => ({ evidence: invalid(problem), input: storyEvidenceKey({ current, phase, problem }),
    seconds: 0, resumed: false, selected: [] });
  const scopeText = committed("test-scope.txt").contents;
  const headScope = parseScope(scopeText);
  const problems: string[] = [];
  let base: string | undefined;
  let upstream: string | undefined;
  let replayBase: string | undefined;
  const reds: (CheckResult & { label: string; sha: string; exit_code: number })[] = [];
  let onBase: CheckResult;
  let registeredHead: readonly TestFile[] | undefined;

  try {
    const baseText = committed("base.sha").contents;
    base = revision(git, baseText.trim());
    matchesCheckout("base.sha", baseText);
    matchesCheckout("test-scope.txt", scopeText);
    const descriptor = committed(legacyInputsName);
    matchesCheckout(legacyInputsName, descriptor.contents);
    if (legacyPhaseFileExists(tools, current, dir, helperDescriptorName) || legacyPhaseFileExists(tools, current, dir, fixReplayFile)
      || headScope.shared.size !== 0
      || headScope.ciOnly.length !== 0 || headScope.implementationStories.size !== 0) {
      throw new Error("legacy replay requires ordinary scope without overlapping replay declarations");
    }
    if (legacyPhaseFileExists(tools, current, dir, "scaffold.sha") || legacyPhaseFileExists(tools, current, dir, "tdd-exempt.md")) {
      throw new Error("legacy replay requires an ordinary phase without a scaffold or exemption");
    }
    const history = committed("red-commits").contents;
    matchesCheckout("red-commits", history);
    const redRecords = parseRecords(history);
    const [record] = redRecords;
    if (redRecords.length !== 1 || record?.name !== "phase") throw new Error("expected one ordinary phase red record");
    const red = revision(git, record.sha);
    const old = `${red}^`;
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
    if (!inputs.witnessPaths.every((path) => headScope.extra.includes(path))) throw new Error("committed head test-scope.txt omits a producer witness");
    const producerScope: PhaseScope = { ...headScope, extra: inputs.witnessPaths };
    const legacy = { inputs, witnesses: legacyProducerWitnesses(git, inputs) };
    const result = await runCheck({ mode: "red", revision: red, selection: selection(old, red, patterns, producerScope, tools),
      expected: [], missingModules: [], log: join(dir, "check-red-phase.log"), legacy }, setup);
    reds.push({ label: "phase", sha: red, exit_code: expectedStatus(result), ...result });
    if (!exactLegacyProof(legacy, result.evidence, result.selected, [])) {
      throw new Error(result.evidence.problem ?? "producer did not reach all four assertions in the committed scope");
    }
    // Each signed witness fixes the project and directory of its two overlay controls.
    registeredHead = result.selected.flatMap(({ project, file }) => [
      { project, file },
      { project, file: join(dirname(file), "dialog.test.ts") },
      { project, file: join(dirname(file), "drawer.test.ts") },
    ]);
    const witnesses = resolveLegacyWitnesses(git, inputs);
    const scopedPaths = inputs.witnessPaths.map((path) => `:(literal)${path}`);
    onBase = await runCheck({ mode: "base", revision: replayBase, overlay: current, selection: selection(replayBase, current, scopedPaths, producerScope, tools),
      expected: result.evidence.assertions, missingModules: [], log: join(dir, "check-final-tests-on-base.log"),
      legacy: { inputs, witnesses, selected: result.selected } }, setup);
  } catch (error) {
    onBase = rejected(`${legacyInputsName}: ${errorMessage(error)}`);
    tools.writeCheckLog?.(join(dir, "check-final-tests-on-base.log"), `${JSON.stringify({ mode: "base", revision: replayBase, ...onBase })}\n`);
  }
  const finalPaths = headScope.extra.map((path) => `:(literal)${path}`);
  const headSelection = base === undefined ? { changed: headScope.extra, deleted: [], changedLines: {}, extra: headScope.extra }
    : selection(base, current, finalPaths, headScope, tools);
  const head = await runCheck({ mode: "head", revision: current, selection: headSelection, trackedHead: "legacy",
    expected: [], missingModules: [], log: join(dir, "check-head.log") }, setup);
  const atHead = head.evidence.status === "green" && (headScope.extra.length !== 6 || !exactLegacyFiles(head.selected, headScope.extra)
    || (registeredHead !== undefined && !sameInventory(registeredHead, head.selected)))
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
    if (label === undefined || !/^(?:phase|fix-\d+)$/.test(label)) throw new Error("invalid red label");
    const old = `${current}^`;
    const recordedScope = redScope(dir, current, phaseScope, tools);
    const declared = recordedScope.shared.get(label);
    if (declared !== undefined) {
      const helpers = await helperReplay(current, dir, tools);
      if (helpers?.entries.some((entry) => entry.label === label) === true) {
        throw new Error("a replay lane cannot combine causal inputs and historical test helpers");
      }
    }
    if ([...recordedScope.shared.keys()].some((name) => name !== label && !records(dir, tools).some((record) => record.name === name))) {
      throw new Error("shared test input names an unknown red label");
    }
    const changedStory = changedImplementationStory(git, old, current, recordedScope.implementationStories);
    if (changedStory !== undefined) {
      emit({ phase, label, sha: current, tests_only: false, red: false, recorded: false, exit_code: 2,
        problem: `red commit changes a declared implementation story: ${changedStory}` });
      return;
    }
    const tests = testsOnly(git, old, current, patterns, feature);
    const log = join(dir, `red-${label}.log`);
    if (declared !== undefined && !tests) {
      emit({ phase, label, sha: current, tests_only: false, red: false, recorded: false, exit_code: 2,
        problem: "causal red commit changes non-test files" });
      return;
    }
    const causal = declared === undefined ? undefined : causalInput(declared, old, current, git);
    const scoped = selection(old, current, patterns, recordedScope, tools);
    const result = await runCheck({
      mode, revision: current, selection: causal === undefined ? scoped : { ...scoped, causal: true },
      expected: [], missingModules: [], log, ...(causal === undefined ? {} : { causal }),
    }, setup);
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

// A fresh comparison must account for both observations of every selected case.
// Directly changed assertions may also fail in the control, unlike data-only failures.
function verifyComparison(result: CheckResult, causal: CausalCheck, direct: ReadonlySet<string>): void {
  const proof = result.causal;
  if (result.resumed || result.evidence.assertions.length === 0 || proof?.comparator !== causal.comparator || !isDeepStrictEqual(proof.fixtures, causal.fixtures)) {
    throw new Error("missing or stale causal fixture comparison");
  }
  const [candidate, control] = proof.snapshots;
  if (candidate?.arm !== "candidate" || control?.arm !== "control" || proof.snapshots.length !== 2
    || !sameInventory(result.selected, candidate.cases) || !sameInventory(result.selected, control.cases)) {
    throw new Error("incomplete causal snapshot inventory");
  }
  const cases = (files: ReturnType<typeof observedCases>) => files.flatMap(({ project, file, cases }) =>
    cases.map(({ name, startLine, state }) => ({ project, file, test: name, startLine, state })));
  const tested = cases(candidate.cases);
  const compared = cases(control.cases);
  const identity = ({ project, file, test }: Assertion) => assertionKey({ project, file, test });
  const candidateCases = new Map(tested.map((row) => [identity(row), row]));
  const controlCases = new Map(compared.map((row) => [identity(row), row]));
  if (tested.length !== compared.length || tested.length !== candidateCases.size
    || tested.some((row) => row.startLine === undefined || controlCases.get(identity(row))?.startLine !== row.startLine)) {
    throw new Error("causal control case inventory differs");
  }
  for (const assertion of result.evidence.assertions) {
    const key = identity(assertion);
    if (candidateCases.get(key)?.state !== "failed"
      || (!direct.has(assertionKey(assertion)) && controlCases.get(key)?.state !== "passed")) throw new Error("unverified causal assertion");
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
  if (helpers?.entries.some(({ label }) => phaseScope.shared.has(label)) === true) {
    throw new Error("a replay lane cannot combine causal inputs and historical test helpers");
  }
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
  const comparisons = new Map<string, { causal: CausalCheck; direct: Set<string> }>();
  const consumers: TestFile[] = [];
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
    let helperScopeMatches = false;
    const suppliesHelper = helpers?.entries.some((entry) => entry.label === name) === true;
    if (suppliesHelper) {
      try {
        const originalScope = helpers.committed(red, helperScopeName);
        producerScope = parseScope(originalScope);
        if (producerScope.shared.has(name)) throw new Error("the helper producer declares causal inputs for this replay lane");
        helperScopeMatches = originalScope === helpers.scope;
      } catch (error) {
        problems.push(`red commit ${name}: cannot read its committed phase scope: ${errorMessage(error)}`);
        continue;
      }
    }
    const historical = suppliesHelper ? producerScope : committedScope(dir, red, tools);
    const paths = historical.shared.get(name);
    const causal = paths === undefined ? undefined : causalInput(paths, old, red, git);
    if (causal !== undefined) producerScope = historical;
    const changedStory = changedImplementationStory(git, old, red, producerScope.implementationStories);
    if (changedStory !== undefined) {
      problems.push(`red commit ${name} changes a declared implementation story: ${changedStory}`);
      continue;
    }
    const redSelection = selection(old, red, patterns, producerScope, tools);
    const result = await runCheck({ mode: "red", revision: red,
      selection: causal === undefined ? redSelection : { ...redSelection, causal: true },
      ...(causal === undefined ? {} : { causal }),
      ...cold, ...(suppliesHelper ? { exactProducerRevision: true } : {}),
      expected: [], missingModules: [], log: join(dir, `check-red-${name}.log`) }, setup);
    const code = expectedStatus(result);
    if (code !== 1) problems.push(`red commit ${name}: ${result.evidence.problem ?? "no failing assertion"}`);
    else if (helperScopeMatches) producers.set(name, { revision: red, selection: redSelection, result });
    else if (causal !== undefined) {
      try {
        // An overlay hunk cannot turn a historical data-only failure into a direct one.
        const direct = new Set(result.evidence.assertions.filter(({ file, source }) =>
          source !== undefined && redSelection.changedLines[file]?.some(({ start, end }) =>
            source.line >= start && source.line <= end)).map(assertionKey));
        verifyComparison(result, causal, direct);
        if (redSelection.extra.some((path) => !result.selected.some(({ file }) => file === path))) {
          throw new Error("missing historical consumer");
        }
        comparisons.set(name, { causal, direct });
        consumers.push(...result.selected);
      } catch (error) {
        problems.push(`red commit ${name}: ${errorMessage(error)}`);
      }
    }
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
  for (const [label, declared] of phaseScope.shared) {
    const committed = comparisons.get(label)?.causal.fixtures.map(({ path }) => path);
    if (!isDeepStrictEqual(new Set(committed), new Set(declared))) problems.push(`shared fixture declaration differs for ${label}`);
  }
  const fullCI = process.env.OCELLE_STORY_FULL_CI === "1";
  let headSelection: Selection = ciOnly.length === 0 || fullCI ? finalSelection : { ...finalSelection, ciOnly };
  if (comparisons.size > 0) {
    const final = trackedTree(git, current);
    for (const { causal } of comparisons.values()) {
      const mismatch = changedFixture(final, causal);
      if (mismatch !== undefined) problems.push(`HEAD changed shared fixture ${mismatch}`);
    }
    headSelection = { ...headSelection, causal: true,
      extra: [...new Set([...finalSelection.extra, ...consumers.map(({ file }) => file)])] };
  }
  const lineageFile = join(dir, "post-red-lineage.json");
  const lineagePath = relative(tools.root, lineageFile);
  const lineageText = tools.exists(lineageFile) ? tools.read(lineageFile) : undefined;
  let lineage: ReturnType<typeof projectLineage> | undefined;
  let lineageInputs: { phase: number; base: string; redCommits: {label: string;sha: string}[]; testFiles: {path:string;blob:string|null}[] } | undefined;
  if (lineageText !== undefined || fullCI) {
    const tree = trackedTree(git, current);
    const testFiles = [...new Set([...finalSelection.changed,...finalSelection.deleted,...finalSelection.extra])].sort()
      .map(path => ({path,blob:tree.get(path)?.oid ?? null}));
    lineageInputs = {phase:Number(phase),base,redCommits:reds.map(({label,sha}) => ({label,sha})),testFiles};
    if (lineageText !== undefined) {
      if (helpers !== undefined || comparisons.size > 0 || replay !== undefined || phaseScope.shared.size > 0) {
        throw new Error("post-red lineage cannot be combined with historical helper, causal fixture or fix-resolution replay");
      }
      if (problems.length > 0 || reds.some(r => r.exit_code !== 1)) throw new Error("post-red lineage requires every historical red to verify");
      if (git(["show", current + ":" + lineagePath]) !== lineageText) throw new Error("post-red lineage must be committed exactly at the candidate");
      lineage = projectLineage(JSON.parse(lineageText), {...lineageInputs,
        reds:reds.map(({label,sha,evidence}) => ({label,sha,assertions:evidence.assertions})),scaffold:scaffold !== undefined});
    }
  }
  const expected = lineage?.head ?? [...discovered.values()];
  const missingModules = replayScaffold === undefined ? [] : trackedDiff(git, replayBase, replayScaffold, "A");
  const settled = async (
    kind: Check["mode"], tested: string, name: string, assertions: readonly Assertion[], redLabel?: string,
    resolvedFixPaths?: readonly FixReplacement[],
  ): Promise<CheckResult> => {
    const comparison = comparisons.get(kind === "scaffold" ? "phase" : redLabel ?? kind);
    let check: Check = {
      mode: kind, revision: tested, overlay: kind === "head" ? undefined : current,
      selection: kind === "head" ? headSelection : finalSelection, expected: assertions,
      ...(comparison === undefined ? {} : { causal: comparison.causal, selection: { ...finalSelection, causal: true } }),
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
    const result = await runCheck(check, setup);
    if (comparison !== undefined && result.evidence.status === "red") {
      try {
        verifyComparison(result, comparison.causal, comparison.direct);
        if (!isDeepStrictEqual(new Set(result.evidence.assertions.map(assertionKey)), new Set(assertions.map(assertionKey)))) {
          throw new Error("causal overlay assertion identities differ");
        }
      } catch (error) {
        problems.push(`causal ${kind}: ${errorMessage(error)}`);
      }
    }
    return result;
  };
  const initialAssertions = phaseAssertions.length > 0 ? phaseAssertions : expected;
  const onBase = await settled("base", replayBase, "check-final-tests-on-base.log", lineage?.byLane.base ?? initialAssertions, "phase");
  const onScaffold = replayScaffold === undefined ? undefined : await settled("scaffold", replayScaffold, "check-final-tests-on-scaffold.log", lineage?.byLane.scaffold ?? initialAssertions);
  const fixes = [];
  for (const proof of fixProofs) {
    const resolved = replayResolutions?.find(({ label }) => label === proof.label);
    const tested = resolved?.snapshot ?? replayRevision(git, proof.base, upstream);
    const result = await settled("fix", tested, `check-final-tests-on-${proof.label}-base.log`, lineage?.byLane[proof.label] ?? proof.expected, proof.label, resolved?.replacements);
    if (expectedStatus(result) !== 1) problems.push(`final tests on ${proof.label} base: ${result.evidence.problem ?? "no failing assertion"}`);
    fixes.push({ label: proof.label, base: proof.base, ...result });
  }
  const atHead = await settled("head", current, "check-head.log", expected);
  if (consumers.some(({ project, file }) => !atHead.selected.some((entry) => entry.project === project && entry.file === file))) {
    problems.push("HEAD omitted a historical causal consumer");
  }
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
    ...(ciOnly.length === 0 || fullCI ? {} : { deferred_ci: ciOnly.map(collateralTestIdentity) }),
    ...(lineageInputs === undefined ? {} : { lineage_inputs: lineageInputs }),
    ...(lineage === undefined || lineageText === undefined ? {} : { post_red_lineage: {
      digest: digest(Buffer.from(lineageText)), reviewIds: lineage.reviewIds,
    } }),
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
    ...storyFiles, root, pid: process.pid, now: Date.now, key: checkKey, git, readJson, writeJson, rename: renameSync, workingBlob: verifiedWorkingBlob,
    generatedInputs: (cwd, tracked, held) => repositoryInputs(root, cwd, tracked, held),
    swapFixture: swapCausalFixture,
    // Stryker disable next-line all: process boundary, covered by gates-integration: gates/test/integration/story-redaction.test.ts "tdd-check.sh 1 after a green commit writes every check log and tdd-check.json, and prints it, with the placeholders and no line that matches the rule"
    writeLog: (filename, log) => { storyFiles.write(filename, redact(log)); },
    // Held checks read dependency link counts and ctimes, which must stay stable when another checkout installs packages.
    // Stryker disable next-line all: process boundary, covered by gates/test/integration/story-replay-setup.test.ts "isolates native dependency imports for cold HEAD and both causal setups"
    setup: (command, cwd, env = environment) => runTool("bash", ["-c", command], cwd, command === "pnpm run setup:offline" ? { ...env, PNPM_CONFIG_PACKAGE_IMPORT_METHOD: "copy" } : env),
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
