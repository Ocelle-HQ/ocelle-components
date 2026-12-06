import { readFileSync } from "node:fs";

interface Totals {
  readonly jobs: number;
  readonly initialRuns: number;
  readonly initialMs: number;
  readonly jobMs: number;
  readonly wallMs: number;
}

type Report =
  | { readonly matched: false; readonly reason: string }
  | { readonly matched: true; readonly standard: Totals; readonly candidate: Totals; readonly supportsSavings: boolean };

interface Pins {
  readonly head: string;
  readonly base: string;
  readonly tree: string;
  readonly runtime: string;
}

interface ExpectedRun {
  readonly id: number;
  readonly attempt: number;
  readonly path: string;
}

interface ExpectedJob {
  readonly key: string;
  readonly run: number;
  readonly name: string;
  readonly role: string;
  readonly needs: readonly string[];
  readonly selector?: string;
  readonly artifact?: string;
}

interface Arm {
  readonly run: number;
  readonly verdict: string;
  readonly jobs: readonly string[];
}

interface Plan {
  readonly pins: Pins;
  readonly runs: readonly ExpectedRun[];
  readonly jobs: readonly ExpectedJob[];
  readonly standard: Arm;
  readonly candidate: Arm;
}

interface Run extends ExpectedRun {
  readonly queued: number;
  readonly start: number;
}

interface Job {
  readonly id: number;
  readonly start: number;
  readonly end: number;
}

interface InputOutcome {
  readonly input: string;
  readonly ranges: readonly string[];
  readonly mutants: readonly string[];
}

interface Timing {
  readonly initialRuns: number;
  readonly initialMs: number;
  readonly outcomes: readonly InputOutcome[];
}

const roles = new Set(["plan", "mutation", "acquire", "verify", "verdict"]);
const noTiming: Timing = { initialRuns: 0, initialMs: 0, outcomes: [] };

function record(value: unknown): Readonly<Record<string, unknown>> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Readonly<Record<string, unknown>> : undefined;
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function isId(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) > 0;
}

function isHash(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{40}$/.test(value);
}

function isPins(value: unknown): value is Pins {
  const row = record(value);
  return row !== undefined && isHash(row.head) && isHash(row.base) && isHash(row.tree) && isText(row.runtime);
}

function isRun(value: unknown): value is ExpectedRun {
  const row = record(value);
  return row !== undefined && isId(row.id) && isId(row.attempt) && isText(row.path);
}

function isJob(value: unknown): value is ExpectedJob {
  const row = record(value);
  if (row === undefined || !isText(row.key) || !isId(row.run) || !isText(row.name) ||
    !isText(row.role) || !roles.has(row.role) || !items(row.needs, isText)) return false;
  return row.role === "mutation" || row.role === "acquire"
    ? isText(row.selector) && isText(row.artifact) : row.selector === undefined && row.artifact === undefined;
}

function isArm(value: unknown): value is Arm {
  const row = record(value);
  return row !== undefined && isId(row.run) && isText(row.verdict) && items(row.jobs, isText);
}

function items<T>(value: unknown, check: (item: unknown) => item is T): value is readonly T[] {
  return Array.isArray(value) && value.every(check);
}

function isPlan(value: unknown): value is Plan {
  const row = record(value);
  return row !== undefined && isPins(row.pins) && items(row.runs, isRun) && items(row.jobs, isJob) &&
    isArm(row.standard) && isArm(row.candidate);
}

function distinct(values: readonly unknown[]): boolean {
  return new Set(values).size === values.length;
}

