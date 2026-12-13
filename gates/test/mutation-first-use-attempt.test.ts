import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { crc32, deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { readFirstUseAttemptLog } from "../lib/mutation/first-use-attempt.ts";

const merge = "1".repeat(40);
const source = "2".repeat(40);
const at = (second: string, text: string) => `2026-12-04T05:29:${second}Z ${text}`;
const jobLog = [
  at("13", "Complete job name: chrome-first"),
  at("17", "[command]/usr/bin/git log -1 --format=%H"), at("17", merge),
  at("37", "[command]/usr/bin/git log -1 --format=%H"), at("37", source),
  at("51", "Cleaning up orphan processes"),
].join("\r\n");
const expected = {
  repositoryId: 31, run: 55, attempt: 2, jobName: "chrome-first",
  merge, sourceHead: source, started: "2026-12-04T05:29:12Z", completed: "2026-12-04T05:29:52Z",
};
const digest = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

interface ZipPayload {
  readonly compressed: Buffer;
  readonly crc: number;
  readonly size: number;
}

type ZipMember = readonly [name: string, content: string | ZipPayload, framing?: "empty-payload" | "trailing-byte"];

function compress(content: string, level = -1): ZipPayload {
  const input = Buffer.from(content);
  return { compressed: deflateRawSync(input, { level }), crc: crc32(input), size: input.length };
}

function zip(entries: readonly ZipMember[], reverseDirectory = false): Buffer {
  const localRecords: Buffer[] = [];
  const centralRecords: Buffer[] = [];
  let offset = 0;
  for (const [name, content, framing] of entries) {
    const filename = Buffer.from(name);
    const { compressed, crc, size } = typeof content === "string" ? compress(content) : content;
    const payload = framing === "empty-payload" ? Buffer.alloc(0)
      : framing === "trailing-byte" ? Buffer.concat([compressed, Buffer.from([0])]) : compressed;
    const local = Buffer.alloc(30);
    const descriptor = Buffer.alloc(16);
    const central = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(filename.length, 26);
    descriptor.writeUInt32LE(0x08074b50);
    descriptor.writeUInt32LE(crc, 4);
    descriptor.writeUInt32LE(payload.length, 8);
    descriptor.writeUInt32LE(size, 12);
    central.writeUInt32LE(0x02014b50);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(8, 8);
    central.writeUInt16LE(8, 10);
    descriptor.copy(central, 16, 4);
    central.writeUInt16LE(filename.length, 28);
    central.writeUInt32LE(offset, 42);
    localRecords.push(local, filename, payload, descriptor);
    centralRecords.push(Buffer.concat([central, filename]));
    offset += local.length + filename.length + payload.length + descriptor.length;
  }
  const body = Buffer.concat(reverseDirectory ? centralRecords.reverse() : centralRecords);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(body.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...localRecords, body, end]);
}

const read = (bytes: Buffer, overrides = {}, job = expected) => readFirstUseAttemptLog(job, {
  repositoryId: 31, run: 55, attempt: 2, digest: digest(bytes), bytes, ...overrides,
});

const complete = ["7_chrome-first.txt", jobLog] as const;
const system = ["chrome-first/system.txt", "system"] as const;
const jobArchive = (log: string) => zip([[complete[0], log]]);
const centralStart = (bytes: Buffer) => bytes.readUInt32LE(bytes.length - 6);

