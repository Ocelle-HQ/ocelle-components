import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { hostedActionLogLineInStep, hostedActionTimestamp as timestamp, originalHostedActionLogLines } from "./plants-hosted-action-log.ts";
import type { Window } from "./plants-hosted-action-log.ts";
import { bindHostedPlantPreparationManifest } from "./plants-hosted-preparation-manifest.ts";
import type { ManifestApproval } from "./plants-hosted-preparation-manifest.ts";
import { maxDiscoveryArchiveBytes } from "./plants-hosted-transfer.ts";
import { bindHostedPlantUpload } from "./plants-hosted-verdict.ts";
import type { ExpectedHostedPlantUpload } from "./plants-hosted-verdict.ts";

interface ActionsOptions {
  readonly repository: string;
  readonly workflowId: number;
  readonly uploader: string;
  readonly uploadStepNumber: number;
  readonly token: string;
  readonly fetch?: typeof globalThis.fetch;
}

type Row = Readonly<Record<string, unknown>>;

const apiOrigin = "https://api.github.com";
const apiVersion = "2022-11-28";
const textLimit = 4 * 1024 * 1024;
const pageSize = 100;
const pageLimit = 20;
const deadlineMs = 30_000;

function row(value: unknown): Row | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value as Row : undefined;
}

function fields(value: unknown, expected: Row): boolean {
  const present = row(value);
  return present !== undefined && Object.entries(expected).every(([key, match]) => Object.hasOwn(present, key) && present[key] === match);
}

function isId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function authorizedRepository(name: string): boolean {
  const parts = name.split("/");
  return parts.length === 2 && parts.every((part) => /^[A-Za-z0-9._-]+$/.test(part) && part !== "." && part !== "..");
}

async function discard(response: Response): Promise<void> {
  await response.body?.cancel().catch(() => undefined);
}

async function boundedBody(response: Response, limit: number): Promise<Buffer | undefined> {
  const advertised = response.headers.get("content-length");
  if (response.status !== 200 || response.body === null
    || (advertised !== null && (!/^\d+$/.test(advertised) || Number(advertised) > limit))) {
    await discard(response);
    return undefined;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const item = await reader.read();
      if (item.done) return Buffer.concat(chunks, size);
      size += item.value.byteLength;
      if (size > limit) {
        await reader.cancel();
        return undefined;
      }
      chunks.push(item.value);
    }
  } finally {
    reader.releaseLock();
  }
}

function storageLocation(raw: string | null): URL | undefined {
  const location = raw === null ? null : URL.parse(raw);
  if (location?.protocol !== "https:" || location.username !== "" || location.password !== ""
    || location.port !== "" || location.hash !== "") return undefined;
  return /^(?:[a-z0-9-]+\.blob\.core\.windows\.net|[a-z0-9-]+\.actions\.githubusercontent\.com|objects\.githubusercontent\.com)$/.test(location.hostname)
    ? location : undefined;
}

function makeReader(options: ActionsOptions) {
  const fetcher = options.fetch ?? globalThis.fetch;
  const headers = { Accept: "application/vnd.github+json", Authorization: `Bearer ${options.token}`, "X-GitHub-Api-Version": apiVersion };

  async function bytes(path: string, limit: number, download: boolean): Promise<Buffer | undefined> {
    try {
      const signal = AbortSignal.timeout(deadlineMs);
      const response = await fetcher(apiOrigin + path, { method: "GET", headers, redirect: "manual", credentials: "omit", cache: "no-store", signal });
      if (!download || response.status < 300 || response.status >= 400) return await boundedBody(response, limit);
      const destination = storageLocation(response.headers.get("location"));
      await discard(response);
      if (destination === undefined) return undefined;
      // Artifact and job-log URLs carry their own authorization. Never forward the API token.
      const transfer = await fetcher(destination, { method: "GET", redirect: "error", credentials: "omit", signal });
      return await boundedBody(transfer, limit);
    } catch {
      return undefined;
    }
  }

  return {
    bytes: (path: string, limit: number) => bytes(path, limit, true),
    json: async (path: string): Promise<Row | undefined> => {
      const body = await bytes(path, textLimit, false);
      if (body === undefined) return undefined;
      try {
        return row(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body)) as unknown);
      } catch {
        return undefined;
      }
    },
  };
}