function findPlanJobs(plan: Plan): ReadonlyMap<string, ExpectedJob> | undefined {
  const jobs = new Map(plan.jobs.map((job) => [job.key, job]));
  const runIds = plan.runs.map(({ id }) => id);
  const usedRuns = new Set(plan.jobs.map(({ run }) => run));
  if (jobs.size !== plan.jobs.length || !distinct(runIds) || usedRuns.size !== runIds.length ||
    !runIds.every((id) => usedRuns.has(id)) || plan.standard.run === plan.candidate.run ||
    !distinct(plan.jobs.map(({ run, name }) => `${String(run)}/${name}`)) ||
    !distinct(plan.jobs.filter((job): job is ExpectedJob & { readonly artifact: string } => job.artifact !== undefined)
      .map(({ run, artifact }) => `${String(run)}/${artifact}`))) return undefined;

  const assigned = new Set([...plan.standard.jobs, ...plan.candidate.jobs]);
  if (!plan.jobs.every(({ key }) => assigned.has(key))) return undefined;
  for (const arm of [plan.standard, plan.candidate]) {
    const verdict = jobs.get(arm.verdict);
    if (verdict?.role !== "verdict" || verdict.run !== arm.run || !distinct(arm.jobs) ||
      !arm.jobs.some((key) => jobs.get(key)?.role === "mutation")) return undefined;

    const included = new Set(arm.jobs);
    const reached = new Set<string>();
    const pending = [arm.verdict];
    while (pending.length > 0) {
      const key = pending.pop();
      if (key === undefined || reached.has(key)) continue;
      const job = jobs.get(key);
      if (job === undefined || !included.has(key) || !distinct(job.needs)) return undefined;
      reached.add(key);
      pending.push(...job.needs);
    }
    if (reached.size !== included.size) return undefined;
  }
  return jobs;
}

// Match ECMAScript's default UTF-16 code-unit ordering for machine identities.
export function compareIdentity(left: string, right: string): number {
  return left < right ? -1 : Number(left > right);
}

function sameMultiset(left: readonly string[], right: readonly string[]): boolean {
  const ordered = right.toSorted(compareIdentity);
  return left.length === right.length && left.toSorted(compareIdentity).every((value, index) => value === ordered[index]);
}

type MutationJob = ExpectedJob & { readonly selector: string };

function mutationJobs(arm: Arm, jobs: ReadonlyMap<string, ExpectedJob>): readonly MutationJob[] {
  return arm.jobs.map((key) => jobs.get(key)).filter((job): job is MutationJob => job?.role === "mutation");
}

function selectorInputs(selector: string): readonly string[] {
  return selector.split(",");
}

function coverageMatches(plan: Plan, jobs: ReadonlyMap<string, ExpectedJob>): boolean {
  const inputs = (arm: Arm) => mutationJobs(arm, jobs).flatMap(({ selector }) => selectorInputs(selector));
  const standard = inputs(plan.standard);
  const candidate = inputs(plan.candidate);
  return standard.every(isText) && sameMultiset(standard, candidate);
}

function rows(value: unknown): readonly Readonly<Record<string, unknown>>[] | undefined {
  const isRecord = (entry: unknown): entry is Readonly<Record<string, unknown>> => record(entry) !== undefined;
  return items(value, isRecord) ? value : undefined;
}

function indexRows<T>(observed: ReturnType<typeof rows>, expected: number, key: (row: Readonly<Record<string, unknown>>) => T) {
  if (observed?.length !== expected) return undefined;
  return new Map(observed.map((row) => [key(row), row]));
}

function timestamp(value: unknown): number {
  return typeof value === "string" && value.endsWith("Z") ? Date.parse(value) : Number.NaN;
}

function readRuns(plan: Plan, value: unknown): ReadonlyMap<number, Run> | undefined {
  const indexed = indexRows(rows(value), plan.runs.length, (row) => row.id);
  if (indexed === undefined) return undefined;
  const result = new Map<number, Run>();
  for (const run of plan.runs) {
    const observed = indexed.get(run.id);
    const queued = timestamp(observed?.created_at);
    const start = timestamp(observed?.run_started_at);
    if (observed?.run_attempt !== run.attempt || observed.path !== run.path ||
      observed.head_sha !== plan.pins.head || !Number.isFinite(queued) || !Number.isFinite(start) || queued > start) return undefined;
    result.set(run.id, { ...run, queued, start });
  }
  return result;
}

function runJobKey(run: unknown, name: unknown): string | undefined {
  return isId(run) && isText(name) ? `${String(run)}/${name}` : undefined;
}

