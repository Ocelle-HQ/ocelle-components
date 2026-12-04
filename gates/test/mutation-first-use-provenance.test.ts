import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { crc32, deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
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
    { parents: [pins.prHead, pins.prBase] }, { merge: pins.sourceHead }, { mergeTree: pins.sourceTree },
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
