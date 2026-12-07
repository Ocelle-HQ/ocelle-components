import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { crc32, inflateRawSync } from "node:zlib";
import { checkFirstUseProducer } from "./first-use-provenance.ts";
import type { FirstUseProducerEvidence, FirstUseProducerPins, FirstUseProducerResult } from "./first-use-provenance.ts";

interface Attempt {
  readonly repositoryId: number;
  readonly run: number;
  readonly attempt: number;
}

interface OriginalAttemptArchive extends Attempt {
  readonly bytes: Uint8Array;
  /** Digest of original bytes in the caller's authorized exact-attempt transfer record. */
  readonly digest: string;
}

interface ExpectedJob extends Attempt {
  readonly jobName: string;
  readonly merge: string;
  readonly sourceHead: string;
  readonly started: string;
  readonly completed: string;
}

interface AttemptLog {
  readonly name: string;
  readonly log: string;
  readonly archiveDigest: string;
  readonly memberDigest: string;
}

interface Entry {
  readonly name: string;
  readonly offset: number;
  readonly compressed: number;
  readonly size: number;
  readonly crc: number;
}

const archiveLimit = 32 * 1024 * 1024;
const memberLimit = 4 * 1024 * 1024;
const entryLimit = 4_096;
const nameLimit = 512;
const text = new TextDecoder("utf-8", { fatal: true });
const sha256 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");
const jobName = "[A-Za-z0-9 ._(),+-]+";
const completeName = new RegExp(`^\\d+_(${jobName})\\.txt$`);
const systemName = new RegExp(`^(${jobName})/system\\.txt$`);

function supportedName(name: string): boolean {
  const part = completeName.exec(name)?.[1] ?? systemName.exec(name)?.[1];
  if (part === undefined) return false;
  return part === part.trim() && part !== "." && part !== "..";
}

/** This private parser admits only the retained classic, single-disk Actions archive shape. */
function entries(archive: Buffer): Entry[] | undefined {
  const end = archive.length - 22;
  if (end < 0 || archive.readUInt32LE(end) !== 0x06054b50 || archive.readUInt32LE(end + 4) !== 0 ||
    archive.readUInt16LE(end + 20) !== 0) return undefined;
  const count = archive.readUInt16LE(end + 10);
  const start = archive.readUInt32LE(end + 16);
  if (count === 0 || count > entryLimit || count !== archive.readUInt16LE(end + 8) ||
    start + archive.readUInt32LE(end + 12) !== end) return undefined;

  const seen = new Set<string>();
  const result: Entry[] = [];
  let central = start;
  for (let index = 0; index < count; index++) {
    if (central + 46 > end || archive.readUInt32LE(central) !== 0x02014b50 ||
      archive.readUInt16LE(central + 8) !== 8 || archive.readUInt16LE(central + 10) !== 8 ||
      archive.readUInt32LE(central + 30) !== 0 || archive.readUInt16LE(central + 34) !== 0 ||
      archive.readUInt32LE(central + 38) !== 0) return undefined;
    const nameSize = archive.readUInt16LE(central + 28);
    const next = central + 46 + nameSize;
    if (nameSize === 0 || nameSize > nameLimit || next > end) return undefined;
    const name = text.decode(archive.subarray(central + 46, next));
    const compressed = archive.readUInt32LE(central + 20);
    const size = archive.readUInt32LE(central + 24);
    if (!supportedName(name) || seen.has(name) || compressed === 0 || size > memberLimit) return undefined;
    seen.add(name);
    result.push({ name, offset: archive.readUInt32LE(central + 42), compressed, size, crc: archive.readUInt32LE(central + 16) });
    central = next;
  }
  return central === end ? result : undefined;
}

