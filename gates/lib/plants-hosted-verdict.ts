import { inspectHostedPlants } from "../bin/plants.ts";
import { blocker } from "./axe-verdict.ts";
import { judgePlant } from "./plant-judge.ts";
import { currentPlantCheckout, isPlantCheckout, plantInputDigests, positiveInteger, samePlantCheckout } from "./plant-runner.ts";
import type { PlantCheckout } from "./plant-runner.ts";
import { derivePreparedCaseWork, partitionsPreparedCaseWork } from "./plants-hosted-plan.ts";
import type { PreparedCaseWork } from "./plants-hosted-plan.ts";

export interface HostedPlantsVerdict {
  readonly exit: 0 | 1 | 2;
  readonly findings: readonly string[];
  readonly unresolved: readonly string[];
}

export interface ExpectedHostedPlantUpload {
  readonly repositoryId: number;
  readonly workflow: string;
  readonly runId: number;
  readonly attempt: number;
  readonly apiPrHead: string;
  readonly jobName: string;
  readonly uploadStep: string;
  readonly artifactName: string;
}

export interface BoundHostedPlantUpload {
  readonly jobId: number;
  readonly upload: { readonly artifactId: number; readonly digest: string };
}

/** In-process result of the authenticated preparation and discovery collector. */
export interface CollectedBrowserWork {
  readonly tested: Attempt;
  readonly caseInputBytesDigest: string;
  readonly inventory: PreparedCaseWork;
  readonly preparation: { readonly jobId: number; readonly artifactId: number };
  readonly discovery: { readonly jobId: number; readonly artifactId: number };
}

type Fields = Record<string, unknown>;

interface Attempt {
  readonly checkout: PlantCheckout;
  readonly repositoryId: number;
  readonly workflow: string;
  readonly apiPrHead: string;
  readonly runId: number;
  readonly attempt: number;
}

interface Producer {
  readonly id: number;
  readonly name: string;
  readonly role: string;
  readonly artifactId: number;
  readonly digest: string;
}

interface CaseReceipt {
  readonly caseId: string;
  readonly inputDigest: string;
  readonly inputBytesDigest: string;
  readonly gateExit: 0 | 1 | 2;
  readonly stdout: readonly string[];
  readonly stderr: readonly string[];
  readonly findings: readonly string[];
  readonly notes: readonly string[];
  readonly terminalStage: string;
  readonly reachedStages: readonly string[];
  readonly cause: unknown;
  readonly work: ReadonlyMap<string, Fields>;
}

const hexDigest = /^[a-f0-9]{64}$/u;
const uploadDigest = /^sha256:[a-f0-9]{64}$/u;
const stages = new Set(["inputs", "build", "capture", "render", "audit", "evaluate"]);
const roles = new Set(["structural", "full-control", "staged"]);
const visualRefusals = new Set(["render-failed", "render-timeout", "closed-shadow-root", "pointer-target", "font", "network", "io"]);

