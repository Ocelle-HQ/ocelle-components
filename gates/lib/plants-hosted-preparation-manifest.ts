import { createHash } from "node:crypto";
import { hostedActionLogLineInStep, hostedActionTimestamp, originalHostedActionLogLines } from "./plants-hosted-action-log.ts";
import { isPlantCheckout } from "./plant-runner.ts";
import type { PlantCheckout } from "./plant-runner.ts";
import { fileInventory } from "./plants-hosted-transfer.ts";
import { bindHostedPlantUpload } from "./plants-hosted-verdict.ts";
import type { ExpectedHostedPlantUpload } from "./plants-hosted-verdict.ts";

export interface ManifestApproval {
  readonly upload: ExpectedHostedPlantUpload;
  readonly exporter: { readonly name: string; readonly number: number; readonly command: string };
  readonly preparationId: string;
  readonly caseId: string;
  readonly caseInputBytesDigest: string;
  readonly checkout: PlantCheckout;
}

interface ManifestInputs {
  readonly bytes: Uint8Array;
  readonly log: Uint8Array;
  readonly observations: unknown;
}

const manifestSchema = "hosted-plants-preparation-manifest/v1";
const recordPrefix = "ocelle-plants-preparation-manifest/v1 ";
export const maxHostedPreparationManifestBytes = 64 * 1024;
const maxOriginalLogBytes = 4 * 1024 * 1024;
const preparationLimits = { expandedBytes: 64 * 1024 * 1024, fileBytes: 8 * 1024 * 1024, files: 512 };
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

function fields(value: unknown): Readonly<Record<string, unknown>> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Readonly<Record<string, unknown>> : undefined;
}

function records(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

function readManifestRecord(approval: ManifestApproval, log: Uint8Array, start: number, end: number, expected: string): string | undefined {
  const lines = originalHostedActionLogLines(utf8.decode(log));
  const opening = `##[group]Run ${approval.exporter.command}`;
  const first = lines.findIndex(({ text }) => text === opening);
  if (first < 0 || first !== lines.findLastIndex(({ text }) => text === opening)) return undefined;
  const groupEnd = lines.findIndex(({ text }, index) => index > first && text === "##[endgroup]");
  const next = lines.findIndex(({ text }, index) => index > first && text.startsWith("##[group]Run "));
  const marker = lines.findIndex(({ text }) => text.startsWith(recordPrefix));
  if (groupEnd <= first || marker <= groupEnd || (next !== -1 && marker >= next)
    || marker !== lines.findLastIndex(({ text }) => text.startsWith(recordPrefix))) return undefined;
  const scoped = [lines[first], lines[groupEnd], lines[marker]];
  if (!scoped.every((line) => line !== undefined && hostedActionLogLineInStep(line.time, { start, end }))) return undefined;
  const line = lines[marker];
  return line?.text === expected ? line.raw : undefined;
}

/** Bind literal output bytes to a reviewed exporter in the already acquired original job log. */
export function bindHostedPlantPreparationManifest(approval: ManifestApproval, inputs: ManifestInputs) {
  const { bytes, log, observations } = inputs;
  if (bytes.byteLength === 0 || bytes.byteLength > maxHostedPreparationManifestBytes || log.byteLength === 0 || log.byteLength > maxOriginalLogBytes
    || !isPlantCheckout(approval.checkout) || approval.checkout.parents.length !== 2 || approval.checkout.parents[1] !== approval.upload.apiPrHead
    || approval.exporter.command.length === 0) return undefined;
  const bound = bindHostedPlantUpload(approval.upload, observations);
  if (bound === undefined) return undefined;
  const acquired = fields(observations);
  const job = records(acquired?.jobs).map(fields).find((row) => row?.id === bound.jobId);
  const trace = fields(records(acquired?.uploadRecords)[0]);
  const source = fields(trace?.source);
  const originalJobLogSha256 = createHash("sha256").update(log).digest("hex");
  if (trace?.logSha256 !== originalJobLogSha256 || typeof source?.stepNumber !== "number") return undefined;
  const steps = records(job?.steps).map(fields);
  const candidates = steps.filter((step) => step !== undefined && (step.number === approval.exporter.number || step.name === approval.exporter.name));
  const [exporter] = candidates;
  const uploader = steps.find((step) => step?.number === source.stepNumber);
  if (candidates.length !== 1 || exporter?.number !== approval.exporter.number || exporter.name !== approval.exporter.name
    || exporter.status !== "completed" || exporter.conclusion !== "success" || approval.exporter.number >= source.stepNumber) return undefined;
  const start = hostedActionTimestamp(exporter.started_at);
  const end = hostedActionTimestamp(exporter.completed_at);
  if (!(hostedActionTimestamp(job?.started_at) <= start && start <= end && end <= hostedActionTimestamp(uploader?.started_at))) return undefined;

  const prepared = canonicalPreparationManifest(approval, bytes);
  if (prepared === undefined) return undefined;
  try {
    const { record, files, sha256 } = prepared;
    const originalExporterRecord = readManifestRecord(approval, log, start, end, record);
    if (originalExporterRecord === undefined) return undefined;
    return { files, bytes: bytes.byteLength, sha256, jobId: bound.jobId, artifactId: bound.upload.artifactId,
      archiveDigest: bound.upload.digest, exporterStep: approval.exporter.number, originalJobLogSha256, originalExporterRecord };
  } catch {
    return undefined;
  }
}

type ManifestProducerPins = Pick<ManifestApproval, "preparationId" | "caseId" | "caseInputBytesDigest" | "checkout">;

function canonicalPreparationManifest(pins: ManifestProducerPins, bytes: Uint8Array) {
  const { preparationId, caseId, caseInputBytesDigest, checkout } = pins;
  if (bytes.byteLength === 0 || bytes.byteLength > maxHostedPreparationManifestBytes || !isPlantCheckout(checkout) || checkout.parents.length !== 2) return undefined;
  try {
    const text = utf8.decode(bytes);
    const manifest = fields(JSON.parse(text) as unknown);
    const files = [...fileInventory(manifest?.files, preparationLimits).values()].toSorted((left, right) => left.path < right.path ? -1 : Number(left.path > right.path));
    const canonicalCheckout = { commit: checkout.commit, tree: checkout.tree, parents: checkout.parents };
    const canonical = { schema: manifestSchema, preparationId, caseId, caseInputBytesDigest, checkout: canonicalCheckout, files };
    if (text !== JSON.stringify(canonical)) return undefined;
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const record = recordPrefix + JSON.stringify({ preparationId, caseId, caseInputBytesDigest, bytes: bytes.byteLength, sha256 });
    return { files, sha256, record };
  } catch {
    return undefined;
  }
}

/** Format only the reviewed manifest record, without asserting any producer or upload identity. */
export function hostedPlantPreparationManifestRecord(pins: ManifestProducerPins, bytes: Uint8Array): string | undefined {
  return canonicalPreparationManifest(pins, bytes)?.record;
}
