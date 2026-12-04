import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { blocker } from "./axe-verdict.ts";
import type { Rendered } from "./axe-verdict.ts";

export interface HostedPlantsAssignment {
  readonly lane: string;
  readonly keys: readonly string[];
}

export interface HostedPlantsPlan {
  readonly assignments: readonly HostedPlantsAssignment[];
  readonly outputs: Readonly<Record<string, string>>;
  readonly unresolved: readonly string[];
}

export interface PreparedCaseWork {
  readonly caseId: string;
  readonly keys: readonly string[];
}

type RecordValue = Record<string, unknown>;

const maxManifestBytes = 16_000_000;
export const maxManifestKeys = 100_000;
const maxJobOutput = 1_000_000;
const maxWorkflowOutput = 50_000_000;
const maxMatrixJobs = 256;
const themes = ["light", "dark"];
const runs = ["run-1", "run-2"];
const digest = (text: string): string => createHash("sha256").update(text).digest("hex");
const isDigest = (value: unknown): boolean => typeof value === "string" && /^[a-f0-9]{64}$/u.test(value);
const isRevision = (value: unknown): boolean => typeof value === "string" && /^[a-f0-9]{40}$/u.test(value);
const isPositive = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value > 0;
const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const isLane = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,99}$/u.test(value);

function record(value: unknown): RecordValue {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error("invalid evidence object");
  return value as RecordValue;
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value) || value.length > maxManifestKeys) throw new Error("invalid evidence list");
  return value as unknown[];
}

function stringList(value: unknown): string[] {
  const values = list(value);
  if (!values.every((item) => typeof item === "string")) throw new Error("invalid evidence text list");
  return values;
}

function keyed(value: unknown, key: string): Map<unknown, RecordValue> {
  const entries = new Map<unknown, RecordValue>();
  for (const item of list(value).map(record)) {
    const id = item[key];
    if ((!isText(id) && !isPositive(id)) || entries.has(id)) throw new Error("missing or duplicate evidence identity");
    entries.set(id, item);
  }
  return entries;
}

function get(entries: ReadonlyMap<unknown, RecordValue>, key: unknown): RecordValue {
  const item = entries.get(key);
  if (item === undefined) throw new Error("referenced evidence is missing");
  return item;
}

function requireEvidence(condition: unknown, reason: string): asserts condition {
  if (!condition) throw new Error(reason);
}

function testedCheckout(tested: RecordValue): RecordValue {
  const pr = record(tested.pr);
  const checkout = record(tested.checkout);
  requireEvidence(
    isPositive(tested.repositoryId) && isPositive(tested.runId) && isPositive(tested.attempt)
      && tested.workflow === ".github/workflows/plants-scaling-shadow.yml"
      && isPositive(pr.number) && isRevision(pr.head) && isRevision(pr.base) && pr.head !== pr.base
      && isRevision(checkout.commit) && checkout.commit !== pr.head && checkout.commit !== pr.base
      && isRevision(checkout.tree) && isDeepStrictEqual(checkout.parents, [pr.base, pr.head])
      && (tested.apiPrHead === undefined || tested.apiPrHead === pr.head),
    "invalid tested source identity",
  );
  return checkout;
}

function requireJob(job: RecordValue, tested: RecordValue, role: string, label: string): void {
  const start = isText(job.startedAt) ? Date.parse(job.startedAt) : NaN;
  const end = isText(job.completedAt) ? Date.parse(job.completedAt) : NaN;
  requireEvidence(isPositive(job.id) && isText(job.name) && job.role === role, `${label} job has the wrong identity`);
  requireEvidence(job.headSha === record(tested.pr).head, `${label} job has the wrong API PR head`);
  requireEvidence(job.runId === tested.runId, `${label} job has the wrong run`);
  requireEvidence(job.attempt === tested.attempt, `${label} job has the wrong attempt`);
  requireEvidence(job.status === "completed" && job.conclusion === "success" && end >= start, `${label} job did not complete successfully`);
}

