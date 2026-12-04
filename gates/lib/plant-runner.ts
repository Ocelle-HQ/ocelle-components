// Running one plant through its gate (FR-025, research.md R-10, contracts/plants.md): a new temporary directory, the
// plant's temporary repository built there in the gate's plant form, the gate's plant command with its placeholders
// filled in, run with the current Node for `node`, the plant's keyed locations resolved in the built tree (002
// contracts/gates.md § Keyed locations), and the directory removed again; plus the limit on gate runs at once. The decisions (which builder, which placeholder values, the output lines, the limit) are here and tested in
// process (gates/test/plant-runner.test.ts) with doubles for the tools; gates/bin/plants.ts gives the real ones.
import { createHash, randomBytes } from "node:crypto";
import { appendFileSync, writeFileSync } from "node:fs";
import { lstat, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, posix, resolve } from "node:path";
import { ciContractPath } from "./ci-checks-contract.ts";
import { formatFinding, oneLine } from "./findings.ts";
import type { GateResult } from "./findings.ts";
import { plantArgs } from "./plant-judge.ts";
import type { ExpectedFinding, Plant, PlantRun } from "./plant-judge.ts";
import { baselineName } from "./visual-verdict.ts";
import type { StoryTheme } from "./visual-verdict.ts";
import type { Gate, PlantForm } from "./registry.ts";
import { runTool } from "./spawn.ts";
import type { ToolRun } from "./spawn.ts";
import { pairLines, tokenLines } from "./token-source.ts";

/** What building a plant's temporary repository gives: its base commit and its record commits, where it has them. */
export interface BuiltRepo {
  readonly base?: string;
  readonly commits?: readonly string[];
}

/** The tools of the plant runner: the file system, the builders of each plant form, and gate processes. */
export interface RunnerTools {
  /** Makes a new empty temporary directory whose name starts with `prefix`. */
  readonly tempDir: (prefix: string) => Promise<string>;
  /** Removes a directory and everything in it. */
  readonly removeDir: (dir: string) => Promise<void>;
  /** Builds a plant (absolute path) into a directory, by plant form, as its parsed plant.json asks. */
  readonly build: Readonly<Record<PlantForm, (plant: string, into: string, spec: Plant) => Promise<BuiltRepo>>>;
  /** Runs a command in the repository root. */
  readonly run: (command: string, args: readonly string[], observationKey?: string) => Promise<ToolRun>;
  /** The executable that runs `node` (the current Node). */
  readonly node: string;
  /** Reads a file (absolute path); undefined when it does not exist. */
  readonly read: (path: string) => Promise<string | undefined>;
  /** The stylesheet text the generator of the repository at `root` produces from its token source. */
  readonly stylesheet: (root: string) => Promise<string>;
  /** The plant job's environment, for a visual plant's `{engine}` (006 research.md R-06). */
  readonly env?: Readonly<Record<string, string | undefined>>;
  /** The tools of the captures copy of a failing visual pass plant (006 research.md R-11); absent: no copy. */
  readonly visual?: VisualCopyTools;
  readonly observation?: PlantObservationSink;
}

type ObservationEnv = Readonly<Record<string, string | undefined>>;
export const plantGateObservationKey = "OCELLE_PLANTS_GATE_OBSERVATION_KEY";
const tokenPattern = /^[a-f0-9]{64}$/u;
const objectIdPattern = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;
const casePattern = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/u;
const digest = (value: string | Uint8Array): string => createHash("sha256").update(value).digest("hex");

export interface PlantCheckout {
  readonly commit: string;
  readonly tree: string;
  readonly parents: readonly string[];
}

export type PlantStage = "inputs" | "build" | "capture" | "render" | "audit" | "evaluate";

export interface PlantWork {
  readonly key: string;
  readonly outcome: string;
  readonly result: object;
}

export interface PlantGateObserver {
  readonly reach: (stage: PlantStage) => void;
  readonly observe: (work: PlantWork) => void;
  readonly finish: (result: GateResult) => void;
}

interface ObservationRequest {
  readonly checkout: PlantCheckout;
  readonly runId: number;
  readonly attempt: number;
  readonly jobId: number;
  readonly caseId: string;
  readonly inputDigest: string;
}

