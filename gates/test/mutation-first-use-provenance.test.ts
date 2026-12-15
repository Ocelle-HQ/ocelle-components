import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { syncBuiltinESMExports } from "node:module";
import zlib, { crc32, deflateRawSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";
import { checkFirstUseProducer } from "../lib/mutation/first-use-provenance.ts";
import type { FirstUseProducerPins } from "../lib/mutation/first-use-provenance.ts";

const pins: FirstUseProducerPins = {
  repository: "fixture/components", repositoryId: 31, workflowId: 42, workflow: ".github/workflows/compare.yml",
  workflowBlob: "c".repeat(40), run: 55, attempt: 2, pr: 63, prHead: "1".repeat(40), prBase: "2".repeat(40),
  merge: "3".repeat(40), mergeTree: "4".repeat(40), sourceHead: "5".repeat(40), sourceBase: "6".repeat(40), sourceTree: "7".repeat(40),
  runtime: "pinned runner", arm: "chrome-first", jobName: "chrome-first", uploadStep: 6,
  uploadAction: "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9", artifactName: "mutation-compact-chrome-first-2",
};
const jobId = 999;
const artifactId = 444;
const marker = `##[group]Run ${pins.uploadAction}`;
const stamp = (seconds: number): string => new Date(Date.UTC(2026, 11, 4) + seconds * 1000).toISOString();
const logLine = (seconds: number, message: string): string => `${stamp(seconds)} ${message}`;

function zip(content: Buffer, name = "receipt.json", mode = 0o100644, deflated = false): Buffer {
  const filename = Buffer.from(name);
  const local = Buffer.alloc(30);
  const central = Buffer.alloc(46);
  const end = Buffer.alloc(22);
  const checksum = crc32(content);
  const payload = deflated ? deflateRawSync(content) : content;
  const descriptor = Buffer.alloc(deflated ? 16 : 0);
  local.writeUInt32LE(0x04034b50);
  local.writeUInt16LE(20, 4);
  if (deflated) {
    local.writeUInt16LE(8, 6);
    local.writeUInt16LE(8, 8);
    descriptor.writeUInt32LE(0x08074b50);
    descriptor.writeUInt32LE(checksum, 4);
    descriptor.writeUInt32LE(payload.length, 8);
    descriptor.writeUInt32LE(content.length, 12);
  } else {
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(content.length, 18);
    local.writeUInt32LE(content.length, 22);
  }
  local.writeUInt16LE(filename.length, 26);
  central.writeUInt32LE(0x02014b50);
  central.writeUInt16LE(0x032d, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(deflated ? 8 : 0, 8);
  central.writeUInt16LE(deflated ? 8 : 0, 10);
  central.writeUInt32LE(checksum, 16);
  central.writeUInt32LE(payload.length, 20);
  central.writeUInt32LE(content.length, 24);
  central.writeUInt16LE(filename.length, 28);
  central.writeUInt32LE(mode * 0x10000, 38);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + filename.length, 12);
  end.writeUInt32LE(local.length + filename.length + payload.length + descriptor.length, 16);
  return Buffer.concat([local, filename, payload, descriptor, central, filename, end]);
}

const receiptPins = {
  repository: pins.repository, workflow: pins.workflow, runId: String(pins.run), attempt: pins.attempt, prNumber: pins.pr,
  prHead: pins.prHead, prBase: pins.prBase, merge: pins.merge,
  sourceHead: pins.sourceHead, sourceBase: pins.sourceBase, sourceTree: pins.sourceTree, runtime: pins.runtime,
};

function fixture(archive = zip(Buffer.from(JSON.stringify({ arm: pins.arm, pins: receiptPins })))) {
  const digest = createHash("sha256").update(archive).digest("hex");
  const uploadStep = { number: pins.uploadStep, name: `Run ${pins.uploadAction}`, status: "completed", conclusion: "success",
    started_at: stamp(21), completed_at: stamp(23) };
  const uploadLog = [
    logLine(20, "Finished prior step"),
    logLine(21, marker),
    logLine(21, "with:"),
    logLine(21, `  name: ${pins.artifactName}`),
    logLine(21, "##[endgroup]"),
    logLine(22, `SHA256 digest of uploaded artifact is ${digest}`),
    logLine(23, `Artifact ${pins.artifactName} has been successfully uploaded! Final size is ${String(archive.length)} bytes. Artifact ID is ${String(artifactId)}`),
  ].join("\n");
  return {
    run: { id: pins.run, workflow_id: pins.workflowId, path: pins.workflow, run_attempt: pins.attempt, event: "pull_request",
      status: "completed", head_sha: pins.prHead, created_at: stamp(0), run_started_at: stamp(1),
      repository: { id: pins.repositoryId, full_name: pins.repository }, head_repository: { id: pins.repositoryId, full_name: pins.repository } },
    checkout: { workflowBlob: pins.workflowBlob, pr: pins.pr, ref: `refs/pull/${String(pins.pr)}/merge`,
      merge: pins.merge, mergeTree: pins.mergeTree, parents: [pins.prBase, pins.prHead],
      sourceHead: pins.sourceHead, sourceTree: pins.sourceTree, sourceBase: pins.sourceBase, sourceBaseIsAncestor: true },
    job: { id: jobId, run_id: pins.run, run_attempt: pins.attempt, name: pins.jobName, head_sha: pins.prHead,
      status: "completed", conclusion: "success", created_at: stamp(2), started_at: stamp(10), completed_at: stamp(30),
      steps: [uploadStep] },
    uploadLog,
    artifact: { id: artifactId, name: pins.artifactName, digest: `sha256:${digest}`, size_in_bytes: archive.length,
      expired: false, created_at: stamp(23), workflow_run: { id: pins.run, head_sha: pins.prHead,
        repository_id: pins.repositoryId, head_repository_id: pins.repositoryId } },
    archive,
  };
}

describe("first-use producer provenance", () => {
  it.each([false, true])("authenticates a pinned receipt archive (deflated with descriptor %s)", (deflated) => {
    const evidence = fixture(zip(Buffer.from(JSON.stringify({ arm: pins.arm, pins: receiptPins })), "receipt.json", 0o100644, deflated));
    expect(checkFirstUseProducer(pins, evidence)).toEqual({
      ok: true, run: pins.run, attempt: pins.attempt, job: jobId, artifact: artifactId,
      artifactDigest: evidence.artifact.digest, receipt: { arm: pins.arm, pins: receiptPins },
    });
  });

  it("rejects a callable carrying all expected run fields", () => {
    const evidence = fixture();
    const run = Object.assign(() => undefined, evidence.run);
    expect(checkFirstUseProducer(pins, { ...evidence, run })).toEqual({ ok: false, reason: "run" });
  });

  it("rejects an array carrying all expected run fields", () => {
    const evidence = fixture();
    const run = Object.assign([], evidence.run);
    expect(checkFirstUseProducer(pins, { ...evidence, run })).toEqual({ ok: false, reason: "run" });
  });

  it("rejects a null run record as malformed run data", () => {
    const evidence = fixture();
    expect(checkFirstUseProducer(pins, { ...evidence, run: null })).toEqual({ ok: false, reason: "run" });
  });

  it.each([
    { run_attempt: 1 },
    { repository: { id: 32, full_name: pins.repository } },
    { repository: { id: pins.repositoryId, full_name: "foreign/components" } },
    { path: ".github/workflows/other.yml" },
    { head_sha: pins.sourceHead },
    { run_started_at: "2026-02-31T00:00:00Z" },
    { status: "in_progress" },
  ])("rejects foreign, incomplete or stale run data %j", (change) => {
    const evidence = fixture();
    expect(checkFirstUseProducer(pins, { ...evidence, run: { ...evidence.run, ...change } })).toEqual({ ok: false, reason: "run" });
  });

  it.each([
    { parents: [pins.prHead, pins.prBase] },
    { parents: [pins.prBase, pins.prHead, pins.sourceHead] },
    { parents: [pins.sourceBase, pins.prHead] },
    { parents: [pins.prBase, pins.sourceHead] },
    { merge: pins.sourceHead }, { mergeTree: pins.sourceTree },
    { sourceHead: pins.prHead }, { sourceBaseIsAncestor: false }, { workflowBlob: pins.sourceTree },
    { ref: "refs/heads/main" }, { sourceTree: pins.mergeTree }, { pr: 64 },
  ])("rejects a different executable checkout or carrier proof %j", (change) => {
    const evidence = fixture();
    expect(checkFirstUseProducer(pins, { ...evidence, checkout: { ...evidence.checkout, ...change } }))
      .toEqual({ ok: false, reason: "checkout" });
  });

  it.each([
    { id: -1 }, { name: "same role in a different matrix job" }, { run_id: 56 }, { run_attempt: 1 },
    { head_sha: pins.merge }, { conclusion: "cancelled" }, { started_at: stamp(0) }, { completed_at: stamp(10) },
  ])("rejects a nonmatching producer job %j", (change) => {
    const evidence = fixture();
    expect(checkFirstUseProducer(pins, { ...evidence, job: { ...evidence.job, ...change } })).toEqual({ ok: false, reason: "job" });
  });

  it.each([
    { number: 7 }, { conclusion: "skipped" }, { started_at: stamp(9) }, { completed_at: stamp(31) },
    { name: "Run an unpinned upload" },
  ])("rejects an unproved upload step %j", (change) => {
    const evidence = fixture();
    const steps = evidence.job.steps.map((step) => ({ ...step, ...change }));
    expect(checkFirstUseProducer(pins, { ...evidence, job: { ...evidence.job, steps } })).toEqual({ ok: false, reason: "upload" });
  });

  it("authenticates the exact upload step after an unrelated completed step", () => {
    const evidence = fixture();
    const [upload] = evidence.job.steps;
    if (upload === undefined) throw new Error("Missing fixture upload step");
    const steps = [{ ...upload, number: pins.uploadStep - 1, name: "Run prepare receipt",
      started_at: stamp(19), completed_at: stamp(20) }, upload];
    expect(checkFirstUseProducer(pins, { ...evidence, job: { ...evidence.job, steps } })).toEqual({
      ok: true, run: pins.run, attempt: pins.attempt, job: jobId, artifact: artifactId,
      artifactDigest: evidence.artifact.digest, receipt: { arm: pins.arm, pins: receiptPins },
    });
  });

  it.each([
    { label: "number", number: pins.uploadStep, name: "Run prepare receipt" },
    { label: "name", number: pins.uploadStep + 1, name: `Run ${pins.uploadAction}` },
  ])("rejects a second upload-step match by $label", ({ number, name }) => {
    const evidence = fixture();
    const [upload] = evidence.job.steps;
    if (upload === undefined) throw new Error("Missing fixture upload step");
    const steps = [upload, { ...upload, number, name, started_at: stamp(24), completed_at: stamp(25) }];
    expect(checkFirstUseProducer(pins, { ...evidence, job: { ...evidence.job, steps } }))
      .toEqual({ ok: false, reason: "upload" });
  });

  it.each([
    { change: (log: string) => log.replace(marker, "ordinary shell message"), label: "missing action boundary" },
    { change: (log: string) => `${logLine(20, marker)}\n${log}`, label: "duplicate action boundary" },
    { change: (log: string) => log.replace(pins.artifactName, "wrong-step-name"), label: "wrong artifact input" },
    { change: (log: string) => log.replace(" has been successfully uploaded", " started upload"), label: "missing terminal upload" },
    { change: (log: string) => log.replace(stamp(23), stamp(24)), label: "terminal upload after the step" },
    { change: (log: string) => log.replace("SHA256 digest", "other digest"), label: "missing action digest" },
    { change: (log: string) => `${log}
${logLine(23, "Artifact other has been successfully uploaded! Final size is 5 bytes. Artifact ID is 333")}`, label: "a second terminal upload" },
    { change: (log: string) => `${log}\n${logLine(23, "##[group]Run another action")}`.replace(stamp(23), stamp(20)), label: "terminal record in an earlier step" },
  ])("rejects $label in the job log", ({ change }) => {
    const evidence = fixture();
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog: change(evidence.uploadLog) }))
      .toEqual({ ok: false, reason: "upload" });
  });

  it.each([
    { id: 445 }, { name: "mutation-compact-chrome-first-1" }, { digest: `sha256:${"f".repeat(64)}` },
    { expired: true }, { size_in_bytes: 0 }, { created_at: stamp(24) }, { run_attempt: 1 }, { uploader_job_id: 998 },
    { workflow_run: { id: pins.run, head_sha: pins.prHead, repository_id: 41, head_repository_id: 41 } },
  ])("rejects wrong or stale artifact metadata %j", (change) => {
    const evidence = fixture();
    expect(checkFirstUseProducer(pins, { ...evidence, artifact: { ...evidence.artifact, ...change } }))
      .toEqual({ ok: false, reason: "artifact" });
  });

  it("rejects a valid replacement archive with the same size and receipt pins but a different digest", () => {
    const archive = (note: string) => zip(Buffer.from(JSON.stringify({ arm: pins.arm, pins: receiptPins, note })));
    const evidence = fixture(archive("original"));
    const replacement = archive("switched");
    expect(replacement.byteLength).toBe(evidence.archive.byteLength);
    expect(checkFirstUseProducer(pins, fixture(replacement))).toMatchObject({ ok: true });
    expect(checkFirstUseProducer(pins, { ...evidence, archive: replacement })).toEqual({ ok: false, reason: "archive" });
  });

  it.each([
    { name: "nested/receipt.json", mode: 0o100644 },
    { name: "receipt.json", mode: 0o120777 },
  ])("rejects a hashed ZIP whose only member is not the expected regular receipt: %j", ({ name, mode }) => {
    const evidence = fixture(zip(Buffer.from("payload"), name, mode));
    expect(checkFirstUseProducer(pins, evidence)).toEqual({ ok: false, reason: "archive" });
  });

  it("rejects a hashed multipart or trailing-member archive", () => {
    const { archive } = fixture();
    const duplicated = Buffer.concat([archive, archive]);
    expect(checkFirstUseProducer(pins, fixture(duplicated))).toEqual({ ok: false, reason: "archive" });
  });

  it.each([
    { receipt: "not JSON" },
    { receipt: JSON.stringify({ arm: "foreign", pins: receiptPins }) },
    { receipt: JSON.stringify({ arm: pins.arm, pins: { ...receiptPins, attempt: 1 } }) },
    { receipt: JSON.stringify({ arm: pins.arm, pins: { ...receiptPins, sourceHead: pins.prHead } }) },
  ])("rejects undecodable or differently pinned receipt bytes %j", ({ receipt }) => {
    expect(checkFirstUseProducer(pins, fixture(zip(Buffer.from(receipt)))))
      .toEqual({ ok: false, reason: "receipt" });
  });
});