function readJobs(plan: Plan, runs: ReadonlyMap<number, Run>, value: unknown): ReadonlyMap<string, Job> | undefined {
  const indexed = indexRows(rows(value), plan.jobs.length, (row) => runJobKey(row.run_id, row.name));
  if (indexed === undefined || !distinct([...indexed.values()].map(({ id }) => id))) return undefined;
  const result = new Map<string, Job>();
  for (const spec of plan.jobs) {
    const observed = indexed.get(runJobKey(spec.run, spec.name));
    const run = runs.get(spec.run);
    const queued = timestamp(observed?.created_at);
    const start = timestamp(observed?.started_at);
    const end = timestamp(observed?.completed_at);
    if (run === undefined || observed === undefined || !isId(observed.id) || observed.run_attempt !== run.attempt ||
      observed.head_sha !== plan.pins.head || observed.status !== "completed" || observed.conclusion !== "success" ||
      !Number.isFinite(queued) || !Number.isFinite(start) || !Number.isFinite(end) || queued < run.queued ||
      queued > start || start < run.start || end <= start) return undefined;
    result.set(spec.key, { id: observed.id, start, end });
  }
  return result;
}

function readTimings(plan: Plan, runs: ReadonlyMap<number, Run>, jobs: ReadonlyMap<string, Job>,
  evidence: Readonly<Record<string, unknown>>): ReadonlyMap<string, Timing> | undefined {
  const timed = plan.jobs.filter(({ selector }) => selector !== undefined);
  const timings = indexRows(rows(evidence.timings), timed.length, (row) => row.job);
  const artifacts = indexRows(rows(evidence.artifacts), timed.length, (row) => row.id);
  if (timings === undefined || artifacts === undefined) return undefined;
  const result = new Map<string, Timing>();
  for (const spec of timed) {
    const run = runs.get(spec.run);
    const job = jobs.get(spec.key);
    const timing = timings.get(job?.id);
    const artifact = artifacts.get(timing?.artifact);
    if (timing === undefined || job === undefined || run === undefined || spec.selector === undefined ||
      timing.run !== run.id || timing.attempt !== run.attempt || timing.selector !== spec.selector ||
      !isId(timing.artifact) || !samePins(timing.pins, plan.pins) ||
      !matchesArtifact(artifact, spec, run, job, plan.pins.head, timing.artifactDigest)) return undefined;
    const counts = initialWork(timing, spec, job.end - job.start);
    const outcomes = readOutcomes(timing.outcomes, spec.selector, spec.role);
    if (counts === undefined || outcomes === undefined) return undefined;
    result.set(spec.key, { ...counts, outcomes });
  }
  return result;
}

function matchesArtifact(artifact: Readonly<Record<string, unknown>> | undefined, spec: ExpectedJob, run: Run,
  job: Job, head: string, digest: unknown): boolean {
  const owner = record(artifact?.workflow_run);
  const created = timestamp(artifact?.created_at);
  return artifact !== undefined && artifact.name === spec.artifact && artifact.expired === false &&
    artifact.run_attempt === run.attempt && artifact.uploader_job_id === job.id &&
    owner?.id === run.id && owner.head_sha === head && typeof digest === "string" &&
    /^sha256:[a-f0-9]{64}$/.test(digest) && artifact.digest === digest && created >= job.start && created <= job.end;
}

function initialWork(timing: Readonly<Record<string, unknown>>, spec: ExpectedJob, elapsed: number):
Omit<Timing, "outcomes"> | undefined {
  const { initialRuns, initialMs } = timing;
  if (spec.role === "acquire" && initialRuns === 0 && initialMs === 0) return { initialRuns, initialMs };
  if (!isId(initialRuns) || typeof initialMs !== "number" || !Number.isFinite(initialMs) ||
    initialMs <= 0 || initialMs > elapsed) return undefined;
  return { initialRuns, initialMs };
}

function isOutcome(value: unknown): value is InputOutcome {
  const row = record(value);
  return row !== undefined && isText(row.input) && items(row.ranges, isText) && row.ranges.length > 0 &&
    distinct(row.ranges) && items(row.mutants, isText);
}

function readOutcomes(value: unknown, selector: string, role: string): readonly InputOutcome[] | undefined {
  if (role === "acquire" && value === undefined) return [];
  return items(value, isOutcome) && sameMultiset(value.map(({ input }) => input), selectorInputs(selector)) ? value : undefined;
}