describe("offline original Actions attempt archive admission", () => {
  it("binds the unique complete job log and retains exact byte digests", () => {
    const bytes = zip([["7_chrome-first.txt", jobLog], ["chrome-first/system.txt", "system"]]);
    expect(read(bytes)).toEqual({ name: "7_chrome-first.txt", log: jobLog, archiveDigest: digest(bytes),
      memberDigest: digest(Buffer.from(jobLog)) });
  });

  it.each([
    ["a stale attempt", { attempt: 1 }],
    ["an incorrect original digest", { digest: "0".repeat(64) }],
    ["another repository", { repositoryId: 32 }],
    ["another run", { run: 56 }],
  ])("rejects %s", (_name, overrides) => {
    expect(read(zip([["7_chrome-first.txt", jobLog]]), overrides)).toBeUndefined();
  });

  it.each([
    ["ambiguous complete logs", [["7_chrome-first.txt", jobLog], ["8_chrome-first.txt", jobLog]]],
    ["duplicate members", [["7_chrome-first.txt", jobLog], ["7_chrome-first.txt", jobLog]]],
    ["an unexpected traversal member", [["7_chrome-first.txt", jobLog], ["../unrelated.txt", "x"]]],
    ["just a subordinate log", [["chrome-first/system.txt", jobLog]]],
    ["the wrong job identity", [["7_chrome-first.txt", jobLog.replace("Complete job name: chrome-first", "Complete job name: chrome-second")]]],
    ["the wrong source checkout", [["7_chrome-first.txt", jobLog.replace(source, "3".repeat(40))]]],
    ["a truncated job", [["7_chrome-first.txt", jobLog.replace(/^.*Cleaning up orphan processes$/m, "")]]],
    ["log data outside the job window", [["7_chrome-first.txt", jobLog.replace("05:29:51", "05:29:53")]]],
  ] as const)("rejects %s", (_name, entries) => {
    expect(read(zip(entries))).toBeUndefined();
  });

  it("rejects modified ZIP member bytes even when the archive digest is refreshed", () => {
    const bytes = zip([["7_chrome-first.txt", jobLog]]);
    bytes.writeUInt8(bytes.readUInt8(50) ^ 0x80, 50);
    expect(read(bytes)).toBeUndefined();
  });
});