function object(value: unknown): value is Fields {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function list(value: unknown): readonly unknown[] | undefined {
  return Array.isArray(value) ? value : undefined;
}

function uniqueNamedRecord(value: unknown, name: string): Fields | undefined {
  const entries = list(value);
  if (name.length === 0 || !entries?.every(object)) return undefined;
  const matching = entries.filter((entry) => entry.name === name);
  const [found] = matching;
  if (matching.length !== 1 || found === undefined
    || entries.some((entry) => entry !== found && entry.id !== undefined && entry.id === found.id)) return undefined;
  return found;
}

function hostedTime(value: unknown): number {
  return typeof value === "string" && value.endsWith("Z") ? Date.parse(value) : Number.NaN;
}

/** Reconcile metadata after an independent collector establishes retrieval provenance and tested checkout. */
export function bindHostedPlantUpload(expected: ExpectedHostedPlantUpload, observations: unknown): BoundHostedPlantUpload | undefined {
  if (!object(observations) || !object(observations.runAttempt)) return undefined;
  const { runAttempt } = observations;
  const { runId, attempt, apiPrHead, repositoryId } = expected;
  if (runAttempt.id !== runId || runAttempt.run_attempt !== attempt || runAttempt.path !== expected.workflow
    || runAttempt.head_sha !== apiPrHead || !object(runAttempt.repository)
    || runAttempt.repository.id !== repositoryId) return undefined;

  const job = uniqueNamedRecord(observations.jobs, expected.jobName);
  if (job === undefined || !positiveInteger(job.id) || job.run_id !== runId || job.run_attempt !== attempt
    || job.head_sha !== apiPrHead || job.status !== "completed" || job.conclusion !== "success") return undefined;
  const step = uniqueNamedRecord(job.steps, expected.uploadStep);
  if (step === undefined || !positiveInteger(step.number) || step.status !== "completed" || step.conclusion !== "success") return undefined;

  const artifact = uniqueNamedRecord(observations.artifacts, expected.artifactName);
  if (artifact === undefined || !positiveInteger(artifact.id) || artifact.expired !== false
    || typeof artifact.digest !== "string" || !uploadDigest.test(artifact.digest) || !object(artifact.workflow_run)
    || artifact.workflow_run.id !== runId || artifact.workflow_run.head_sha !== apiPrHead
    || artifact.workflow_run.repository_id !== repositoryId) return undefined;
  const jobStart = hostedTime(job.started_at);
  const jobEnd = hostedTime(job.completed_at);
  const stepStart = hostedTime(step.started_at);
  const stepEnd = hostedTime(step.completed_at);
  const created = hostedTime(artifact.created_at);
  if (!(jobStart <= stepStart && stepStart <= created && created <= stepEnd && stepEnd <= jobEnd)) return undefined;

  const records = list(observations.uploadRecords);
  const trace = records?.[0];
  if (records?.length !== 1 || !object(trace) || !object(trace.source)
    || trace.source.repositoryId !== repositoryId || trace.source.runId !== runId || trace.source.attempt !== attempt
    || trace.source.jobId !== job.id || trace.source.stepNumber !== step.number
    || trace.artifactId !== artifact.id || trace.name !== expected.artifactName || trace.digest !== artifact.digest) return undefined;
  return { jobId: job.id, upload: { artifactId: artifact.id, digest: artifact.digest } };
}

function strings(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((entry: unknown) => typeof entry === "string");
}

function arraysEqual(first: readonly string[], second: readonly string[]): boolean {
  return first.length === second.length && first.every((value, index) => value === second[index]);
}

function exactKeys(actual: readonly string[], expected: ReadonlySet<string>): boolean {
  return actual.length === expected.size && new Set(actual).size === actual.length && actual.every((value) => expected.has(value));
}

function testedAttempt(value: unknown): Attempt | undefined {
  if (!object(value) || !isPlantCheckout(value.checkout) || !positiveInteger(value.repositoryId) || !positiveInteger(value.runId)
    || !positiveInteger(value.attempt) || value.workflow !== ".github/workflows/plants-scaling-shadow.yml" || !object(value.pr)
    || !positiveInteger(value.pr.number) || typeof value.apiPrHead !== "string" || value.pr.head !== value.apiPrHead
    || value.checkout.parents.length !== 2 || value.checkout.parents[0] !== value.pr.base || value.checkout.parents[1] !== value.pr.head) return undefined;
  return { checkout: value.checkout, repositoryId: value.repositoryId, workflow: value.workflow,
    apiPrHead: value.apiPrHead, runId: value.runId, attempt: value.attempt };
}

function readProducers(expected: readonly unknown[], received: readonly unknown[], tested: Attempt, unresolved: string[]): ReadonlyMap<number, Producer> {
  const jobs = received.filter(object);
  const known = new Set<string>();
  const producers = new Map<number, Producer>();
  const artifacts = new Set<number>();
  for (const entry of expected) {
    if (!object(entry) || typeof entry.name !== "string" || typeof entry.role !== "string" || !roles.has(entry.role) || known.has(entry.name)) {
      unresolved.push("invalid or duplicate planned Plants producer");
      continue;
    }
    const { name, role } = entry;
    known.add(name);
    const matches = jobs.filter((job) => job.name === name);
    const [job] = matches;
    if (matches.length !== 1 || job === undefined) { unresolved.push(`${name}: missing or duplicate producing job`); continue; }
    if (job.runId !== tested.runId || job.attempt !== tested.attempt || job.headSha !== tested.apiPrHead || job.role !== role) {
      unresolved.push(`${name}: tested run, attempt, PR head or producer role differs`);
      continue;
    }
    if (job.status !== "completed" || job.conclusion !== "success") {
      unresolved.push(`${name}: producing job did not complete successfully (${typeof job.conclusion === "string" ? job.conclusion : "unavailable"})`);
      continue;
    }
    const start = typeof job.startedAt === "string" ? Date.parse(job.startedAt) : Number.NaN;
    const end = typeof job.completedAt === "string" ? Date.parse(job.completedAt) : Number.NaN;
    const { id, upload } = job;
    if (!positiveInteger(id) || producers.has(id) || !Number.isFinite(start) || !Number.isFinite(end) || end < start
      || !object(upload) || !positiveInteger(upload.artifactId) || artifacts.has(upload.artifactId)
      || typeof upload.digest !== "string" || !uploadDigest.test(upload.digest)) {
      unresolved.push(`${name}: invalid or missing job identity, timing or artifact upload`);
      continue;
    }
    artifacts.add(upload.artifactId);
    producers.set(id, { id, name, role, artifactId: upload.artifactId, digest: upload.digest });
  }
  if (jobs.length !== received.length || jobs.some((job) => typeof job.name !== "string" || !known.has(job.name))) {
    unresolved.push("unexpected Plants job outside the plan");
  }
  return producers;
}

function bindingProblem(receipt: Fields, tested: Attempt, producers: ReadonlyMap<number, Producer>, role: string): string | undefined {
  if (!isPlantCheckout(receipt.checkout) || !samePlantCheckout(receipt.checkout, tested.checkout)) return "tested checkout differs";
  if (receipt.runId !== tested.runId || receipt.attempt !== tested.attempt) return "run or attempt differs";
  const producer = typeof receipt.jobId === "number" ? producers.get(receipt.jobId) : undefined;
  if (producer?.role !== role || producer.artifactId !== receipt.artifactId || producer.digest !== receipt.digest) return "producing job or artifact binding differs";
  return undefined;
}

function indexReceipts(records: readonly unknown[], wanted: ReadonlySet<string>, unresolved: string[], role: string): ReadonlyMap<string, Fields> {
  const result = new Map<string, Fields>();
  const duplicates = new Set<string>();
  for (const receipt of records) {
    if (!object(receipt) || typeof receipt.caseId !== "string" || !wanted.has(receipt.caseId)) {
      unresolved.push(`${role}: invalid or unexpected case receipt`);
      continue;
    }
    const { caseId } = receipt;
    if (result.has(caseId) || duplicates.has(caseId)) {
      unresolved.push(`${caseId}: duplicate ${role} receipt`);
      duplicates.add(caseId);
      result.delete(caseId);
    } else result.set(caseId, receipt);
  }
  return result;
}

function axeRules(value: unknown): boolean {
  return list(value)?.every((rule) => object(rule) && typeof rule.id === "string"
    && list(rule.nodes)?.every((node) => object(node)
      && list(node.target)?.every((part) => typeof part === "string" || strings(part)) === true) === true) === true;
}

function validWork(gate: string, key: string, outcome: string, result: Fields): boolean {
  const parts = key.split("/");
  const [story, theme, engine, capture] = parts;
  if (story === undefined || story === "" || (theme !== "light" && theme !== "dark")) return false;
  if (gate === "visual") {
    if (parts.length !== 4 || engine === undefined || engine === "" || (capture !== "first" && capture !== "second")) return false;
    return outcome === "captured" ? typeof result.imageDigest === "string" && hexDigest.test(result.imageDigest)
      && (result.baselineDigest === null || (typeof result.baselineDigest === "string" && hexDigest.test(result.baselineDigest)))
      : visualRefusals.has(outcome) && object(result.entry) && result.entry.status === outcome && result.entry.story === story && result.entry.theme === theme;
  }
  if (gate !== "axe" || parts.length !== 2) return false;
  if (outcome === "evaluated") return axeRules(result.violations) && axeRules(result.incomplete);
  if (outcome === "render-failed" || outcome === "render-timeout") return typeof result.message === "string" && result.message !== "";
  const { closed, empty, outside, pointer } = result;
  return outcome === "blocked" && strings(closed) && typeof empty === "boolean" && strings(outside)
    && (pointer === undefined || typeof pointer === "string")
    && blocker({ closed, empty, outside, ...(pointer === undefined ? {} : { pointer }) }) !== undefined;
}

function parseCaseReceipt(receipt: Fields, gate: string): CaseReceipt | undefined {
  const { caseId, gateExit, findings, notes, stdout, stderr, reachedStages, terminalStage, cause, inputDigest, inputBytesDigest } = receipt;
  const work = list(receipt.work);
  if (typeof caseId !== "string" || (gateExit !== 0 && gateExit !== 1 && gateExit !== 2)
    || !strings(findings) || !strings(notes) || !strings(stdout) || !strings(stderr)
    || !strings(reachedStages) || reachedStages[0] !== "inputs" || new Set(reachedStages).size !== reachedStages.length
    || !reachedStages.every((stage) => stages.has(stage)) || typeof terminalStage !== "string" || reachedStages.at(-1) !== terminalStage
    || typeof inputDigest !== "string" || !hexDigest.test(inputDigest) || work === undefined
    || typeof inputBytesDigest !== "string" || !hexDigest.test(inputBytesDigest)) return undefined;
  if (gateExit === 2 ? typeof cause !== "string" || cause === "" || !stderr.includes(cause)
    : cause !== undefined || terminalStage !== "evaluate") return undefined;
  const observations = new Map<string, Fields>();
  for (const row of work) {
    if (!object(row) || typeof row.key !== "string" || observations.has(row.key) || typeof row.outcome !== "string"
      || !object(row.result) || !validWork(gate, row.key, row.outcome, row.result)) return undefined;
    observations.set(row.key, row);
  }
  if (gate === "visual" || gate === "axe") {
    if (gateExit !== 2 && (!reachedStages.includes("build") || !reachedStages.includes(gate === "visual" ? "capture" : "render")
      || observations.size === 0)) return undefined;
    if (terminalStage === "inputs" && observations.size !== 0) return undefined;
    if (work.some((row) => object(row) && row.outcome === "evaluated") && !reachedStages.includes("audit")) return undefined;
  }
  return { caseId, gateExit, findings, notes, stdout, stderr, reachedStages, terminalStage, cause, work: observations, inputDigest, inputBytesDigest };
}

function observedWorkKey(key: string): string {
  const [, story, theme, engine, capture] = key.split("|");
  return engine === undefined ? `${story}/${theme}` : `${story}/${theme}/${engine}/${capture === "run-1" ? "first" : "second"}`;
}

/** Match authoritative collected work to the live case and this exact attempt. */
export function collectedBrowserWorkKeys(
  collected: CollectedBrowserWork, tested: Attempt, caseId: string, caseInputBytesDigest: string,
): ReadonlySet<string> | undefined {
  const claimed = collected.tested;
  if (!samePlantCheckout(claimed.checkout, tested.checkout) || claimed.repositoryId !== tested.repositoryId
    || claimed.workflow !== tested.workflow || claimed.apiPrHead !== tested.apiPrHead
    || claimed.runId !== tested.runId || claimed.attempt !== tested.attempt
    || collected.inventory.caseId !== caseId || collected.caseInputBytesDigest !== caseInputBytesDigest) return undefined;
  const keys = new Set(collected.inventory.keys.map(observedWorkKey));
  return keys.size > 0 && keys.size === collected.inventory.keys.length ? keys : undefined;
}

/** Validate the collector's independent inputs before comparing either arm. */
function requiredBrowserWork(
  entry: Fields, caseId: string, gate: string, caseInputBytesDigest: string, tested: unknown, jobs: unknown,
  comparisonProducers: ReadonlyMap<number, Producer>, comparisonArtifacts: ReadonlySet<unknown>,
): ReadonlySet<string> | undefined {
  const { preparation, scheduledKeys, omittedKeys } = entry;
  if (entry.role !== gate || !object(preparation) || preparation.caseId !== caseId
    || preparation.caseInputBytesDigest !== caseInputBytesDigest || !object(preparation.inventoryWitness)
    || preparation.inventoryWitness.caseId !== caseId || preparation.inventoryWitness.caseInputBytesDigest !== caseInputBytesDigest
    || !object(preparation.receipt) || typeof preparation.receipt.jobId !== "number"
    || comparisonProducers.has(preparation.receipt.jobId) || comparisonArtifacts.has(preparation.receipt.artifactId)
    || !strings(scheduledKeys) || !strings(omittedKeys)) return undefined;
  try {
    const inventory = derivePreparedCaseWork(tested, jobs, preparation, entry);
    if (!partitionsPreparedCaseWork(inventory, scheduledKeys, omittedKeys)) return undefined;
    // This terminal route has no authenticated omitted-work proof or reducer yet.
    if (omittedKeys.length !== 0) return undefined;
    return new Set(inventory.keys.map(observedWorkKey));
  } catch {
    return undefined;
  }
}

function caseMismatch(control: CaseReceipt, staged: CaseReceipt): boolean {
  return control.gateExit !== staged.gateExit || control.terminalStage !== staged.terminalStage || control.cause !== staged.cause
    || !arraysEqual(control.reachedStages, staged.reachedStages) || !arraysEqual(control.findings, staged.findings)
    || !arraysEqual(control.notes, staged.notes) || !arraysEqual(control.stdout, staged.stdout) || !arraysEqual(control.stderr, staged.stderr)
    || !exactKeys([...staged.work.keys()], new Set(control.work.keys()))
    || [...control.work].some(([key, result]) => JSON.stringify(result) !== JSON.stringify(staged.work.get(key)));
}

/** Local whole-tree and receipt verification after the hosted collector establishes the producer metadata. */
export async function verifyHostedPlants(
  root: string, evidence: unknown, collectedWork?: ReadonlyMap<string, CollectedBrowserWork>,
): Promise<HostedPlantsVerdict> {
  const live = await inspectHostedPlants(root);
  if ("cause" in live) return { exit: 2, findings: [], unresolved: [live.cause] };
  const findings = [...live.findings];
  const unresolved: string[] = [];
  if (!object(evidence) || evidence.schema !== "hosted-plants-verdict/v1" || !object(evidence.plan)) {
    return { exit: 2, findings, unresolved: ["invalid hosted Plants evidence envelope"] };
  }
  const tested = testedAttempt(evidence.tested);
  const expectedJobs = list(evidence.plan.expectedJobs);
  const jobs = list(evidence.jobs);
  const full = list(evidence.control);
  const staged = list(evidence.staged);
  const wanted = new Set(live.cases.keys());
  if (tested === undefined || expectedJobs === undefined || jobs === undefined || full === undefined || staged === undefined
    || !strings(evidence.plan.cases)) return { exit: 2, findings, unresolved: ["invalid tested revision, Plants plan or case receipts"] };
  try {
    if (!samePlantCheckout(await currentPlantCheckout(root, process.env), tested.checkout)) unresolved.push("live tested Plants checkout differs from the evidence");
  } catch {
    unresolved.push("live tested Plants checkout cannot be verified");
  }
  if (unresolved.length > 0) return { exit: 2, findings, unresolved };
  if (!exactKeys(evidence.plan.cases, wanted)) unresolved.push("planned cases differ from the live structural inventory");
  const producers = readProducers(expectedJobs, jobs, tested, unresolved);
  const comparisonArtifacts = new Set([...producers.values()].map(({ artifactId }) => artifactId));
  const browserCases = new Set([...live.cases].filter(([, { gate }]) => gate === "visual" || gate === "axe").map(([caseId]) => caseId));
  const prepared = object(evidence.preparedWork) ? evidence.preparedWork : undefined;
  const plannedBrowserWork = indexReceipts(list(prepared?.cases) ?? [], browserCases, unresolved, "prepared work inventory");
  const plannedEarlyInputs = indexReceipts(list(prepared?.earlyInputCases) ?? [], browserCases, unresolved, "early input work inventory");
  if (evidence.preparedWork !== undefined && (list(prepared?.cases) === undefined || list(prepared?.earlyInputCases) === undefined)) {
    unresolved.push("invalid prepared work inventory");
  }
  const structural = evidence.structural;
  if (!object(structural) || bindingProblem(structural, tested, producers, "structural") !== undefined
    || !object(structural.inputDigests) || structural.inputDigests.registry !== live.inputDigests.registry
    || structural.inputDigests.workflow !== live.inputDigests.workflow || structural.inputDigests.contract !== live.inputDigests.contract
    || structural.exit !== (live.findings.length > 0 ? 1 : 0) || !strings(structural.findings) || !arraysEqual(structural.findings, live.findings)
    || !strings(structural.unresolved) || structural.unresolved.length !== 0) unresolved.push("structural receipt differs from the live Plants verdict");
  const controlRecords = indexReceipts(full, wanted, unresolved, "full-control");
  const stagedRecords = indexReceipts(staged, wanted, unresolved, "staged");
  const readCase = (raw: Fields | undefined, caseId: string, gate: string, role: string,
    inputs: Awaited<ReturnType<typeof plantInputDigests>>): CaseReceipt | undefined => {
    const problem = raw === undefined ? "missing case receipt" : bindingProblem(raw, tested, producers, role);
    if (raw === undefined || problem !== undefined) {
      unresolved.push(`${caseId}: ${role}: ${problem ?? "missing case receipt"}`);
      return undefined;
    }
    const receipt = parseCaseReceipt(raw, gate);
    if (receipt === undefined) {
      unresolved.push(`${caseId}: ${role}: incomplete stages, work observations, case input bytes or gate output`);
      return undefined;
    }
    if (receipt.inputDigest !== inputs.inputDigest || receipt.inputBytesDigest !== inputs.inputBytesDigest) {
      unresolved.push(`${caseId}: ${role}: observed case bytes differ from the live tested inputs`);
      return undefined;
    }
    return receipt;
  };
  for (const [caseId, { gate, path, plant }] of live.cases) {
    const inputs = await plantInputDigests(root, caseId).catch(() => undefined);
    if (inputs === undefined) {
      unresolved.push(`${caseId}: could not read live case bytes`);
      continue;
    }
    const ordinary = readCase(controlRecords.get(caseId), caseId, gate, "full-control", inputs);
    const candidate = readCase(stagedRecords.get(caseId), caseId, gate, "staged", inputs);
    if (browserCases.has(caseId)) {
      const entry = plannedBrowserWork.get(caseId);
      const earlyInput = plannedEarlyInputs.get(caseId);
      if (earlyInput !== undefined) {
        if (entry !== undefined || collectedWork?.has(caseId) === true || plant.expect !== "error" || earlyInput.caseInputBytesDigest !== inputs.inputBytesDigest
          || !isPlantCheckout(earlyInput.checkout) || !samePlantCheckout(earlyInput.checkout, tested.checkout)
          || earlyInput.runId !== tested.runId || earlyInput.attempt !== tested.attempt
          || ordinary?.terminalStage !== "inputs" || candidate?.terminalStage !== "inputs") {
          unresolved.push(`${caseId}: invalid independent early input work inventory`);
        }
      } else {
        const collected = collectedWork?.get(caseId);
        let expected: ReadonlySet<string> | undefined;
        if (collectedWork === undefined) {
          if (entry !== undefined) expected = requiredBrowserWork(
            entry, caseId, gate, inputs.inputBytesDigest, evidence.tested, prepared?.jobs, producers, comparisonArtifacts,
          );
        } else if (collected !== undefined
          && ![collected.preparation, collected.discovery].some(({ jobId, artifactId }) =>
            producers.has(jobId) || comparisonArtifacts.has(artifactId))) {
          expected = collectedBrowserWorkKeys(collected, tested, caseId, inputs.inputBytesDigest);
        }
        if (expected === undefined) unresolved.push(`${caseId}: missing or invalid independent prepared work inventory`);
        else if ([ordinary, candidate].some((receipt) => receipt !== undefined && !exactKeys([...receipt.work.keys()], expected))) {
          unresolved.push(`${caseId}: browser observations do not cover the independent work inventory`);
        }
      }
    }
    const judgments = new Set<string>();
    for (const receipt of [ordinary, candidate]) if (receipt !== undefined) {
      const problem = judgePlant(gate, plant, { exit: receipt.gateExit, stdout: receipt.stdout, stderr: receipt.stderr });
      if (problem !== undefined) judgments.add(problem);
    }
    const rule = { pass: "not-accepted", fail: "not-caught", error: "not-reported-broken" }[plant.expect];
    for (const problem of judgments) findings.push(`${path}: plants: ${rule}: ${problem}`);
    if (ordinary !== undefined && candidate !== undefined && judgments.size === 0 && caseMismatch(ordinary, candidate)) {
      unresolved.push(`${caseId}: full-control and staged observations differ`);
    }
  }
  return { exit: unresolved.length > 0 ? 2 : findings.length > 0 ? 1 : 0, findings, unresolved };
}