function requireReceipt(receipt: RecordValue, job: RecordValue, tested: RecordValue, label: string): void {
  const upload = record(job.upload);
  requireEvidence(isDeepStrictEqual(receipt.checkout, tested.checkout), `${label} has the wrong tested checkout`);
  requireEvidence(receipt.runId === tested.runId && receipt.attempt === tested.attempt, `${label} has the wrong run or attempt`);
  requireEvidence(receipt.jobId === job.id, `${label} was uploaded by a different job`);
  requireEvidence(isPositive(receipt.artifactId) && receipt.artifactId === upload.artifactId
    && isDigest(receipt.digest) && receipt.digest === upload.digest, `${label} has the wrong immutable upload`);
}

function sameKeys(left: readonly string[], right: readonly string[]): boolean {
  const expected = new Set(right);
  return expected.size === right.length && left.length === right.length && new Set(left).size === left.length
    && left.every((key) => expected.has(key));
}

function verifiedInventory(preparation: RecordValue, tested: RecordValue, byName: ReadonlyMap<unknown, RecordValue>): string[] {
  const producer = get(byName, preparation.producer);
  requireJob(producer, tested, "preparation", "preparation");
  requireReceipt(record(preparation.receipt), producer, tested, "preparation");
  requireEvidence(isPositive(preparation.compressedBytes) && preparation.compressedBytes <= 4_294_967_294
    && preparation.compressedBytes === preparation.verifiedCompressedBytes && isDigest(preparation.inputDigest),
  "prepared archive lacks a verified compressed length or input digest");
  const witness = record(preparation.inventoryWitness);
  const index = record(preparation.index);
  const entries = Object.entries(record(index.entries));
  const storyIds = stringList(witness.storyIds);
  requireEvidence(index.v === 5 && entries.length <= maxManifestKeys && storyIds.length > 0
    && witness.schema === "hosted-plants-build-inventory/v1" && witness.source === "independent-post-overlay-discovery"
    && witness.complete === true && witness.inputDigest === preparation.inputDigest
    && isDeepStrictEqual(witness.checkout, tested.checkout), "prepared index does not match complete inventory");
  const indexed: string[] = [];
  for (const [id, value] of entries) {
    const entry = record(value);
    requireEvidence(/^[\w-]+$/u.test(id) && entry.id === id && (entry.type === "story" || entry.type === "docs"),
      "prepared index does not match complete inventory");
    if (entry.type === "story") indexed.push(id);
  }
  requireEvidence(sameKeys(indexed, storyIds), "prepared index does not match complete inventory");
  return indexed;
}

interface OwnedAssignment extends HostedPlantsAssignment {
  readonly caseId: unknown;
  readonly preparationId: unknown;
}

/** Recompute the planned lane keys without trusting any lane membership in the received manifest. */
function assignLanes(lanes: unknown, cases: ReadonlyMap<unknown, RecordValue>): OwnedAssignment[] {
  const assignments: OwnedAssignment[] = [];
  const laneNames = new Set<string>();
  const offsets = new Map<unknown, number>();
  const schedules = new Map([...cases].map(([id, entry]) => [id, stringList(entry.scheduledKeys)]));
  const uniqueCaseByPreparation = new Map<unknown, RecordValue | undefined>();
  for (const entry of cases.values()) {
    uniqueCaseByPreparation.set(entry.preparationId, uniqueCaseByPreparation.has(entry.preparationId) ? undefined : entry);
  }
  let total = 0;
  for (const lane of list(lanes).map(record)) {
    const owner = lane.caseId === undefined ? uniqueCaseByPreparation.get(lane.preparationId) : get(cases, lane.caseId);
    requireEvidence(owner !== undefined && owner.preparationId === lane.preparationId
      && isLane(lane.lane) && !laneNames.has(lane.lane) && isPositive(lane.maxKeys)
      && (lane.empty === undefined || lane.empty === true), "invalid or ambiguous browser lane");
    const schedule = schedules.get(owner.caseId) ?? [];
    const offset = offsets.get(owner.caseId) ?? 0;
    const keys = lane.empty === true ? [] : schedule.slice(offset, offset + lane.maxKeys);
    requireEvidence(lane.empty === true || keys.length > 0, "a browser lane has no assigned work");
    total += keys.length;
    requireEvidence(total <= maxManifestKeys, "assignment manifest exceeds the inventory bound");
    offsets.set(owner.caseId, offset + keys.length);
    laneNames.add(lane.lane);
    assignments.push({ lane: lane.lane, caseId: owner.caseId, preparationId: owner.preparationId, keys });
  }
  requireEvidence([...schedules].every(([id, schedule]) => (offsets.get(id) ?? 0) === schedule.length),
    "planned lanes do not cover the scheduled work");
  return assignments;
}

