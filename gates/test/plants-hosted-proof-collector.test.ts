import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { plantInputDigests } from "../lib/plant-runner.ts";
import { collectReadyPreparedPlantProof } from "../lib/plants-hosted-proof-front-door.ts";
import { collectPreparedPlantProof } from "../lib/plants-hosted-proof-collector.ts";
import { discoveryZip } from "./fixtures/plants-hosted-discovery-zip.ts";

const roots: string[] = [];
const repository = "Ocelle-HQ/ocelle-components";
const prefix = `/repos/${repository}`;
const repositoryId = 210;
const workflow = ".github/workflows/plants-scaling-shadow.yml";
const workflowId = 200;
const uploader = "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9";
const uploadStep = `Run ${uploader}`;
const runId = 43;
const attempt = 1;
const preparationId = "one-axe-proof";
const caseId = "axe/pass-second-render";
const storyIds = ["repository--inherited", "second-render--button"];
const scheduledKeys = storyIds.flatMap((story) => ["light", "dark"].map((theme) => `${caseId}|${story}|${theme}`));
const sourceTime = "2026-12-04T07:02:28Z";
const exporterTime = "2026-12-04T07:02:29Z";
const uploadTime = "2026-12-04T07:02:30Z";
const digest = (data: Uint8Array): string => createHash("sha256").update(data).digest("hex");
const graph = { node: "proof" };

