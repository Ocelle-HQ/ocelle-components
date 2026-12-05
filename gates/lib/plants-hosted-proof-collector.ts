import { createHash } from "node:crypto";
import { chmod, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { currentPlantCheckout, plantInputDigests, samePlantCheckout } from "./plant-runner.ts";
import type { PlantCheckout } from "./plant-runner.ts";
import { hostedPlantsActionsSource, hostedPlantsPreparationActionsSource } from "./plants-hosted-actions.ts";
import { collectPreparedPlantDiscovery } from "./plants-hosted-collector.ts";
import type { ManifestApproval } from "./plants-hosted-preparation-manifest.ts";
import { receiveHostedPlants } from "./plants-hosted-transfer.ts";
import type { CollectedBrowserWork, ExpectedHostedPlantUpload } from "./plants-hosted-verdict.ts";

interface ProofRequest {
  readonly tested: {
    readonly checkout: PlantCheckout;
    readonly pr: { readonly number: number; readonly head: string; readonly base: string };
    readonly repositoryId: number;
    readonly workflow: string;
    readonly runId: number;
    readonly attempt: number;
    readonly apiPrHead: string;
  };
  readonly paths: { readonly staging: string; readonly extraction: string; readonly ready: string };
  readonly approval: ManifestApproval;
  readonly discovery: ExpectedHostedPlantUpload;
  readonly overlayDigest: string;
  readonly scheduledKeys: readonly string[];
  readonly manifest: Uint8Array;
}

type ActionsOptions = Parameters<typeof hostedPlantsPreparationActionsSource>[1];

interface ProofActionsOptions extends ActionsOptions {
  readonly discoveryUploadStepNumber: number;
}

const caseId = "axe/pass-second-render";
const gitEnv = { PATH: "/usr/bin:/bin", GIT_NO_REPLACE_OBJECTS: "1", GIT_OPTIONAL_LOCKS: "0" };
const proofLimits = { compressedBytes: 4 * 1024 * 1024, expandedBytes: 64 * 1024 * 1024, fileBytes: 8 * 1024 * 1024, files: 512 };
const sha256 = /^[a-f0-9]{64}$/u;
const archiveSha256 = /^sha256:([a-f0-9]{64})$/u;

function sameAttempt(upload: ExpectedHostedPlantUpload, tested: ProofRequest["tested"]): boolean {
  return upload.repositoryId === tested.repositoryId && upload.workflow === tested.workflow && upload.runId === tested.runId
    && upload.attempt === tested.attempt && upload.apiPrHead === tested.apiPrHead;
}

/** Run the index-only collector after the caller validates the hosted event and workflow pins. */
export async function collectPreparedPlantProof(root: string, request: ProofRequest, options: ProofActionsOptions) {
  const { tested, approval, discovery, overlayDigest, manifest, paths, scheduledKeys } = request;
  if (approval.caseId !== caseId || !sha256.test(overlayDigest) || !sameAttempt(approval.upload, tested) || !sameAttempt(discovery, tested)
    || tested.attempt !== 1 || tested.apiPrHead !== tested.pr.head || tested.checkout.parents.length !== 2
    || tested.checkout.parents[0] !== tested.pr.base || tested.checkout.parents[1] !== tested.pr.head
    || !samePlantCheckout(approval.checkout, tested.checkout) || approval.upload.jobName === discovery.jobName) {
    return { unresolved: "approved one-case proof inputs differ" };
  }
  try {
    if (!samePlantCheckout(await currentPlantCheckout(root, gitEnv), tested.checkout)
      || (await plantInputDigests(root, caseId)).inputBytesDigest !== approval.caseInputBytesDigest) {
      return { unresolved: "tested checkout or live case bytes differ" };
    }
  } catch {
    return { unresolved: "tested checkout and live case bytes cannot be verified" };
  }
  const source = hostedPlantsPreparationActionsSource(approval.upload, options);
  const prepared = await source.bindPreparationManifest(approval, manifest);
  const [file] = prepared?.files ?? [];
  const bareArchiveDigest = archiveSha256.exec(prepared?.archiveDigest ?? "")?.[1];
  if (prepared === undefined || bareArchiveDigest === undefined || prepared.files.length !== 1 || file?.path !== "index.json") {
    return { unresolved: "approved index-only preparation manifest is unresolved" };
  }
  const producer = { jobId: prepared.job.id, name: prepared.job.name, artifactId: prepared.job.upload.artifactId,
    digest: prepared.job.upload.digest, compressedBytes: prepared.compressedBytes };
  const received = await receiveHostedPlants(root, {
    schema: "hosted-plants-receive/v1", tested, producer, authoritativeUpload: { ...tested, ...producer, conclusion: prepared.job.conclusion },
    limits: proofLimits, files: prepared.files, paths,
  }, source.download({ repositoryId: tested.repositoryId, artifactId: producer.artifactId }));
  if (received.exit !== 0 || received.evidence.terminalStage !== "ready" || received.evidence.ready !== paths.ready) {
    return { unresolved: "original prepared archive could not be verified and received" };
  }

  const collectVerifiedIndex = async () => {
    const indexBytes = await readFile(join(paths.ready, "index.json"));
    const indexSha256 = createHash("sha256").update(indexBytes).digest("hex");
    if (indexBytes.length !== file.bytes || `sha256:${indexSha256}` !== file.digest
      || received.evidence.compressedBytes !== producer.compressedBytes) return { unresolved: "received index or archive length differs" };
    const index: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(indexBytes));
    const job = { ...prepared.job, upload: { artifactId: producer.artifactId, digest: bareArchiveDigest } };
    const receipt = { checkout: tested.checkout, runId: job.runId, attempt: job.attempt,
      jobId: job.id, artifactId: job.upload.artifactId, digest: job.upload.digest };
    const discovered = await collectPreparedPlantDiscovery({
      tested, discovery, caseInputBytesDigest: approval.caseInputBytesDigest, preparationJobs: [job],
      preparation: { id: approval.preparationId, caseId, caseInputBytesDigest: approval.caseInputBytesDigest, producer: job.name, receipt,
        compressedBytes: prepared.compressedBytes, verifiedCompressedBytes: received.evidence.compressedBytes, inputDigest: overlayDigest, index },
      casePlan: { caseId, role: "axe", preparationId: approval.preparationId, scheduledKeys, omittedKeys: [] },
    }, hostedPlantsActionsSource(discovery, { ...options, uploadStepNumber: options.discoveryUploadStepNumber }));
    if ("unresolved" in discovered) return discovered;
    const preparation = { jobId: producer.jobId, artifactId: producer.artifactId, archiveDigest: producer.digest,
      compressedBytes: producer.compressedBytes, indexSha256, manifestSha256: prepared.sha256 };
    const collectedWork: CollectedBrowserWork = { tested, caseInputBytesDigest: approval.caseInputBytesDigest,
      inventory: discovered.inventory, preparation, discovery: discovered.discovery };
    return { ...discovered, preparation, collectedWork };
  };

  const proof = await collectVerifiedIndex().catch(() => ({ unresolved: "verified preparation index could not be checked" }));
  try {
    // The verified receiver admitted one regular member under this newly created read-only directory.
    await chmod(paths.ready, 0o700);
    await rm(paths.ready, { recursive: true });
  } catch {
    return { unresolved: "could not clean the verified preparation directory" };
  }
  return proof;
}