type Reader = ReturnType<typeof makeReader>;

async function inventory(reader: Reader, path: string, key: "jobs" | "artifacts"): Promise<readonly Row[] | undefined> {
  const all: Row[] = [];
  const ids = new Set<number>();
  let total: number | undefined;
  for (let page = 1; page <= pageLimit; page++) {
    // Reconstruct every page request from the pinned path. A provider-supplied Link cannot select a destination.
    const response = await reader.json(`${path}?per_page=${String(pageSize)}&page=${String(page)}`);
    const count = response?.total_count;
    const items = response?.[key];
    if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0 || count > pageLimit * pageSize
      || (total !== undefined && count !== total) || !Array.isArray(items) || items.length > pageSize) return undefined;
    total = count;
    for (const item of items) {
      const seen = row(item);
      if (seen === undefined || !isId(seen.id) || ids.has(seen.id)) return undefined;
      ids.add(seen.id);
      all.push(seen);
    }
    if (all.length === total) return all;
    if (items.length === 0 || all.length > total) return undefined;
  }
  return undefined;
}

interface Upload {
  readonly id: number;
  readonly bytes: number;
  readonly digest: string;
  readonly logRecords: readonly string[];
}

interface Admission {
  readonly upload: Upload;
  readonly clocks: Row;
}

function readUpload(artifactName: string, uploader: string, window: Window, log: string): Upload | undefined {
  if (typeof log !== "string" || Buffer.byteLength(log) > textLimit) return undefined;
  const rows = originalHostedActionLogLines(log);
  const opening = `##[group]Run ${uploader}`;
  const start = rows.findIndex(({ text }) => text === opening);
  const openingLine = rows[start];
  if (openingLine === undefined || !hostedActionLogLineInStep(openingLine.time, window) || rows.findLastIndex(({ text }) => text === opening) !== start) return undefined;
  const groupEnd = rows.findIndex(({ text }, index) => index > start && text === "##[endgroup]");
  const input = `  name: ${artifactName}`;
  const inputLines = rows.slice(start + 1, groupEnd).filter(({ text }) => text === input);
  const [inputLine] = inputLines;
  if (groupEnd <= start || inputLines.length !== 1 || inputLine === undefined || !hostedActionLogLineInStep(inputLine.time, window)) return undefined;
  const next = rows.findIndex(({ text }, index) => index > start && text.startsWith("##[group]Run "));
  if (next !== -1 && next <= groupEnd) return undefined;
  const output = rows.slice(groupEnd + 1, next === -1 ? undefined : next).filter(({ time }) => hostedActionLogLineInStep(time, window));
  const finalMessage = " has been successfully uploaded! Final size is ";
  const prefix = `Artifact ${artifactName}${finalMessage}`;
  const ends = output.filter(({ text }) => text.startsWith("Artifact ") && text.includes(finalMessage));
  const digests = output.filter(({ text }) => text.startsWith("SHA256 digest of uploaded artifact is "));
  const [end] = ends;
  const [digestLine] = digests;
  if (end === undefined || !end.text.startsWith(prefix) || digestLine === undefined || ends.length !== 1 || digests.length !== 1
    || digestLine.time > end.time || output.indexOf(digestLine) >= output.indexOf(end)) return undefined;
  const match = /^(\d+) bytes\. Artifact ID is (\d+)$/.exec(end.text.slice(prefix.length));
  const hash = /^SHA256 digest of uploaded artifact is ([0-9a-f]{64})$/.exec(digestLine.text)?.[1];
  const bytes = Number(match?.[1]);
  const id = Number(match?.[2]);
  return hash !== undefined && isId(id) && isId(bytes) && bytes <= maxDiscoveryArchiveBytes
    ? { id, bytes, digest: `sha256:${hash}`, logRecords: [openingLine.raw, inputLine.raw, digestLine.raw, end.raw] } : undefined;
}

function uniqueName(entries: readonly Row[], name: string): Row | undefined {
  const matches = entries.filter((entry) => entry.name === name);
  return matches.length === 1 ? matches[0] : undefined;
}

