// Committed identities for the original ordinary phase's legacy scenario replay.
import { createHash } from "node:crypto";
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { TestFile } from "./test-evidence.ts";

type Git = (args: readonly string[]) => string;
type RegularFileMode = "100644" | "100755";

interface CommittedBlob {
  readonly id: string;
  readonly mode: RegularFileMode;
}

export interface CommittedLegacyFile extends CommittedBlob {
  readonly contents: string;
}

export interface LegacyReplayPins {
  readonly producer: string;
  readonly candidate: string;
  readonly base: string;
  readonly replayBase: string;
  readonly upstream?: string | undefined;
}

interface DeclaredSupport {
  readonly path: string;
  readonly producerBlob: string;
  readonly finalBlob: string;
}

interface LegacySupport extends DeclaredSupport {
  readonly baseBlob: string | null;
  readonly effectiveBlob: string;
  readonly effectiveMode: RegularFileMode;
}

export interface LegacyInputs extends LegacyReplayPins {
  readonly descriptorBlob: string;
  readonly producerScopeBlob: string;
  readonly witnessPaths: readonly [string, string];
  readonly support: readonly [LegacySupport, LegacySupport];
}

export interface LegacyWitness {
  readonly path: string;
  readonly blob: string;
  readonly mode: RegularFileMode;
}

export interface LegacyCheckIdentity {
  readonly inputs: LegacyInputs;
  readonly witnesses: readonly LegacyWitness[];
  readonly selected?: readonly TestFile[];
}

function isGitObjectId(id: string): boolean {
  return /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(id);
}

function isLiteralPath(path: string): boolean {
  return /^(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)*[A-Za-z0-9_-][A-Za-z0-9._-]*$/u.test(path);
}

function packageTestRoot(path: string): string | undefined {
  return /^packages\/[A-Za-z0-9_-][A-Za-z0-9._-]*\/test\//u.exec(path)?.[0];
}

function isRunnableTest(path: string): boolean {
  return /\.(?:test|spec)\.[cm]?[jt]sx?$/u.test(path);
}

function isScriptModule(path: string): boolean {
  return /\.[cm]?[jt]sx?$/u.test(path);
}

function committedBlob(git: Git, revision: string, path: string): CommittedBlob | undefined {
  if (!isGitObjectId(revision) || !isLiteralPath(path)) throw new Error("expected an exact revision and repository-relative file");
  const entry = git(["ls-tree", "--full-tree", "-z", revision, "--", `:(literal)${path}`]);
  if (entry === "") return undefined;
  // A literal separator with no limit always produces at least one field.
  const [record, end, extra] = entry.split("\0") as [string, ...string[]];
  const [header, filename] = record.split("\t") as [string, ...string[]];
  const match = /^(100644|100755) blob ([a-f0-9]+)$/u.exec(header);
  const problem = `expected a committed regular file at ${path}`;
  if (match === null || filename !== path || end !== "" || extra !== undefined) throw new Error(problem);
  // Both captures are mandatory and the first is restricted to regular file modes.
  const [, mode, id] = match as RegExpExecArray & [string, RegularFileMode, string];
  if (!isGitObjectId(id)) throw new Error(problem);
  return { id, mode };
}

export function matchesLegacyBlob(bytes: Buffer, id: string): boolean {
  return createHash(id.length === 64 ? "sha256" : "sha1").update(`blob ${String(bytes.length)}\0`).update(bytes).digest("hex") === id;
}

export function committedLegacyFile(git: Git, revision: string, path: string): CommittedLegacyFile | undefined {
  const blob = committedBlob(git, revision, path);
  if (blob === undefined) return undefined;
  const contents = git(["cat-file", "blob", blob.id]);
  if (!matchesLegacyBlob(Buffer.from(contents), blob.id)) throw new Error(`expected committed UTF-8 bytes at ${path}`);
  return { ...blob, contents };
}

function object(input: unknown): input is Record<string, unknown> {
  // JSON input cannot override Symbol.toStringTag.
  return Object.prototype.toString.call(input) === "[object Object]";
}

function supportEntry(input: unknown): input is DeclaredSupport {
  return object(input) && Object.keys(input).length === 3 && typeof input.path === "string" && isLiteralPath(input.path)
    && typeof input.producerBlob === "string" && isGitObjectId(input.producerBlob)
    && typeof input.finalBlob === "string" && isGitObjectId(input.finalBlob);
}

function declaredSupport(text: string): readonly [DeclaredSupport, DeclaredSupport] {
  let data: unknown;
  try {
    data = JSON.parse(text) as unknown;
  } catch {
    throw new Error("expected valid legacy replay JSON");
  }
  if (!object(data) || Object.keys(data).length !== 2 || data.version !== 1 || !Array.isArray(data.support) || data.support.length !== 2) {
    throw new Error("expected version 1 and exactly two legacy support entries");
  }
  const first: unknown = data.support[0];
  const second: unknown = data.support[1];
  if (!supportEntry(first) || !supportEntry(second) || first.path === second.path) {
    throw new Error("expected two distinct legacy support paths with exact producer and final blob IDs");
  }
  return [first, second];
}

function witnessScope(text: string): { readonly paths: readonly [string, string]; readonly testRoot: string } {
  const files = text.split(/\r?\n/u).map((line) => line.trim()).filter((line) => line !== "" && !line.startsWith("#"));
  const [first, second] = files;
  const root = first === undefined ? undefined : packageTestRoot(first);
  if (files.length !== 2 || first === undefined || second === undefined || first === second || root === undefined
    || !second.startsWith(root) || files.some((path) => !isLiteralPath(path) || !isRunnableTest(path))) {
    throw new Error("test-scope.txt must name exactly two distinct ordinary test files in the same package");
  }
  return { paths: [first, second], testRoot: root };
}

