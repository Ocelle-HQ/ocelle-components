import { Buffer } from "node:buffer";
import { addAbortSignal } from "node:stream";
import { collectFirstUseActions } from "../../../gates/lib/mutation/first-use-actions.ts";
import type { FirstUseProducerPins } from "../../../gates/lib/mutation/first-use-provenance.ts";

export interface AcquisitionTools {
  readonly fetch: typeof globalThis.fetch;
  readonly collect: typeof collectFirstUseActions;
}

type Row = Readonly<Record<string, unknown>>;

const repository = "Ocelle-HQ/ocelle-components";
const repositoryId = 1442951599;
const workflow = ".github/workflows/mutation-compact-shadow.yml";
const workflowId = 440480346;
const uploadAction = "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9";
const address = `https://api.github.com/repos/${repository}`;
const gitLimit = 4 * 1024 * 1024;
const manifestLimit = 64 * 1024;
const manifestReadMs = 5_000;
const hashes = ["workflowBlob", "prHead", "prBase", "merge", "mergeTree", "sourceHead", "sourceBase", "sourceTree"];
const ids = ["run", "attempt", "pr", "uploadStep"];

function row(input: unknown): Row | undefined {
  return input !== null && typeof input === "object" && !Array.isArray(input) ? input as Row : undefined;
}

function sha(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{40}$/.test(value);
}

function id(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function manifest(input: unknown): FirstUseProducerPins | undefined {
  const value = row(input);
  const fields = [...hashes, ...ids, "repository", "repositoryId", "workflow", "workflowId",
    "runtime", "arm", "jobName", "uploadAction", "artifactName"];
  if (value === undefined || Object.keys(value).length !== fields.length || !fields.every((key) => Object.hasOwn(value, key)) ||
    !hashes.every((key) => sha(value[key])) || !ids.every((key) => id(value[key])) ||
    value.repository !== repository || value.repositoryId !== repositoryId ||
    value.workflow !== workflow || value.workflowId !== workflowId || value.uploadAction !== uploadAction ||
    typeof value.runtime !== "string" || !/^[A-Za-z0-9 ._/-]{1,160}$/.test(value.runtime) ||
    typeof value.arm !== "string" || !/^[a-z][a-z0-9-]{0,62}$/.test(value.arm) || value.jobName !== value.arm ||
    value.artifactName !== `mutation-compact-${value.arm}-${String(value.attempt)}`) return undefined;
  return value as unknown as FirstUseProducerPins;
}

async function gitObject(path: string, token: string, fetcher: typeof globalThis.fetch): Promise<Row | undefined> {
  const response = await fetcher(address + path, {
    method: "GET", headers: {
      Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28",
    }, signal: AbortSignal.timeout(15_000), redirect: "error", credentials: "omit", cache: "no-store",
  });
  const advertised = response.headers.get("content-length");
  if (response.status !== 200 || response.body === null ||
    (advertised !== null && (!/^\d+$/.test(advertised) || Number(advertised) > gitLimit))) {
    await response.body?.cancel();
    return undefined;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.length;
      if (size > gitLimit) {
        await reader.cancel();
        return undefined;
      }
      chunks.push(part.value);
    }
    return row(JSON.parse(Buffer.concat(chunks, size).toString("utf8")) as unknown);
  } finally {
    reader.releaseLock();
  }
}

