import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { lstat, open, opendir, realpath, statfs } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
import { currentPlantCheckout, plantInputDigests, samePlantCheckout } from "./plant-runner.ts";
import { maxManifestKeys } from "./plants-hosted-plan.ts";
import { maxHostedPreparationManifestBytes } from "./plants-hosted-preparation-manifest.ts";
import { collectPreparedPlantProof, hostedProofCaseId, hostedProofLimits } from "./plants-hosted-proof-collector.ts";
import { fileInventory } from "./plants-hosted-transfer.ts";
import { runTool } from "./spawn.ts";

type ProofRequest = Parameters<typeof collectPreparedPlantProof>[1];
type ProofActions = Parameters<typeof collectPreparedPlantProof>[2];

interface RepositoryIdentity {
  readonly name: string;
  readonly id: number;
}

interface VerifiedEvent {
  readonly event: string;
  readonly repository: RepositoryIdentity;
  readonly headRepository: RepositoryIdentity;
  readonly baseRepository: RepositoryIdentity;
  readonly headRef: string;
  readonly baseRef: string;
  readonly ref: string;
  readonly pullRequest: ProofRequest["tested"]["pr"];
  readonly checkout: ProofRequest["tested"]["checkout"];
  readonly runId: number;
  readonly attempt: number;
  readonly workflow: { readonly id: number; readonly path: string; readonly ref: string; readonly sha: string };
}

interface ProofReadiness {
  readonly event: VerifiedEvent;
  readonly review: {
    readonly headRef: string;
    readonly baseRef: string;
    readonly workflowRef: string;
    readonly workflowSha: string;
    readonly workflowBlob: string;
    readonly overlayRoot: string;
    readonly scheduledKeyCount: number;
    readonly scheduledKeysDigest: string;
    readonly overlayFiles: readonly { readonly path: string; readonly bytes: number; readonly digest: string }[];
    readonly resources: { readonly minFreeBytes: number; readonly overlay: { readonly files: number; readonly expandedBytes: number; readonly fileBytes: number } };
  };
}

const repository = "Ocelle-HQ/ocelle-components";
const workflowPath = ".github/workflows/plants-scaling-shadow.yml";
const oid = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;
const branchRef = /^refs\/heads\/\S+$/u;
const gitEnv = { PATH: "/usr/bin:/bin", GIT_NO_REPLACE_OBJECTS: "1", GIT_OPTIONAL_LOCKS: "0" };
const sha256 = (bytes: Uint8Array | string): string => createHash("sha256").update(bytes).digest("hex");

function eventMatches(request: ProofRequest, options: ProofActions, { event, review }: ProofReadiness): boolean {
  const { tested } = request;
  const sameRepository = (identity: RepositoryIdentity): boolean => identity.name === repository && identity.id === tested.repositoryId;
  return event.event === "pull_request" && options.repository === repository
    && Number.isSafeInteger(tested.repositoryId) && tested.repositoryId > 0
    && [event.repository, event.headRepository, event.baseRepository].every(sameRepository)
    && branchRef.test(event.headRef) && branchRef.test(event.baseRef) && event.headRef !== event.baseRef
    && event.headRef === review.headRef && event.baseRef === review.baseRef
    && Number.isSafeInteger(tested.pr.number) && tested.pr.number > 0 && event.pullRequest.number === tested.pr.number
    && event.ref === `refs/pull/${String(tested.pr.number)}/merge`
    && event.pullRequest.head === tested.pr.head && event.pullRequest.base === tested.pr.base && tested.apiPrHead === tested.pr.head
    && tested.checkout.parents.length === 2 && tested.checkout.parents[0] === tested.pr.base && tested.checkout.parents[1] === tested.pr.head
    && tested.pr.head !== tested.pr.base && samePlantCheckout(event.checkout, tested.checkout)
    && Number.isSafeInteger(event.runId) && event.runId > 0 && event.runId === tested.runId && event.attempt === 1 && tested.attempt === 1
    && Number.isSafeInteger(event.workflow.id) && event.workflow.id > 0 && event.workflow.id === options.workflowId
    && event.workflow.path === workflowPath && tested.workflow === workflowPath && event.workflow.ref === review.workflowRef
    && event.workflow.ref.startsWith(`${repository}/${workflowPath}@`) && oid.test(review.workflowBlob)
    && event.workflow.sha === review.workflowSha && oid.test(review.workflowSha);
}

async function scratchReady(root: string, paths: ProofRequest["paths"], review: ProofReadiness["review"]): Promise<boolean> {
  const { overlayRoot, resources } = review;
  const scratch = [paths.staging, paths.extraction, paths.ready];
  if (!isAbsolute(root) || !isAbsolute(overlayRoot) || root === overlayRoot
    || await realpath(root) !== root || await realpath(overlayRoot) !== overlayRoot
    || !Number.isSafeInteger(resources.minFreeBytes) || resources.minFreeBytes < hostedProofLimits.compressedBytes + hostedProofLimits.expandedBytes
    || new Set(scratch).size !== scratch.length) return false;
  for (const path of scratch) {
    if (path === overlayRoot || resolve(path) !== path || dirname(path) !== root || !/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/u.test(basename(path))) return false;
    try {
      await lstat(path);
      return false;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") return false;
    }
  }
  const mounts = await Promise.all([statfs(root, { bigint: true }), statfs(overlayRoot, { bigint: true })]);
  return mounts.every(({ bavail, bsize }) => bavail * bsize >= BigInt(resources.minFreeBytes));
}