function readLogMember(archive: Buffer, selected: readonly Entry[], name: string): Buffer | undefined {
  const central = archive.readUInt32LE(archive.length - 6);
  let next = 0;
  let member: Buffer | undefined;
  for (const entry of selected.toSorted((left, right) => left.offset - right.offset)) {
    const { offset, compressed, size, crc } = entry;
    const filename = Buffer.from(entry.name);
    const payload = offset + 30 + filename.length;
    const descriptor = payload + compressed;
    if (offset !== next || descriptor + 16 > central || archive.readUInt32LE(offset) !== 0x04034b50 ||
      archive.readUInt16LE(offset + 6) !== 8 || archive.readUInt16LE(offset + 8) !== 8 ||
      archive.readUInt16LE(offset + 26) !== filename.length || archive.readUInt16LE(offset + 28) !== 0 ||
      !archive.subarray(offset + 30, payload).equals(filename) ||
      archive.readUInt32LE(descriptor) !== 0x08074b50 || archive.readUInt32LE(descriptor + 4) !== crc ||
      archive.readUInt32LE(descriptor + 8) !== compressed || archive.readUInt32LE(descriptor + 12) !== size) return undefined;
    next = descriptor + 16;
    if (entry.name === name) {
      const inflated: unknown = inflateRawSync(archive.subarray(payload, descriptor), { maxOutputLength: memberLimit, info: true });
      if (typeof inflated !== "object" || inflated === null || !("buffer" in inflated) || !Buffer.isBuffer(inflated.buffer) ||
        !("engine" in inflated) || typeof inflated.engine !== "object" || inflated.engine === null || !("bytesWritten" in inflated.engine) ||
        inflated.engine.bytesWritten !== compressed || inflated.buffer.length !== size || crc32(inflated.buffer) !== crc) return undefined;
      member = inflated.buffer;
    }
  }
  return next === central ? member : undefined;
}

function matchesJobLog(log: string, expected: ExpectedJob): boolean {
  const start = Date.parse(expected.started);
  const end = Date.parse(expected.completed);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) return false;
  const lines = log.trimEnd().split(/\r?\n/);
  const messages: string[] = [];
  let previous = start;
  for (const line of lines) {
    const match = /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z) (.*)$/.exec(line);
    if (match === null) return false;
    const time = Date.parse(match[1] ?? "");
    if (!Number.isFinite(time) || time < previous || Math.floor(time / 1000) * 1000 > end) return false;
    previous = time;
    messages.push(match[2] ?? "");
  }
  const names = messages.filter((message) => message.startsWith("Complete job name: "));
  const checkouts = messages.flatMap((message, index) => message === "[command]/usr/bin/git log -1 --format=%H" ? [messages[index + 1]] : []);
  return names.length === 1 && names[0] === `Complete job name: ${expected.jobName}` &&
    checkouts.length === 2 && checkouts[0] === expected.merge && checkouts[1] === expected.sourceHead &&
    messages.at(-1) === "Cleaning up orphan processes";
}

/** Bound the original bytes to the supplied transfer identity and admit one complete exact job member. */
export function readFirstUseAttemptLog(expected: ExpectedJob, archive: OriginalAttemptArchive): AttemptLog | undefined {
  if (archive.repositoryId !== expected.repositoryId || archive.run !== expected.run || archive.attempt !== expected.attempt ||
    archive.bytes.byteLength > archiveLimit || sha256(archive.bytes) !== archive.digest) return undefined;
  try {
    const buffer = Buffer.from(archive.bytes);
    const members = entries(buffer);
    const matches = members?.filter(({ name }) => completeName.exec(name)?.[1] === expected.jobName);
    const name = matches?.[0]?.name;
    if (members === undefined || matches?.length !== 1 || name === undefined) return undefined;
    const selected = readLogMember(buffer, members, name);
    if (selected === undefined) return undefined;
    const log = text.decode(selected);
    return matchesJobLog(log, expected) ? { name, log, archiveDigest: archive.digest, memberDigest: sha256(selected) } : undefined;
  } catch {
    // An unreadable archive yields no verified job log.
  }
  return undefined;
}

type ArchivedEvidence = Omit<FirstUseProducerEvidence, "uploadLog"> & { readonly attemptArchive: OriginalAttemptArchive };
type ArchivedResult =
  | { readonly ok: false; readonly reason: "attempt-archive" | Extract<FirstUseProducerResult, { ok: false }>["reason"] }
  | (Extract<FirstUseProducerResult, { ok: true }> & { readonly logArchiveDigest: string; readonly logMember: string; readonly logMemberDigest: string });

/** Offline alternative to a direct job log. The artifact checker still receives the original ZIP bytes. */
export function checkArchivedFirstUseProducer(pins: FirstUseProducerPins, evidence: ArchivedEvidence): ArchivedResult {
  const job = evidence.job as { readonly started_at?: unknown; readonly completed_at?: unknown } | null | undefined;
  if (typeof job?.started_at !== "string" || typeof job.completed_at !== "string") return { ok: false, reason: "job" };
  const admitted = readFirstUseAttemptLog({ ...pins, started: job.started_at, completed: job.completed_at }, evidence.attemptArchive);
  if (admitted === undefined) return { ok: false, reason: "attempt-archive" };
  const checked = checkFirstUseProducer(pins, { ...evidence, uploadLog: admitted.log });
  return checked.ok
    ? { ...checked, logArchiveDigest: admitted.archiveDigest, logMember: admitted.name, logMemberDigest: admitted.memberDigest }
    : checked;
}