describe("first-use producer log bounds", () => {
  it("accepts a leading byte-order mark on the first upload record", () => {
    const evidence = fixture();
    const log = evidence.uploadLog.slice(evidence.uploadLog.indexOf("\n") + 1);
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog: `\uFEFF${log}` })).toMatchObject({ ok: true });
  });

  it("rejects a byte-order mark inside the job log", () => {
    const evidence = fixture();
    const uploadLog = evidence.uploadLog.replace(/\n/u, "\n\uFEFF");
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toEqual({ ok: false, reason: "upload" });
  });

  it("ignores an untimestamped bare end marker before the authenticated upload input", () => {
    const evidence = fixture();
    const uploadLog = evidence.uploadLog.replace(logLine(21, "with:"), `##[endgroup]\n${logLine(21, "with:")}`);
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toMatchObject({ ok: true });
  });

  it("rejects a duplicate action marker with an empty timestamp", () => {
    const evidence = fixture();
    const uploadLog = `${evidence.uploadLog}\n ${marker}`;
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toEqual({ ok: false, reason: "upload" });
  });

  it("rejects an otherwise valid digest emitted before the upload step began", () => {
    const evidence = fixture();
    const uploadLog = evidence.uploadLog.replace(stamp(22), stamp(20));
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toEqual({ ok: false, reason: "upload" });
  });

  it("refuses a non-string log without coercion", () => {
    const evidence = fixture();
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog: null as unknown as string }))
      .toEqual({ ok: false, reason: "upload" });
  });

  it("accepts the exact byte limit and refuses one additional byte", () => {
    const evidence = fixture();
    const prefix = `${evidence.uploadLog}\n`;
    const uploadLog = prefix.padEnd(4 * 1024 * 1024, "x");
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toMatchObject({ ok: true });
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog: uploadLog + "x" }))
      .toEqual({ ok: false, reason: "upload" });
  });
});