function exactKeys(entry: RecordValue, stories: readonly string[]): string[] {
  const { caseId, role } = entry;
  requireEvidence(isText(caseId) && !caseId.includes("|") && (role === "visual" || role === "axe"), "invalid browser case");
  if (role === "axe") return stories.flatMap((story) => themes.map((theme) => `${caseId}|${story}|${theme}`));
  // The standalone scope uses paired Docker runs. Cases using other engines declare them before observing work.
  const engines = entry.engines === undefined ? ["docker"] : stringList(entry.engines);
  requireEvidence(engines.length > 0 && new Set(engines).size === engines.length
    && engines.every((engine) => engine === "docker" || engine === "podman"), "invalid Visual capture engines");
  return stories.flatMap((story) => themes.flatMap((theme) =>
    engines.flatMap((engine) => runs.map((run) => `${caseId}|${story}|${theme}|${engine}|${run}`)),
  ));
}

/** Derive case work by checking the supplied preparation against its producer records and discovery witness. */
export function derivePreparedCaseWork(
  tested: unknown, producerJobs: unknown, preparation: unknown, casePlan: unknown,
): PreparedCaseWork {
  const source = record(tested);
  testedCheckout(source);
  const prepared = record(preparation);
  const entry = record(casePlan);
  requireEvidence(isText(entry.caseId), "invalid browser case");
  requireEvidence(isText(prepared.id) && entry.preparationId === prepared.id, "browser case references a different preparation");
  const stories = verifiedInventory(prepared, source, keyed(producerJobs, "name"));
  return { caseId: entry.caseId, keys: exactKeys(entry, stories) };
}

/** Check the planned partition of an independently derived inventory. The omitted keys still need their own proof. */
export function partitionsPreparedCaseWork(
  inventory: PreparedCaseWork, scheduled: readonly string[], omitted: readonly string[],
): boolean {
  return sameKeys([...scheduled, ...omitted], inventory.keys);
}

function rendered(value: unknown): Rendered {
  const observed = record(value);
  requireEvidence(typeof observed.empty === "boolean" && (observed.pointer === undefined || isText(observed.pointer)),
    "invalid Axe render observation");
  return {
    empty: observed.empty,
    closed: stringList(observed.closed),
    outside: stringList(observed.outside),
    ...(observed.pointer === undefined ? {} : { pointer: observed.pointer }),
  };
}

function checkAxeRules(items: unknown[]): void {
  const validImpact = (value: unknown): boolean => value === undefined || value === null
    || value === "minor" || value === "moderate" || value === "serious" || value === "critical";
  for (const rule of items.map(record)) {
    requireEvidence(isText(rule.id) && validImpact(rule.impact), "invalid Axe result rule");
    for (const node of list(rule.nodes).map(record)) {
      requireEvidence(validImpact(node.impact) && list(node.target).every((level) =>
        isText(level) || (Array.isArray(level) && level.length > 0 && level.every(isText))), "invalid Axe result node");
    }
  }
}