function outcomesMatch(plan: Plan, jobs: ReadonlyMap<string, ExpectedJob>, timings: ReadonlyMap<string, Timing>): boolean {
  const outcomes = (arm: Arm) => mutationJobs(arm, jobs).flatMap(({ key }) =>
    (timings.get(key)?.outcomes ?? []).map(({ input, ranges, mutants }) =>
      JSON.stringify([input, ranges.toSorted(compareIdentity), mutants.toSorted(compareIdentity)])));
  return sameMultiset(outcomes(plan.standard), outcomes(plan.candidate));
}

function samePins(actual: unknown, expected: Pins): boolean {
  return isPins(actual) && actual.head === expected.head && actual.base === expected.base &&
    actual.tree === expected.tree && actual.runtime === expected.runtime;
}

function totals(arm: Arm, planJobs: ReadonlyMap<string, ExpectedJob>, runs: ReadonlyMap<number, Run>,
  jobs: ReadonlyMap<string, Job>, timings: ReadonlyMap<string, Timing>): Totals | undefined {
  const start = runs.get(arm.run)?.queued;
  const end = jobs.get(arm.verdict)?.end;
  if (start === undefined || end === undefined) return undefined;

  let initialRuns = 0;
  let initialMs = 0;
  let jobMs = 0;
  for (const key of arm.jobs) {
    const spec = planJobs.get(key);
    const job = jobs.get(key);
    const jobRun = spec === undefined ? undefined : runs.get(spec.run);
    if (spec === undefined || job === undefined || jobRun === undefined || jobRun.queued < start ||
      spec.needs.some((need) => (jobs.get(need)?.end ?? Infinity) > job.start)) return undefined;
    const timing = timings.get(key) ?? noTiming;
    initialRuns += timing.initialRuns;
    initialMs += timing.initialMs;
    jobMs += job.end - job.start;
  }
  if (!Number.isSafeInteger(initialRuns)) return undefined;
  return { jobs: arm.jobs.length, initialRuns, initialMs, jobMs, wallMs: end - start };
}

function reject(reason: string): Report {
  return { matched: false, reason };
}

/** Reconcile independently enumerated planned roles with hosted metadata and checked timing receipts. */
export function accountFirstUse(plan: unknown, observations: unknown): Report {
  if (!isPlan(plan)) return reject("plan");
  const planJobs = findPlanJobs(plan);
  if (planJobs === undefined) return reject("plan");
  if (!coverageMatches(plan, planJobs)) return reject("coverage");
  const evidence = record(observations);
  if (evidence === undefined) return reject("evidence");
  const runs = readRuns(plan, evidence.runs);
  if (runs === undefined) return reject("runs");
  const jobs = readJobs(plan, runs, evidence.jobs);
  if (jobs === undefined) return reject("jobs");
  const timings = readTimings(plan, runs, jobs, evidence);
  if (timings === undefined) return reject("timings");
  if (!outcomesMatch(plan, planJobs, timings)) return reject("parity");
  const standard = totals(plan.standard, planJobs, runs, jobs, timings);
  const candidate = totals(plan.candidate, planJobs, runs, jobs, timings);
  if (standard === undefined || candidate === undefined) return reject("window");
  return { matched: true, standard, candidate,
    supportsSavings: candidate.initialMs < standard.initialMs && candidate.wallMs <= standard.wallMs };
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

/** Execute the ledger command with the dense argument vector supplied by Node. */
export function runFirstUseLedger(argv: readonly string[]): number {
  try {
    const inputs = argv.slice(2);
    if (inputs.length !== 2) {
      throw new Error("usage: mutation-first-use-ledger <plan.json> <observations.json>");
    }
    const [plan, observations] = inputs as [string, string];
    const result = accountFirstUse(readJson(plan), readJson(observations));
    console.log(JSON.stringify(result));
    return result.matched ? 0 : 2;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

// Stryker disable next-line ConditionalExpression: process boundary, covered by gates-integration: gates/test/integration/mutation-first-use-ledger-entry.test.ts "enters the advisory first-use Mutation ledger and reports usage" and "imports the advisory first-use Mutation ledger without running its CLI"
if (import.meta.main) process.exitCode = runFirstUseLedger(process.argv);
