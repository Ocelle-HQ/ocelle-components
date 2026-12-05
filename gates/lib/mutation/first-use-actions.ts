import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { checkArchivedFirstUseProducer } from "./first-use-attempt.ts";
import { checkFirstUseProducer } from "./first-use-provenance.ts";
import type { FirstUseProducerPins, FirstUseProducerResult } from "./first-use-provenance.ts";

export interface FirstUseActionsOptions {
  readonly token: string;
  readonly fetch?: typeof globalThis.fetch;
}

export type FirstUseActionsResult = FirstUseProducerResult | ReturnType<typeof checkArchivedFirstUseProducer>
  | { readonly ok: false; readonly reason: "repository" | "jobs" | "artifacts" | "log" };

type Row = Readonly<Record<string, unknown>>;
type AttemptArchiveEvidence = Pick<Parameters<typeof checkArchivedFirstUseProducer>[1], "attemptArchive">;
type Reason = Extract<FirstUseActionsResult, { ok: false }>["reason"];

const apiOrigin = "https://api.github.com";
const apiVersion = "2022-11-28";
const textLimit = 4 * 1024 * 1024;
const zipLimit = 2 * 1024 * 1024;
const attemptArchiveLimit = 32 * 1024 * 1024;
const unavailableLog = Symbol("unavailable direct job log");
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

