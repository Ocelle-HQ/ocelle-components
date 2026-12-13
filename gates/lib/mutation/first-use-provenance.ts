import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { crc32, inflateRawSync } from "node:zlib";

export interface FirstUseProducerPins {
  readonly repository: string;
  readonly repositoryId: number;
  readonly workflowId: number;
  readonly workflow: string;
  readonly workflowBlob: string;
  readonly run: number;
  readonly attempt: number;
  readonly pr: number;
  readonly prHead: string;
  readonly prBase: string;
  readonly merge: string;
  readonly mergeTree: string;
  readonly sourceHead: string;
  readonly sourceBase: string;
  readonly sourceTree: string;
  readonly runtime: string;
  readonly arm: string;
  readonly jobName: string;
  readonly uploadStep: number;
  readonly uploadAction: string;
  readonly artifactName: string;
}

export interface FirstUseProducerEvidence {
  readonly run: unknown;
  readonly checkout: unknown;
  readonly job: unknown;
  readonly uploadLog: string;
  readonly artifact: unknown;
  readonly archive: Uint8Array;
}

export type FirstUseProducerResult =
  | { readonly ok: false; readonly reason: "run" | "checkout" | "job" | "upload" | "artifact" | "archive" | "receipt" }
  | { readonly ok: true; readonly run: number; readonly attempt: number; readonly job: number; readonly artifact: number;
    readonly artifactDigest: string; readonly receipt: Readonly<Record<string, unknown>> };

type Row = Readonly<Record<string, unknown>>;
type Reason = Extract<FirstUseProducerResult, { ok: false }>["reason"];

const logLimit = 4 * 1024 * 1024;
const zipLimit = 2 * 1024 * 1024;
const memberName = Buffer.from("receipt.json");

/** Accept the same metadata records during Actions acquisition and offline verification. */
export function producerRow(value: unknown): Row | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value as Row : undefined;
}

function hasFields(value: unknown, expected: Row): boolean {
  const present = producerRow(value);
  return present !== undefined && Object.entries(expected).every(([key, match]) => Object.hasOwn(present, key) && present[key] === match);
}

function isId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function timestamp(value: unknown): number {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(value)) return Number.NaN;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 19) === value.slice(0, 19) ? time : Number.NaN;
}

function matchesRun(pins: FirstUseProducerPins, value: unknown): boolean {
  const run = producerRow(value);
  if (run === undefined || !hasFields(run, { id: pins.run, workflow_id: pins.workflowId, path: pins.workflow,
    run_attempt: pins.attempt, event: "pull_request", status: "completed", head_sha: pins.prHead })) return false;
  const repository = { id: pins.repositoryId, full_name: pins.repository };
  return hasFields(run.repository, repository) && hasFields(run.head_repository, repository)
    && timestamp(run.created_at) <= timestamp(run.run_started_at);
}

function matchesCheckout(pins: FirstUseProducerPins, value: unknown): boolean {
  const proof = producerRow(value);
  if (proof === undefined || !hasFields(proof, { workflowBlob: pins.workflowBlob, pr: pins.pr,
    ref: `refs/pull/${String(pins.pr)}/merge`, merge: pins.merge, mergeTree: pins.mergeTree,
    sourceHead: pins.sourceHead, sourceBase: pins.sourceBase, sourceTree: pins.sourceTree, sourceBaseIsAncestor: true })) return false;
  return Array.isArray(proof.parents) && proof.parents.length === 2
    && proof.parents[0] === pins.prBase && proof.parents[1] === pins.prHead;
}

interface Window {
  readonly start: number;
  readonly end: number;
}

interface Job extends Window {
  readonly id: number;
  readonly steps: unknown;
}

function readJob(pins: FirstUseProducerPins, value: unknown, run: Row): Job | undefined {
  const job = producerRow(value);
  if (job === undefined || !isId(job.id) || !hasFields(job, { run_id: pins.run, run_attempt: pins.attempt, name: pins.jobName,
    head_sha: pins.prHead, status: "completed", conclusion: "success" })) return undefined;
  const queued = timestamp(job.created_at);
  const start = timestamp(job.started_at);
  const end = timestamp(job.completed_at);
  return timestamp(run.created_at) <= queued && queued <= start && timestamp(run.run_started_at) <= start && start < end
    ? { id: job.id, start, end, steps: job.steps } : undefined;
}