function checkout() {
  const root = mkdtempSync(join(tmpdir(), "ocelle-plants-proof-"));
  roots.push(root);
  cpSync(`gates/plants/${caseId}`, join(root, `gates/plants/${caseId}`), { recursive: true });
  mkdirSync(join(root, ".github/workflows"), { recursive: true });
  writeFileSync(join(root, workflow), "# local fixture only\n");
  const git = (...args: string[]) => execFileSync("/usr/bin/git", ["-c", "user.name=Proof", "-c", "user.email=proof@example.invalid", "-c", "commit.gpgsign=false", ...args],
    { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  git("init", "-q", "-b", "main");
  git("add", ".");
  git("commit", "-qm", "exact case fixture");
  git("switch", "-qc", "proof-head");
  writeFileSync(join(root, "proof.json"), JSON.stringify(graph));
  git("add", ".");
  git("commit", "-qm", "proof head");
  const head = git("rev-parse", "HEAD");
  git("switch", "-q", "main");
  git("commit", "--allow-empty", "-qm", "proof base");
  const base = git("rev-parse", "HEAD");
  git("merge", "-q", "--no-ff", "--no-edit", head);
  return { root, workflowBlob: git("rev-parse", `HEAD:${workflow}`), checkout: { commit: git("rev-parse", "HEAD"), tree: git("rev-parse", "HEAD^{tree}"), parents: [base, head] }, pr: { number: 48, head, base } };
}

async function fixture(variant?: "different preparation bytes" | "prefixed witness digest" | "different witness index" | "wrong case bytes") {
  const source = checkout();
  const pins = { repositoryId, workflow, runId, attempt, apiPrHead: source.pr.head };
  const tested = { ...pins, checkout: source.checkout, pr: source.pr };
  const caseBytes = await plantInputDigests(source.root, caseId);
  const caseInputBytesDigest = variant === "wrong case bytes" ? "f".repeat(64) : caseBytes.inputBytesDigest;
  const index = Buffer.from(JSON.stringify({ v: 5, entries: Object.fromEntries(storyIds.map((id) => [id, { id, type: "story" }])) }));
  const files = [{ path: "index.json", bytes: index.length, digest: `sha256:${digest(index)}` }];
  const manifest = Buffer.from(JSON.stringify({ schema: "hosted-plants-preparation-manifest/v1", preparationId, caseId, caseInputBytesDigest, checkout: source.checkout, files }));
  const prepZip = discoveryZip(index, { name: "index.json" });
  const overlay = mkdtempSync(join(tmpdir(), "ocelle-plants-overlay-"));
  roots.push(overlay);
  const story = Buffer.from("pinned local input\n");
  writeFileSync(join(overlay, "story.ts"), story);
  const overlayFiles = [{ path: "story.ts", bytes: story.length, digest: `sha256:${digest(story)}` }];
  const effectiveOverlayDigest = digest(Buffer.from(JSON.stringify([["story.ts", story.length, digest(story)]])));
  const witness = { schema: "hosted-plants-build-inventory/v1", source: "independent-post-overlay-discovery", caseId, preparationId, caseInputBytesDigest,
    checkout: source.checkout, runId, attempt, inputDigest: effectiveOverlayDigest, complete: true, storyIds: variant === "different witness index" ? storyIds.slice(1) : storyIds,
    preparationArchiveDigest: `${variant === "prefixed witness digest" ? "sha256:" : ""}${digest(prepZip)}` };
  const discoveryZipBytes = discoveryZip(Buffer.from(JSON.stringify(witness)));
  const producer = (id: number, artifactId: number, name: string, archive: Buffer, preparation: boolean) => {
    const artifactName = `${name}-${String(attempt)}`;
    const steps = [{ name: uploadStep, number: 8, started_at: uploadTime, completed_at: uploadTime, status: "completed", conclusion: "success" }];
    const exportStep = { name: "Emit canonical manifest", number: 7, command: "node tooling/manifest-export.ts" };
    const exporter = preparation ? [
      `##[group]Run ${exportStep.command}`, "##[endgroup]", `ocelle-plants-preparation-manifest/v1 ${JSON.stringify({ preparationId, caseId,
        caseInputBytesDigest, bytes: manifest.length, sha256: digest(manifest) })}`,
    ].map((line) => `${exporterTime} ${line}`) : [];
    if (preparation) steps.unshift({ name: exportStep.name, number: 7, started_at: exporterTime, completed_at: exporterTime, status: "completed", conclusion: "success" });
    const job = { id, name, run_id: runId, run_attempt: attempt, head_sha: source.pr.head, started_at: sourceTime, completed_at: uploadTime,
      status: "completed", conclusion: "success", steps };
    const artifact = { id: artifactId, name: artifactName, digest: `sha256:${digest(archive)}`, size_in_bytes: archive.length, expired: false, created_at: uploadTime,
      workflow_run: { id: runId, head_sha: source.pr.head, repository_id: repositoryId } };
    const log = [...exporter, ...[
      `##[group]Run ${uploader}`, `  name: ${artifactName}`, "##[endgroup]", `SHA256 digest of uploaded artifact is ${digest(archive)}`,
      `Artifact ${artifactName} has been successfully uploaded! Final size is ${String(archive.length)} bytes. Artifact ID is ${String(artifactId)}`,
    ].map((line) => `${uploadTime} ${line}`)].join("\n");
    return { job, artifact, log, archive, exportStep, expected: { ...pins, artifactName, jobName: name, uploadStep } };
  };
  const prep = producer(431, 701, "prepare-axe", prepZip, true);
  const discovery = producer(432, 702, "discover-axe", discoveryZipBytes, false);
  const owner = { id: repositoryId, full_name: repository };
  const run = { id: runId, run_attempt: attempt, event: "pull_request", path: workflow, workflow_id: workflowId, head_sha: source.pr.head,
    created_at: sourceTime, run_started_at: sourceTime, repository: owner };
  const runPath = `${prefix}/actions/runs/${String(runId)}`;
  const attemptPath = `${runPath}/attempts/${String(attempt)}`;
  const fetcher = vi.fn<typeof fetch>(async (url) => {
    const { pathname } = new URL(String(url));
    switch (pathname) {
      case prefix: return Response.json(owner);
      case runPath:
      case attemptPath: return Response.json(run);
      case `${attemptPath}/jobs`: return Response.json({ total_count: 2, jobs: [prep.job, discovery.job] });
      case `${runPath}/artifacts`: return Response.json({ total_count: 2, artifacts: [prep.artifact, discovery.artifact] });
      default:
        for (const entry of [prep, discovery]) {
          const artifactPath = `${prefix}/actions/artifacts/${String(entry.artifact.id)}`;
          if (pathname === artifactPath) return Response.json(entry.artifact);
          if (pathname === `${prefix}/actions/jobs/${String(entry.job.id)}/logs`) return new Response(entry.log);
          if (pathname === `${artifactPath}/zip`) return new Response(entry === prep && variant === "different preparation bytes"
            ? new Uint8Array(prepZip.length) : new Uint8Array(entry.archive));
        }
        throw new Error("unexpected fixture route");
    }
  });
  const options = { repository, workflowId, uploader, uploadStepNumber: 8, discoveryUploadStepNumber: 8, token: "fixture-only", fetch: fetcher };
  const paths = { staging: join(source.root, "proof-staging"), extraction: join(source.root, "proof-extraction"), ready: join(source.root, "proof-ready") };
  const request = { tested, paths, approval: { upload: prep.expected, exporter: prep.exportStep, preparationId, caseId, caseInputBytesDigest, checkout: source.checkout },
    discovery: discovery.expected, overlayDigest: effectiveOverlayDigest, scheduledKeys, manifest };
  const repo = { name: repository, id: repositoryId };
  const workflowRef = `${repository}/${workflow}@refs/pull/48/merge`;
  const workflowSha = source.checkout.commit;
  const event = { event: "pull_request", repository: repo, headRepository: repo, baseRepository: repo, headRef: "refs/heads/proof-head",
    baseRef: "refs/heads/main", ref: "refs/pull/48/merge", pullRequest: source.pr, checkout: source.checkout, runId, attempt,
    workflow: { id: workflowId, path: workflow, ref: workflowRef, sha: workflowSha } };
  const review = { headRef: event.headRef, baseRef: event.baseRef, workflowRef, workflowSha, workflowBlob: source.workflowBlob,
    overlayRoot: overlay, overlayFiles, scheduledKeyCount: scheduledKeys.length, scheduledKeysDigest: digest(Buffer.from(JSON.stringify([...scheduledKeys].sort()))), resources: { minFreeBytes: 128 * 1024 * 1024, overlay: { files: 1, expandedBytes: 4_096, fileBytes: 4_096 } } };
  return { request, options, fetcher, root: source.root, paths, index, prep, ready: { event, review } };
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { force: true, recursive: true });
});