/** Bind a single private Actions source to the reviewed reader endpoint and producer pins. */
function actionsSource(expected: ExpectedHostedPlantUpload, options: ActionsOptions) {
  const { repository, workflowId, uploader, uploadStepNumber, token } = options;
  const { repositoryId, runId, attempt, apiPrHead, workflow, jobName, artifactName } = expected;
  const allowed = authorizedRepository(repository) && /^[^\s]+$/.test(token) && isId(repositoryId) && isId(workflowId)
    && isId(runId) && isId(attempt) && isId(uploadStepNumber) && /^[a-f0-9]{40}$/.test(apiPrHead)
    && /^actions\/upload-artifact@[a-f0-9]{40}$/.test(uploader) && expected.uploadStep === `Run ${uploader}`;
  const reader = makeReader(options);
  const root = `/repos/${repository}`;
  const runPath = `${root}/actions/runs/${String(runId)}`;
  const attemptPath = `${runPath}/attempts/${String(attempt)}`;
  const ownership = { id: repositoryId, full_name: repository };
  const matchesRun = (run: Row | undefined): run is Row => run !== undefined
    && fields(run.repository, ownership) && fields(run, { id: runId, run_attempt: attempt, path: workflow, workflow_id: workflowId,
      event: "pull_request", head_sha: apiPrHead });
  let admitted: Admission | undefined;
  let pending: symbol | undefined;
  const begin = (): symbol => {
    admitted = undefined;
    pending = Symbol();
    return pending;
  };

  async function acquire(request: ExpectedHostedPlantUpload) {
    if (!allowed || !isDeepStrictEqual(request, expected) || !fields(await reader.json(root), ownership)) return undefined;
    const current = await reader.json(runPath);
    if (!matchesRun(current) || !Number.isFinite(timestamp(current.created_at)) || !Number.isFinite(timestamp(current.run_started_at))) return undefined;
    const clocks = { created_at: current.created_at, run_started_at: current.run_started_at };
    const runAttempt = await reader.json(attemptPath);
    if (!matchesRun(runAttempt) || !fields(runAttempt, clocks)) return undefined;
    const jobs = await inventory(reader, `${attemptPath}/jobs`, "jobs");
    const job = jobs === undefined ? undefined : uniqueName(jobs, jobName);
    if (job === undefined || !isId(job.id) || !fields(job, { run_id: runId, run_attempt: attempt, head_sha: apiPrHead,
      status: "completed", conclusion: "success" })) return undefined;
    const steps: readonly unknown[] = Array.isArray(job.steps) ? job.steps : [];
    const matches = steps.map(row).filter((step) => step !== undefined && (step.number === uploadStepNumber || step.name === expected.uploadStep));
    const [step] = matches;
    if (matches.length !== 1 || step === undefined || !fields(step, { number: uploadStepNumber, name: expected.uploadStep,
      status: "completed", conclusion: "success" })) return undefined;
    const window = { start: timestamp(step.started_at), end: timestamp(step.completed_at) };
    const { started_at: startedAt, completed_at: completedAt } = job;
    if (typeof startedAt !== "string" || typeof completedAt !== "string"
      || !(timestamp(startedAt) <= window.start && window.start <= window.end && window.end <= timestamp(completedAt))) return undefined;
    const artifacts = await inventory(reader, `${runPath}/artifacts`, "artifacts");
    const listed = artifacts === undefined ? undefined : uniqueName(artifacts, artifactName);
    if (listed === undefined || !isId(listed.id) || !isId(listed.size_in_bytes) || listed.size_in_bytes > maxDiscoveryArchiveBytes
      || listed.expired !== false || !fields(listed.workflow_run, { id: runId, head_sha: apiPrHead, repository_id: repositoryId })) return undefined;
    const artifact = await reader.json(`${root}/actions/artifacts/${String(listed.id)}`);
    if (artifact === undefined || !fields(artifact, { id: listed.id, name: artifactName, size_in_bytes: listed.size_in_bytes,
      created_at: listed.created_at, expired: false, digest: listed.digest })
      || !isDeepStrictEqual(artifact.workflow_run, listed.workflow_run)
      || (artifact.run_attempt !== undefined && artifact.run_attempt !== attempt)
      || (artifact.uploader_job_id !== undefined && artifact.uploader_job_id !== job.id)) return undefined;
    const rawLog = await reader.bytes(`${root}/actions/jobs/${String(job.id)}/logs`, textLimit);
    if (rawLog === undefined) return undefined;
    let upload: Upload | undefined;
    try {
      upload = readUpload(artifactName, uploader, window, new TextDecoder("utf-8", { fatal: true }).decode(rawLog));
    } catch {
      return undefined;
    }
    if (upload === undefined || upload.id !== artifact.id || upload.bytes !== artifact.size_in_bytes || upload.digest !== artifact.digest) return undefined;
    const observations = { runAttempt, jobs, artifacts, uploadRecords: [{ source: { repositoryId, runId, attempt, jobId: job.id,
      stepNumber: uploadStepNumber }, artifactId: upload.id, name: artifactName, digest: upload.digest,
      logSha256: createHash("sha256").update(rawLog).digest("hex"), logRecords: upload.logRecords }] };
    if (bindHostedPlantUpload(expected, observations) === undefined) return undefined;
    const producer = { id: job.id, name: jobName, headSha: apiPrHead, runId, attempt, status: "completed", conclusion: "success" as const,
      startedAt, completedAt, upload: { artifactId: upload.id, digest: upload.digest } };
    return { binding: { upload, clocks }, observations, rawLog, producer };
  }

  const admitsCurrent = async (binding: Admission): Promise<boolean> => {
    const current = await reader.json(runPath);
    return matchesRun(current) && fields(current, binding.clocks);
  };

  async function metadata(request: ExpectedHostedPlantUpload): Promise<unknown> {
    const acquisition = begin();
    const snapshot = await acquire(request);
    if (snapshot === undefined || acquisition !== pending) return undefined;
    admitted = snapshot.binding;
    return snapshot.observations;
  }

  async function bindPreparationManifest(approval: ManifestApproval, bytes: Uint8Array) {
    const acquisition = begin();
    const snapshot = await acquire(approval.upload);
    if (snapshot === undefined || acquisition !== pending) return undefined;
    const manifest = bindHostedPlantPreparationManifest(approval, { bytes, log: snapshot.rawLog, observations: snapshot.observations });
    if (manifest === undefined || !(await admitsCurrent(snapshot.binding)) || acquisition !== pending) return undefined;
    admitted = snapshot.binding;
    return { ...manifest, compressedBytes: snapshot.binding.upload.bytes, job: { ...snapshot.producer, role: "preparation" } };
  }

  function verifyAdmission(binding: Admission, current: boolean): void {
    if (admitted !== binding) throw new Error("discovery data admission was superseded");
    if (!current) {
      admitted = undefined;
      throw new Error("discovery workflow attempt changed during retrieval");
    }
  }

  async function* download(request: { readonly repositoryId: number; readonly artifactId: number }): AsyncIterable<Uint8Array> {
    const binding = admitted;
    if (binding === undefined || request.repositoryId !== repositoryId || request.artifactId !== binding.upload.id) {
      throw new Error("discovery data has no admitted exact-attempt upload");
    }
    verifyAdmission(binding, await admitsCurrent(binding));
    const archive = await reader.bytes(`${root}/actions/artifacts/${String(binding.upload.id)}/zip`, binding.upload.bytes);
    if (archive?.length !== binding.upload.bytes || `sha256:${createHash("sha256").update(archive).digest("hex")}` !== binding.upload.digest) {
      throw new Error("discovery direct artifact bytes are unavailable or differ from the upload");
    }
    verifyAdmission(binding, await admitsCurrent(binding));
    yield archive;
  }

  return { metadata, bindPreparationManifest, download };
}

export function hostedPlantsActionsSource(expected: ExpectedHostedPlantUpload, options: ActionsOptions) {
  const { metadata, download } = actionsSource(expected, options);
  return { metadata, download };
}

/** Preparation cannot admit raw archive retrieval until its approved manifest has bound. */
export function hostedPlantsPreparationActionsSource(expected: ExpectedHostedPlantUpload, options: ActionsOptions) {
  const { bindPreparationManifest, download } = actionsSource(expected, options);
  return { bindPreparationManifest, download };
}