function uploadWindow(pins: FirstUseProducerPins, job: Job): Window | undefined {
  if (!Array.isArray(job.steps)) return undefined;
  const steps = job.steps.map(producerRow);
  const matches = steps.filter((step) => step?.number === pins.uploadStep || step?.name === `Run ${pins.uploadAction}`);
  const [step] = matches;
  if (matches.length !== 1 || step === undefined || !hasFields(step, { number: pins.uploadStep,
    name: `Run ${pins.uploadAction}`, status: "completed", conclusion: "success" })) return undefined;
  const start = timestamp(step.started_at);
  const end = timestamp(step.completed_at);
  return job.start <= start && start <= end && end <= job.end ? { start, end } : undefined;
}

interface Upload {
  readonly id: number;
  readonly bytes: number;
  readonly digest: string;
}

interface Line {
  readonly time: number;
  readonly text: string;
}

function lines(log: string): Line[] {
  return log.replace(/^\uFEFF/, "").split(/\r?\n/).flatMap((line): Line[] => {
    const boundary = line.indexOf(" ");
    if (boundary < 0) return [];
    return [{ time: timestamp(line.slice(0, boundary)), text: line.slice(boundary + 1) }];
  });
}

function inUpload(time: number, window: Window): boolean {
  // REST step times have whole-second precision, while runner log timestamps have fractional seconds.
  const second = Math.floor(time / 1000) * 1000;
  return window.start <= second && second <= window.end;
}

function readUpload(pins: FirstUseProducerPins, window: Window, log: string): Upload | undefined {
  if (typeof log !== "string" || Buffer.byteLength(log) > logLimit) return undefined;
  const rows = lines(log);
  const opening = `##[group]Run ${pins.uploadAction}`;
  const start = rows.findIndex(({ text }) => text === opening);
  const openingLine = rows[start];
  if (openingLine === undefined || !inUpload(openingLine.time, window) || rows.findLastIndex(({ text }) => text === opening) !== start) return undefined;
  const following = rows.slice(start + 1);
  const groupEnd = following.findIndex(({ text }) => text === "##[endgroup]");
  const input = `  name: ${pins.artifactName}`;
  if (groupEnd === -1 || following.slice(0, groupEnd).filter(({ text }) => text === input).length !== 1) return undefined;
  const next = following.findIndex(({ text }) => text.startsWith("##[group]Run "));
  const output = following.slice(groupEnd + 1, next === -1 ? undefined : next).filter(({ time }) => inUpload(time, window));
  const finalMessage = " has been successfully uploaded! Final size is ";
  const prefix = `Artifact ${pins.artifactName}${finalMessage}`;
  const ends = output.filter(({ text }) => text.startsWith("Artifact ") && text.includes(finalMessage));
  const digests = output.filter(({ text }) => text.startsWith("SHA256 digest of uploaded artifact is "));
  const [end] = ends;
  const [digestLine] = digests;
  if (end === undefined || !end.text.startsWith(prefix) || digestLine === undefined || ends.length !== 1 || digests.length !== 1
    || digestLine.time > end.time || !output.includes(end, output.indexOf(digestLine))) return undefined;
  const match = /^(\d+) bytes\. Artifact ID is (\d+)$/.exec(end.text.slice(prefix.length));
  const hash = /^SHA256 digest of uploaded artifact is ([0-9a-f]{64})$/.exec(digestLine.text)?.[1];
  const bytes = Number(match?.[1]);
  const id = Number(match?.[2]);
  return hash !== undefined && isId(id) && isId(bytes) && bytes <= zipLimit ? { id, bytes, digest: `sha256:${hash}` } : undefined;
}

function matchesArtifact(pins: FirstUseProducerPins, value: unknown, job: Job, window: Window, upload: Upload): boolean {
  const artifact = producerRow(value);
  if (artifact === undefined || !hasFields(artifact, { id: upload.id, name: pins.artifactName, digest: upload.digest,
    size_in_bytes: upload.bytes, expired: false }) || !inUpload(timestamp(artifact.created_at), window)) return false;
  if (artifact.run_attempt !== undefined && artifact.run_attempt !== pins.attempt) return false;
  if (artifact.uploader_job_id !== undefined && artifact.uploader_job_id !== job.id) return false;
  return hasFields(artifact.workflow_run, { id: pins.run, head_sha: pins.prHead,
    repository_id: pins.repositoryId, head_repository_id: pins.repositoryId });
}

