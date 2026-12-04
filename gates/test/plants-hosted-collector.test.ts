import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { collectPreparedPlantDiscovery } from "../lib/plants-hosted-collector.ts";
import { discoveryZip } from "./fixtures/plants-hosted-discovery-zip.ts";
import { fixturePreparedWork } from "./fixtures/plants-hosted-work.ts";

const digest = (bytes: Uint8Array): string => `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
const head = "a".repeat(40);
const base = "b".repeat(40);
const checkout = { commit: "c".repeat(40), tree: "d".repeat(40), parents: [base, head] };
const workflow = ".github/workflows/plants-scaling-shadow.yml";
const runId = 43;
const attempt = 2;
const repositoryId = 210;
const caseId = "axe/pass-basic";
const expectedUpload = { repositoryId, workflow, runId, attempt, apiPrHead: head, jobName: "discover-axe", uploadStep: "Upload discovery", artifactName: "discovery-attempt-2" };
const tested = { ...expectedUpload, checkout, pr: { number: 7, head, base } };
const jobId = 431;
const artifactId = 701;
const stamp = "2026-12-04T07:02:30Z";

function fixture(change: Readonly<Record<string, unknown>> = {}, encode: (data: Buffer) => Buffer = discoveryZip) {
  const caseInputBytesDigest = "e".repeat(64);
  const prepared = fixturePreparedWork(tested, [{ caseId, caseInputBytesDigest, earlyInputError: false }]);
  const row = prepared.cases[0];
  if (row === undefined) throw new Error("missing prepared fixture");
  const { inventoryWitness, ...preparation } = row.preparation;
  const receipt = { ...inventoryWitness, runId, attempt, preparationId: preparation.id, preparationArchiveDigest: preparation.receipt.digest, ...change };
  const archive = encode(Buffer.from(JSON.stringify(receipt)));
  const upload = { id: artifactId, name: expectedUpload.artifactName, digest: digest(archive) };
  const observations = {
    runAttempt: { id: runId, run_attempt: attempt, path: workflow, head_sha: head, repository: { id: repositoryId } },
    jobs: [{ id: jobId, name: expectedUpload.jobName, run_id: runId, run_attempt: attempt, head_sha: head, status: "completed", conclusion: "success",
      started_at: stamp, completed_at: stamp, steps: [{ name: expectedUpload.uploadStep, number: 1, status: "completed", conclusion: "success", started_at: stamp, completed_at: stamp }] }],
    artifacts: [{ ...upload, size_in_bytes: archive.length, expired: false, created_at: stamp, workflow_run: { id: runId, head_sha: head, repository_id: repositoryId } }],
    uploadRecords: [{ source: { repositoryId, runId, attempt, jobId, stepNumber: 1 }, artifactId, name: upload.name, digest: upload.digest }],
  };
  async function* bytes(buffer: Buffer) { yield buffer.subarray(0, 3); yield buffer.subarray(3); }
  const source = {
    metadata: vi.fn(async () => observations),
    download: vi.fn(() => bytes(archive)),
  };
  const expected = { tested, discovery: expectedUpload, preparation, preparationJobs: prepared.jobs, casePlan: row, caseInputBytesDigest };
  return { expected, source, observations, archive, bytes };
}

describe("independent hosted Plants discovery collection", () => {
  it("verifies the exact upload before decoding and derives the complete prepared case keys", async () => {
    const { expected, source, archive } = fixture();
    expect(await collectPreparedPlantDiscovery(expected, source)).toMatchObject({
      inventory: { caseId, keys: [`${caseId}|sample|light`, `${caseId}|sample|dark`] },
      discovery: { jobId, artifactId, digest: digest(archive) },
    });
    expect(source.metadata).toHaveBeenCalledExactlyOnceWith(expectedUpload);
    expect(source.download).toHaveBeenCalledExactlyOnceWith({ repositoryId, artifactId });
  });

  it("does not download an upload whose authoritative attempt differs", async () => {
    const { expected, source, observations } = fixture();
    source.metadata.mockResolvedValue({ ...observations, runAttempt: { ...observations.runAttempt, run_attempt: attempt - 1 } });
    expect(await collectPreparedPlantDiscovery(expected, source)).toMatchObject({ unresolved: "discovery upload provenance differs" });
    expect(source.download).not.toHaveBeenCalled();
  });

  it("leaves discovery unresolved when the metadata transport cannot open", async () => {
    const { expected, source } = fixture();
    source.metadata.mockImplementation(() => { throw new Error("offline transport"); });
    expect(await collectPreparedPlantDiscovery(expected, source)).toMatchObject({ unresolved: "discovery upload provenance differs" });
    expect(source.download).not.toHaveBeenCalled();
  });

  it("rejects an oversized recorded discovery upload before opening it", async () => {
    const { expected, source, observations } = fixture();
    const [artifact] = observations.artifacts;
    if (artifact === undefined) throw new Error("missing fixture artifact");
    source.metadata.mockResolvedValue({ ...observations, artifacts: [{ ...artifact, size_in_bytes: 4 * 1024 * 1024 + 1 }] });
    expect(await collectPreparedPlantDiscovery(expected, source)).toMatchObject({ unresolved: "discovery archive bytes differ from the upload" });
    expect(source.download).not.toHaveBeenCalled();
  });

  it("closes the transfer at the first over-limit chunk", async () => {
    const { expected, source, archive } = fixture();
    const afterLimit = vi.fn();
    const close = vi.fn();
    source.download.mockImplementation(async function* () {
      try {
        yield archive;
        yield Buffer.from("x");
        afterLimit();
      } finally {
        close();
      }
    });
    expect(await collectPreparedPlantDiscovery(expected, source)).toMatchObject({ unresolved: "discovery archive bytes differ from the upload" });
    expect(close).toHaveBeenCalledOnce();
    expect(afterLimit).not.toHaveBeenCalled();
  });

  it.each(["truncated", "different digest", "oversized"])("does not decode %s bytes", async (variant) => {
    const { expected, source, archive, bytes } = fixture();
    const changed = Buffer.from(archive);
    changed[1] = 0;
    source.download.mockReturnValue(bytes(variant === "truncated" ? archive.subarray(0, -1) : variant === "oversized" ? Buffer.concat([archive, Buffer.from("x")]) : changed));
    expect(await collectPreparedPlantDiscovery(expected, source)).toMatchObject({ unresolved: "discovery archive bytes differ from the upload" });
  });

  it("refuses raw JSON and a ZIP with an alternate member even with exact authorized bytes", async () => {
    for (const encode of [(data: Buffer) => data, (data: Buffer) => discoveryZip(data, { name: "other.json" })]) {
      const { expected, source } = fixture({}, encode);
      expect(await collectPreparedPlantDiscovery(expected, source)).toMatchObject({ unresolved: "discovery upload does not contain valid bounded ZIP data" });
    }
  });

  it.each([{ storyIds: ["sample", "omitted"] }, { attempt: attempt - 1 }, { preparationId: "another-preparation" },
    { preparationArchiveDigest: "0".repeat(64) }, { caseInputBytesDigest: "0".repeat(64) }])("rejects authenticated discovery bytes with wrong independent inputs %j", async (change) => {
    const { expected, source } = fixture(change);
    expect(await collectPreparedPlantDiscovery(expected, source)).toMatchObject({ unresolved: "discovery does not match the prepared case and complete work" });
  });
});
