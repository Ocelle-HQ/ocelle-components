import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { chmod, lstat, mkdir, open, realpath, rename, rm } from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { isDeepStrictEqual } from "node:util";
import { crc32, createInflateRaw } from "node:zlib";

type Data = Record<string, unknown>;
type Stage = "inputs" | "receive" | "extract" | "ready";

export interface HostedPlantsTransfer {
  readonly exit: 0 | 2;
  readonly evidence: {
    readonly reachedStages: readonly Stage[];
    readonly terminalStage: Stage;
    readonly cause?: string;
    readonly producer?: Readonly<Data>;
    readonly compressedBytes?: number;
    readonly ready?: string;
  };
}

interface ExpectedFile {
  readonly path: string;
  readonly bytes: number;
  readonly digest: string;
}

interface ArchiveEntry extends ExpectedFile {
  readonly offset: number;
  readonly compressed: number;
  readonly method: number;
  readonly checksum: number;
}

const sha256Prefix = "sha256:";
const zipLimit = 0xff_ff_ff_fe;
const fileLimit = 65_534;
const directoryLimit = 16_000_000;
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

function requireTransfer(condition: unknown, cause: string): asserts condition {
  if (!condition) throw new Error(cause);
}

function object(value: unknown): Data {
  requireTransfer(typeof value === "object" && value !== null && !Array.isArray(value), "invalid receiver evidence object");
  return value as Data;
}

function integer(value: unknown, minimum: number, maximum: number): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= minimum && value <= maximum;
}

function isDigest(value: unknown): value is string {
  return typeof value === "string" && /^sha256:[a-f0-9]{64}$/u.test(value);
}

function git(root: string, args: readonly string[]): string {
  // Read the local checkout independently of the supplied job and upload records.
  return execFileSync("/usr/bin/git", [...args], {
    cwd: root, encoding: "utf8", maxBuffer: 8_192, timeout: 5_000, stdio: ["ignore", "pipe", "ignore"],
    env: { PATH: "/usr/bin:/bin", GIT_NO_REPLACE_OBJECTS: "1", GIT_OPTIONAL_LOCKS: "0" },
  }).trim();
}

function checkSource(root: string, tested: Data): void {
  const checkout = object(tested.checkout);
  const pr = object(tested.pr);
  requireTransfer(integer(tested.repositoryId, 1, Number.MAX_SAFE_INTEGER)
    && tested.workflow === ".github/workflows/plants-scaling-shadow.yml"
    && integer(tested.runId, 1, Number.MAX_SAFE_INTEGER) && integer(tested.attempt, 1, Number.MAX_SAFE_INTEGER)
    && integer(pr.number, 1, Number.MAX_SAFE_INTEGER)
    && (tested.apiPrHead === undefined || tested.apiPrHead === pr.head), "invalid tested source binding");
  requireTransfer(git(root, ["rev-parse", "--show-toplevel"]) === root, "receiver root is not the tested checkout");
  const [commit, tree] = git(root, ["rev-parse", "HEAD", "HEAD^{tree}"]).split("\n");
  const [merged, ...parents] = git(root, ["rev-list", "--parents", "--max-count=1", "HEAD"]).split(" ");
  requireTransfer(commit === merged && commit === checkout.commit && tree === checkout.tree
    && parents.length === 2 && parents[0] !== parents[1] && isDeepStrictEqual(parents, [pr.base, pr.head])
    && isDeepStrictEqual(parents, checkout.parents), "receiver checkout does not match the tested commit, tree and parents");
}

function checkProducer(value: unknown, authoritative: unknown, tested: Data): Data {
  const producer = object(value);
  const upload = object(authoritative);
  requireTransfer(integer(producer.jobId, 1, Number.MAX_SAFE_INTEGER) && integer(producer.artifactId, 1, Number.MAX_SAFE_INTEGER)
    && typeof producer.name === "string" && producer.name.length > 0 && isDigest(producer.digest)
    && integer(producer.compressedBytes, 1, zipLimit) && upload.conclusion === "success", "invalid authoritative producer receipt");
  for (const key of ["repositoryId", "workflow", "runId", "attempt", "pr", "checkout", "apiPrHead"]) {
    requireTransfer(isDeepStrictEqual(upload[key], tested[key]), "authoritative producer has the wrong tested source");
  }
  for (const key of ["jobId", "name", "artifactId", "digest", "compressedBytes"]) {
    requireTransfer(upload[key] === producer[key], "archive does not belong to the authoritative producer");
  }
  return producer;
}