function checkAxeObservation(observation: RecordValue, caseReceipt: RecordValue): void {
  const stages = stringList(caseReceipt.reachedStages);
  if (observation.outcome === "render-failed" || observation.outcome === "render-timeout") {
    requireEvidence(isText(observation.message) && observation.evaluation === undefined && stages.includes("audit"),
      "Axe render failure lacks its terminal observation");
    return;
  }
  const observationBlocker = blocker(rendered(observation.rendered));
  if (observation.outcome === "pre-audit-blocker") {
    requireEvidence(observationBlocker !== undefined && observation.evaluation === undefined && stages.includes("audit"),
      "pre-audit blocker lacks a matching render observation");
    const [, story, theme] = String(observation.key).split("|");
    requireEvidence(isText(story) && isText(theme) && stringList(caseReceipt.findings).includes(
      `${story}/${theme}: axe: ${observationBlocker.rule}: ${observationBlocker.message}`,
    ), "pre-audit blocker lacks a matching render observation");
    return;
  }
  requireEvidence(observation.outcome === "evaluated", "invalid Axe observation outcome");
  const evaluation = observation.evaluation === undefined ? {} : record(observation.evaluation);
  requireEvidence(Array.isArray(evaluation.violations) && Array.isArray(evaluation.incomplete),
    "evaluated observation has no Axe result arrays");
  requireEvidence(observationBlocker === undefined && stages.includes("evaluate"), "evaluated observation did not reach Axe");
  checkAxeRules(list(evaluation.violations));
  checkAxeRules(list(evaluation.incomplete));
}

function receiptForCase(
  receipt: RecordValue, preparation: RecordValue, jobs: ReadonlyMap<unknown, RecordValue>, tested: RecordValue, role: string,
): void {
  const job = get(jobs, receipt.jobId);
  requireJob(job, tested, role, role);
  requireReceipt(receipt, job, tested, role);
  requireEvidence(receipt.inputDigest === preparation.inputDigest, `${role} receipt has different prepared inputs`);
  requireEvidence(receipt.gateExit === 0 || receipt.gateExit === 1 || receipt.gateExit === 2, `${role} gate exit is missing`);
  const stages = stringList(receipt.reachedStages);
  requireEvidence(stages.length > 0 && (stages.at(-1) === receipt.terminalStage
    || (receipt.terminalStage === "pre-audit-blocker" && stages.at(-1) === "audit")), `${role} terminal stage is not observed`);
  for (const field of ["findings", "notes", "stdout", "stderr"]) stringList(receipt[field]);
}

function requireOmission(
  proof: RecordValue, closure: RecordValue, control: RecordValue, observation: RecordValue,
  tested: RecordValue, jobs: ReadonlyMap<unknown, RecordValue>,
): void {
  requireEvidence(proof.outcome === observation.outcome && proof.inputDigest === control.inputDigest
    && isDeepStrictEqual(tested.checkout, proof.checkout)
    && closure.caseId === proof.caseId && closure.inputDigest === proof.inputDigest
    && isDigest(closure.digest) && closure.digest === proof.closureDigest
    && ["baselineDigest", "pinsDigest", "isolationDigest"].every((key) => isDigest(closure[key]) && closure[key] === proof[key]),
  "omitted observation closure differs");
  const provenance = record(proof.provenance);
  requireEvidence(provenance.jobId === control.jobId, "omitted observation provenance differs");
  requireReceipt(provenance, get(jobs, control.jobId), tested, "omitted observation provenance");
  const independent = record(proof.independentlyVerifiedBy);
  const verifier = get(jobs, independent.jobId);
  requireJob(verifier, tested, "omitted-proof", "omitted observation");
  requireReceipt(independent, verifier, tested, "omitted observation proof");
}

interface CaseEvidence {
  readonly tested: RecordValue;
  readonly jobs: ReadonlyMap<unknown, RecordValue>;
  readonly control: RecordValue;
  readonly staged: RecordValue;
  readonly proofs: readonly RecordValue[];
  readonly closure: unknown;
}