export function resolveLegacyInputs(
  git: Git, pins: LegacyReplayPins, descriptor: CommittedLegacyFile, producerScope: CommittedLegacyFile,
): LegacyInputs {
  const [first, second] = declaredSupport(descriptor.contents);
  const { paths, testRoot } = witnessScope(producerScope.contents);
  const resolveSupport = (entry: DeclaredSupport): LegacySupport => {
    const { path } = entry;
    if (!path.startsWith(`${testRoot}scenarios/`) || !isScriptModule(path) || isRunnableTest(path)) {
      throw new Error(`expected non-runnable scenario support in the witness package at ${path}`);
    }
    const producer = committedBlob(git, pins.producer, path);
    const final = committedBlob(git, pins.candidate, path);
    if (producer?.id !== entry.producerBlob || final?.id !== entry.finalBlob) {
      throw new Error(`producer or final support blob does not match the declaration at ${path}`);
    }
    const base = committedBlob(git, pins.base, path);
    const replay = pins.base === pins.replayBase ? base : committedBlob(git, pins.replayBase, path);
    if (replay?.id !== base?.id || replay?.mode !== base?.mode
      || (base !== undefined && (base.id !== producer.id || base.mode !== producer.mode))) {
      throw new Error(`legacy support differs from the original or integrated base at ${path}`);
    }
    return { ...entry, baseBlob: base?.id ?? null, effectiveBlob: producer.id, effectiveMode: producer.mode };
  };

  const historical = resolveSupport(first);
  const paired = resolveSupport(second);
  const introduced = [historical, paired].filter(({ baseBlob }) => baseBlob === null);
  const [created] = introduced;
  if (introduced.length !== 1 || created === undefined) throw new Error("expected one retained and one introduced legacy support file");
  const producerParent = git(["rev-parse", "--verify", `${pins.producer}^`]).trim();
  if (producerParent !== pins.base && committedBlob(git, producerParent, created.path) !== undefined) {
    throw new Error(`expected the historical producer to introduce ${created.path}`);
  }
  return { ...pins, descriptorBlob: descriptor.id, producerScopeBlob: producerScope.id, witnessPaths: paths, support: [historical, paired] };
}

export function resolveLegacyWitnesses(git: Git, inputs: LegacyInputs): readonly [LegacyWitness, LegacyWitness] {
  const witness = (path: string): LegacyWitness => {
    const producer = committedBlob(git, inputs.producer, path);
    const final = committedBlob(git, inputs.candidate, path);
    if (final === undefined || producer?.id !== final.id || producer.mode !== final.mode) {
      throw new Error(`final witness differs from the committed producer at ${path}`);
    }
    return { path, blob: final.id, mode: final.mode };
  };
  return [witness(inputs.witnessPaths[0]), witness(inputs.witnessPaths[1])];
}

export function legacyProducerWitnesses(git: Git, inputs: LegacyInputs): readonly LegacyWitness[] {
  return inputs.witnessPaths.map((path) => {
    const blob = committedBlob(git, inputs.producer, path);
    if (blob === undefined) throw new Error(`expected a committed producer witness at ${path}`);
    return { path, blob: blob.id, mode: blob.mode };
  });
}

function replayPath(root: string, path: string, allowAbsent: boolean): string {
  if (!isLiteralPath(path) || !lstatSync(root).isDirectory()) throw new Error("expected a literal legacy replay path in the detached worktree");
  const parts = path.split("/");
  const target = join(root, path);
  let current = root;
  for (const [index, part] of parts.entries()) {
    current = join(current, part);
    const stat = lstatSync(current, { throwIfNoEntry: false });
    if (allowAbsent && stat === undefined) return target;
    if (index === parts.length - 1 ? stat?.isFile() !== true || stat.nlink !== 1 : stat?.isDirectory() !== true) {
      throw new Error(`expected an unaliased regular legacy replay path at ${path}`);
    }
  }
  return target;
}

export function restoreLegacyInputs(root: string, git: Git, identity: LegacyCheckIdentity): void {
  const { inputs, witnesses } = identity;
  const witnessPaths = witnesses.map(({ path }) => path);
  const supportPaths = inputs.support.map(({ path }) => path);
  for (const path of [...witnessPaths, ...supportPaths]) replayPath(root, path, true);
  git(["--literal-pathspecs", "restore", `--source=${inputs.candidate}`, "--worktree", "--", ...witnessPaths]);
  git(["--literal-pathspecs", "restore", `--source=${inputs.producer}`, "--worktree", "--", ...supportPaths]);
}

export function verifyLegacyInputs(root: string, { inputs, witnesses }: LegacyCheckIdentity): void {
  const support = inputs.support.map(({ path, effectiveBlob, effectiveMode }) => ({ path, blob: effectiveBlob, mode: effectiveMode }));
  for (const { path, blob, mode } of [...witnesses, ...support]) {
    const descriptor = openSync(replayPath(root, path, false), constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const stat = fstatSync(descriptor);
      const actualMode = (stat.mode & 0o111) === 0 ? "100644" : "100755";
      if (!stat.isFile() || stat.nlink !== 1 || mode !== actualMode || !matchesLegacyBlob(readFileSync(descriptor), blob)) {
        throw new Error(`materialized legacy replay identity differs at ${path}`);
      }
    } finally {
      closeSync(descriptor);
    }
  }
}