it("receives the original preparation index before accepting independently collected Axe work", async () => {
  const { root, request, options, index, paths, prep } = await fixture();
  expect(await collectPreparedPlantProof(root, request, options)).toMatchObject({
    inventory: { caseId, keys: scheduledKeys },
    preparation: { jobId: prep.job.id, artifactId: prep.artifact.id, archiveDigest: prep.artifact.digest, indexSha256: digest(index) },
    discovery: { jobId: 432, artifactId: 702 },
  });
  expect(Object.values(paths).map(existsSync)).toEqual([false, false, false]);
});

it.each(["different preparation bytes", "prefixed witness digest", "different witness index", "wrong case bytes"] as const)(
  "keeps the proof unresolved when it receives %s", async (variant) => {
    const { root, request, options, fetcher, paths } = await fixture(variant);
    expect(await collectPreparedPlantProof(root, request, options)).toHaveProperty("unresolved");
    expect(Object.values(paths).map(existsSync)).toEqual([false, false, false]);
    const receivedDiscoveryLog = fetcher.mock.calls.some(([url]) => String(url) === `https://api.github.com${prefix}/actions/jobs/432/logs`);
    expect(receivedDiscoveryLog).toBe(variant === "prefixed witness digest" || variant === "different witness index");
    expect(fetcher.mock.calls.length === 0).toBe(variant === "wrong case bytes");
  },
);


it("runs the collector only after the actual Git, overlay and injected event pins pass readiness", async () => {
  const { root, request, options, ready, fetcher } = await fixture();
  expect(await collectReadyPreparedPlantProof(root, request, options, ready)).toMatchObject({ inventory: { caseId, keys: scheduledKeys } });
  expect(fetcher).toHaveBeenCalled();
});

it.each(["foreign head", "wrong merge ref", "no registered workflow", "different workflow blob", "wrong parent order", "wrong tree",
  "checkout bytes changed", "wrong case bytes", "overlay changed", "extra overlay file", "insufficient space",
  "oversized manifest", "invalid scratch path", "different scheduled keys"] as const)(
  "rejects %s without contacting Actions", async (variant) => {
    const { root, request, options, ready, fetcher } = await fixture(variant === "wrong case bytes" ? variant : undefined);
    const event = { ...ready.event, workflow: { ...ready.event.workflow } };
    const review = { ...ready.review, resources: { ...ready.review.resources } };
    if (variant === "foreign head") event.headRepository = { id: 211, name: "other/fork" };
    if (variant === "wrong merge ref") event.ref = "refs/heads/main";
    if (variant === "no registered workflow") event.workflow.id = 0;
    if (variant === "different workflow blob") review.workflowBlob = "a".repeat(40);
    if (variant === "wrong parent order") event.checkout = { ...event.checkout, parents: [...event.checkout.parents].reverse() };
    if (variant === "wrong tree") event.checkout = { ...event.checkout, tree: "a".repeat(40) };
    if (variant === "checkout bytes changed") writeFileSync(join(root, "proof.json"), "changed\n");
    if (variant === "overlay changed") writeFileSync(join(review.overlayRoot, "story.ts"), "shifted local input\n");
    if (variant === "extra overlay file") writeFileSync(join(review.overlayRoot, "extra.ts"), "unexpected local input\n");
    if (variant === "insufficient space") review.resources.minFreeBytes = Number.MAX_SAFE_INTEGER;
    const inputs = { ...request, paths: { ...request.paths } };
    if (variant === "oversized manifest") inputs.manifest = Buffer.alloc(64 * 1024 + 1);
    if (variant === "invalid scratch path") inputs.paths.staging = join(root, "invalid.staging");
    if (variant === "different scheduled keys") inputs.scheduledKeys = scheduledKeys.slice(1);
    expect(await collectReadyPreparedPlantProof(root, inputs, options, { event, review })).toHaveProperty("unresolved");
    expect(fetcher).not.toHaveBeenCalled();
  },
);