function checkCase(entry: RecordValue, preparation: RecordValue, stories: readonly string[], evidence: CaseEvidence): string[] {
  const { control, staged, jobs, tested, proofs, closure } = evidence;
  receiptForCase(control, preparation, jobs, tested, "full-control");
  receiptForCase(staged, preparation, jobs, tested, "staged");
  const scheduled = stringList(entry.scheduledKeys);
  const omitted = stringList(entry.omittedKeys);
  const controlWork = list(control.work);
  const expected = exactKeys(entry, stories);
  const full = keyed(controlWork, "key");
  const partial = keyed(staged.work, "key");
  const omittedProofs = keyed(proofs, "key");
  const scheduledKeys = new Set(scheduled);
  const omittedKeys = new Set(omitted);
  requireEvidence(!omitted.some((key) => scheduledKeys.has(key) || partial.has(key)), "observation counted twice");
  requireEvidence(scheduled.every((key) => partial.has(key)), "missing scheduled observation");
  requireEvidence(omitted.every((key) => omittedProofs.has(key)), "missing omitted observation proof");
  requireEvidence(sameKeys([...scheduled, ...omitted], expected)
    && sameKeys([...full.keys()].map(String), expected)
    && partial.size === scheduledKeys.size && omittedProofs.size === omittedKeys.size,
  "observation inventory differs from the complete prepared case");
  for (const [key, observation] of full) {
    if (entry.role === "axe") checkAxeObservation(observation, control);
    else requireEvidence(observation.outcome === "captured", "missing completed Visual capture");
    const current = partial.get(key);
    if (current === undefined) {
      requireOmission(get(omittedProofs, key), record(closure), control, observation, tested, jobs);
    } else {
      if (entry.role === "axe") checkAxeObservation(current, staged);
      requireEvidence(isDeepStrictEqual(observation, current), "scheduled observation differs from the ordinary control");
    }
  }
  for (const key of ["gateExit", "findings", "notes", "stdout", "stderr", "reachedStages", "terminalStage", "cause"]) {
    requireEvidence(isDeepStrictEqual(control[key], staged[key]), "ordered outcome differs from the ordinary control");
  }
  return stringList(control.findings);
}

function verifyManifest(value: unknown, tested: RecordValue, planner: RecordValue,
  preparations: Iterable<RecordValue>, assignments: readonly HostedPlantsAssignment[]): RecordValue {
  const artifact = record(value);
  const upload = record(planner.upload);
  const { bytes } = artifact;
  requireEvidence(isText(bytes) && isPositive(artifact.size) && artifact.size <= maxManifestBytes
    && artifact.size === Buffer.byteLength(bytes, "utf8") && isDigest(artifact.digest) && artifact.digest === digest(bytes)
    && artifact.digest === upload.digest && isPositive(artifact.artifactId) && artifact.artifactId === upload.artifactId
    && artifact.jobId === planner.id, "assignment manifest digest does not match the prepared dispatch");
  const planDigest = digest(JSON.stringify(assignments));
  const expected = {
    schema: "hosted-plants-assignment/v1", checkout: tested.checkout, runId: tested.runId, attempt: tested.attempt,
    planDigest, plannerJobId: planner.id,
    preparations: [...preparations].map((entry) => ({
      id: entry.id, archive: entry.receipt, compressedBytes: entry.compressedBytes,
      inputDigest: entry.inputDigest, indexDigest: digest(JSON.stringify(entry.index)),
    })),
    assignments,
  };
  requireEvidence(bytes === JSON.stringify(expected), "assignment manifest does not match the verified lane keys");
  return { artifactId: artifact.artifactId, size: artifact.size, digest: artifact.digest, jobId: artifact.jobId };
}

function checkMatrix(nonempty: number, plan: RecordValue): void {
  requireEvidence(nonempty <= maxMatrixJobs, `browser matrix has ${String(nonempty)} jobs, exceeding the platform limit of ${String(maxMatrixJobs)}`);
  requireEvidence(isPositive(plan.laneLimit), "invalid browser lane limit");
  requireEvidence(nonempty <= plan.laneLimit,
    `browser matrix has ${String(nonempty)} jobs, exceeding the lane limit of ${String(plan.laneLimit)}`);
}

function reason(error: unknown): string {
  return error instanceof Error ? error.message : "unavailable hosted Plants evidence";
}