function canonicalPath(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && Buffer.byteLength(value, "utf8") <= 4_096
    && value === value.normalize("NFC") && !/[\\:\p{Cc}]/u.test(value)
    && value.split("/").every((part) => part !== "" && part !== "." && part !== ".." && Buffer.byteLength(part, "utf8") <= 255);
}

export function fileInventory(value: unknown, limits: Data): Map<string, ExpectedFile> {
  const { expandedBytes, files, fileBytes } = limits;
  requireTransfer(integer(expandedBytes, 0, zipLimit) && integer(files, 1, fileLimit)
    && integer(fileBytes, 0, expandedBytes), "invalid expanded receiver limits");
  requireTransfer(Array.isArray(value) && value.length > 0 && value.length <= files, "prepared file count exceeds receiver limit");
  let expanded = 0;
  let inventoryBytes = 0;
  const inventory = new Map<string, ExpectedFile>();
  for (const row of value as unknown[]) {
    const { path, bytes, digest } = object(row);
    requireTransfer(canonicalPath(path) && !inventory.has(path) && isDigest(digest), "prepared file manifest contains an invalid or duplicate entry");
    requireTransfer(integer(bytes, 0, fileBytes), "prepared file exceeds its expanded byte limit");
    expanded += bytes;
    inventoryBytes += Buffer.byteLength(path, "utf8") + 96;
    requireTransfer(expanded <= expandedBytes && inventoryBytes <= directoryLimit, "prepared file manifest exceeds receiver limits");
    inventory.set(path, { path, bytes, digest });
  }
  for (const path of inventory.keys()) {
    for (let parent = dirname(path); parent !== "."; parent = dirname(parent)) {
      requireTransfer(!inventory.has(parent), "prepared file manifest contains a path collision");
    }
  }
  return inventory;
}

async function targetPaths(root: string, value: unknown): Promise<{ staging: string; extraction: string; ready: string }> {
  const { staging, extraction, ready } = object(value);
  const siblings = [staging, extraction, ready];
  for (const path of siblings) {
    requireTransfer(typeof path === "string" && isAbsolute(path) && path === resolve(path)
      && dirname(path) === root && /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/u.test(basename(path)), "receiver requires contained dedicated sibling paths");
    requireTransfer(await inspectPath(path) === undefined, "receiver destination already exists");
  }
  requireTransfer(typeof staging === "string" && typeof extraction === "string" && typeof ready === "string"
    && new Set(siblings).size === siblings.length, "receiver paths overlap");
  return { staging, extraction, ready };
}

async function receiveArchive(
  input: AsyncIterable<Uint8Array>, target: string, admitted: number, profile: number, expectedDigest: string,
): Promise<void> {
  const archive = await open(target, "wx", 0o600);
  const hash = createHash("sha256");
  let received = 0;
  try {
    for await (const chunk of input) {
      requireTransfer(chunk.byteLength <= Math.min(admitted, profile) - received, "compressed stream crossed the admitted byte limit");
      await archive.writeFile(chunk);
      received += chunk.byteLength;
      hash.update(chunk);
    }
    requireTransfer(received === admitted, "compressed stream did not match the admitted length");
    requireTransfer(sha256Prefix + hash.digest("hex") === expectedDigest, "compressed archive does not match its verified digest");
  } finally {
    await archive.close();
  }
}

async function read(handle: FileHandle, size: number, offset: number): Promise<Buffer> {
  const buffer = Buffer.alloc(size);
  const { bytesRead } = await handle.read(buffer, { position: offset });
  requireTransfer(bytesRead === size, "prepared archive is truncated");
  return buffer;
}

type ZipRead = (size: number, offset: number) => Promise<Buffer>;

async function centralDirectory(readBytes: ZipRead, length: number, expectedFiles: number) {
  requireTransfer(length >= 22, "prepared archive has no ZIP directory");
  const tailOffset = Math.max(0, length - 65_557);
  const tail = await readBytes(length - tailOffset, tailOffset);
  for (let offset = tail.length - 22; offset >= 0; offset -= 1) {
    if (tail.readUInt32LE(offset) !== 0x0605_4b50 || offset + 22 + tail.readUInt16LE(offset + 20) !== tail.length) continue;
    const directoryBytes = tail.readUInt32LE(offset + 12);
    const directoryOffset = tail.readUInt32LE(offset + 16);
    requireTransfer(tail.readUInt32LE(offset + 4) === 0 && tail.readUInt16LE(offset + 8) === expectedFiles
      && tail.readUInt16LE(offset + 10) === expectedFiles && directoryBytes <= directoryLimit
      && directoryOffset + directoryBytes === tailOffset + offset, "ZIP directory exceeds the verified inventory or bounds");
    return { directoryOffset, directoryBytes };
  }
  throw new Error("prepared archive has no complete ZIP directory");
}

