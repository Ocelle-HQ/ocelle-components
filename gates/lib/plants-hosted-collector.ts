import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { derivePreparedCaseWork, partitionsPreparedCaseWork } from "./plants-hosted-plan.ts";
import type { PreparedCaseWork } from "./plants-hosted-plan.ts";
import { decodeHostedPlantDiscoveryArchive, maxDiscoveryArchiveBytes } from "./plants-hosted-transfer.ts";
import { bindHostedPlantUpload } from "./plants-hosted-verdict.ts";
import type { ExpectedHostedPlantUpload } from "./plants-hosted-verdict.ts";

type Fields = Readonly<Record<string, unknown>>;

interface DiscoveryRequest {
  readonly tested: unknown;
  readonly discovery: ExpectedHostedPlantUpload;
  readonly preparation: Fields;
  readonly preparationJobs: unknown;
  readonly casePlan: Fields;
  readonly caseInputBytesDigest: string;
}

/** The trusted adapter owns real API pagination, job-log retrieval and exact archive downloads. */
interface DiscoverySource {
  readonly metadata: (expected: ExpectedHostedPlantUpload) => Promise<unknown>;
  readonly download: (source: { readonly repositoryId: number; readonly artifactId: number }) => AsyncIterable<Uint8Array>;
}

interface CollectedDiscovery {
  readonly inventory: PreparedCaseWork;
  readonly inventoryWitness: Fields;
  readonly discovery: { readonly jobId: number; readonly artifactId: number; readonly digest: string; readonly compressedBytes: number };
}

function fields(value: unknown): Fields | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Fields : undefined;
}

function strings(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === "string");
}

async function checkedArchive(stream: AsyncIterable<Uint8Array>, size: number, digest: string): Promise<Buffer | undefined> {
  const archive = Buffer.alloc(size);
  let received = 0;
  for await (const chunk of stream) {
    if (chunk.byteLength > size - received) return undefined;
    archive.set(chunk, received);
    received += chunk.byteLength;
  }
  if (received !== size || `sha256:${createHash("sha256").update(archive).digest("hex")}` !== digest) return undefined;
  return archive;
}

/** Collect the separate discovery receipt for an already verified preparation. */
export async function collectPreparedPlantDiscovery(
  request: DiscoveryRequest, source: DiscoverySource,
): Promise<CollectedDiscovery | { readonly unresolved: string }> {
  const { discovery, preparation, casePlan, caseInputBytesDigest } = request;
  const tested = fields(request.tested);
  const preparedUpload = fields(preparation.receipt);
  const badProvenance = { unresolved: "discovery upload provenance differs" };
  const badArchive = { unresolved: "discovery archive bytes differ from the upload" };
  const badInventory = { unresolved: "discovery does not match the prepared case and complete work" };
  if (tested === undefined || preparedUpload === undefined || discovery.repositoryId !== tested.repositoryId
    || discovery.workflow !== tested.workflow || discovery.runId !== tested.runId || discovery.attempt !== tested.attempt
    || discovery.apiPrHead !== tested.apiPrHead || discovery.jobName === preparation.producer) return badProvenance;

  let observations: Fields | undefined;
  try {
    observations = fields(await source.metadata(discovery));
  } catch {
    return badProvenance;
  }
  const bound = bindHostedPlantUpload(discovery, observations);
  if (bound === undefined || bound.jobId === preparedUpload.jobId || bound.upload.artifactId === preparedUpload.artifactId) return badProvenance;
  const { artifactId, digest } = bound.upload;
  const artifacts: readonly unknown[] = Array.isArray(observations?.artifacts) ? observations.artifacts : [];
  const size = artifacts.map(fields).find((item) => item?.id === artifactId)?.size_in_bytes;
  if (typeof size !== "number" || !Number.isSafeInteger(size) || size <= 0 || size > maxDiscoveryArchiveBytes) return badArchive;

  let archive: Buffer | undefined;
  try {
    archive = await checkedArchive(source.download({ repositoryId: discovery.repositoryId, artifactId }), size, digest);
  } catch {
    return badArchive;
  }
  if (archive === undefined) return badArchive;

  let inventoryWitness: Fields | undefined;
  try {
    inventoryWitness = fields(await decodeHostedPlantDiscoveryArchive(archive));
  } catch {
    return { unresolved: "discovery upload does not contain valid bounded ZIP data" };
  }
  try {
    if (inventoryWitness === undefined || inventoryWitness.caseId !== casePlan.caseId || preparation.caseId !== casePlan.caseId
      || inventoryWitness.preparationId !== preparation.id || inventoryWitness.preparationArchiveDigest !== preparedUpload.digest
      || inventoryWitness.caseInputBytesDigest !== caseInputBytesDigest || preparation.caseInputBytesDigest !== caseInputBytesDigest
      || inventoryWitness.runId !== discovery.runId || inventoryWitness.attempt !== discovery.attempt
      || !isDeepStrictEqual(inventoryWitness.checkout, tested.checkout)
      || !strings(casePlan.scheduledKeys) || !strings(casePlan.omittedKeys)) return badInventory;
    const inventory = derivePreparedCaseWork(tested, request.preparationJobs, { ...preparation, inventoryWitness }, casePlan);
    if (!partitionsPreparedCaseWork(inventory, casePlan.scheduledKeys, casePlan.omittedKeys)) return badInventory;
    return { inventory, inventoryWitness, discovery: { jobId: bound.jobId, artifactId, digest, compressedBytes: size } };
  } catch {
    return badInventory;
  }
}