/** Plan browser assignments and the bounded serialized dispatch from independently verified inputs. */
export function planHostedPlants(evidence: unknown): HostedPlantsPlan {
  try {
    const input = record(evidence);
    requireEvidence(input.schema === "hosted-plants-plan/v1", "invalid hosted Plants plan schema");
    const tested = record(input.tested);
    testedCheckout(tested);
    const jobs = keyed(input.jobs, "id");
    const byName = keyed(input.jobs, "name");
    const preparations = keyed(input.preparations, "id");
    const plan = record(input.plan);
    const cases = keyed(plan.cases, "caseId");
    const assignments = assignLanes(plan.lanes, cases);
    checkMatrix(assignments.filter(({ keys }) => keys.length > 0).length, plan);
    const layout = assignments.map(({ lane, keys }) => ({ lane, keys }));
    const planners = [...jobs.values()].filter(({ role }) => role === "second-planner");
    const [planner] = planners;
    requireEvidence(planners.length === 1 && planner !== undefined, "a single second planner is required");
    requireJob(planner, tested, "second-planner", "assignment manifest");
    const manifest = verifyManifest(input.assignmentManifest, tested, planner, preparations.values(), layout);
    const controls = keyed(input.control, "caseId");
    const staged = keyed(input.staged, "caseId");
    const omittedByCase = new Map<unknown, RecordValue[]>();
    for (const proof of list(input.omitted).map(record)) {
      requireEvidence(cases.has(proof.caseId), "omitted observation has no planned case");
      const proofs = omittedByCase.get(proof.caseId) ?? [];
      proofs.push(proof);
      omittedByCase.set(proof.caseId, proofs);
    }
    const accepted = new Set<unknown>();
    const unresolved: string[] = [];
    const findings: string[] = [];
    for (const [id, entry] of cases) {
      try {
        const preparation = get(preparations, entry.preparationId);
        const inventory = verifiedInventory(preparation, tested, byName);
        const closure = Array.isArray(input.closure)
          ? list(input.closure).map(record).find((candidate) => candidate.caseId === id)
          : input.closure;
        findings.push(...checkCase(entry, preparation, inventory, {
          tested, jobs, control: get(controls, id), staged: get(staged, id), proofs: omittedByCase.get(id) ?? [], closure,
        }));
        accepted.add(id);
      } catch (error) {
        unresolved.push(`${String(id)}: ${reason(error)}`);
      }
    }
    const approved = assignments.filter(({ caseId }) => accepted.has(caseId));
    const lanes = approved.filter(({ keys }) => keys.length > 0)
      .map(({ lane, caseId, preparationId }) => ({ lane, caseId, preparationId }));
    const include = lanes.map(({ lane }) => ({ lane }));
    const auxiliary = record(input.auxiliaryOutputs);
    const output = {
      matrix: JSON.stringify({ include }),
      dispatch: JSON.stringify({
        schema: "hosted-plants-dispatch/v1", tested, planDigest: digest(JSON.stringify(layout)), manifest,
        lanes,
      }),
      findings: JSON.stringify(findings),
    };
    const named = Object.entries(auxiliary).map(([key, value]) => {
      requireEvidence(/^[a-zA-Z][\w-]*$/u.test(key) && !Object.hasOwn(output, key) && typeof value === "string", "invalid auxiliary output");
      return [key, value] as const;
    });
    const outputs = { ...Object.fromEntries(named), ...output };
    requireEvidence(isPositive(plan.maxJobOutputBytes) && isPositive(plan.maxWorkflowOutputBytes)
      && isPositive(plan.maxProducingJobs), "invalid output allocation");
    const jobLimit = Math.min(maxJobOutput, plan.maxJobOutputBytes);
    const workflowLimit = Math.min(maxWorkflowOutput, plan.maxWorkflowOutputBytes);
    requireEvidence(plan.maxProducingJobs <= Math.floor(workflowLimit / jobLimit),
      `workflow output allocation exceeds ${String(workflowLimit)} UTF-16 bytes`);
    requireEvidence(Buffer.byteLength(JSON.stringify(outputs), "utf16le") <= jobLimit,
      `serialized job outputs exceed ${String(jobLimit)} UTF-16 bytes`);
    return { assignments: approved.map(({ lane, keys }) => ({ lane, keys })), outputs, unresolved };
  } catch (error) {
    return { assignments: [], outputs: {}, unresolved: [reason(error)] };
  }
}