describe("Actions attempt ZIP structure", () => {
  it("uses physical member order when the central directory lists the log last", () => {
    const bytes = zip([complete, system], true);
    expect(read(bytes)).toEqual({ name: complete[0], log: jobLog, archiveDigest: digest(bytes),
      memberDigest: digest(Buffer.from(jobLog)) });
  });

  it("rejects duplicate subordinate records even with one unambiguous complete job log", () => {
    expect(read(zip([complete, system, system]))).toBeUndefined();
  });

  it.each([
    ["a missing end-of-directory signature", 0, 0],
    ["a multi-disk marker", 4, 1],
    ["a different disk entry count", 8, 2],
    ["an incorrect central directory size", 12, 0],
    ["an archive comment length", 20, 1],
  ] as const)("rejects %s with an otherwise intact job log", (_name, offset, value) => {
    const bytes = zip([complete]);
    const end = bytes.length - 22;
    if (offset === 0 || offset === 12) bytes.writeUInt32LE(value, end + offset);
    else bytes.writeUInt16LE(value, end + offset);
    expect(read(bytes)).toBeUndefined();
  });

  it.each([
    ["an invalid central signature", 0, 0],
    ["an unsupported central flag", 8, 0],
    ["an unsupported central compression method", 10, 0],
    ["a central extra field", 30, 1],
    ["a member assigned to a different disk", 34, 1],
    ["central external attributes", 38, 1],
  ] as const)("rejects %s with unchanged local records", (_name, offset, value) => {
    const bytes = zip([complete]);
    bytes.writeUInt16LE(value, centralStart(bytes) + offset);
    expect(read(bytes)).toBeUndefined();
  });

  it.each([
    ["an invalid local signature", 0, 0],
    ["an unsupported local flag", 6, 0],
    ["an unsupported local compression method", 8, 0],
    ["a different local name length", 26, 1],
    ["a local extra field", 28, 1],
    ["a different local filename", 30, 65],
  ] as const)("rejects %s with an unchanged central directory", (_name, offset, value) => {
    const bytes = zip([complete]);
    bytes.writeUInt16LE(value, offset);
    expect(read(bytes)).toBeUndefined();
  });

  it.each([
    ["signature", 0], ["CRC", 4], ["compressed size", 8], ["uncompressed size", 12],
  ] as const)("rejects a mismatched data descriptor %s", (_name, offset) => {
    const bytes = zip([complete]);
    const field = centralStart(bytes) - 16 + offset;
    bytes.writeUInt32LE((bytes.readUInt32LE(field) ^ 1) >>> 0, field);
    expect(read(bytes)).toBeUndefined();
  });

  it("rejects a matching but incorrect CRC or uncompressed size", () => {
    for (const [descriptorOffset, centralOffset] of [[4, 16], [12, 24]] as const) {
      const bytes = zip([complete]);
      const central = centralStart(bytes);
      const bad = (bytes.readUInt32LE(central + centralOffset) ^ 1) >>> 0;
      bytes.writeUInt32LE(bad, central - 16 + descriptorOffset);
      bytes.writeUInt32LE(bad, central + centralOffset);
      expect(read(bytes)).toBeUndefined();
    }
  });

  it("rejects a local record offset that leaves unexplained leading bytes", () => {
    const bytes = Buffer.concat([Buffer.from([0]), zip([complete])]);
    const central = centralStart(bytes) + 1;
    bytes.writeUInt32LE(central, bytes.length - 6);
    bytes.writeUInt32LE(1, central + 42);
    expect(read(bytes)).toBeUndefined();
  });

  it("requires a complete end record and at least one identified member", () => {
    const empty = zip([]);
    expect(read(empty.subarray(1))).toBeUndefined();
    expect(read(empty)).toBeUndefined();
  });

  it.each([45, 46, 47])("rejects a second directory record cut to %i bytes", (retained) => {
    const bytes = zip([complete, system]);
    const central = centralStart(bytes);
    const end = bytes.length - 22;
    const second = central + 46 + complete[0].length;
    const cut = Buffer.concat([bytes.subarray(0, second + retained), bytes.subarray(end)]);
    // Keep both counts and the directory size consistent with the shortened archive.
    cut.writeUInt32LE(second + retained - central, cut.length - 10);
    expect(read(cut)).toBeUndefined();
  });

  it("rejects a declared name that extends one byte past an otherwise complete directory", () => {
    const bytes = zip([complete]);
    bytes.writeUInt16LE(complete[0].length + 1, centralStart(bytes) + 28);
    expect(read(bytes)).toBeUndefined();
  });

  it("rejects a truncated trailing descriptor even after reading the complete job", () => {
    const bytes = zip([complete, system]);
    const central = centralStart(bytes);
    const cut = Buffer.concat([bytes.subarray(0, central - 1), bytes.subarray(central)]);
    cut.writeUInt32LE(central - 1, cut.length - 6);
    expect(read(cut)).toBeUndefined();
  });

  it("rejects bytes omitted from the listed central directory records", () => {
    const bytes = zip([complete]);
    const end = bytes.length - 22;
    const padded = Buffer.concat([bytes.subarray(0, end), Buffer.from([0]), bytes.subarray(end)]);
    padded.writeUInt32LE(bytes.readUInt32LE(end + 12) + 1, end + 13);
    expect(read(padded)).toBeUndefined();
  });

  it("rejects unaccounted bytes between the last local record and the central directory", () => {
    const bytes = zip([complete]);
    const central = centralStart(bytes);
    const padded = Buffer.concat([bytes.subarray(0, central), Buffer.from([0]), bytes.subarray(central)]);
    padded.writeUInt32LE(central + 1, padded.length - 6);
    expect(read(padded)).toBeUndefined();
  });

  it.each([" padded/system.txt", "padded /system.txt", "./system.txt", "../system.txt"])(
    "rejects a subordinate member named %s despite the valid complete log", (name) => {
      expect(read(zip([complete, [name, "system"]]))).toBeUndefined();
    },
  );

  it("accepts a 512-byte member name and rejects one additional byte", () => {
    const prefix = "x".repeat(501);
    expect(read(zip([complete, [`${prefix}/system.txt`, "system"]]))?.log).toBe(jobLog);
    expect(read(zip([complete, [`${prefix}x/system.txt`, "system"]]))).toBeUndefined();
  });

  it("accepts 4,096 entries and rejects one additional entry", () => {
    const systems = Array.from({ length: 4_095 }, (_, index) => [`job-${String(index)}/system.txt`, "system"] as const);
    expect(read(zip([complete, ...systems]))?.log).toBe(jobLog);
    expect(read(zip([complete, ...systems, system]))).toBeUndefined();
  });

  it("accepts a 4 MiB member and rejects one additional uncompressed byte", () => {
    const body = "x".repeat(4 * 1024 * 1024);
    expect(read(zip([complete, [system[0], body]]))?.log).toBe(jobLog);
    expect(read(zip([complete, [system[0], `${body}x`]]))).toBeUndefined();
  });

  it("rejects a subordinate member with no compressed payload", () => {
    const allowed = zip([complete, [system[0], ""]]);
    const missingPayload = zip([complete, [system[0], "", "empty-payload"]]);
    expect(read(allowed)?.log).toBe(jobLog);
    expect(read(missingPayload)).toBeUndefined();
  });

  it("requires the selected log's compressed stream to account for every payload byte", () => {
    const bytes = zip([[complete[0], jobLog, "trailing-byte"]]);
    expect(read(bytes)).toBeUndefined();
  });

  it("admits an attempt archive at 32 MiB and rejects one additional archive byte", () => {
    const limit = 32 * 1024 * 1024;
    // Stored compression keeps the padding bounded. Reuse the same bytes across all eight filler records.
    const filler = compress("x".repeat(4 * 1024 * 1024 - 4096), 0);
    const fillerMember = (index: number): ZipMember => [`padding-${String(index)}/system.txt`, filler];
    const fillers = Array.from({ length: 8 }, (_, index) => fillerMember(index));
    const selected = [complete[0], compress(jobLog, 0)] as const;
    const tailName = "padding-tail/system.txt";
    const empty = compress("", 0);
    const fillerLength = zip([fillerMember(0)]).byteLength - zip([]).byteLength;
    const emptyLength = zip([selected, [tailName, empty]]).byteLength + fillers.length * fillerLength;
    const initialPadding = limit - emptyLength;
    const measured = compress("x".repeat(initialPadding), 0);
    const padding = initialPadding - (emptyLength + measured.compressed.length - empty.compressed.length - limit);
    const inspect = (extra: number) => {
      const tail = extra === 0 && padding === initialPadding ? measured : compress("x".repeat(padding + extra), 0);
      const bytes = zip([selected, ...fillers, [tailName, tail]]);
      return { size: bytes.byteLength, log: read(bytes)?.log };
    };

    expect(inspect(0)).toEqual({ size: limit, log: jobLog });
    expect(inspect(1)).toEqual({ size: limit + 1, log: undefined });
  });
});