describe("first-use producer ZIP integrity", () => {
  const receipt = Buffer.from(JSON.stringify({ arm: pins.arm, pins: receiptPins }));
  const centralOffset = (archive: Buffer): number => archive.readUInt32LE(archive.length - 6);
  const incrementWord = (archive: Buffer, offset: number): void => {
    archive.writeUInt32LE((archive.readUInt32LE(offset) + 1) >>> 0, offset);
  };

  it.each([
    { field: "signature", offset: 0 },
    { field: "disk number", offset: 4 },
    { field: "entry count on this disk", offset: 8 },
    { field: "total entry count", offset: 10 },
    { field: "comment length", offset: 20 },
  ])("rejects a rehashed ZIP with a wrong end-of-directory $field", ({ offset }) => {
    const archive = zip(receipt);
    const field = archive.length - 22 + offset;
    archive.writeUInt8(archive.readUInt8(field) + 1, field);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it.each([
    { field: "signature", offset: 0 },
    { field: "filename length", offset: 28 },
    { field: "extra-field length", offset: 30 },
    { field: "starting disk number", offset: 34 },
    { field: "local header offset", offset: 42 },
  ])("rejects a rehashed ZIP with a wrong central-directory $field", ({ offset }) => {
    const archive = zip(receipt);
    const field = centralOffset(archive) + offset;
    archive.writeUInt8(archive.readUInt8(field) + 1, field);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it("rejects an incorrect declared central-directory size despite valid individual records", () => {
    const archive = zip(receipt);
    incrementWord(archive, archive.length - 22 + 12);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it("requires the footer to locate the actual central directory", () => {
    const archive = zip(receipt);
    incrementWord(archive, archive.length - 6);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it("requires the platform marker for the regular-file mode entry", () => {
    const archive = zip(receipt);
    archive.writeUInt8(0, centralOffset(archive) + 5);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it("recognizes an empty member as a valid archive with an invalid receipt", () => {
    expect(checkFirstUseProducer(pins, fixture(zip(Buffer.alloc(0))))).toEqual({ ok: false, reason: "receipt" });
  });

  it.each([false, true])("accepts the UTF-8 filename flag with deflated content %j", (deflated) => {
    const archive = zip(receipt, "receipt.json", 0o100644, deflated);
    const central = centralOffset(archive);
    const flags = archive.readUInt16LE(6) | 0x800;
    archive.writeUInt16LE(flags, 6);
    archive.writeUInt16LE(flags, central + 8);
    expect(checkFirstUseProducer(pins, fixture(archive))).toMatchObject({ ok: true, artifact: artifactId });
  });

  it.each([
    { field: "flag", local: 6, central: 8, value: 2, deflated: false },
    { field: "compression method", local: 8, central: 10, value: 9, deflated: true },
  ])("rejects an unsupported $field even when both headers agree", ({ local, central, value, deflated }) => {
    const archive = zip(receipt, "receipt.json", 0o100644, deflated);
    archive.writeUInt16LE(value, local);
    archive.writeUInt16LE(value, centralOffset(archive) + central);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it.each([
    { field: "flags", local: 6, value: 0x800 },
    { field: "compression method", local: 8, value: 8 },
  ])("requires the local $field to match the central directory", ({ local, value }) => {
    const archive = zip(receipt);
    archive.writeUInt16LE(value, local);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it("accepts expanded receipt content at the inclusive archive member limit", () => {
    const content = Buffer.alloc(2 * 1024 * 1024, 0x20);
    receipt.copy(content);
    const archive = zip(content, "receipt.json", 0o100644, true);
    const inflater = vi.spyOn(zlib, "inflateRawSync");
    syncBuiltinESMExports();
    try {
      expect(checkFirstUseProducer(pins, fixture(archive))).toMatchObject({ ok: true, artifact: artifactId });
      expect(inflater).toHaveBeenCalledWith(expect.any(Buffer), { maxOutputLength: content.length });
    } finally {
      inflater.mockRestore();
      syncBuiltinESMExports();
    }
  });

  it("checks the declared expanded size before calling the inflater", () => {
    const archive = zip(receipt, "receipt.json", 0o100644, true);
    const offset = centralOffset(archive);
    const expandedLimit = 2 * 1024 * 1024;
    archive.writeUInt32LE(expandedLimit + 1, offset + 24);
    archive.writeUInt32LE(expandedLimit + 1, offset - 4);
    const inflater = vi.spyOn(zlib, "inflateRawSync");
    syncBuiltinESMExports();
    try {
      expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
      expect(inflater).not.toHaveBeenCalled();
    } finally {
      inflater.mockRestore();
      syncBuiltinESMExports();
    }
  });

  it.each([
    { field: "signature", offset: 0 },
    { field: "CRC", offset: 4 },
    { field: "compressed size", offset: 8 },
    { field: "expanded size", offset: 12 },
  ])("rejects a rehashed ZIP with a wrong data-descriptor $field", ({ offset }) => {
    const archive = zip(receipt, "receipt.json", 0o100644, true);
    incrementWord(archive, centralOffset(archive) - 16 + offset);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it.each([
    { field: "CRC", offset: 14 },
    { field: "compressed size", offset: 18 },
    { field: "expanded size", offset: 22 },
  ])("rejects a rehashed descriptor-mode ZIP with a nonzero local $field placeholder", ({ offset }) => {
    const archive = zip(receipt, "receipt.json", 0o100644, true);
    incrementWord(archive, offset);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it.each([
    { field: "CRC", offset: 14 },
    { field: "compressed size", offset: 18 },
    { field: "expanded size", offset: 22 },
  ])("rejects a rehashed stored ZIP with a wrong local $field", ({ offset }) => {
    const archive = zip(receipt);
    incrementWord(archive, offset);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it.each([
    { field: "signature", offset: 0 },
    { field: "filename length", offset: 26 },
    { field: "extra-field length", offset: 28 },
    { field: "filename bytes", offset: 30 },
  ])("rejects a rehashed stored ZIP with a wrong local $field", ({ offset }) => {
    const archive = zip(receipt);
    archive.writeUInt8(archive.readUInt8(offset) + 1, offset);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it("rejects a gap between a stored payload and its central directory", () => {
    const archive = zip(receipt);
    const central = centralOffset(archive);
    const gapped = Buffer.concat([archive.subarray(0, central), Buffer.from([0]), archive.subarray(central)]);
    gapped.writeUInt32LE(central + 1, gapped.length - 6);
    expect(checkFirstUseProducer(pins, fixture(gapped))).toEqual({ ok: false, reason: "archive" });
  });

  it("rejects padding between a deflated member's descriptor and its central directory", () => {
    const archive = zip(receipt, "receipt.json", 0o100644, true);
    const central = centralOffset(archive);
    const gapped = Buffer.concat([archive.subarray(0, central), Buffer.from([0]), archive.subarray(central)]);
    gapped.writeUInt32LE(central + 1, gapped.length - 6);
    expect(checkFirstUseProducer(pins, fixture(gapped))).toEqual({ ok: false, reason: "archive" });
  });

  it("checks actual CRC even when both headers agree", () => {
    const archive = zip(receipt);
    incrementWord(archive, 14);
    incrementWord(archive, centralOffset(archive) + 16);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it("checks actual expanded length even when both headers agree", () => {
    const archive = zip(receipt);
    incrementWord(archive, 22);
    incrementWord(archive, centralOffset(archive) + 24);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it("rejects corrupt deflate data through the bounded archive read", () => {
    const archive = zip(receipt, "receipt.json", 0o100644, true);
    const payloadAt = 30 + Buffer.byteLength("receipt.json");
    archive.writeUInt8(0xff, payloadAt);
    expect(checkFirstUseProducer(pins, fixture(archive))).toEqual({ ok: false, reason: "archive" });
  });

  it("rejects otherwise valid receipt JSON containing invalid UTF-8", () => {
    const content = Buffer.from(JSON.stringify({ arm: pins.arm, pins: receiptPins, note: "?" }));
    content.writeUInt8(0xff, content.indexOf('"?"') + 1);
    expect(checkFirstUseProducer(pins, fixture(zip(content)))).toEqual({ ok: false, reason: "receipt" });
  });

  it("rejects a byte view of the wrong type even if its contents and size match", () => {
    const evidence = fixture();
    const archive = Uint8ClampedArray.from(evidence.archive) as unknown as Uint8Array;
    expect(checkFirstUseProducer(pins, { ...evidence, archive })).toEqual({ ok: false, reason: "archive" });
  });

  it("rejects actual ZIP size differing from consistent upload and artifact sizes", () => {
    const evidence = fixture();
    const bytes = evidence.archive.length;
    const uploadLog = evidence.uploadLog.replace(`${String(bytes)} bytes.`, `${String(bytes + 1)} bytes.`);
    const artifact = { ...evidence.artifact, size_in_bytes: bytes + 1 };
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog, artifact })).toEqual({ ok: false, reason: "archive" });
  });
});

describe("first-use producer run chronology", () => {
  it.each([
    { label: "a NUL suffix", suffix: "\0" },
    { label: "a later timestamp after a NUL", suffix: `\0${stamp(1)}` },
  ])("rejects a run timestamp with $label", ({ suffix }) => {
    const evidence = fixture();
    const run = { ...evidence.run, created_at: `${stamp(0)}${suffix}` };
    expect(checkFirstUseProducer(pins, { ...evidence, run })).toEqual({ ok: false, reason: "run" });
  });

  it.each([stamp(1), "2026-12-04T00:00:01Z"])("authenticates a pinned receipt when creation %s equals start", (created_at) => {
    const evidence = fixture();
    const run = { ...evidence.run, created_at };
    expect(checkFirstUseProducer(pins, { ...evidence, run })).toEqual({
      ok: true, run: pins.run, attempt: pins.attempt, job: jobId, artifact: artifactId,
      artifactDigest: evidence.artifact.digest, receipt: { arm: pins.arm, pins: receiptPins },
    });
  });

  it.each(["2026-02-31T00:00:00Z", "2026-12-04T25:00:00Z"])("rejects the invalid creation time %s as run data", (created_at) => {
    const evidence = fixture();
    const run = { ...evidence.run, created_at };
    expect(checkFirstUseProducer(pins, { ...evidence, run })).toEqual({ ok: false, reason: "run" });
  });

  it("authenticates a pinned receipt when the run and job start in the same recorded second", () => {
    const evidence = fixture();
    const startedAt = evidence.job.started_at;
    const run = { ...evidence.run, created_at: startedAt, run_started_at: startedAt };
    const job = { ...evidence.job, created_at: startedAt };
    expect(checkFirstUseProducer(pins, { ...evidence, run, job })).toEqual({
      ok: true, run: pins.run, attempt: pins.attempt, job: jobId, artifact: artifactId,
      artifactDigest: evidence.artifact.digest, receipt: { arm: pins.arm, pins: receiptPins },
    });
  });

  it.each([
    { label: "the job queues before its run exists", run: { created_at: stamp(3), run_started_at: stamp(4) }, job: {} },
    { label: "the job queues after it starts", run: {}, job: { created_at: stamp(11) } },
    { label: "the job starts before its run starts", run: { run_started_at: stamp(11) }, job: {} },
  ])("rejects the job when $label", ({ run, job }) => {
    const evidence = fixture();
    expect(checkFirstUseProducer(pins, { ...evidence, run: { ...evidence.run, ...run }, job: { ...evidence.job, ...job } }))
      .toEqual({ ok: false, reason: "job" });
  });
});

describe("first-use upload log grammar", () => {
  const digestPrefix = "SHA256 digest of uploaded artifact is ";
  const finalSizePrefix = "Final size is ";

  it.each([
    {
      label: "extra text before the final byte count",
      change: (log: string) => log.replace(finalSizePrefix, `${finalSizePrefix}unexpected `),
    },
    {
      label: "extra text after the final artifact ID",
      change: (log: string) => `${log} unexpected`,
    },
    {
      label: "a repeated digest prefix inside the digest record",
      change: (log: string) => log.replace(digestPrefix, `${digestPrefix}unexpected ${digestPrefix}`),
    },
    {
      label: "extra text after the digest",
      change: (log: string) => log.replace(`\n${stamp(23)} `, ` unexpected\n${stamp(23)} `),
    },
    {
      label: "digest and completion records belonging to the next action",
      change: (log: string) => log.replace(
        `\n${stamp(22)} `,
        `\n${logLine(22, "##[group]Run another action")}\n${stamp(22)} `,
      ),
    },
  ])("rejects $label", ({ change }) => {
    const evidence = fixture();
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog: change(evidence.uploadLog) }))
      .toEqual({ ok: false, reason: "upload" });
  });

  it("authenticates the upload when the digest and following completion share a timestamp", () => {
    const evidence = fixture();
    const uploadLog = evidence.uploadLog.replace(stamp(22), stamp(23));
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toEqual({
      ok: true, run: pins.run, attempt: pins.attempt, job: jobId, artifact: artifactId,
      artifactDigest: evidence.artifact.digest, receipt: { arm: pins.arm, pins: receiptPins },
    });
  });

  it("takes the receipt name from the selected upload group only", () => {
    const evidence = fixture();
    const previousGroup = [
      logLine(19, "##[group]Run prepare receipt"),
      logLine(19, `  name: ${pins.artifactName}`),
      logLine(20, "##[endgroup]"),
    ];
    const uploadLog = [...previousGroup, evidence.uploadLog].join("\n");
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toMatchObject({ ok: true, artifact: artifactId });
  });

  it.each([
    "Artifact processing is complete",
    "Upload diagnostics has been successfully uploaded! Final size is 5 bytes.",
  ])("ignores ordinary upload output %j", (message) => {
    const evidence = fixture();
    const uploadLog = `${evidence.uploadLog}\n${logLine(23, message)}`;
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toMatchObject({ ok: true, artifact: artifactId });
  });

  it("ignores uploader output from the following action at the same recorded second", () => {
    const evidence = fixture();
    const followingGroup = [
      logLine(23, "##[group]Run publish diagnostic"),
      logLine(23, "##[endgroup]"),
      logLine(23, "Artifact diagnostics has been successfully uploaded! Final size is 5 bytes. Artifact ID is 333"),
    ];
    const uploadLog = [evidence.uploadLog, ...followingGroup].join("\n");
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toMatchObject({ ok: true, artifact: artifactId });
  });

  it("takes completion only from output after the upload setup group closes", () => {
    const evidence = fixture();
    const groupEnd = logLine(21, "##[endgroup]");
    const setup = logLine(21, "Artifact settings has been successfully uploaded! Final size is 5 bytes. Artifact ID is 333");
    const uploadLog = evidence.uploadLog.replace(groupEnd, `${setup}\n${groupEnd}`);
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toMatchObject({ ok: true, artifact: artifactId });
  });

  it("rejects completion without an uploader group terminator", () => {
    const evidence = fixture();
    const terminator = logLine(21, "##[endgroup]");
    const uploadLog = evidence.uploadLog.split("\n").filter((line) => line !== terminator).join("\n");
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toEqual({ ok: false, reason: "upload" });
  });

  it("ignores an artifact name lookalike after the uploader setup group closes", () => {
    const evidence = fixture();
    const groupEnd = logLine(21, "##[endgroup]");
    const output = logLine(22, `  name: ${pins.artifactName}`);
    const uploadLog = evidence.uploadLog.replace(groupEnd, `${groupEnd}\n${output}`);
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toEqual({
      ok: true, run: pins.run, attempt: pins.attempt, job: jobId, artifact: artifactId,
      artifactDigest: evidence.artifact.digest, receipt: { arm: pins.arm, pins: receiptPins },
    });
  });

  it("requires one matching artifact name within the selected upload group", () => {
    const evidence = fixture();
    const input = logLine(21, `  name: ${pins.artifactName}`);
    const uploadLog = evidence.uploadLog.replace(input, `${input}\n${input}`);
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toEqual({ ok: false, reason: "upload" });
  });

  it("requires exactly one digest in the selected upload output", () => {
    const evidence = fixture();
    const digest = logLine(22, `${digestPrefix}${evidence.artifact.digest.slice("sha256:".length)}`);
    const uploadLog = evidence.uploadLog.replace(digest, `${digest}\n${digest}`);
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toEqual({ ok: false, reason: "upload" });
  });

  it("requires the digest before completion when both share a timestamp", () => {
    const evidence = fixture();
    const digest = logLine(22, `${digestPrefix}${evidence.artifact.digest.slice("sha256:".length)}`);
    const uploadLog = `${evidence.uploadLog.replace(`${digest}\n`, "")}\n${digest.replace(stamp(22), stamp(23))}`;
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toEqual({ ok: false, reason: "upload" });
  });

  it("requires the digest timestamp to precede completion even when the log lists it first", () => {
    const evidence = fixture();
    const uploadLog = evidence.uploadLog.replace(stamp(22), stamp(23)).replace(`${stamp(23)} Artifact`, `${stamp(22)} Artifact`);
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toEqual({ ok: false, reason: "upload" });
  });

  it.each([0, 2 * 1024 * 1024 + 1])("rejects an out-of-bounds reported upload size of %i", (bytes) => {
    const evidence = fixture();
    const uploadLog = evidence.uploadLog.replace(`${finalSizePrefix}${String(evidence.archive.length)}`, `${finalSizePrefix}${String(bytes)}`);
    expect(checkFirstUseProducer(pins, { ...evidence, uploadLog })).toEqual({ ok: false, reason: "upload" });
  });
});

describe("first-use producer upload chronology", () => {
  it("rejects a reversed upload interval even when both endpoints are inside the job", () => {
    const evidence = fixture();
    const steps = evidence.job.steps.map((step) => ({ ...step, started_at: stamp(23), completed_at: stamp(21) }));
    const readLog = vi.fn(() => evidence.uploadLog);
    const result = checkFirstUseProducer(pins, {
      ...evidence, job: { ...evidence.job, steps },
      get uploadLog() { return readLog(); },
    });
    expect(result).toEqual({ ok: false, reason: "upload" });
    expect(readLog).not.toHaveBeenCalled();
  });

  it.each([
    {
      label: "the upload shares both job boundaries",
      jobStart: stamp(21),
      jobEnd: stamp(23),
      uploadStart: stamp(21),
      digestTime: stamp(22),
    },
    {
      label: "the upload has no recorded duration",
      jobStart: stamp(10),
      jobEnd: stamp(30),
      uploadStart: stamp(23),
      digestTime: stamp(23),
    },
  ])("authenticates a pinned receipt when $label", ({ jobStart, jobEnd, uploadStart, digestTime }) => {
    const evidence = fixture();
    const steps = evidence.job.steps.map((step) => ({ ...step, started_at: uploadStart }));
    const job = { ...evidence.job, started_at: jobStart, completed_at: jobEnd, steps };
    const uploadLog = evidence.uploadLog.replaceAll(stamp(21), uploadStart).replace(stamp(22), digestTime);
    expect(checkFirstUseProducer(pins, { ...evidence, job, uploadLog })).toEqual({
      ok: true, run: pins.run, attempt: pins.attempt, job: jobId, artifact: artifactId,
      artifactDigest: evidence.artifact.digest, receipt: { arm: pins.arm, pins: receiptPins },
    });
  });
});