/** Read the single-member classic ZIP shape used by the pinned upload action. */
function readMember(archive: Buffer): Buffer | undefined {
  const localHeader = 30;
  const centralHeader = 46;
  const end = archive.length - 22;
  const centralSize = centralHeader + memberName.length;
  const central = end - centralSize;
  const u16 = (at: number) => archive.readUInt16LE(at);
  const u32 = (at: number) => archive.readUInt32LE(at);
  // The caller handles truncated reads. The fixed directory size locates its sole entry.
  if (u32(end) !== 0x06054b50 || u32(end + 4) !== 0 || u16(end + 8) !== 1
    || u16(end + 10) !== 1 || u16(end + 20) !== 0) return undefined;
  if (u32(end + 16) !== central || u32(end + 12) !== centralSize
    || u32(central) !== 0x02014b50 || u32(central + 30) !== 0 || u16(central + 34) !== 0 || u32(central + 42) !== 0
    || u16(central + 28) !== memberName.length || !archive.subarray(central + centralHeader, end).equals(memberName)
    || (u16(central + 4) >>> 8) !== 3 || (u32(central + 38) >>> 16 & 0o170000) !== 0o100000) return undefined;
  const flag = u16(central + 8);
  const method = u16(central + 10);
  const crc = u32(central + 16);
  const compressed = u32(central + 20);
  const length = u32(central + 24);
  if ((flag & ~0x808) !== 0 || (method !== 0 && method !== 8) || length > zipLimit || u32(0) !== 0x04034b50
    || u16(6) !== flag || u16(8) !== method || u16(26) !== memberName.length || u16(28) !== 0
    || !archive.subarray(localHeader, localHeader + memberName.length).equals(memberName)) return undefined;
  const payloadAt = localHeader + memberName.length;
  const payloadEnd = payloadAt + compressed;
  const descriptor = (flag & 8) !== 0;
  if (descriptor) {
    if (payloadEnd + 16 !== central || u32(14) !== 0 || u32(18) !== 0 || u32(22) !== 0
      || u32(payloadEnd) !== 0x08074b50 || u32(payloadEnd + 4) !== crc
      || u32(payloadEnd + 8) !== compressed || u32(payloadEnd + 12) !== length) return undefined;
  } else if (payloadEnd !== central || u32(14) !== crc || u32(18) !== compressed || u32(22) !== length) return undefined;
  const payload = archive.subarray(payloadAt, payloadEnd);
  const member = method === 0 ? payload : inflateRawSync(payload, { maxOutputLength: zipLimit });
  return member.length === length && crc32(member) === crc ? member : undefined;
}

function archiveMember(value: Uint8Array, upload: Upload): Buffer | undefined {
  if (!(value instanceof Uint8Array) || value.byteLength !== upload.bytes) return undefined;
  const bytes = Buffer.from(value);
  if (`sha256:${createHash("sha256").update(bytes).digest("hex")}` !== upload.digest) return undefined;
  try {
    return readMember(bytes);
  } catch {
    // An unreadable archive yields no receipt member.
  }
  return undefined;
}

function readReceipt(pins: FirstUseProducerPins, member: Buffer): Row | undefined {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(member);
    const receipt = producerRow(JSON.parse(text) as unknown);
    return receipt?.arm === pins.arm && hasFields(receipt.pins, {
      repository: pins.repository, workflow: pins.workflow, runId: String(pins.run), attempt: pins.attempt, prNumber: pins.pr,
      prHead: pins.prHead, prBase: pins.prBase, merge: pins.merge, sourceHead: pins.sourceHead,
      sourceBase: pins.sourceBase, sourceTree: pins.sourceTree, runtime: pins.runtime,
    }) ? receipt : undefined;
  } catch {
    // Invalid UTF-8 and JSON yield no receipt.
  }
  return undefined;
}

const reject = (reason: Reason): FirstUseProducerResult => ({ ok: false, reason });

/** Check one producer from caller-authenticated Actions, Git and log resources. This function performs no retrieval. */
export function checkFirstUseProducer(pins: FirstUseProducerPins, evidence: FirstUseProducerEvidence): FirstUseProducerResult {
  const run = producerRow(evidence.run);
  if (run === undefined || !matchesRun(pins, run)) return reject("run");
  if (!matchesCheckout(pins, evidence.checkout)) return reject("checkout");
  const job = readJob(pins, evidence.job, run);
  if (job === undefined) return reject("job");
  const window = uploadWindow(pins, job);
  if (window === undefined) return reject("upload");
  const upload = readUpload(pins, window, evidence.uploadLog);
  if (upload === undefined) return reject("upload");
  if (!matchesArtifact(pins, evidence.artifact, job, window, upload)) return reject("artifact");
  const member = archiveMember(evidence.archive, upload);
  if (member === undefined) return reject("archive");
  const receipt = readReceipt(pins, member);
  if (receipt === undefined) return reject("receipt");
  return { ok: true, run: pins.run, attempt: pins.attempt, job: job.id, artifact: upload.id, artifactDigest: upload.digest, receipt };
}