interface ZipFile {
  readonly flags: number;
  readonly method: number;
  readonly checksum: number;
  readonly compressed: number;
  readonly expanded: number;
  readonly localStart: number;
  readonly name: Buffer;
}

function nextCentralEntry(directory: Buffer, offset: number): { file: ZipFile; next: number } {
  requireTransfer(offset + 46 <= directory.length && directory.readUInt32LE(offset) === 0x0201_4b50, "invalid ZIP directory entry");
  const nameLength = directory.readUInt16LE(offset + 28);
  const next = offset + 46 + nameLength + directory.readUInt16LE(offset + 30) + directory.readUInt16LE(offset + 32);
  const mode = directory.readUInt32LE(offset + 38);
  const type = (mode >>> 16) & 0o170000;
  const flags = directory.readUInt16LE(offset + 8);
  const method = directory.readUInt16LE(offset + 10);
  const compressed = directory.readUInt32LE(offset + 20);
  const expanded = directory.readUInt32LE(offset + 24);
  // Admit regular single-disk stored or deflate members with optional streaming descriptors.
  requireTransfer(nameLength > 0 && next <= directory.length && directory.readUInt16LE(offset + 34) === 0
    && (type === 0 || type === 0o100000) && (mode & 0x18) === 0
    && (flags & ~0x080e) === 0 && (method === 8 || (method === 0 && compressed === expanded))
    && compressed <= zipLimit && expanded <= zipLimit, "unsupported ZIP member type or format");
  const file = {
    flags, method, checksum: directory.readUInt32LE(offset + 16), compressed, expanded,
    localStart: directory.readUInt32LE(offset + 42), name: directory.subarray(offset + 46, offset + 46 + nameLength),
  };
  return { file, next };
}

async function localEntry(readBytes: ZipRead, file: ZipFile, boundary: number): Promise<{ offset: number; end: number }> {
  requireTransfer(file.localStart + 30 <= boundary, "ZIP entry points outside its data area");
  const local = await readBytes(30, file.localStart);
  const offset = file.localStart + 30 + file.name.length + local.readUInt16LE(28);
  const end = offset + file.compressed;
  requireTransfer(local.readUInt32LE(0) === 0x0403_4b50 && local.readUInt16LE(6) === file.flags
    && local.readUInt16LE(8) === file.method && local.readUInt16LE(26) === file.name.length && end <= boundary,
  "ZIP local entry does not match the verified directory");
  const localName = await readBytes(file.name.length, file.localStart + 30);
  requireTransfer(file.name.equals(localName), "ZIP local path differs from its verified directory");
  if ((file.flags & 8) === 0) {
    requireTransfer(local.readUInt32LE(14) === file.checksum
      && local.readUInt32LE(18) === file.compressed && local.readUInt32LE(22) === file.expanded,
    "ZIP local lengths or checksum differ from the directory");
    return { offset, end };
  }
  requireTransfer(end + 12 <= boundary, "ZIP streaming descriptor is incomplete");
  const signature = (await readBytes(4, end)).readUInt32LE();
  const descriptorOffset = signature === 0x0807_4b50 ? end + 4 : end;
  requireTransfer(descriptorOffset + 12 <= boundary, "ZIP streaming descriptor exceeds its data area");
  const descriptor = await readBytes(12, descriptorOffset);
  requireTransfer(descriptor.readUInt32LE() === file.checksum && descriptor.readUInt32LE(4) === file.compressed
    && descriptor.readUInt32LE(8) === file.expanded, "ZIP streaming descriptor differs from the directory");
  return { offset, end: descriptorOffset + 12 };
}

