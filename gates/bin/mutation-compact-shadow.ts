import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { changedFiles, mutateSpecs, scopePathspecs, unusableMutatePaths } from "../lib/mutation/ranges.ts";
import { compactElementShards, planShards, selectFiles } from "../lib/mutation/shards.ts";

export interface ComparisonPins {
  readonly repository: string;
  readonly workflow: string;
  readonly runId: string;
  readonly attempt: number;
  readonly prNumber?: number;
  readonly prHead: string;
  readonly prBase: string;
  readonly merge: string;
  readonly sourceHead: string;
  readonly sourceBase: string;
  readonly sourceTree: string;
  readonly runtime: string;
}

export interface Arm {
  readonly name: string;
  readonly selectors: readonly string[];
  readonly ranges: readonly string[];
  readonly verdict: 0 | 1;
}

export interface CoverageWitness {
  readonly mutantPath: string;
  readonly static?: true;
  readonly testFile?: string;
  readonly testName?: string;
}

export interface CompactComparisonPlan {
  readonly pins: ComparisonPins;
  readonly arms: readonly Arm[];
  readonly witnesses: readonly CoverageWitness[];
}

interface HostedJobIdentity {
  readonly run_id: number | null;
  readonly head_sha: string | null;
  readonly run_attempt: number | null;
}

export interface HostedJob extends HostedJobIdentity {
  readonly id: number;
  readonly name: string;
  /** The attempt whose API response contained the job. The raw job identity must agree. */
  readonly attempt: number;
  readonly status: string;
  readonly conclusion: string | null;
  readonly elapsedMs: number | null;
}

export interface HostedArtifact {
  readonly id: number;
  readonly name: string;
  readonly runId: string;
  readonly expired: boolean;
}

export interface FirstUseMeasurement {
  readonly previousEvidence: boolean;
  readonly completePlan: boolean;
  readonly expectedEligibilityJobs: readonly string[];
  readonly observedEligibilityJobs: readonly string[];
}

interface ComparisonResult {
  readonly matched: boolean;
  readonly reason?: string;
  readonly verdict?: number;
  readonly baselineMs?: { readonly controls: number; readonly candidate: number };
  readonly coverage?: readonly { readonly arm: string; readonly witness: CoverageWitness; readonly mutant: string }[];
}

function record(value: unknown): Readonly<Record<string, unknown>> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Readonly<Record<string, unknown>> : undefined;
}

function ordered(actual: unknown, expected: readonly string[]): boolean {
  return Array.isArray(actual) && actual.length === expected.length && expected.every((value, index) => actual[index] === value);
}

function sameStrings(left: readonly string[], right: readonly string[]): boolean {
  const counts = new Map<string, number>();
  for (const key of left) counts.set(key, (counts.get(key) ?? 0) + 1);
  for (const key of right) {
    const count = counts.get(key);
    if (count === undefined) return false;
    if (count === 1) counts.delete(key);
    else counts.set(key, count - 1);
  }
  return counts.size === 0;
}

function sameMutants(left: readonly { readonly key: string }[], right: readonly { readonly key: string }[]): boolean {
  return sameStrings(left.map(({ key }) => key), right.map(({ key }) => key));
}

