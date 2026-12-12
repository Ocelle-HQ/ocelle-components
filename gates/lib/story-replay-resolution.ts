// Deterministic decoding for committed fix-parent declarations and Git NUL records.
import { Buffer } from "node:buffer";

interface FixStage { readonly mode: string; readonly blob: string; readonly stage: number; readonly path: string }
export interface FixReplacement { readonly mode: string; readonly blob: string; readonly sha256: string; readonly path: string; readonly file: string }
export interface FixResolution {
  readonly label: string;
  readonly producer: string;
  readonly original: string;
  readonly rawTree: string;
  readonly resolvedTree: string;
  readonly stages: readonly FixStage[];
  readonly replacements: readonly FixReplacement[];
}
function fixedFields<T extends object>(value: unknown, fields: readonly (keyof T)[]): T {
  if (typeof value !== "object" || value === null || Array.isArray(value)
    || Object.keys(value).length !== fields.length || !fields.every((field) => Object.hasOwn(value, field))) {
    throw new Error("unexpected replay resolution fields");
  }
  return value as T;
}

function parseFixResolution(value: unknown, oid: RegExp, dir: string): FixResolution {
  const literalReplayPath = /^(?:[A-Za-z0-9_][A-Za-z0-9._-]*\/)*[A-Za-z0-9_][A-Za-z0-9._-]*$/;

  const fix = fixedFields<FixResolution>(value, ["label", "producer", "original", "rawTree", "resolvedTree", "stages", "replacements"]);
  if (typeof fix.label !== "string" || !/^fix-[1-9][0-9]*$/.test(fix.label)
    || ![fix.producer, fix.original, fix.rawTree, fix.resolvedTree].every((id) => typeof id === "string" && oid.test(id))
    || !Array.isArray(fix.replacements) || fix.replacements.length === 0 || fix.replacements.length > 4
    || !Array.isArray(fix.stages) || fix.stages.length !== fix.replacements.length * 3) {
    throw new Error("invalid replay resolution pair");
  }
  const paths = new Set<string>();
  const files = new Set<string>();
  for (const value of fix.replacements as readonly unknown[]) {
    const replacement = fixedFields<FixReplacement>(value, ["mode", "blob", "sha256", "path", "file"]);
    const { mode, blob, sha256, path, file } = replacement;
    if (mode !== "100644" || typeof blob !== "string" || !oid.test(blob) || typeof sha256 !== "string" || !/^[a-f0-9]{64}$/.test(sha256)
      || typeof path !== "string" || !literalReplayPath.test(path) || paths.has(path)
      || typeof file !== "string" || !literalReplayPath.test(file) || !file.startsWith(`${dir}/replay-resolution-files/`) || files.has(file)) {
      throw new Error("invalid or duplicate replay resolution replacement");
    }
    paths.add(path);
    files.add(file);
  }
  const seen = new Set<string>();
  for (const value of fix.stages as readonly unknown[]) {
    const { mode, blob, stage, path } = fixedFields<FixStage>(value, ["mode", "blob", "stage", "path"]);
    const key = `${path}\t${String(stage)}`;
    if (mode !== "100644" || typeof blob !== "string" || !oid.test(blob) || ![1, 2, 3].includes(stage)
      || !paths.has(path) || seen.has(key)) throw new Error("invalid or duplicate replay resolution stage");
    seen.add(key);
  }
  return fix;
}

function canonicalReplayJson(text: string): unknown {
  const value = JSON.parse(text) as unknown;
  if (text !== `${JSON.stringify(value)}\n`) throw new Error("replay resolutions require canonical UTF-8 JSON with no repeated keys");
  return value;
}

export function decodeReplayDeclaration(
  committed: Buffer, objectFormat: "sha1" | "sha256", phaseDir: string,
): { readonly upstream: string; readonly fixes: readonly FixResolution[] } {
  const oid = objectFormat === "sha1" ? /^[a-f0-9]{40}$/ : /^[a-f0-9]{64}$/;
  const text = committed.toString("utf8");
  if (!Buffer.from(text).equals(committed)) throw new Error("replay resolutions must be UTF-8");
  const manifest = fixedFields<{ version: number; upstream: string; fixes: readonly unknown[] }>(canonicalReplayJson(text), ["version", "upstream", "fixes"]);
  const { upstream } = manifest;
  if (manifest.version !== 1 || typeof upstream !== "string" || !oid.test(upstream)
    || !Array.isArray(manifest.fixes) || manifest.fixes.length === 0 || manifest.fixes.length > 3) {
    throw new Error("invalid replay resolution manifest");
  }
  const fixes = manifest.fixes.map((entry) => parseFixResolution(entry, oid, phaseDir));
  if (new Set(fixes.map(({ label }) => label)).size !== fixes.length
    || new Set(fixes.map(({ original }) => original)).size !== fixes.length
    || new Set(fixes.map(({ producer }) => producer)).size !== fixes.length) throw new Error("duplicate replay resolution pair");
  return { upstream, fixes };
}

export function decodeGitNulRecords(output: Buffer): [string, ...string[]] {
  const text = output.toString("utf8");
  if (!Buffer.from(text).equals(output) || !text.endsWith("\0")) throw new Error("invalid Git NUL record");
  // Splitting on a nonempty string without a limit always yields at least one entry.
  return text.slice(0, -1).split("\0") as [string, ...string[]];
}

export function requireCommittedReplayBlob(output: Buffer, path: string, expectedBlob?: string): string {
  const [entry, surplus] = decodeGitNulRecords(output);
  const match = /^(100644) blob ([a-f0-9]+)\t(.+)$/.exec(entry);
  const blob = match?.[2];
  if (surplus !== undefined || match?.[3] !== path || blob === undefined || (expectedBlob !== undefined && blob !== expectedBlob)) {
    throw new Error("replay resolution input must be an exact committed regular file");
  }
  return blob;
}

export function requireCommittedReplayBlobSize(output: string, limit: number): void {
  const size = Number(output);
  if (!Number.isSafeInteger(size) || size < 0 || size > limit) throw new Error("replay resolution input exceeds byte limit");
}

export function requireReplayConflictTranscript(transcript: Buffer, rawTree: string, stages: readonly FixStage[]): void {
  if (transcript.length > 64 * 1024) throw new Error("raw merge transcript exceeds byte limit");
  const [observedTree, ...observedStages] = decodeGitNulRecords(transcript);
  if (rawTree !== observedTree || stages.length !== observedStages.length
    || !stages.every(({ mode, blob, stage, path }, index) => observedStages[index] === `${mode} ${blob} ${String(stage)}\t${path}`)) {
    throw new Error("declared raw merge tree or exact conflict stages disagree");
  }
}

export function requireReplayHttpsOrigin(origin: string): void {
  const url = new URL(origin);
  if (url.protocol !== "https:" || url.username !== "" || url.password !== "" || url.search !== "" || url.hash !== "") {
    throw new Error("replay resolutions require an HTTPS or exact local origin");
  }
}

export function matchesReplayLiveMainRecord(ref: string, upstream: string): boolean {
  return ref === `${upstream}\trefs/heads/main\n`;
}