async function verifiedFile(path: string, expectedBytes: number, expectedDigest: string): Promise<boolean> {
  if (await realpath(path) !== path) return false;
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size !== expectedBytes) return false;
    const chunk = Buffer.alloc(Math.min(expectedBytes + 1, 64 * 1024));
    const hash = createHash("sha256");
    let received = 0;
    for (;;) {
      const remaining = expectedBytes - received;
      const { bytesRead } = await handle.read(chunk, 0, Math.min(chunk.length, remaining + 1), received);
      if (bytesRead === 0) break;
      if (bytesRead > remaining) return false;
      hash.update(chunk.subarray(0, bytesRead));
      received += bytesRead;
    }
    return received === expectedBytes && `sha256:${hash.digest("hex")}` === expectedDigest;
  } finally {
    await handle.close();
  }
}

async function overlayMatches(review: ProofReadiness["review"], expectedDigest: string): Promise<boolean> {
  const inventory = fileInventory(review.overlayFiles, review.resources.overlay);
  const files = [...inventory.values()].toSorted((left, right) => left.path < right.path ? -1 : Number(left.path > right.path));
  const tupleDigest = sha256(JSON.stringify(files.map(({ path, bytes, digest }) => [path, bytes, digest.slice("sha256:".length)])));
  if (tupleDigest !== expectedDigest) return false;
  const expectedDirectories = new Set<string>();
  for (const { path } of files) {
    for (let parent = dirname(path); parent !== "."; parent = dirname(parent)) expectedDirectories.add(parent);
  }
  const seen = new Set<string>();
  async function visit(relative: string): Promise<boolean> {
    const directory = join(review.overlayRoot, relative);
    if (await realpath(directory) !== directory) return false;
    for await (const entry of await opendir(directory)) {
      const path = relative === "" ? entry.name : `${relative}/${entry.name}`;
      if (entry.isDirectory()) {
        if (!expectedDirectories.has(path) || !(await visit(path))) return false;
      } else {
        const expected = inventory.get(path);
        if (!entry.isFile() || expected === undefined || seen.has(path)
          || !(await verifiedFile(join(review.overlayRoot, path), expected.bytes, expected.digest))) return false;
        seen.add(path);
      }
    }
    return true;
  }
  return await visit("") && seen.size === inventory.size;
}

function scheduleMatches(request: ProofRequest, review: ProofReadiness["review"]): boolean {
  const { scheduledKeys, manifest } = request;
  if (manifest.byteLength === 0 || manifest.byteLength > maxHostedPreparationManifestBytes || scheduledKeys.length === 0
    || scheduledKeys.length > maxManifestKeys || scheduledKeys.length !== review.scheduledKeyCount) return false;
  const keys = new Set(scheduledKeys);
  if (keys.size !== scheduledKeys.length) return false;
  for (const key of keys) {
    const [caseId, story, theme, extra] = key.split("|");
    if (caseId !== hostedProofCaseId || story === undefined || !/^[\w-]+$/u.test(story) || extra !== undefined
      || (theme !== "light" && theme !== "dark") || !keys.has(`${caseId}|${story}|${theme === "light" ? "dark" : "light"}`)) return false;
  }
  return sha256(JSON.stringify(scheduledKeys.toSorted((left, right) => left < right ? -1 : Number(left > right)))) === review.scheduledKeysDigest;
}

/** Validate the local proof inputs against reviewed, independently verified event and workflow claims. */
export async function collectReadyPreparedPlantProof(root: string, request: ProofRequest, options: ProofActions, ready: ProofReadiness) {
  try {
    if (!eventMatches(request, options, ready)) return { unresolved: "reviewed event or workflow identity differs" };
    if (!scheduleMatches(request, ready.review)) return { unresolved: "reviewed manifest or scheduled work bounds differ" };
    if (!(await scratchReady(root, request.paths, ready.review))) return { unresolved: "reviewed proof scratch resources are unavailable" };
    const tested = await currentPlantCheckout(root, gitEnv);
    const top = await runTool("/usr/bin/git", ["rev-parse", "--show-toplevel"], root, gitEnv);
    const blob = await runTool("/usr/bin/git", ["rev-parse", "--verify", `${ready.review.workflowSha}:${workflowPath}`], root, gitEnv);
    const blobType = await runTool("/usr/bin/git", ["cat-file", "-t", ready.review.workflowBlob], root, gitEnv);
    if (!samePlantCheckout(tested, request.tested.checkout) || top.exitCode !== 0 || top.stdout.trim() !== root
      || blob.exitCode !== 0 || blob.stdout.trim() !== ready.review.workflowBlob || blobType.exitCode !== 0 || blobType.stdout.trim() !== "blob") return { unresolved: "tested checkout or workflow blob differs" };
    if (request.approval.caseId !== hostedProofCaseId
      || (await plantInputDigests(root, hostedProofCaseId)).inputBytesDigest !== request.approval.caseInputBytesDigest
      || !(await overlayMatches(ready.review, request.overlayDigest))) return { unresolved: "reviewed case or effective overlay inventory differs" };
  } catch {
    return { unresolved: "proof readiness inputs could not be verified" };
  }
  return collectPreparedPlantProof(root, request, options);
}
