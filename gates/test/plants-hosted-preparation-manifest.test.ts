import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { bindHostedPlantPreparationManifest } from "../lib/plants-hosted-preparation-manifest.ts";

const digest = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");
const head = "a".repeat(40);
const base = "b".repeat(40);
const checkout = { commit: "c".repeat(40), tree: "d".repeat(40), parents: [base, head] };
const repositoryId = 210;
const runId = 43;
const attempt = 2;
const jobId = 431;
const artifactId = 701;
const approval = {
  upload: { repositoryId, runId, attempt, apiPrHead: head, workflow: ".github/workflows/plants-scaling-shadow.yml",
    jobName: "prepare-axe", uploadStep: "Run pinned uploader", artifactName: "prepared-attempt-2" },
  exporter: { name: "Emit canonical manifest", number: 7, command: "node tooling/manifest-export.ts" },
  preparationId: "prepared-axe", caseId: "axe/pass-basic", caseInputBytesDigest: "e".repeat(64), checkout,
};
const files = [
  { path: "index.json", bytes: 42, digest: `sha256:${"1".repeat(64)}` },
  { path: "preview.js", bytes: 21, digest: `sha256:${"2".repeat(64)}` },
];
const begin = "2026-12-04T07:01:00Z";
const exporterTime = "2026-12-04T07:01:01Z";
const uploaderTime = "2026-12-04T07:01:02Z";
const end = "2026-12-04T07:01:03Z";
const archiveDigest = `sha256:${"3".repeat(64)}`;

function fixture(change: Readonly<Record<string, unknown>> = {}, encode: (body: object) => Buffer = (body) => Buffer.from(JSON.stringify(body))) {
  const { preparationId, caseId, caseInputBytesDigest } = approval;
  const bytes = encode({ schema: "hosted-plants-preparation-manifest/v1", preparationId, caseId, caseInputBytesDigest, checkout, files, ...change });
  const marker = `ocelle-plants-preparation-manifest/v1 ${JSON.stringify({ preparationId, caseId, caseInputBytesDigest, bytes: bytes.length, sha256: digest(bytes) })}`;
  const log = Buffer.from([
    `${exporterTime} ##[group]Run ${approval.exporter.command}`,
    `${exporterTime} ##[endgroup]`,
    `${exporterTime} ${marker}`,
    `${uploaderTime} ##[group]Run pinned uploader`,
    `${uploaderTime} ##[endgroup]`,
  ].join("\n"));
  const job = {
    id: jobId, name: approval.upload.jobName, run_id: runId, run_attempt: attempt, head_sha: head, status: "completed", conclusion: "success", started_at: begin, completed_at: end,
    steps: [
      { name: approval.exporter.name, number: 7, started_at: exporterTime, completed_at: exporterTime, status: "completed", conclusion: "success" },
      { name: approval.upload.uploadStep, number: 8, started_at: uploaderTime, completed_at: uploaderTime, status: "completed", conclusion: "success" },
    ],
  };
  const artifact = { id: artifactId, name: approval.upload.artifactName, digest: archiveDigest, expired: false, created_at: uploaderTime,
    workflow_run: { id: runId, head_sha: head, repository_id: repositoryId } };
  const record = { source: { repositoryId, runId, attempt, jobId, stepNumber: 8 }, artifactId, name: artifact.name, digest: artifact.digest, logSha256: digest(log) };
  const observations = { runAttempt: { id: runId, run_attempt: attempt, path: approval.upload.workflow, head_sha: head, repository: { id: repositoryId } },
    jobs: [job], artifacts: [artifact], uploadRecords: [record] };
  return { bytes, log, observations, job, record };
}

describe("out-of-band Plants preparation manifest binding", () => {
  it("returns the exact file list only after the approved original job and exporter record match", () => {
    const inputs = fixture();
    expect(bindHostedPlantPreparationManifest(approval, inputs)).toMatchObject({ files, bytes: inputs.bytes.length, sha256: digest(inputs.bytes),
      jobId, artifactId, archiveDigest, exporterStep: 7, originalJobLogSha256: digest(inputs.log) });
  });

  it("refuses later-attempt metadata, unapproved exporter and original-log substitution", () => {
    const input = fixture();
    expect(bindHostedPlantPreparationManifest(approval, { ...input, observations: { ...input.observations,
      runAttempt: { ...input.observations.runAttempt, run_attempt: attempt + 1 } } })).toBeUndefined();
    expect(bindHostedPlantPreparationManifest({ ...approval, exporter: { ...approval.exporter, number: 8 } }, input)).toBeUndefined();
    expect(bindHostedPlantPreparationManifest(approval, { ...input, log: Buffer.concat([input.log, Buffer.from("\nchanged")]) })).toBeUndefined();
  });

  it("refuses a matching-looking marker outside the approved step and duplicate markers", () => {
    const input = fixture();
    const swapped = Buffer.from(input.log.toString("utf8").replace(`${exporterTime} ocelle-plants`, `${uploaderTime} ocelle-plants`));
    const marker = input.log.toString("utf8").split("\n")[2];
    const repeated = Buffer.from(input.log.toString("utf8").replace(marker ?? "", `${marker}\n${marker}`));
    for (const log of [swapped, repeated]) {
      expect(bindHostedPlantPreparationManifest(approval, { ...input, log, observations: { ...input.observations,
        uploadRecords: [{ ...input.record, logSha256: digest(log) }] } })).toBeUndefined();
    }
  });

  it.each([{ manifestSha256: "f".repeat(64) }, { archiveDigest }, { caseId: "axe/other" },
    { files: [{ ...files[0], path: "../index.json" }] }, { files: [...files].reverse() }, { files: [files[0], files[0]] }])(
    "refuses logged but noncanonical or differently scoped manifest data %j", (change) => {
      expect(bindHostedPlantPreparationManifest(approval, fixture(change))).toBeUndefined();
    },
  );

  it("refuses oversized or differently encoded bytes even when the log agrees", () => {
    expect(bindHostedPlantPreparationManifest(approval, fixture({}, () => Buffer.alloc(64 * 1024 + 1)))).toBeUndefined();
    expect(bindHostedPlantPreparationManifest(approval, fixture({}, (body) => Buffer.from(JSON.stringify(body, null, 2))))).toBeUndefined();
    expect(bindHostedPlantPreparationManifest(approval, fixture({}, (body) => Buffer.from(JSON.stringify(body).replace('"index.json"', '"\\u0069ndex.json"'))))).toBeUndefined();
  });
});