async function checkout(pins: FirstUseProducerPins, token: string, fetcher: typeof globalThis.fetch) {
  const [merge, source, workflowFile, ancestry] = await Promise.all([
    gitObject(`/git/commits/${pins.merge}`, token, fetcher),
    gitObject(`/git/commits/${pins.sourceHead}`, token, fetcher),
    gitObject(`/contents/${workflow}?ref=${pins.merge}`, token, fetcher),
    gitObject(`/compare/${pins.sourceBase}...${pins.sourceHead}`, token, fetcher),
  ]);
  const parents: unknown = merge?.parents;
  const ancestorStatus = pins.sourceBase === pins.sourceHead ? "identical" : "ahead";
  if (merge?.sha !== pins.merge || row(merge.tree)?.sha !== pins.mergeTree ||
    !Array.isArray(parents) || parents.length !== 2 ||
    row(parents[0])?.sha !== pins.prBase || row(parents[1])?.sha !== pins.prHead ||
    source?.sha !== pins.sourceHead || row(source.tree)?.sha !== pins.sourceTree ||
    workflowFile?.sha !== pins.workflowBlob || workflowFile.path !== workflow || workflowFile.type !== "file" ||
    ancestry?.status !== ancestorStatus || row(ancestry.base_commit)?.sha !== pins.sourceBase ||
    row(ancestry.merge_base_commit)?.sha !== pins.sourceBase) return undefined;
  return {
    workflowBlob: pins.workflowBlob, pr: pins.pr, ref: `refs/pull/${String(pins.pr)}/merge`, merge: pins.merge,
    mergeTree: pins.mergeTree, parents: [pins.prBase, pins.prHead], sourceHead: pins.sourceHead,
    sourceTree: pins.sourceTree, sourceBase: pins.sourceBase, sourceBaseIsAncestor: true,
  };
}

export async function runFirstUseVerifier(input: unknown, token: string | undefined, tools: AcquisitionTools) {
  const pins = manifest(input);
  if (pins === undefined) return { ok: false, reason: "manifest" } as const;
  if (token === undefined || !/^[A-Za-z0-9_-]{1,256}$/.test(token)) return { ok: false, reason: "credential" } as const;
  const proof = await checkout(pins, token, tools.fetch).catch(() => undefined);
  if (proof === undefined) return { ok: false, reason: "checkout" } as const;
  const found = await tools.collect(pins, proof, { token, fetch: tools.fetch }).catch(() => undefined);
  if (found === undefined) return { ok: false, reason: "transport" } as const;
  if (!found.ok) return { ok: false, reason: found.reason } as const;
  return {
    ok: true, run: found.run, attempt: found.attempt, job: found.job, artifact: found.artifact, artifactDigest: found.artifactDigest,
    ...("logArchiveDigest" in found ? { logArchiveDigest: found.logArchiveDigest, logMemberDigest: found.logMemberDigest } : {}),
  } as const;
}

async function readManifest(): Promise<unknown> {
  const { stdin } = process;
  if (stdin.isTTY) return undefined;
  const abort = new AbortController();
  const deadline = performance.now() + manifestReadMs;
  const timeout = setTimeout(() => { abort.abort(); }, manifestReadMs);
  const bytes = Buffer.alloc(manifestLimit);
  let size = 0;
  try {
    for await (const chunk of addAbortSignal(abort.signal, stdin)) {
      if (!Buffer.isBuffer(chunk) || performance.now() >= deadline || size + chunk.length > manifestLimit) return undefined;
      size += chunk.copy(bytes, size);
    }
    if (size === 0 || performance.now() >= deadline) return undefined;
    const json = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes.subarray(0, size));
    return JSON.parse(json) as unknown;
  } finally {
    clearTimeout(timeout);
    stdin.destroy();
  }
}

if (import.meta.main) {
  if (process.argv.length !== 3 || process.argv[2] !== "--stdin") {
    console.error("usage: node tooling/speckit/bin/mutation-first-use-acquire.ts --stdin");
    process.exitCode = 2;
  } else {
    try {
      const result = await runFirstUseVerifier(await readManifest(), process.env.GH_TOKEN,
        { fetch: globalThis.fetch, collect: collectFirstUseActions });
      if (result.ok) console.log(JSON.stringify(result));
      else {
        console.error(`mutation first-use acquire: ${result.reason}`);
        process.exitCode = 2;
      }
    } catch {
      console.error("mutation first-use acquire: manifest");
      process.exitCode = 2;
    }
  }
}
