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

function zip(entries: readonly (readonly [string, string])[]): Buffer {
  const localRecords: Buffer[] = [];
  const centralRecords: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of entries) {
    const filename = Buffer.from(name);
    const input = Buffer.from(content);
    const payload = deflateRawSync(input);
    const local = Buffer.alloc(30);
    const descriptor = Buffer.alloc(16);
    const central = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(filename.length, 26);
    descriptor.writeUInt32LE(0x08074b50);
    descriptor.writeUInt32LE(crc32(input), 4);
    descriptor.writeUInt32LE(payload.length, 8);
    descriptor.writeUInt32LE(input.length, 12);
    central.writeUInt32LE(0x02014b50);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(8, 8);
    central.writeUInt16LE(8, 10);
    descriptor.copy(central, 16, 4);
    central.writeUInt16LE(filename.length, 28);
    central.writeUInt32LE(offset, 42);
    const record = Buffer.concat([local, filename, payload, descriptor]);
    localRecords.push(record);
    centralRecords.push(Buffer.concat([central, filename]));
    offset += record.length;
  }
  const body = Buffer.concat(centralRecords);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(body.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...localRecords, body, end]);
}

const read = (bytes: Buffer, overrides = {}) => readFirstUseAttemptLog(expected, {
  repositoryId: 31, run: 55, attempt: 2, digest: digest(bytes), bytes, ...overrides,
});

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