export interface VerifiedHostedPlantsLane extends HostedPlantsAssignment {
  readonly preparation: {
    readonly id: string;
    readonly archive: Readonly<RecordValue>;
    readonly compressedBytes: number;
    readonly inputDigest: string;
    readonly indexDigest: string;
  };
}

/** Consume only the pinned bounded manifest and select a single planner-approved lane. */
export async function readHostedPlantsLane(
  rawDispatch: unknown, lane: string, input: AsyncIterable<Uint8Array>,
): Promise<VerifiedHostedPlantsLane> {
  const dispatch = record(rawDispatch);
  requireEvidence(dispatch.schema === "hosted-plants-dispatch/v1" && isLane(lane), "invalid browser dispatch");
  const tested = record(dispatch.tested);
  testedCheckout(tested);
  const approved = keyed(dispatch.lanes, "lane");
  const selected = get(approved, lane);
  const artifact = record(dispatch.manifest);
  requireEvidence(isPositive(artifact.size) && artifact.size <= maxManifestBytes
    && isPositive(artifact.artifactId) && isDigest(artifact.digest) && isPositive(artifact.jobId),
  "invalid assignment manifest authorization");
  const bytes = Buffer.alloc(artifact.size);
  let length = 0;
  for await (const chunk of input) {
    requireEvidence(chunk.byteLength <= artifact.size - length, "assignment manifest exceeds its verified length");
    bytes.set(chunk, length);
    length += chunk.byteLength;
  }
  requireEvidence(length === artifact.size && createHash("sha256").update(bytes).digest("hex") === artifact.digest,
    "assignment manifest digest does not match the prepared dispatch");
  const contents = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  const manifest = record(JSON.parse(contents) as unknown);
  requireEvidence(contents === JSON.stringify(manifest) && manifest.schema === "hosted-plants-assignment/v1"
    && isDeepStrictEqual(manifest.checkout, tested.checkout) && manifest.runId === tested.runId && manifest.attempt === tested.attempt
    && manifest.plannerJobId === artifact.jobId && isDigest(manifest.planDigest) && manifest.planDigest === dispatch.planDigest
    && digest(JSON.stringify(manifest.assignments)) === manifest.planDigest, "assignment manifest has the wrong dispatch binding");
  const keys = stringList(get(keyed(manifest.assignments, "lane"), lane).keys);
  requireEvidence(isText(selected.caseId) && keys.length > 0 && new Set(keys).size === keys.length,
    "assignment manifest lane lacks a unique nonempty work list");
  const caseKey = selected.caseId + "|";
  requireEvidence(keys.every((key) => key.startsWith(caseKey)), "manifest lane contains work for a different case");
  const preparation = get(keyed(manifest.preparations, "id"), selected.preparationId);
  const archive = record(preparation.archive);
  requireEvidence(isText(preparation.id) && isPositive(preparation.compressedBytes) && preparation.compressedBytes <= 4_294_967_294
    && isText(preparation.inputDigest) && isDigest(preparation.inputDigest) && isText(preparation.indexDigest) && isDigest(preparation.indexDigest)
    && isDeepStrictEqual(archive.checkout, tested.checkout) && archive.runId === tested.runId && archive.attempt === tested.attempt
    && isPositive(archive.jobId) && isPositive(archive.artifactId) && isDigest(archive.digest), "manifest lane lacks a pinned preparation");
  return {
    lane, keys, preparation: {
      id: preparation.id, archive, compressedBytes: preparation.compressedBytes,
      inputDigest: preparation.inputDigest, indexDigest: preparation.indexDigest,
    },
  };
}