function duration(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function point(value: unknown): { readonly line: number; readonly column: number } | undefined {
  const position = record(value);
  if (typeof position?.line !== "number" || !Number.isSafeInteger(position.line) || position.line < 1 ||
      typeof position.column !== "number" || !Number.isSafeInteger(position.column) || position.column < 0) return undefined;
  return { line: position.line, column: position.column };
}

const passing = new Set(["Killed", "Timeout", "RuntimeError", "CompileError", "Ignored"]);
const failing = new Set(["Survived", "NoCoverage"]);

function inventory(value: unknown, arm: Arm) {
  if (!Array.isArray(value)) return undefined;
  const ranges = arm.ranges.map((range) => /^(.*):(\d+)-(\d+)$/.exec(range));
  const mutants = [];
  for (const item of value as readonly unknown[]) {
    const mutant = record(item);
    const location = record(mutant?.location);
    const start = point(location?.start);
    const end = point(location?.end);
    if (typeof mutant?.path !== "string" || typeof mutant.mutatorName !== "string" || mutant.mutatorName === "" ||
      typeof mutant.status !== "string" || (!passing.has(mutant.status) && !failing.has(mutant.status)) ||
      (mutant.replacement !== undefined && typeof mutant.replacement !== "string") || typeof mutant.static !== "boolean" ||
      start === undefined || end === undefined || start.line > end.line || (start.line === end.line && start.column > end.column) ||
      !ranges.some((range) => range !== null && range[1] === mutant.path && start.line >= Number(range[2]) && end.line <= Number(range[3]))) return undefined;
    if (!Array.isArray(mutant.coveredBy)) return undefined;
    const tests = (mutant.coveredBy as readonly unknown[]).map(record);
    if (tests.some((test) => typeof test?.file !== "string" || typeof test.name !== "string")) return undefined;
    mutants.push({ path: mutant.path, status: mutant.status, static: mutant.static, tests,
      key: JSON.stringify([mutant.path, start, end, mutant.mutatorName, mutant.replacement ?? null, mutant.status]) });
  }
  return mutants;
}

function selectedPath(selector: string): string {
  return /^(.*):\d+-\d+$/.exec(selector)?.[1] ?? selector;
}

function reject(reason: string): ComparisonResult {
  return { matched: false, reason };
}

function hostedJobMatches(job: HostedJobIdentity, pins: ComparisonPins, attempt: number): boolean {
  return String(job.run_id) === pins.runId && job.head_sha === pins.prHead && job.run_attempt === attempt;
}

function hostedInventory(plan: CompactComparisonPlan, jobs: readonly HostedJob[], artifacts: readonly HostedArtifact[]): boolean {
  const { pins, arms } = plan;
  if (jobs.length !== arms.length || artifacts.length !== arms.length ||
    new Set(jobs.map(({ id }) => id)).size !== jobs.length || new Set(artifacts.map(({ id }) => id)).size !== artifacts.length) return false;
  return arms.every(({ name }) => {
    const matching = jobs.filter((job) => job.name === name);
    const [job] = matching;
    const uploaded = artifacts.filter((item) => item.name === artifactName(name, pins.attempt));
    const [artifact] = uploaded;
    return matching.length === 1 && job !== undefined && Number.isSafeInteger(job.id) && job.id > 0 &&
      job.attempt === pins.attempt && hostedJobMatches(job, pins, pins.attempt) &&
      job.status === "completed" && job.conclusion === "success" && duration(job.elapsedMs) &&
      uploaded.length === 1 && artifact !== undefined && Number.isSafeInteger(artifact.id) && artifact.id > 0 &&
      artifact.runId === pins.runId && !artifact.expired;
  });
}

function checkedArm(arm: Arm, pins: ComparisonPins, receipt: Readonly<Record<string, unknown>>, hosted: HostedJob | undefined) {
  const attest = record(receipt.pins);
  if (Object.entries(pins).some(([key, value]) => attest?.[key] !== value)) return { reason: "provenance" } as const;
  if (receipt.configuration !== "stryker.elements.config.json" || receipt.testSelection !== "full" ||
    !ordered(receipt.selectors, arm.selectors) || !ordered(receipt.ranges, arm.ranges)) return { reason: "selection" } as const;
  const baseline = record(receipt.baseline);
  if (!duration(baseline?.elapsedMs) || !duration(baseline.tests) || !Number.isSafeInteger(baseline.tests) ||
    !duration(receipt.totalMs) || receipt.totalMs < baseline.elapsedMs || !duration(hosted?.elapsedMs) ||
    hosted.elapsedMs < receipt.totalMs) return { reason: "timing" } as const;
  const mutants = inventory(receipt.mutants, arm);
  if (mutants === undefined) return { reason: "inventory" } as const;
  const occupied = new Set(mutants.map(({ path }) => path));
  const zeroEntries = arm.selectors.filter((entry) => !occupied.has(selectedPath(entry)));
  if (!ordered(receipt.zeroEntries, zeroEntries)) return { reason: "inventory" } as const;
  const verdict = mutants.some(({ status }) => failing.has(status)) ? 1 : 0;
  if (receipt.verdict !== verdict) return { reason: "verdict" } as const;
  return { mutants, baseline: { tests: baseline.tests, elapsedMs: baseline.elapsedMs }, verdict } as const;
}

export function compareMutationCompactShadow(
  expected: CompactComparisonPlan,
  receipts: readonly unknown[],
  jobs: readonly HostedJob[],
  artifacts: readonly HostedArtifact[],
): ComparisonResult {
  if (!hostedInventory(expected, jobs, artifacts)) return reject("hosted");
  const { arms, pins, witnesses } = expected;
  // Stryker disable next-line StringLiteral: equivalent, both fallback strings fail the anchored candidate-name check.
  if (arms.length !== 3 || receipts.length !== arms.length || !/(^|-)candidate$/.test(arms.at(-1)?.name ?? "") ||
    new Set(arms.map(({ name }) => name)).size !== arms.length) return reject("receipts");
  const parsed = receipts.map(record);
  const results = [];
  const coverage = [];
  for (const arm of arms) {
    const matches = parsed.filter((receipt) => receipt?.arm === arm.name);
    const [receipt] = matches;
    if (matches.length !== 1 || receipt === undefined) return reject("receipts");
    const result = checkedArm(arm, pins, receipt, jobs.find(({ name }) => name === arm.name));
    if ("reason" in result) return reject(result.reason);
    if (result.verdict !== arm.verdict) return reject("verdict");
    const selectors = new Set(arm.selectors.map(selectedPath));
    for (const witness of witnesses.filter(({ mutantPath }) => selectors.has(mutantPath))) {
      const observed = result.mutants.find((mutant) => mutant.path === witness.mutantPath && (witness.static !== true || mutant.static) &&
        (witness.testFile === undefined || mutant.tests.some((test) => test !== undefined && test.file === witness.testFile &&
          (witness.testName === undefined || test.name === witness.testName ||
            (typeof test.name === "string" && test.name.endsWith(` > ${witness.testName}`))))));
      if (observed === undefined) return reject("coverage");
      coverage.push({ arm: arm.name, witness, mutant: observed.key });
    }
    results.push(result);
  }
  const [first, second, candidate] = results;
  // Stryker disable next-line StringLiteral: equivalent, a complete three-arm loop appends exactly three checked results.
  if (first === undefined || second === undefined || candidate === undefined) return reject("receipts");
  const control = [...first.mutants, ...second.mutants];
  if (!sameMutants(candidate.mutants, control)) return reject("parity");
  if (control.length === 0 || first.baseline.tests !== candidate.baseline.tests || second.baseline.tests !== candidate.baseline.tests) {
    return reject("verdict");
  }
  return { matched: true, verdict: candidate.verdict,
    baselineMs: { controls: first.baseline.elapsedMs + second.baseline.elapsedMs, candidate: candidate.baseline.elapsedMs }, coverage };
}

export function provesFirstUseMeasurement(measurement: FirstUseMeasurement): boolean {
  const { expectedEligibilityJobs, observedEligibilityJobs } = measurement;
  return !measurement.previousEvidence && measurement.completePlan &&
    new Set(expectedEligibilityJobs).size === expectedEligibilityJobs.length &&
    sameStrings(observedEligibilityJobs, expectedEligibilityJobs);
}

interface Source {
  readonly head: string;
  readonly base: string;
  readonly tree: string;
}

const workspace = resolve();
const workflow = ".github/workflows/mutation-compact-shadow.yml";
const element = "packages/elements/src/";
const elementTest = "packages/elements/test/";

const samples = [
  {
    name: "canvas",
    source: {
      head: "6a6d74c246e3d64e3470f3d71e7c52c569db8f29",
      base: "183b20f9148e6fa0a402b23e367328f6a8683f97",
      tree: "d493acae6a8b6e5d405cceddd2da870cecee9b4d",
    },
    selectors: [
      [element + "ocelle-workflow-canvas.ts:511-540"],
      [element + "workflow-canvas-viewport.ts:391-420"],
    ],
    witnesses: [
      { mutantPath: element + "ocelle-workflow-canvas.ts", testFile: elementTest + "workflow-canvas.touch.test.ts",
        testName: "pans in every direction, zooms both ways and fits from single native taps" },
      { mutantPath: element + "workflow-canvas-viewport.ts", testFile: elementTest + "workflow-canvas.test.ts",
        testName: "places the original action in the narrow overlap of two curved host clips" },
    ],
  },
  {
    name: "chrome",
    source: {
      head: "f44991a3c626614aa9ff20adc5128c7112a4e699",
      base: "b67940a47436a0cc97df09596743fe69c4b24ba0",
      tree: "8bdd5714ae38efe8b79f7117d458988bbf4c584c",
    },
    selectors: [
      [element + "icons.ts:24-134"],
      // The historical selectors name the paths the pinned commits touched; those predate the colocation move (R-17).
      [element + "ocelle-button.ts:224-253"],
    ],
    witnesses: [{ mutantPath: element + "icons.ts", static: true }],
  },
] as const;

const button = {
  source: {
    head: "89648311c0db43152ac59b97aeeaef3dd8c82c58",
    base: "b594b7e98bb5480aad9cc8dcf0bd3f7f378f920f",
    tree: "672f2f8d9f4b14674d35919c7e21c295eff95261",
  },
  // The historical selectors name the paths the pinned commits touched; those predate the colocation move (R-17).
  selectors: [element + "ocelle-button.ts:511-540"],
  names: ["button-first", "button-second"],
  capMs: 45 * 60_000,
} as const;

function git(root: string, ...args: readonly string[]): string {
  return execFileSync("/usr/bin/git", args, { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }).trimEnd();
}

function sourcePlan(source: Source) {
  if (git(workspace, "rev-parse", source.head + "^{tree}") !== source.tree) throw new Error("historical source tree differs");
  git(workspace, "merge-base", "--is-ancestor", source.base, source.head);
  const change = changedFiles(git(workspace, "diff", "--unified=0", "--no-color", "--no-ext-diff",
    source.base, source.head, "--", ...scopePathspecs));
  if (unusableMutatePaths(change).length > 0) throw new Error("historical source has unusable selectors");
  const standard = planShards(change);
  const isStandard = (selectors: readonly string[]) => standard.some(({ files }) => ordered(files, selectors));
  const arm = (name: string, selectors: readonly string[]): Arm => {
    // Both callers match the fixed, distinct element selectors to the plan before constructing arms.
    const selection = selectFiles(change, selectors.join(","));
    const files = "files" in selection ? selection.files : assert.fail(JSON.stringify(selection));
    return { name, selectors, ranges: mutateSpecs(files), verdict: 0 };
  };
  return { standard, isStandard, arm };
}

function pairedArms(sample: typeof samples[number]): Arm[] {
  const { standard, isStandard, arm } = sourcePlan(sample.source);
  const [a, b] = sample.selectors;
  const combined = [...a, ...b];
  // With the first singleton present, each entry's unique position in the standard plan makes the ordered pair
  // a concatenation of the two singletons.
  if (!isStandard(a) || !compactElementShards(standard).some(({ files }) => ordered(files, combined))) {
    throw new Error(`changed shard plan for ${sample.name}`);
  }
  return [arm(sample.name + "-first", a), arm(sample.name + "-second", b), arm(sample.name + "-candidate", combined)];
}

function buttonArms(): Arm[] {
  const { standard, isStandard, arm } = sourcePlan(button.source);
  if (!isStandard(button.selectors) || !compactElementShards(standard).some(({ files }) => ordered(files, button.selectors))) {
    throw new Error("historical button selector is no longer a standalone standard shard");
  }
  return button.names.map((name) => arm(name, button.selectors));
}

function env(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") throw new Error(`missing workflow input ${name}`);
  return value;
}

function integer(input: string): number {
  const value = Number(input);
  if (!/^[1-9]\d*$/.test(input) || !Number.isSafeInteger(value)) throw new Error("invalid numeric workflow input");
  return value;
}

function candidatePins(runtime: string) {
  const merge = env("GITHUB_SHA");
  const prHead = env("PR_HEAD");
  const prBase = env("PR_BASE");
  if (git(workspace, "rev-parse", "HEAD") !== merge || git(workspace, "show", "-s", "--format=%P", merge) !== `${prBase} ${prHead}`) {
    throw new Error("the checkout is not the event's tested pull request merge");
  }
  const event = record(readJson(env("GITHUB_EVENT_PATH")));
  const pr = record(event?.pull_request);
  if (pr?.number !== integer(env("PR_NUMBER")) || record(pr.head)?.sha !== prHead || record(pr.base)?.sha !== prBase ||
    record(record(pr.head)?.repo)?.full_name !== env("GITHUB_REPOSITORY") ||
    record(record(pr.base)?.repo)?.full_name !== env("GITHUB_REPOSITORY")) throw new Error("pull request event pins differ");
  return {
    repository: env("GITHUB_REPOSITORY"), workflow, runId: String(integer(env("GITHUB_RUN_ID"))),
    attempt: integer(env("GITHUB_RUN_ATTEMPT")), prNumber: integer(env("PR_NUMBER")), prHead, prBase, merge, runtime,
  };
}

function plans(runtime: string): CompactComparisonPlan[] {
  const candidate = candidatePins(runtime);
  const plan = (source: Source, arms: readonly Arm[], witnesses: readonly CoverageWitness[]): CompactComparisonPlan => ({
    pins: { ...candidate, sourceHead: source.head, sourceBase: source.base, sourceTree: source.tree },
    arms,
    witnesses,
  });
  return [...samples.map((sample) => plan(sample.source, pairedArms(sample), sample.witnesses)),
    plan(button.source, buttonArms(), [])];
}

function readJson(filename: string): unknown {
  return JSON.parse(readFileSync(filename, "utf8")) as unknown;
}

function armMatrix(runtime: string) {
  return plans(runtime).flatMap(({ arms, pins }) => arms.map(({ name }) => ({
    name, head: pins.sourceHead, minutes: name.startsWith("button-") ? button.capMs / 60_000 : 75,
  })));
}

function collectArm(runtime: string, name: string, sourceRoot: string, output: string): void {
  const selected = plans(runtime).find(({ arms }) => arms.some((arm) => arm.name === name));
  const arm = selected?.arms.find((item) => item.name === name);
  if (selected === undefined || arm === undefined) throw new Error("unknown sample arm");
  const { pins } = selected;
  if (git(sourceRoot, "rev-parse", "HEAD") !== pins.sourceHead || git(sourceRoot, "rev-parse", "HEAD^{tree}") !== pins.sourceTree ||
    git(sourceRoot, "status", "--porcelain", "--untracked-files=no") !== "") throw new Error("sample checkout differs from its pin");
  const command = [join(workspace, "gates/bin/mutation.ts"), "--root", sourceRoot, "--base", pins.sourceBase,
    "--shadow-compact-elements", "--files", arm.selectors.join(",")];
  const run = spawnSync(process.execPath, command, { cwd: sourceRoot, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (run.error !== undefined) throw run.error;
  process.stdout.write(run.stdout);
  process.stderr.write(run.stderr.split("\n").filter((line) => !line.startsWith("mutation shadow receipt: ")).join("\n"));
  const receipts = run.stderr.split("\n").filter((line) => line.startsWith("mutation shadow receipt: "));
  const [line] = receipts;
  if (receipts.length !== 1 || line === undefined || (run.status !== 0 && run.status !== 1)) throw new Error("sample did not produce one completed full report");
  const receipt = record(JSON.parse(line.slice("mutation shadow receipt: ".length)));
  if (receipt === undefined || git(sourceRoot, "status", "--porcelain", "--untracked-files=no") !== "") {
    throw new Error("sample produced malformed data or changed tracked inputs");
  }
  writeFileSync(output, JSON.stringify({ ...receipt, arm: name, pins, verdict: run.status }) + "\n");
}

function array(value: unknown): readonly unknown[] {
  // Stryker disable next-line ArrayDeclaration: equivalent, both metadata consumers discard the replacement string as a non-record.
  return Array.isArray(value) ? value : [];
}

function metadataJobs(input: unknown, pins: ComparisonPins, attempt: number, names: readonly string[]): HostedJob[] {
  return array(input).flatMap((value) => {
    const job = record(value);
    if (job === undefined || typeof job.name !== "string" || !names.includes(job.name)) return [];
    const identity = {
      run_id: typeof job.run_id === "number" ? job.run_id : null,
      head_sha: typeof job.head_sha === "string" ? job.head_sha : null,
      run_attempt: typeof job.run_attempt === "number" ? job.run_attempt : null,
    };
    const verified = hostedJobMatches(identity, pins, attempt);
    const elapsed = verified ? Date.parse(String(job.completed_at)) - Date.parse(String(job.started_at)) : Number.NaN;
    return [{
      ...identity,
      id: Number(job.id), name: job.name, status: String(job.status), attempt,
      conclusion: typeof job.conclusion === "string" ? job.conclusion : null,
      elapsedMs: Number.isFinite(elapsed) ? elapsed : null,
    }];
  });
}

function verifyRun(input: unknown, pins: ComparisonPins): void {
  const run = record(input);
  if (String(run?.id) !== pins.runId || run?.run_attempt !== pins.attempt || run.path !== pins.workflow ||
    run.event !== "pull_request" || run.head_sha !== pins.prHead ||
    record(run.repository)?.full_name !== pins.repository || record(run.head_repository)?.full_name !== pins.repository) {
    throw new Error("authoritative workflow run identity does not match the event");
  }
}

function artifactName(arm: string, attempt: number): string {
  return `mutation-compact-${arm}-${String(attempt)}`;
}

function hostedArtifacts(input: unknown, pins: ComparisonPins, names: readonly string[]): HostedArtifact[] {
  const current = `-${String(pins.attempt)}`;
  const expected = new Set(names.map((name) => artifactName(name, pins.attempt)));
  // The admitted attempt is a positive safe integer reached by unit increments.
  for (let attempt = 1; attempt !== pins.attempt; attempt += 1) {
    for (const name of button.names) expected.add(artifactName(name, attempt));
  }
  return array(input).flatMap((value) => {
    const artifact = record(value);
    if (artifact === undefined || typeof artifact.name !== "string" || !artifact.name.startsWith("mutation-compact-") ||
      artifact.name === `mutation-compact-comparison${current}`) return [];
    if (!expected.has(artifact.name)) {
      if (artifact.name.endsWith(current)) throw new Error("unexpected current-attempt artifact");
      return [];
    }
    const run = record(artifact.workflow_run);
    // Stryker disable next-line StringLiteral: equivalent, either fallback string differs from every admitted numeric workflow run ID.
    const runId = run?.head_sha === pins.prHead ? String(run.id) : "";
    return [{ id: typeof artifact.id === "number" ? artifact.id : Number.NaN, name: artifact.name, runId, expired: artifact.expired !== false }];
  });
}

function optionalEvidence(filename: string): unknown {
  try {
    return readJson(filename);
  } catch {
    // Missing or unreadable evidence is unavailable to the comparison.
  }
}

function duplicates(ids: readonly number[]): ReadonlySet<number> {
  const seen = new Set<number>();
  const repeated = new Set<number>();
  for (const id of ids) {
    if (seen.has(id)) repeated.add(id);
    seen.add(id);
  }
  return repeated;
}

interface JobHistory {
  readonly name: string;
  readonly attempt: number;
  readonly jobs: readonly HostedJob[];
}

function compareButtonHistory(
  plan: CompactComparisonPlan, data: string, jobs: readonly JobHistory[], artifacts: readonly HostedArtifact[],
  repeated: { readonly jobs: ReadonlySet<number>; readonly artifacts: ReadonlySet<number> },
) {
  const arms = plan.arms.map(({ name }) => name);
  const attempts = Array.from({ length: plan.pins.attempt }, (_, index) => {
    const attempt = index + 1;
    const pins = { ...plan.pins, attempt };
    return plan.arms.map((arm) => {
      const matches = jobs.find((job) => job.name === arm.name && job.attempt === attempt)?.jobs ?? [];
      const name = artifactName(arm.name, attempt);
      const uploads = artifacts.filter((artifact) => artifact.name === name);
      const [job] = matches;
      const [artifact] = uploads;
      const timing = { arm: arm.name, attempt, jobId: job?.id ?? null, artifactId: artifact?.id ?? null, elapsedMs: job?.elapsedMs ?? null };
      if (!hostedInventory({ ...plan, pins, arms: [arm] }, matches, uploads) ||
        job === undefined || artifact === undefined || repeated.jobs.has(job.id) || repeated.artifacts.has(artifact.id)) {
        return { diagnostic: { ...timing, verdict: null, problem: "hosted" } };
      }
      const receipt = record(optionalEvidence(join(data, "receipts", name, "receipt.json")));
      if (receipt?.arm !== arm.name) return { diagnostic: { ...timing, verdict: null, problem: "receipts" } };
      const checked = checkedArm(arm, pins, receipt, job);
      if ("reason" in checked) return { diagnostic: { ...timing, verdict: null, problem: checked.reason } };
      if (checked.verdict !== arm.verdict) return { diagnostic: { ...timing, verdict: checked.verdict, problem: "gate-verdict" } };
      return { checked, diagnostic: { ...timing, verdict: checked.verdict } };
    });
  });
  const history = attempts.flatMap((entries) => entries.map(({ diagnostic }) => diagnostic));
  const matched = attempts.every(([first, second]) => {
    const left = first?.checked;
    const right = second?.checked;
    return left !== undefined && right?.baseline.tests === left.baseline.tests && sameMutants(left.mutants, right.mutants);
  });
  if (!matched) return { arms, ...reject("button"), history };
  const slowestMs = Math.max(...history.map(({ elapsedMs }) => elapsedMs ?? Infinity));
  const marginMs = button.capMs - slowestMs * 1.5;
  return { arms, matched: true, history, slowestMs, capMs: button.capMs, marginMs, headroom: attempts.length >= 2 && marginMs >= 0 };
}

function hostedComparison(runtime: string, data: string): void {
  const expected = plans(runtime);
  const [first] = expected;
  // Stryker disable next-line StringLiteral: equivalent, plans always appends the Button plan when it returns successfully.
  if (first === undefined) throw new Error("no comparison samples");
  const { pins } = first;
  verifyRun(readJson(join(data, "run.json")), pins);
  const names = expected.flatMap(({ arms }) => arms.map(({ name }) => name));
  const histories = Array.from({ length: pins.attempt }, (_, index) => {
    const attempt = index + 1;
    const jobs = metadataJobs(optionalEvidence(join(data, `jobs-${String(attempt)}.json`)), pins, attempt, names);
    return names.map((name) => ({
      name, attempt, jobs: jobs.filter((job) => job.name === name),
    }));
  }).flat();
  const current = histories.filter(({ attempt }) => attempt === pins.attempt);
  const artifacts = hostedArtifacts(optionalEvidence(join(data, "artifacts.json")), pins, names);
  const repeated = {
    jobs: duplicates(histories.flatMap(({ jobs }) => jobs.map(({ id }) => id))),
    artifacts: duplicates(artifacts.map(({ id }) => id)),
  };
  const results = expected.map((plan) => {
    const { arms } = plan;
    if (arms.length === button.names.length) return compareButtonHistory(plan, data, histories, artifacts, repeated);
    const armNames = arms.map(({ name }) => name);
    // Preserve the observed histories while excluding IDs claimed by more than one record from comparison evidence.
    const jobs = current.filter(({ name }) => armNames.includes(name)).flatMap((entry) => entry.jobs)
      .filter(({ id }) => !repeated.jobs.has(id));
    const uploads = artifacts.filter((artifact) => !repeated.artifacts.has(artifact.id) &&
      armNames.some((name) => artifact.name === artifactName(name, pins.attempt)));
    const receipts = arms.map(({ name }) => optionalEvidence(join(data, "receipts", artifactName(name, pins.attempt), "receipt.json")));
    return { arms: armNames, ...compareMutationCompactShadow(plan, receipts, jobs, uploads) };
  });
  console.log(JSON.stringify({ candidate: pins, histories, results, firstUseMeasured: false, promotionEligible: false }, null, 2));
  if (results.some(({ matched }) => !matched)) process.exitCode = 2;
}

export function runMutationCompactShadow(argv?: readonly string[]): void {
  try {
    const [mode, runtime, name, source, output] = argv ?? process.argv.slice(2);
    if (runtime === undefined) throw new Error("a measured runtime is required");
    if (mode === "matrix") console.log(JSON.stringify(armMatrix(runtime)));
    else if (mode === "collect" && name !== undefined && source !== undefined && output !== undefined) collectArm(runtime, name, resolve(source), output);
    else if (mode === "compare" && name !== undefined) hostedComparison(runtime, resolve(name));
    else throw new Error("expected compact shadow matrix, collect, or compare");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  }
}

// Stryker disable next-line ConditionalExpression: process boundary, covered by gates-integration: gates/test/integration/mutation-compact-shadow-entry.test.ts "enters the advisory Mutation matrix command and requires a measured runtime"
if (import.meta.main) runMutationCompactShadow();