async function verifyArchive(path: string, bytes: number, inventory: ReadonlyMap<string, ExpectedFile>): Promise<ArchiveEntry[]> {
  const archive = await open(path, "r");
  try {
    const readBytes: ZipRead = (size, offset) => read(archive, size, offset);
    const { directoryOffset, directoryBytes } = await centralDirectory(readBytes, bytes, inventory.size);
    const directory = await readBytes(directoryBytes, directoryOffset);
    const seen = new Set<string>();
    const ranges: { start: number; end: number }[] = [];
    const validated: ArchiveEntry[] = [];
    let cursor = 0;
    while (cursor < directoryBytes) {
      const { file, next } = nextCentralEntry(directory, cursor);
      const name = utf8.decode(file.name);
      const expected = inventory.get(name);
      requireTransfer(canonicalPath(name) && expected !== undefined && !seen.has(name)
        && file.expanded === expected.bytes, "ZIP entries do not match the complete verified file manifest");
      const { offset, end } = await localEntry(readBytes, file, directoryOffset);
      seen.add(name);
      ranges.push({ start: file.localStart, end });
      validated.push({ ...expected, offset, checksum: file.checksum, method: file.method, compressed: file.compressed });
      cursor = next;
    }
    requireTransfer(seen.size === inventory.size, "ZIP is missing entries in the verified file manifest");
    let end = 0;
    for (const range of ranges.sort((left, right) => left.start - right.start)) {
      requireTransfer(range.start === end, "ZIP contains overlapping or unaccounted local entries");
      end = range.end;
    }
    requireTransfer(end === directoryOffset, "ZIP has unaccounted data before its directory");
    return validated;
  } finally {
    await archive.close();
  }
}

async function unpackOne(archive: string, output: string, file: ArchiveEntry): Promise<void> {
  const hash = createHash("sha256");
  let expanded = 0;
  let checksum = 0;
  const guard = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      if (chunk.length > file.bytes - expanded) {
        done(new Error("expanded file crossed its admitted byte limit"));
        return;
      }
      expanded += chunk.length;
      checksum = crc32(chunk, checksum);
      hash.update(chunk);
      done(null, chunk);
    },
  });
  const source = file.compressed === 0 ? Readable.from([]) : createReadStream(archive, {
    start: file.offset, end: file.offset + file.compressed - 1,
  });
  const target = createWriteStream(output, { flags: "wx", mode: 0o600 });
  if (file.method === 0) await pipeline(source, guard, target);
  else await pipeline(source, createInflateRaw(), guard, target);
  requireTransfer(expanded === file.bytes && checksum === file.checksum && sha256Prefix + hash.digest("hex") === file.digest,
    "extracted file does not match its verified length, checksum and digest");
  await chmod(output, 0o444);
}

function parentDirectories(root: string, outputs: readonly ArchiveEntry[]): string[] {
  const parents = new Set<string>([root]);
  for (const entry of outputs) {
    for (let parent = dirname(join(root, entry.path)); parent !== root; parent = dirname(parent)) parents.add(parent);
  }
  return [...parents].sort((left, right) => left.length - right.length);
}

async function inspectPath(path: string) {
  try {
    return await lstat(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException | null)?.code !== "ENOENT") throw error;
    return undefined;
  }
}

async function eraseExtraction(root: string, directories: readonly string[]): Promise<void> {
  for (const path of directories) {
    const entry = await inspectPath(path);
    if (entry?.isDirectory() === true) await chmod(path, 0o700);
  }
  await rm(root, { recursive: true, force: true });
}