describe("Actions attempt log framing", () => {
  it("keeps the original line endings and trailing whitespace when reading valid logs", () => {
    const log = `${jobLog.replace("05:29:51Z", "05:29:52.100Z")}\r\n \r\n`;
    expect(read(jobArchive(log))?.log).toBe(log);
  });

  it("retains an empty timestamped message and rejects a missing checkout value", () => {
    const empty = at("17", "");
    const diagnostic = jobLog.replace(at("17", merge), at("17", merge) + "\n" + empty);
    expect(read(jobArchive(diagnostic))?.log).toBe(diagnostic);
    expect(read(jobArchive(jobLog.replace(at("17", merge), empty)))).toBeUndefined();
  });

  it("rejects malformed UTF-8 in an otherwise identified job log", () => {
    const checkout = at("17", "[command]/usr/bin/git log -1 --format=%H");
    const log = jobLog.replace(checkout, `${at("15", "Diagnostic: ?")}\r\n${checkout}`);
    const bytes = Buffer.from(log);
    bytes.writeUInt8(0x80, bytes.indexOf("?"));
    const replacement = log.replace("?", "\uFFFD");

    expect(new TextDecoder().decode(bytes)).toBe(replacement);
    expect(() => new TextDecoder("utf-8", { fatal: true }).decode(bytes)).toThrow(TypeError);
    expect(read(jobArchive(replacement))?.log).toBe(replacement);

    const payload = { compressed: deflateRawSync(bytes), crc: crc32(bytes), size: bytes.byteLength };
    expect(read(zip([[complete[0], payload]]))).toBeUndefined();
  });

  it.each([
    ["prefixed timestamp", jobLog.replace("2026-", "text 2026-")],
    ["content after a raw line separator", jobLog.replace("Complete job name: chrome-first", "Complete job name: chrome-first\u2028extra")],
    ["unparseable timestamp", jobLog.replace("05:29:17Z", "99:29:17Z")],
    ["decreasing timestamps", jobLog.replace("05:29:37Z", "05:29:16Z")],
    ["duplicate job name", `${at("12", "Complete job name: chrome-first")}\r\n${jobLog}`],
    ["different merge checkout", jobLog.replace(merge, "3".repeat(40))],
    ["extra checkout", jobLog.replace(at("51", "Cleaning up orphan processes"),
      [at("49", "[command]/usr/bin/git log -1 --format=%H"), at("49", source), at("51", "Cleaning up orphan processes")].join("\r\n"))],
  ])("rejects a log with %s", (_name, log) => {
    expect(read(jobArchive(log))).toBeUndefined();
  });

  it("rejects an otherwise complete log in a zero-length recorded job span", () => {
    const log = jobLog.replaceAll(/05:29:\d\dZ/g, "05:29:12Z");
    expect(read(jobArchive(log), {}, { ...expected, completed: expected.started })).toBeUndefined();
  });

  it.each([
    { started: "invalid" },
    { completed: "invalid" },
    { started: expected.completed },
    { started: "2026-12-04T05:29:53Z" },
  ])("rejects an invalid recorded job span %j", (overrides) => {
    expect(read(zip([complete]), {}, { ...expected, ...overrides })).toBeUndefined();
  });
});
