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
  readonly start: number;
}

interface Job {
  readonly id: number;
  readonly start: number;
  readonly end: number;
}

interface Timing {
  readonly initialRuns: number;
  readonly initialMs: number;
}

const roles = new Set(["plan", "mutation", "acquire", "verify", "verdict"]);
const noTiming: Timing = { initialRuns: 0, initialMs: 0 };

function record(value: unknown): Readonly<Record<string, unknown>> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Readonly<Record<string, unknown>> : undefined;
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function isId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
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
    !distinct(plan.jobs.filter(({ artifact }) => artifact !== undefined).map(({ run, artifact }) => `${String(run)}/${artifact ?? ""}`))) return undefined;

  const assigned = new Set([...plan.standard.jobs, ...plan.candidate.jobs]);
  if (assigned.size !== jobs.size || !plan.jobs.every(({ key }) => assigned.has(key))) return undefined;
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

function rows(value: unknown): readonly Readonly<Record<string, unknown>>[] | undefined {
  const isRecord = (entry: unknown): entry is Readonly<Record<string, unknown>> => record(entry) !== undefined;
  return items(value, isRecord) ? value : undefined;
}

function indexRows<T>(observed: ReturnType<typeof rows>, expected: number, key: (row: Readonly<Record<string, unknown>>) => T) {
  if (observed?.length !== expected) return undefined;
  const indexed = new Map(observed.map((row) => [key(row), row]));
  return indexed.size === expected ? indexed : undefined;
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
    const start = timestamp(observed?.run_started_at);
    if (observed?.run_attempt !== run.attempt || observed.path !== run.path ||
      observed.head_sha !== plan.pins.head || !Number.isFinite(start)) return undefined;
    result.set(run.id, { ...run, start });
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
    const start = timestamp(observed?.started_at);
    const end = timestamp(observed?.completed_at);
    if (run === undefined || observed === undefined || !isId(observed.id) || observed.run_attempt !== run.attempt ||
      observed.head_sha !== plan.pins.head || observed.status !== "completed" || observed.conclusion !== "success" ||
      !Number.isFinite(start) || !Number.isFinite(end) || start < run.start || end <= start) return undefined;
    result.set(spec.key, { id: observed.id, start, end });
  }
  return result;
}

function readTimings(plan: Plan, runs: ReadonlyMap<number, Run>, jobs: ReadonlyMap<string, Job>,
  evidence: Readonly<Record<string, unknown>>): ReadonlyMap<string, Timing> | undefined {
  const timed = plan.jobs.filter(({ selector }) => selector !== undefined);
  const timings = indexRows(rows(evidence.timings), timed.length, (row) => row.job);
  const artifacts = indexRows(rows(evidence.artifacts), timed.length, (row) => row.id);
  if (timings === undefined || artifacts === undefined || !distinct([...timings.values()].map(({ artifact }) => artifact))) return undefined;
  const result = new Map<string, Timing>();
  for (const spec of timed) {
    const run = runs.get(spec.run);
    const job = jobs.get(spec.key);
    const timing = timings.get(job?.id);
    const artifact = artifacts.get(timing?.artifact);
    const owner = record(artifact?.workflow_run);
    if (timing === undefined || job === undefined || run === undefined || timing.run !== run.id || timing.attempt !== run.attempt ||
      timing.selector !== spec.selector || !isId(timing.artifact) || artifact === undefined || artifact.name !== spec.artifact || artifact.expired !== false ||
      owner?.id !== run.id || owner.head_sha !== plan.pins.head || !samePins(timing.pins, plan.pins) ||
      !isId(timing.initialRuns) || typeof timing.initialMs !== "number" || !Number.isFinite(timing.initialMs) ||
      timing.initialMs <= 0 || timing.initialMs > job.end - job.start) return undefined;
    result.set(spec.key, { initialRuns: timing.initialRuns, initialMs: timing.initialMs });
  }
  return result;
}

function samePins(actual: unknown, expected: Pins): boolean {
  return isPins(actual) && actual.head === expected.head && actual.base === expected.base &&
    actual.tree === expected.tree && actual.runtime === expected.runtime;
}

function totals(arm: Arm, planJobs: ReadonlyMap<string, ExpectedJob>, runs: ReadonlyMap<number, Run>,
  jobs: ReadonlyMap<string, Job>, timings: ReadonlyMap<string, Timing>): Totals | undefined {
  const start = runs.get(arm.run)?.start;
  const end = jobs.get(arm.verdict)?.end;
  if (start === undefined || end === undefined) return undefined;

  let initialRuns = 0;
  let initialMs = 0;
  let jobMs = 0;
  for (const key of arm.jobs) {
    const spec = planJobs.get(key);
    const job = jobs.get(key);
    const jobRun = spec === undefined ? undefined : runs.get(spec.run);
    if (spec === undefined || job === undefined || jobRun === undefined || jobRun.start < start || job.end > end ||
      spec.needs.some((need) => (jobs.get(need)?.end ?? Infinity) > job.start)) return undefined;
    const timing = timings.get(key) ?? noTiming;
    initialRuns += timing.initialRuns;
    initialMs += timing.initialMs;
    jobMs += job.end - job.start;
  }
  if (!Number.isSafeInteger(initialRuns) || !Number.isFinite(initialMs)) return undefined;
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
  const evidence = record(observations);
  if (evidence === undefined) return reject("evidence");
  const runs = readRuns(plan, evidence.runs);
  if (runs === undefined) return reject("runs");
  const jobs = readJobs(plan, runs, evidence.jobs);
  if (jobs === undefined) return reject("jobs");
  const timings = readTimings(plan, runs, jobs, evidence);
  if (timings === undefined) return reject("timings");
  const standard = totals(plan.standard, planJobs, runs, jobs, timings);
  const candidate = totals(plan.candidate, planJobs, runs, jobs, timings);
  if (standard === undefined || candidate === undefined) return reject("window");
  return { matched: true, standard, candidate,
    supportsSavings: candidate.initialMs < standard.initialMs && candidate.wallMs <= standard.wallMs };
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

if (import.meta.main) {
  try {
    const [plan, observations] = process.argv.slice(2);
    if (plan === undefined || observations === undefined || process.argv.length !== 4) {
      throw new Error("usage: mutation-first-use-ledger <plan.json> <observations.json>");
    }
    const result = accountFirstUse(readJson(plan), readJson(observations));
    console.log(JSON.stringify(result));
    process.exitCode = result.matched ? 0 : 2;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  }
}