/** Receive exact prepared bytes under the worker's private checkout and expose only a verified read-only tree. */
export async function receiveHostedPlants(
  root: string, rawRequest: unknown, input: AsyncIterable<Uint8Array>,
): Promise<HostedPlantsTransfer> {
  const reachedStages: Stage[] = ["inputs"];
  let terminalStage: Stage = "inputs";
  let staging: string | undefined;
  let extraction: string | undefined;
  let directories: string[] = [];
  let evidence: HostedPlantsTransfer;
  try {
    const request = object(rawRequest);
    requireTransfer(request.schema === "hosted-plants-receive/v1", "invalid hosted Plants receiver schema");
    requireTransfer(isAbsolute(root) && root === resolve(root) && root === await realpath(root), "receiver root is not a real contained checkout");
    const tested = object(request.tested);
    checkSource(root, tested);
    const producer = checkProducer(request.producer, request.authoritativeUpload, tested);
    const limits = object(request.limits);
    const compressedBytes = producer.compressedBytes;
    const expectedDigest = producer.digest;
    requireTransfer(integer(limits.compressedBytes, 1, zipLimit)
      && integer(compressedBytes, 1, limits.compressedBytes) && isDigest(expectedDigest),
    "compressed archive exceeds its verified profile bound");
    const inventory = fileInventory(request.files, limits);
    const paths = await targetPaths(root, request.paths);
    reachedStages.push(terminalStage = "receive");
    await mkdir(paths.staging, { mode: 0o700 });
    staging = paths.staging;
    const archive = join(staging, "prepared.zip");
    await receiveArchive(input, archive, compressedBytes, limits.compressedBytes, expectedDigest);
    const entries = await verifyArchive(archive, compressedBytes, inventory);
    reachedStages.push(terminalStage = "extract");
    await mkdir(paths.extraction, { mode: 0o700 });
    extraction = paths.extraction;
    directories = parentDirectories(extraction, entries);
    for (const path of directories.slice(1)) await mkdir(path, { mode: 0o700 });
    for (const entry of entries) await unpackOne(archive, join(extraction, entry.path), entry);
    for (const path of [...directories].reverse()) await chmod(path, 0o555);
    await rm(staging, { recursive: true });
    staging = undefined;
    requireTransfer(await inspectPath(paths.ready) === undefined, "receiver destination already exists");
    await rename(extraction, paths.ready);
    extraction = undefined;
    reachedStages.push(terminalStage = "ready");
    evidence = { exit: 0, evidence: { producer, compressedBytes, reachedStages, terminalStage, ready: paths.ready } };
  } catch (error) {
    const cause = error instanceof Error ? error.message : "prepared transfer failed";
    evidence = { exit: 2, evidence: { reachedStages, terminalStage, cause } };
  }
  const cleanups = await Promise.allSettled([
    ...(staging === undefined ? [] : [rm(staging, { recursive: true, force: true })]),
    ...(extraction === undefined ? [] : [eraseExtraction(extraction, directories)]),
  ]);
  if (cleanups.some(({ status }) => status === "rejected")) {
    return { exit: 2, evidence: { reachedStages, terminalStage, cause: "prepared transfer failed and private cleanup is unresolved" } };
  }
  return evidence;
}

export const maxDiscoveryArchiveBytes = 4 * 1024 * 1024;
const maxDiscoveryDataBytes = 8 * 1024 * 1024;

async function inflateDiscovery(compressed: Buffer, expectedBytes: number): Promise<Buffer> {
  const data = Buffer.alloc(expectedBytes);
  const inflater = createInflateRaw();
  inflater.end(compressed);
  let received = 0;
  for await (const chunk of inflater as AsyncIterable<Buffer>) {
    requireTransfer(chunk.length <= expectedBytes - received, "ZIP discovery expanded past its admitted length");
    data.set(chunk, received);
    received += chunk.length;
  }
  requireTransfer(received === expectedBytes && inflater.bytesWritten === compressed.length,
    "ZIP discovery does not match its admitted compressed and expanded lengths");
  return data;
}

/** Decode one bounded discovery JSON member in memory without extracting anything to disk. */
export async function decodeHostedPlantDiscoveryArchive(archive: Uint8Array): Promise<unknown> {
  requireTransfer(archive.byteLength <= maxDiscoveryArchiveBytes, "ZIP discovery archive exceeds its compressed bound");
  const bytes = Buffer.from(archive);
  const readBytes: ZipRead = (size, offset) => {
    requireTransfer(offset >= 0 && size >= 0 && size <= bytes.length - offset, "ZIP discovery archive is truncated");
    return Promise.resolve(bytes.subarray(offset, offset + size));
  };
  const { directoryOffset, directoryBytes } = await centralDirectory(readBytes, bytes.length, 1);
  const { file, next } = nextCentralEntry(await readBytes(directoryBytes, directoryOffset), 0);
  requireTransfer(next === directoryBytes && file.name.equals(Buffer.from("discovery.json")) && file.localStart === 0
    && file.expanded > 0 && file.expanded <= maxDiscoveryDataBytes, "ZIP discovery must contain one bounded discovery.json member");
  const { offset, end } = await localEntry(readBytes, file, directoryOffset);
  requireTransfer(end === directoryOffset, "ZIP discovery contains unaccounted local data");
  const compressed = await readBytes(file.compressed, offset);
  const data = file.method === 0 ? compressed : await inflateDiscovery(compressed, file.expanded);
  requireTransfer(crc32(data) === file.checksum, "ZIP discovery checksum differs from its member");
  return object(JSON.parse(utf8.decode(data)) as unknown);
}