export interface PlantObservationSink {
  readonly caseId: string;
  readonly capture: (path: string, gate: string, into: string, key: string, run: PlantRun) => Promise<void>;
  readonly atomic: (path: string, gate: string, run: PlantRun) => Promise<void>;
  readonly complete: () => boolean;
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function positiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

export function isPlantCheckout(value: unknown): value is PlantCheckout {
  const oid = (id: unknown): boolean => typeof id === "string" && objectIdPattern.test(id);
  return object(value) && oid(value.commit) && oid(value.tree) && Array.isArray(value.parents) && value.parents.every(oid);
}

export function samePlantCheckout(actual: PlantCheckout, expected: PlantCheckout): boolean {
  return actual.commit === expected.commit && actual.tree === expected.tree && actual.parents.join(" ") === expected.parents.join(" ");
}

export async function currentPlantCheckout(root: string, env: ObservationEnv): Promise<PlantCheckout> {
  const git = await runTool("git", ["show", "-s", "--format=%H%n%T%n%P", "HEAD"], root, env);
  const [commit, tree, parents = ""] = git.stdout.split("\n");
  const checkout = { commit, tree, parents: parents.split(" ").filter(Boolean) };
  if (git.exitCode !== 0 || !isPlantCheckout(checkout)) throw new Error("cannot verify the tested Plants checkout");
  const status = await runTool("git", ["diff", "--quiet", "HEAD", "--"], root, env);
  if (status.exitCode !== 0) throw new Error("tested Plants checkout has changed tracked inputs");
  return checkout;
}

/** Compatibility digest for the v1 envelope, alongside a lossless fingerprint for the actual case fixture files. */
export async function plantInputDigests(root: string, caseId: string): Promise<{ inputDigest: string; inputBytesDigest: string }> {
  if (!casePattern.test(caseId)) throw new Error("invalid Plants observation case identity");
  const parent = `gates/plants/${caseId}`;
  const directory = join(root, parent);
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  if (entries.some((entry) => !entry.isFile() && !entry.isDirectory())) throw new Error(`${caseId}: case inputs must be regular files and directories`);
  const paths = entries.filter((entry) => entry.isFile()).map((entry) => `${entry.parentPath.slice(root.length + 1)}/${entry.name}`).sort();
  const files = await Promise.all(paths.map(async (path) => [path, await readFile(join(root, path))] as const));
  return {
    inputDigest: digest(JSON.stringify(files.map(([path, bytes]) => [path, bytes.toString("utf8")]))),
    inputBytesDigest: digest(JSON.stringify(files.map(([path, bytes]) => [path, bytes.byteLength, digest(bytes)]))),
  };
}

const journalPath = (root: string, key: string): string => join(root, `.ocelle-plant-observation-${key}.jsonl`);

/** The gate writes only to the per-invocation file in its own plant root. */
export function plantGateObserver(root: string, env: ObservationEnv): PlantGateObserver | undefined {
  const key = env[plantGateObservationKey];
  if (key === undefined) return undefined;
  if (!tokenPattern.test(key)) throw new Error("invalid Plants gate observation key");
  const path = journalPath(root, key);
  writeFileSync(path, `${JSON.stringify({ key })}\n`, { flag: "wx", mode: 0o600 });
  const append = (row: object): void => { appendFileSync(path, `${JSON.stringify(row)}\n`); };
  const reached = new Set<PlantStage>();
  let latest: PlantStage | undefined;
  return {
    reach: (stage) => {
      if (stage === latest) return;
      append({ stage });
      latest = stage;
      reached.add(stage);
    },
    observe: (work) => { append({ work }); },
    finish: (result) => {
      append({ gateExit: result.exit, terminalStage: latest, reachedStages: [...reached],
        findings: result.exit === 1 ? result.findings.map(formatFinding) : [],
        ...(result.exit === 2 ? { cause: oneLine(result.cause) } : {}) });
    },
  };
}

/** An explicit local request selects at most one plant and cannot publish for another checkout or case. */
export async function plantObservation(root: string, env: ObservationEnv): Promise<PlantObservationSink | undefined> {
  const source = env.OCELLE_PLANTS_OBSERVATION_REQUEST;
  const target = env.OCELLE_PLANTS_OBSERVATION_RECEIPT;
  if (source === undefined && target === undefined) return undefined;
  if (source === undefined || target === undefined || resolve(source) === resolve(target) || dirname(resolve(source)) !== dirname(resolve(target))
    || !(await lstat(source)).isFile()) throw new Error("Plants observation needs separate request and receipt files in one directory");
  const request = JSON.parse(await readFile(source, "utf8")) as unknown;
  if (!object(request) || request.schema !== "hosted-plants-observation/v1" || !isPlantCheckout(request.checkout)
    || !positiveInteger(request.runId) || !positiveInteger(request.attempt) || !positiveInteger(request.jobId)
    || typeof request.caseId !== "string" || !casePattern.test(request.caseId)
    || typeof request.inputDigest !== "string" || !tokenPattern.test(request.inputDigest)) throw new Error("invalid Plants observation request");
  const { checkout, runId, attempt, jobId, caseId, inputDigest }: ObservationRequest = {
    checkout: request.checkout, runId: request.runId, attempt: request.attempt, jobId: request.jobId, caseId: request.caseId, inputDigest: request.inputDigest,
  };
  const current = await currentPlantCheckout(root, env);
  if (!samePlantCheckout(current, checkout)) throw new Error("Plants observation tested checkout differs from the request");
  const inputs = await plantInputDigests(root, caseId);
  if (inputs.inputDigest !== inputDigest) throw new Error(`${caseId}: Plants observation input digest differs from the request`);
  let written = false;
  const publish = async (path: string, gate: string, run: PlantRun, terminal: Record<string, unknown>, work: readonly object[]) => {
    if (written || path !== `gates/plants/${caseId}` || !caseId.startsWith(`${gate}/`)) throw new Error("Plants observation case does not match the request");
    const notes = run.stderr.filter((line) => line !== terminal.cause);
    await writeFile(target, `${JSON.stringify({ schema: "hosted-plants-case-receipt/v1", checkout, runId, attempt, jobId, caseId, ...inputs,
      gateExit: run.exit, reachedStages: terminal.reachedStages, terminalStage: terminal.terminalStage, cause: terminal.cause,
      findings: terminal.findings, work, notes, stdout: run.stdout, stderr: run.stderr, commits: run.commits, expected: run.expected })}\n`, { flag: "wx", mode: 0o600 });
    written = true;
  };
  return {
    caseId,
    complete: () => written,
    capture: async (path, gate, into, key, run) => {
      const journal = journalPath(into, key);
      if (!(await lstat(journal)).isFile()) throw new Error(`${caseId}: Plants observation journal is not a regular file`);
      const rows = (await readFile(journal, "utf8")).trimEnd().split("\n").map((line) => JSON.parse(line) as unknown);
      const initial = rows.shift();
      const terminal = rows.pop();
      const stages: string[] = [];
      const work: Record<string, unknown>[] = [];
      for (const row of rows) {
        if (object(row) && typeof row.stage === "string") stages.push(row.stage);
        else if (object(row) && object(row.work) && typeof row.work.key === "string"
          && typeof row.work.outcome === "string" && object(row.work.result)) work.push(row.work);
        else throw new Error(`${caseId}: incomplete Plants gate observation`);
      }
      if (!object(initial) || initial.key !== key || !object(terminal) || terminal.gateExit !== run.exit
        || terminal.terminalStage !== stages.at(-1) || JSON.stringify(terminal.reachedStages) !== JSON.stringify([...new Set(stages)])
        || new Set(work.map((item) => item.key)).size !== work.length) {
        throw new Error(`${caseId}: Plants observation lacks a matching terminal gate result`);
      }
      await publish(path, gate, run, terminal, work);
    },
    atomic: (path, gate, run) => publish(path, gate, run, { reachedStages: ["inputs", "evaluate"], terminalStage: "evaluate",
      cause: run.exit === 2 ? run.stderr[0] : undefined, findings: run.stdout.filter((line) => line.indexOf(`: ${gate}: `) > 0) }, []),
  };
}

/** What the captures copy of a failing visual pass plant uses (006 research.md R-11). */
export interface VisualCopyTools {
  /** The plant's own story ids in its built root `into` (the plant at its absolute path). */
  readonly own: (into: string, plant: string) => Promise<readonly string[]>;
  /** Copies a file (absolute paths), making the directories it needs. */
  readonly copy: (from: string, to: string) => Promise<void>;
  /** The capture of one story-theme made alone in the root (two runs that agree), or undefined when none was made. */
  readonly captureAlone: (into: string, storyTheme: StoryTheme) => Promise<Uint8Array | undefined>;
  /** Reads a file's bytes (absolute path); undefined when it does not exist. */
  readonly readBytes: (path: string) => Promise<Uint8Array | undefined>;
  /** Writes a file (absolute path), making the directories it needs. */
  readonly write: (path: string, bytes: Uint8Array) => Promise<void>;
  /** Prints one line on the job's error output. */
  readonly note: (line: string) => void;
}

/** What key resolution reads of a plant's built tree (paths relative to it). */
export interface TreeView {
  readonly read: (path: string) => Promise<string | undefined>;
  readonly stylesheet: () => Promise<string>;
}

/** The keyed locations a plant may write, by repository path (002 contracts/gates.md § Keyed locations). */
const keyedPaths = {
  pairs: "packages/tokens/contrast/pairs.json",
  source: "packages/tokens/src/source.ts",
  overrides: "packages/tokens/src/overrides.ts",
  stylesheet: "packages/tokens/dist/tokens.css",
} as const;

/** The line a key resolves to in a file's text, or throws naming the key: none, or two for a token or pair key. */
function lineIn(location: string, lines: readonly number[]): number {
  const [line] = lines;
  if (line === undefined) throw new Error(`keyed location ${location} resolves to no line`);
  if (lines.length > 1) throw new Error(`keyed location ${location} resolves to ${String(lines.length)} lines`);
  return line;
}

/** The line of one keyed location in the built tree. */
async function resolveKey(location: string, path: string, key: string, view: TreeView): Promise<number> {
  if (path === keyedPaths.stylesheet) {
    return lineIn(location, [(await view.stylesheet()).split("\n").findIndex((line) => line.includes(key)) + 1].filter((line) => line > 0));
  }
  if (path !== keyedPaths.pairs && path !== keyedPaths.source && path !== keyedPaths.overrides) {
    throw new Error(`keyed location ${location} is not a keyed location (pairs.json, source.ts, overrides.ts or dist/tokens.css)`);
  }
  const parts = key.split("/");
  if (path === keyedPaths.pairs && parts.length !== 3) throw new Error(`keyed location ${location} is not <theme>/<fg>/<bg>`);
  const text = await view.read(path);
  if (text === undefined) throw new Error(`keyed location ${location}: ${path} is not in the plant's tree`);
  const [theme, fg, bg] = parts as [string, string, string];
  return lineIn(location, path === keyedPaths.pairs ? pairLines(text, theme, fg, bg) : tokenLines(text, key));
}

/**
 * Whether a finding's location is a keyed location to resolve: it holds `#`, and it is not the axe gate's location of
 * an exception entry, `storybook/a11y-exceptions.json#<index>` (006 contracts/gates.md § `axe`), which is literal.
 */
function isKeyed(location: string): boolean {
  return location.includes("#") && !location.startsWith("storybook/a11y-exceptions.json#");
}

/**
 * The expected findings with every keyed location (`<path>#<key>`, 002 contracts/gates.md § Keyed locations)
 * resolved to `<path>:<line>` in the built tree; throws naming a key that resolves to no line or, for a token or pair
 * key, to two.
 */
export async function resolveLocations(findings: readonly ExpectedFinding[], view: TreeView): Promise<ExpectedFinding[]> {
  const resolved: ExpectedFinding[] = [];
  for (const finding of findings) {
    if (!isKeyed(finding.location)) {
      resolved.push(finding);
      continue;
    }
    const at = finding.location.indexOf("#");
    const path = finding.location.slice(0, at);
    const line = await resolveKey(finding.location, path, finding.location.slice(at + 1), view);
    resolved.push({ ...finding, location: `${path}:${String(line)}` });
  }
  return resolved;
}

/** The message of a thrown value: an Error's message, anything else as text. */
export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Output text as lines, without empty ones. */
export function outputLines(text: string): string[] {
  return text.split("\n").filter((line) => line !== "");
}

/**
 * The placeholder values of a plant command: `{plant}`, the copy of a workspace plant; otherwise `{root}`, the
 * temporary repository, and `{base}`, the plant's own base if it sets one, else the repository's base commit.
 */
export function plantValues(form: PlantForm, into: string, built: BuiltRepo, plant: Plant): Record<string, string> {
  if (form === "workspace") return { plant: into };
  const base = plant.base ?? built.base;
  return base === undefined ? { root: into } : { root: into, base };
}

/**
 * Keeps a failing visual pass plant's captures of its own differs and missing-baseline story-themes in tree layout below
 * the repository: run 1's captures, or for a captureAlone plant captures made alone, each copied unless it equals the
 * committed baseline, which gives the freshness line instead (006 research.md R-11).
 */
async function keepCaptures(tools: VisualCopyTools, root: string, path: string, plant: Plant, into: string, run: PlantRun): Promise<void> {
  const failed = failedOwn(run.stdout, await tools.own(into, join(root, path)));
  const kept = join(root, keptPlantDir(path));
  for (const at of failed) {
    const file = baselineName(at.story, at.theme);
    if (plant.captureAlone !== true) {
      await tools.copy(join(into, "storybook/.visual/baselines", file), join(kept, file));
      continue;
    }
    const alone = await tools.captureAlone(into, at);
    if (alone === undefined) continue;
    const decision = aloneDecision(path, at, alone, await tools.readBytes(join(root, path, "tree/storybook/baselines", file)));
    if ("line" in decision) tools.note(decision.line);
    else await tools.write(join(kept, file), alone);
  }
}

/** Builds the plant's temporary repository, runs the gate's plant command on it, and removes the repository. */
export async function runPlant(tools: RunnerTools, root: string, gate: Gate, path: string, plant: Plant): Promise<PlantRun> {
  const into = await tools.tempDir(`ocelle-plant-${gate.id}-`);
  try {
    const built = await tools.build[gate.plantForm](join(root, path), into, plant).catch((error: unknown) => {
      throw new Error(`${path}: cannot build its temporary repository (${errorText(error)})`, { cause: error });
    });
    const engine = engineValue(plant, tools.env ?? {});
    const [command, ...args] = plantArgs(gate.plantCommand, { ...plantValues(gate.plantForm, into, built, plant), engine });
    const observation = tools.observation?.caseId === path.slice("gates/plants/".length) ? tools.observation : undefined;
    const observationKey = observation !== undefined && (gate.id === "visual" || gate.id === "axe") ? randomBytes(32).toString("hex") : undefined;
    const executable = command === "node" ? tools.node : String(command);
    const ran = await (observationKey === undefined ? tools.run(executable, args) : tools.run(executable, args, observationKey));
    const commits = built.commits === undefined ? {} : { commits: built.commits };
    const findings = plant.findings ?? [];
    const view: TreeView = { read: (file) => tools.read(join(into, file)), stylesheet: () => tools.stylesheet(into) };
    const expected = findings.some((finding) => isKeyed(finding.location))
      ? {
          expected: await resolveLocations(findings, view).catch((error: unknown) => {
            throw new Error(`${path}: ${errorText(error)}`, { cause: error });
          }),
        }
      : {};
    const run: PlantRun = { exit: ran.exitCode, stdout: outputLines(ran.stdout), stderr: outputLines(ran.stderr), ...commits, ...expected };
    // Only a gate run that reported findings (exit 1) built the Storybook and captured; exit 2 leaves nothing to keep.
    if (tools.visual !== undefined && gate.id === "visual" && plant.expect === "pass" && run.exit === 1) await keepCaptures(tools.visual, root, path, plant, into, run);
    if (observation !== undefined) {
      if (observationKey === undefined) await observation.atomic(path, gate.id, run);
      else await observation.capture(path, gate.id, into, observationKey, run);
    }
    return run;
  } finally {
    await tools.removeDir(into);
  }
}

/** A limit on how many tasks run at once: `limit(task)` starts `task` when one of `size` slots is free. */
export function limiter(size: number): <T>(task: () => Promise<T>) => Promise<T> {
  let running = 0;
  const waiting: (() => void)[] = [];
  const release = (): void => {
    running -= 1;
    waiting.shift()?.();
  };
  return async (task) => {
    if (running >= size) await new Promise<void>((resolve) => waiting.push(resolve));
    running += 1;
    return task().finally(release);
  };
}

/** How many gate runs start at once: half the processors (at least one), since a gate run starts its own workers. */
export function gateRunsAtOnce(processors: number): number {
  return Math.max(1, Math.floor(processors / 2));
}

/**
 * The `{engine}` value of a visual plant (006 research.md R-06): its plant.json `engine`, else
 * `$OCELLE_VISUAL_ENGINE`, else `both`; `missing` is the engine name `ocelle-no-such-engine`.
 */
export function engineValue(plant: Plant, env: Readonly<Record<string, string | undefined>>): string {
  if (plant.engine === "missing") return "ocelle-no-such-engine";
  const fromEnv = env.OCELLE_VISUAL_ENGINE;
  return plant.engine ?? (fromEnv === undefined || fromEnv === "" ? "both" : fromEnv);
}

/** Whether a plant needs a container engine: a visual plant whose engine is not host or missing (006 research.md R-07). */
export function needsEngine(gate: string, plant: Plant): boolean {
  return gate === "visual" && plant.engine !== "host" && plant.engine !== "missing";
}

/** What the plant job does with a plant: run it, skip it (`--skip-container`), or not run it (no container engine). */
export function containerDecision(gate: string, plant: Plant, options: { readonly skipContainer: boolean; readonly engines: boolean }): "run" | "skip" | "not-run" {
  if (gate !== "visual") return "run";
  if (options.skipContainer) return "skip";
  return needsEngine(gate, plant) && !options.engines ? "not-run" : "run";
}

/** The story-themes of a failing visual pass plant's own stories that its gate run reported differs or missing-baseline. */
export function failedOwn(stdout: readonly string[], own: readonly string[]): StoryTheme[] {
  const failed: StoryTheme[] = [];
  for (const line of stdout) {
    const match = /^([a-z0-9-]+--[a-z0-9-]+)\/(light|dark): visual: (?:differs|missing-baseline): /.exec(line);
    if (match !== null && own.includes(String(match[1]))) failed.push({ story: String(match[1]), theme: match[2] === "dark" ? "dark" : "light" });
  }
  return failed;
}

/** Where the plant job keeps a pass plant's captures, in tree layout below the repository (006 research.md R-11). */
export function keptPlantDir(plantPath: string): string {
  return `storybook/.visual/plants/${plantPath}/tree/storybook/baselines`;
}

/**
 * A capture made alone of a captureAlone plant's story-theme: copied, unless it equals the committed baseline, which
 * gives the freshness line instead (006 research.md R-11).
 */
export function aloneDecision(plantPath: string, storyTheme: StoryTheme, alone: Uint8Array, committed: Uint8Array | undefined): { readonly copy: true } | { readonly line: string } {
  if (committed !== undefined && Buffer.from(alone).equals(Buffer.from(committed))) {
    const plant = posix.relative("gates/plants", plantPath);
    return { line: `plants: ${plant}: ${storyTheme.story}/${storyTheme.theme}: captured alone matches the baseline; the full run differs (freshness)` };
  }
  return { copy: true };
}

/**
 * The most `visual` (or `axe`) plants in one shard (plan decisions 23 and 30): 1, one plant per shard (012 research.md
 * R-13, plan decision 15). Its split count of 76 stories (put to the operator at 012 phase 1's review and accepted at
 * phase 2, 012 tasks.md T067) is exceeded: at the 194 stories after main b594b7e (009) was merged, in 77 shards
 * (4 + 48 + 25), CI run 44298568583 on ac2d73a (012 reviews/phase-6/round-4.md O4-01) measured the plant gate step at
 * most 524 s per shard (shard 39), none at or over 570 s, and 24972 s in all (6.94 runner-hours), and the shard job's
 * wall time at most 692 s (shard 21), 29 shards over 570 s, and 34745 s in all (9.65 runner-hours). Before that merge
 * (171 stories, 76 shards), CI run 44098238937 measured at most 516 s and 22953 s in all for the gate step, and at
 * most 862 s and 34810 s in all for the job wall time (012 reviews/phase-6/ci-run.md); the plant-design triage record
 * is pending (operator, 2026-11-17, 012 phase 6 round 2 O2-01). It was 8, then 4 for the measuring run, then 3
 * (approved by the operator in answer to tasks.md T046l, "A' size 3", up to its split count of 25 stories). Size 1 is
 * the floor: `plantShards` keeps each plant whole, so no lower setting remains (006 plan.md, Complexity Tracking,
 * "Plant roots hold every repository story").
 */
export const shardSize = 1;

/**
 * The most other plants (of the gates other than `visual` and `axe`, and the registry's) in one shard (plan decision
 * 30, operator decision 2026-11-12, "Split its plants"): 80, which deals the repository's 244 into 4 shards (232 into
 * 3 before main b594b7e, 009, was merged).
 */
export const otherShardSize = 80;

/**
 * The partition of the plant job into shards (plan decisions 23 and 30; contracts/plants.md § Shards), plants written
 * `<gate>/<case>`: first the other plants (every plant of a gate other than `visual` and `axe`, and the registry's),
 * sorted and dealt in turn over max(1, ⌈n / `otherSize`⌉) shards, each keeping the sorted order; then the `visual`
 * plants sorted by name in consecutive groups of at most `size`; then the `axe` plants the same way. Every plant is in
 * exactly one shard, and the partition depends only on the set of plants.
 */
export function plantShards(plants: readonly string[], size: number, otherSize: number): string[][] {
  const grouped = (gate: string): string[][] => {
    const own = plants.filter((plant) => plant.startsWith(`${gate}/`)).sort();
    return Array.from({ length: Math.ceil(own.length / size) }, (_, index) => own.slice(index * size, (index + 1) * size));
  };
  const others = plants.filter((plant) => !plant.startsWith("visual/") && !plant.startsWith("axe/")).sort();
  const k = Math.max(1, Math.ceil(others.length / otherSize));
  const dealt = Array.from({ length: k }, (_, shard) => others.filter((_, index) => index % k === shard));
  return [...dealt, ...grouped("visual"), ...grouped("axe")];
}

/** A plant's time in seconds with one decimal (plan decision 24). */
export function plantSeconds(milliseconds: number): string {
  return (milliseconds / 1000).toFixed(1);
}

/** The note of a plant's time, `note: plant time: <gate>/<case>: <seconds> s` (plan decision 24). */
export function plantTimeNote(plant: string, milliseconds: number): string {
  return `note: plant time: ${plant}: ${plantSeconds(milliseconds)} s`;
}

/**
 * The plants whose expectation names repository content (op 016, Q3 C; plan.md *Path classes*): a change to a story,
 * a baseline, the Storybook configuration, element source, token source or the axe exceptions selects these. The
 * pin in gates/test/plant-runner.test.ts makes each new visual, axe, manifest, contrast or brand-rules plant be
 * classified here or not. Element and token paths select more than these: every manifest plant, and every contrast,
 * brand-rules and style-lint plant (operator round 3, O3-01).
 */
export const repositoryContentPlants: readonly string[] = [
  // Every repository story in light and dark, against the repository's baselines.
  "visual/pass-repository",
  // A token value the repository's stories show, changed against the repository's baselines.
  "visual/fail-token-changed",
  // No tree/: its finding names the repository's tokens--colour story.
  "visual/fail-one-pixel",
  // No tree/: its finding names the repository's tokens--colour story.
  "visual/fail-missing-baseline",
  // No tree/: its finding names the repository's tokens--colour story.
  "visual/fail-same-pixels-other-bytes",
  // Every repository story, with the repository's exceptions and the plans they name.
  "axe/pass-repository",
  // The repository's Storybook, built as it is.
  "storybook-build/pass-repository",
  // The configuration set's element source against its manifest.
  "manifest/pass-repository",
  // The configuration set's token source and contrast pairs.
  "contrast/repository-values",
  // The configuration set's token source against the brand rules.
  "brand-rules/repository-values",
];

/**
 * The registered gate entries in gates/bin/ that another registered gate entry imports (op 016, operator round 3,
 * O3-05): a change to `gates/bin/<entry>.ts` also selects every plant of `<importer>`. Sorted by entry, then
 * importer; the cross-import pin in gates/test/plant-runner.test.ts reads every entry's imports and pins this list.
 */
export const gateEntryImports: readonly { readonly entry: string; readonly importer: string }[] = [
  // brand-rules judges rule A with prefix's monospaceFamilies.
  { entry: "prefix", importer: "brand-rules" },
];

/** A feature's plan, `specs/<feature>/plan.md`: the axe plants' roots carry the plans their exceptions name. */
const specPlan = /^specs\/[^/]+\/plan\.md$/;

/**
 * Whether no plant reads a path (op 016, plan.md *Path classes* 1): not in any plant's temporary repository, not in
 * the configuration set of gates/lib/plant-repo.ts, and read by no gate a plant runs.
 */
export function noPlantPath(path: string): boolean {
  if (path.startsWith("specs/")) return path !== ciContractPath && !specPlan.test(path);
  return (
    /^(?:ops|triage|knowledge|\.claude|\.specify|tooling)\//.test(path) ||
    path.startsWith("gates/test/") ||
    path === "gates/README.md" ||
    /^(?:packages\/[^/]+|storybook)\/test\//.test(path) ||
    /^(?:packages\/[^/]+\/|storybook\/)?[^/]+\.md$/.test(path)
  );
}

/**
 * Whether a path is repository content (op 016, plan.md *Path classes* 5): what the `repositoryContentPlants` read
 * of the repository; a package's package.json and tsconfig files are configuration instead.
 */
export function repositoryContentPath(path: string): boolean {
  if (/^packages\/[^/]+\/(?:package\.json|tsconfig[^/]*\.json)$/.test(path)) return false;
  return (
    /^storybook\/(?:stories|\.storybook|scripts|baselines)\//.test(path) ||
    path === "storybook/a11y-exceptions.json" ||
    specPlan.test(path) ||
    /^packages\/[^/]+\/src\//.test(path) ||
    path.startsWith("packages/tokens/") ||
    path === "packages/elements/custom-elements.json"
  );
}

/** One plant of the repository, `<gate>/<case>`, with the case its plant.json's `baselinesOf` names, if any. */
export interface AffectedPlant {
  readonly name: string;
  readonly baselinesOf?: string | undefined;
}

/** What `affectedPlants` is given: every plant, the registered gate ids, and the changed paths (POSIX, from the root). */
export interface AffectedInput {
  readonly plants: readonly AffectedPlant[];
  readonly gates: readonly string[];
  readonly changed: readonly string[];
}

/** Why a path selects the full set. */
export type FullReason = "shared gate source" | "not mapped";

/** The full set, by the first path that asks for it; or the selected plants in plant order, each by its first path. */
export type Affected = { readonly full: { readonly path: string; readonly reason: FullReason } } | { readonly plants: ReadonlyMap<string, string> };

/** An element path (operator round 3, O3-01): the element source or the element manifest, which most manifest plants embed. */
const elementPath = /^packages\/elements\/(?:src\/|custom-elements\.json$)/;

/**
 * The plants a path that is not a no-plant path selects, or the reason it selects the full set (plan.md *Path classes*
 * 2 to 6, tried in order).
 */
function pathPlants(path: string, input: AffectedInput): readonly string[] | FullReason {
  const names = input.plants.map((plant) => plant.name);
  if (path === ".github/workflows/ci.yml" || path === ciContractPath
    || /^gates\/plants\/plants\/pass-matching\/(?:gates\.json|ci\.yml|ci-checks\.md)$/.test(path)) {
    return names.filter((name) => name.startsWith("plants/"));
  }
  const inPlants = /^gates\/plants\/([^/]+)\/([^/]+)\/./.exec(path);
  if (inPlants !== null && (input.gates.includes(String(inPlants[1])) || inPlants[1] === "plants")) {
    const [gate, name] = [String(inPlants[1]), String(inPlants[2])];
    return input.plants.filter((plant) => plant.name === `${gate}/${name}` || (plant.name.startsWith(`${gate}/`) && plant.baselinesOf === name)).map((plant) => plant.name);
  }
  const entry = /^gates\/bin\/([^/]+)\.ts$/.exec(path);
  if (entry !== null && input.gates.includes(String(entry[1]))) {
    const id = String(entry[1]);
    const gates = [id, ...gateEntryImports.filter((pair) => pair.entry === id).map((pair) => pair.importer)];
    return names.filter((name) => gates.some((gate) => name.startsWith(`${gate}/`)));
  }
  if (repositoryContentPath(path)) {
    const element = elementPath.test(path);
    const token = path.startsWith("packages/tokens/");
    return names.filter(
      (name) =>
        repositoryContentPlants.includes(name) ||
        (element && name.startsWith("manifest/")) ||
        (token && (name.startsWith("contrast/") || name.startsWith("brand-rules/") || name.startsWith("style-lint/"))),
    );
  }
  return /^gates\/(?:lib\/|bin\/|eslint\/|stylelint\/|gates\.json$)/.test(path) ? "shared gate source" : "not mapped";
}

/**
 * The plants the changed paths can affect (op 016, spec.md OR-001, plan.md *Path classes*): the full set as soon as
 * one path asks for it, naming that path and why; else the selected plants in plant order, each with the first
 * changed path that selected it. A gate entry also selects the plants of the gates that import it (`gateEntryImports`);
 * an element path also selects every manifest plant, and a token path every contrast, brand-rules and style-lint plant
 * (operator round 3, O3-01 and O3-05).
 */
export function affectedPlants(input: AffectedInput): Affected {
  const by = new Map<string, string>();
  for (const path of input.changed) {
    if (noPlantPath(path)) continue;
    const selected = pathPlants(path, input);
    if (typeof selected === "string") return { full: { path, reason: selected } };
    for (const name of selected) if (!by.has(name)) by.set(name, path);
  }
  return { plants: new Map(input.plants.filter((plant) => by.has(plant.name)).map((plant) => [plant.name, String(by.get(plant.name))])) };
}