function makeReader(options: FirstUseActionsOptions) {
  const fetcher = options.fetch ?? globalThis.fetch;
  const headers = { Accept: "application/vnd.github+json", Authorization: `Bearer ${options.token}`, "X-GitHub-Api-Version": apiVersion };

  async function bytes(path: string, limit: number, mode: "metadata" | "download" | "direct-log"): Promise<Buffer | typeof unavailableLog | undefined> {
    async function read(response: Response): Promise<Buffer | typeof unavailableLog | undefined> {
      // Only an explicit unavailable response permits fallback. Invalid transfers retain their refusal.
      if (mode === "direct-log" && [403, 404, 410].includes(response.status)) {
        await discard(response);
        return unavailableLog;
      }
      return boundedBody(response, limit);
    }
    try {
      const signal = AbortSignal.timeout(deadlineMs);
      const response = await fetcher(apiOrigin + path, { method: "GET", headers, redirect: "manual", credentials: "omit", cache: "no-store", signal });
      if (mode === "metadata" || response.status < 300 || response.status >= 400) return await read(response);
      const destination = storageLocation(response.headers.get("location"));
      await discard(response);
      if (destination === undefined) return undefined;
      // Artifact and job-log URLs carry their own authorization. Never forward the API token.
      const transfer = await fetcher(destination, { method: "GET", redirect: "error", credentials: "omit", signal });
      return await read(transfer);
    } catch {
      // A failed request or body read yields no response bytes.
    }
    return undefined;
  }

  return {
    directLog: (path: string) => bytes(path, textLimit, "direct-log"),
    bytes: async (path: string, limit: number): Promise<Buffer | undefined> => {
      const body = await bytes(path, limit, "download");
      return Buffer.isBuffer(body) ? body : undefined;
    },
    json: async (path: string): Promise<Row | undefined> => {
      const body = await bytes(path, textLimit, "metadata");
      if (!Buffer.isBuffer(body)) return undefined;
      try {
        return row(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body)) as unknown);
      } catch {
        // Invalid UTF-8 or JSON yields no metadata.
      }
      return undefined;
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

function readExpectedJob(pins: FirstUseProducerPins, entries: readonly Row[]): (Row & { readonly id: number }) | undefined {
  const matches = entries.filter(({ name }) => name === pins.jobName);
  const [job] = matches;
  if (matches.length !== 1 || job === undefined || !isId(job.id) || !fields(job, {
    run_id: pins.run, run_attempt: pins.attempt, head_sha: pins.prHead, status: "completed", conclusion: "success",
  })) return undefined;
  return { ...job, id: job.id };
}

function matchesArtifactScope(pins: FirstUseProducerPins, jobId: number, artifact: Row): boolean {
  return isId(artifact.id) && artifact.name === pins.artifactName && artifact.expired === false
    && isId(artifact.size_in_bytes) && artifact.size_in_bytes <= zipLimit
    && typeof artifact.digest === "string" && /^sha256:[0-9a-f]{64}$/.test(artifact.digest)
    && (artifact.run_attempt === undefined || artifact.run_attempt === pins.attempt)
    && (artifact.uploader_job_id === undefined || artifact.uploader_job_id === jobId)
    && fields(artifact.workflow_run, { id: pins.run, head_sha: pins.prHead,
      repository_id: pins.repositoryId, head_repository_id: pins.repositoryId });
}

function readExpectedArtifact(pins: FirstUseProducerPins, jobId: number, entries: readonly Row[]): (Row & { readonly id: number }) | undefined {
  const matches = entries.filter(({ name }) => name === pins.artifactName);
  const [artifact] = matches;
  if (matches.length !== 1 || artifact === undefined || !isId(artifact.id) || !matchesArtifactScope(pins, jobId, artifact)) return undefined;
  return { ...artifact, id: artifact.id };
}

function matchesRun(pins: FirstUseProducerPins, run: Row | undefined, ownership: Row): run is Row {
  return run !== undefined && fields(run, { id: pins.run, run_attempt: pins.attempt, event: "pull_request",
    path: pins.workflow, workflow_id: pins.workflowId, status: "completed", head_sha: pins.prHead })
    && fields(run.repository, ownership) && fields(run.head_repository, ownership);
}

const reject = (reason: Reason): FirstUseActionsResult => ({ ok: false, reason });

/** Acquire one producer from the authenticated Actions API, then apply the local provenance check. */
export async function collectFirstUseActions(
  pins: FirstUseProducerPins, checkout: unknown, options: FirstUseActionsOptions,
): Promise<FirstUseActionsResult> {
  if (!authorizedRepository(pins.repository) || !isId(pins.repositoryId) || !/^[^\s]+$/.test(options.token)) return reject("repository");
  if (!isId(pins.run) || !isId(pins.attempt) || !isId(pins.workflowId)) return reject("run");

  const reader = makeReader(options);
  const root = `/repos/${pins.repository}`;
  const ownership = { id: pins.repositoryId, full_name: pins.repository };
  const repository = await reader.json(root);
  if (!fields(repository, ownership)) return reject("repository");
  const runPath = `${root}/actions/runs/${String(pins.run)}`;
  const current = await reader.json(runPath);
  if (!matchesRun(pins, current, ownership)) return reject("run");
  const attempt = `${runPath}/attempts/${String(pins.attempt)}`;
  const run = await reader.json(attempt);
  const clocks = { created_at: current.created_at, run_started_at: current.run_started_at };
  if (!matchesRun(pins, run, ownership) || !fields(run, clocks)) return reject("run");

  const jobs = await inventory(reader, `${attempt}/jobs`, "jobs");
  if (jobs === undefined) return reject("jobs");
  const job = readExpectedJob(pins, jobs);
  if (job === undefined) return reject("job");
  const artifacts = await inventory(reader, `${runPath}/artifacts`, "artifacts");
  if (artifacts === undefined) return reject("artifacts");
  const listed = readExpectedArtifact(pins, job.id, artifacts);
  if (listed === undefined) return reject("artifact");
  const artifactPath = `${root}/actions/artifacts/${String(listed.id)}`;
  const artifact = await reader.json(artifactPath);
  if (artifact === undefined || !matchesArtifactScope(pins, job.id, artifact) || !fields(artifact, {
    id: listed.id, digest: listed.digest, size_in_bytes: listed.size_in_bytes, created_at: listed.created_at,
  })) return reject("artifact");

  const log = await reader.directLog(`${root}/actions/jobs/${String(job.id)}/logs`);
  if (log === undefined) return reject("log");
  let logEvidence: { readonly uploadLog: string } | AttemptArchiveEvidence;
  if (log === unavailableLog) {
    const bytes = await reader.bytes(`${attempt}/logs`, attemptArchiveLimit);
    if (bytes === undefined) return reject("attempt-archive");
    logEvidence = { attemptArchive: {
      repositoryId: pins.repositoryId, run: pins.run, attempt: pins.attempt, bytes,
      digest: createHash("sha256").update(bytes).digest("hex"),
    } };
  } else {
    try {
      logEvidence = { uploadLog: new TextDecoder("utf-8", { fatal: true }).decode(log) };
    } catch {
      return reject("log");
    }
  }
  const archive = await reader.bytes(`${artifactPath}/zip`, zipLimit);
  if (archive === undefined) return reject("archive");
  const evidence = { run, checkout, job, artifact, archive };
  const checked = "uploadLog" in logEvidence
    ? checkFirstUseProducer(pins, { ...evidence, ...logEvidence })
    : checkArchivedFirstUseProducer(pins, { ...evidence, ...logEvidence });
  if (!checked.ok) return checked;
  const refreshed = await reader.json(runPath);
  return matchesRun(pins, refreshed, ownership) && fields(refreshed, clocks) ? checked : reject("run");
}
