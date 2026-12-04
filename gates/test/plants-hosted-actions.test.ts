import { createHash } from "node:crypto";
import { expect, it, vi } from "vitest";
import { hostedPlantsActionsSource, hostedPlantsPreparationActionsSource } from "../lib/plants-hosted-actions.ts";

const repository = "Ocelle-HQ/ocelle-components";
const repositoryId = 210;
const runId = 43;
const attempt = 2;
const apiPrHead = "a".repeat(40);
const workflow = ".github/workflows/plants-scaling-shadow.yml";
const workflowId = 200;
const uploadAction = "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9";
const expected = { repositoryId, runId, attempt, apiPrHead, workflow, jobName: "discover-axe", uploadStep: `Run ${uploadAction}`, artifactName: "axe-discovery-2" };
const root = `/repos/${repository}`;
const runPath = `${root}/actions/runs/${String(runId)}`;
const attemptPath = `${runPath}/attempts/${String(attempt)}`;
const artifactPath = `${root}/actions/artifacts/701`;
const logPath = `${root}/actions/jobs/431/logs`;
const instant = "2026-12-04T07:02:30Z";
const logTime = "2026-12-04T07:02:30.564Z";
const logStore = "https://results.blob.core.windows.net/log?signed=log";
const directStore = "https://results.blob.core.windows.net/artifact?signed=artifact";
const content = Buffer.from("original bytes");
const hash = createHash("sha256").update(content).digest("hex");

const exporterTime = "2026-12-04T07:02:29Z";
const checkout = { commit: "b".repeat(40), tree: "c".repeat(40), parents: ["d".repeat(40), apiPrHead] };
const manifestApproval = { upload: expected, exporter: { name: "Emit canonical manifest", number: 7, command: "node tooling/manifest-export.ts" },
  preparationId: "prepared-axe", caseId: "axe/pass-basic", caseInputBytesDigest: "e".repeat(64), checkout };
const files = [{ path: "index.json", bytes: 42, digest: `sha256:${"1".repeat(64)}` }];
const manifest = Buffer.from(JSON.stringify({ schema: "hosted-plants-preparation-manifest/v1", preparationId: manifestApproval.preparationId,
  caseId: manifestApproval.caseId, caseInputBytesDigest: manifestApproval.caseInputBytesDigest, checkout, files }));
const manifestMarker = `ocelle-plants-preparation-manifest/v1 ${JSON.stringify({ preparationId: manifestApproval.preparationId,
  caseId: manifestApproval.caseId, caseInputBytesDigest: manifestApproval.caseInputBytesDigest,
  bytes: manifest.length, sha256: createHash("sha256").update(manifest).digest("hex") })}`;
const privateLogSentinel = "unrelated private original job log text";

function fixture(variant?: "wrong log" | "foreign redirect" | "missing blob" | "wrong blob" | "stale refresh" | "stale postflight" | "changed page" | "artifact detail") {
  const owner = { id: repositoryId, full_name: repository };
  const run = { id: runId, run_attempt: attempt, path: workflow, workflow_id: workflowId, event: "pull_request", head_sha: apiPrHead, repository: owner,
    created_at: instant, run_started_at: instant };
  const job = { id: 431, name: expected.jobName, run_id: runId, run_attempt: attempt, head_sha: apiPrHead, status: "completed", conclusion: "success",
    started_at: exporterTime, completed_at: instant, steps: [
      { name: manifestApproval.exporter.name, number: 7, started_at: exporterTime, completed_at: exporterTime, status: "completed", conclusion: "success" },
      { name: expected.uploadStep, number: 8, started_at: instant, completed_at: instant, status: "completed", conclusion: "success" },
    ] };
  const artifact = { id: 701, name: expected.artifactName, digest: `sha256:${hash}`, size_in_bytes: content.length, expired: false, created_at: instant,
    workflow_run: { id: runId, head_sha: apiPrHead, repository_id: repositoryId } };
  const uploadLog = [
    `##[group]Run ${variant === "wrong log" ? "bash" : uploadAction}`, `  name: ${expected.artifactName}`, "##[endgroup]",
    `SHA256 digest of uploaded artifact is ${hash}`, `Artifact ${expected.artifactName} has been successfully uploaded! Final size is ${String(content.length)} bytes. Artifact ID is 701`,
  ].map((line) => `${logTime} ${line}`).join("\n");
  const log = [
    `##[group]Run ${manifestApproval.exporter.command}`, "##[endgroup]", privateLogSentinel, manifestMarker,
  ].map((line) => `${exporterTime} ${line}`).concat(uploadLog).join("\n");
  let currentRunCalls = 0;
  const fetcher = vi.fn<typeof fetch>(async (url) => {
    const path = new URL(String(url));
    if (path.href === logStore) return new Response(log);
    if (path.href === directStore) return new Response(variant === "wrong blob" ? new Uint8Array(content.length) : new Uint8Array(content));
    switch (path.pathname) {
      case root: return Response.json(owner);
      case runPath: {
        currentRunCalls += 1;
        const stale = (currentRunCalls > 1 && variant === "stale refresh") || (currentRunCalls > 2 && variant === "stale postflight");
        return Response.json({ ...run, run_attempt: stale ? attempt + 1 : attempt });
      }
      case attemptPath: return Response.json(run);
      case `${attemptPath}/jobs`: return Response.json(path.searchParams.get("page") === "1"
        ? { total_count: 2, jobs: [{ ...job, id: 432, name: "other" }] }
        : { total_count: variant === "changed page" ? 3 : 2, jobs: [job] }, { headers: { Link: "<https://example.invalid/>; rel=next" } });
      case `${runPath}/artifacts`: return Response.json({ total_count: 1, artifacts: [artifact] });
      case artifactPath: return Response.json({ ...artifact, size_in_bytes: variant === "artifact detail" ? content.length + 1 : content.length });
      case logPath: return Response.redirect(variant === "foreign redirect" ? "https://example.invalid/log" : logStore);
      case `${artifactPath}/zip`: return variant === "missing blob" ? new Response(null, { status: 404 }) : Response.redirect(directStore);
      default: throw new Error("unexpected fetch route");
    }
  });
  const options = { repository, workflowId, uploader: uploadAction, uploadStepNumber: 8, token: "fixture-token", fetch: fetcher };
  return { fetcher, source: hostedPlantsActionsSource(expected, options), preparationSource: hostedPlantsPreparationActionsSource(expected, options) };
}

const upload = { repositoryId, artifactId: 701 };

it("binds original job log evidence and retrieves the direct blob without sending credentials to storage", async () => {
  const { source, fetcher } = fixture();
  expect(await source.metadata(expected)).toMatchObject({ uploadRecords: [{ source: { repositoryId, runId, attempt, jobId: 431, stepNumber: 8 }, artifactId: 701, digest: `sha256:${hash}` }] });
  expect(Buffer.concat(await Array.fromAsync(source.download(upload)))).toEqual(content);
  const requests = fetcher.mock.calls.map(([url, init]) => ({ url: new URL(String(url)), init }));
  expect(requests.filter(({ url }) => url.origin !== "https://api.github.com").map(({ url }) => url.href)).toEqual([logStore, directStore]);
  for (const { url, init } of requests) {
    expect(new Headers(init?.headers).get("authorization")).toBe(url.origin === "https://api.github.com" ? "Bearer fixture-token" : null);
  }
  expect(requests.some(({ url }) => url.pathname === `${attemptPath}/jobs` && url.searchParams.get("page") === "2")).toBe(true);
});

it.each(["wrong log", "foreign redirect", "changed page", "artifact detail"] as const)("refuses %s before allowing any blob retrieval", async (variant) => {
  const { source, fetcher } = fixture(variant);
  expect(await source.metadata(expected)).toBeUndefined();
  await expect(Array.fromAsync(source.download(upload))).rejects.toThrow();
  expect(fetcher.mock.calls.some(([url]) => String(url).includes("/701/zip") || String(url).includes("example.invalid"))).toBe(false);
});

it.each(["missing blob", "wrong blob", "stale refresh"] as const)("never yields bytes for %s", async (variant) => {
  const { source } = fixture(variant);
  expect(await source.metadata(expected)).toBeDefined();
  const yielded: Uint8Array[] = [];
  async function collect() {
    for await (const chunk of source.download(upload)) yielded.push(chunk);
  }
  await expect(collect()).rejects.toThrow();
  expect(yielded).toEqual([]);
});

it("binds preparation bytes inside the source and only returns the authenticated manifest evidence", async () => {
  const { preparationSource: source, fetcher } = fixture();
  const result = await source.bindPreparationManifest(manifestApproval, manifest);
  expect(result).toMatchObject({ files, artifactId: upload.artifactId, exporterStep: 7, originalExporterRecord: expect.stringContaining(manifestMarker) as unknown });
  expect(JSON.stringify(result)).not.toContain(privateLogSentinel);
  expect(source).not.toHaveProperty("metadata");
  expect(Buffer.concat(await Array.fromAsync(source.download(upload)))).toEqual(content);
  const urls = fetcher.mock.calls.map(([url]) => String(url));
  expect(urls.filter((url) => url.endsWith(logPath))).toHaveLength(1);
});

it("declines the handoff if the approved attempt differs without contacting the provider", async () => {
  const { preparationSource: source, fetcher } = fixture();
  expect(await source.bindPreparationManifest({ ...manifestApproval, upload: { ...expected, attempt: attempt - 1 } }, manifest)).toBeUndefined();
  expect(fetcher).not.toHaveBeenCalled();
});

it("declines a stale recheck or different manifest and leaves direct bytes unadmitted", async () => {
  const stale = fixture("stale refresh").preparationSource;
  expect(await stale.bindPreparationManifest(manifestApproval, manifest)).toBeUndefined();
  await expect(Array.fromAsync(stale.download(upload))).rejects.toThrow();
  const changed = fixture().preparationSource;
  expect(await changed.bindPreparationManifest(manifestApproval, Buffer.from(`${manifest.toString("utf8")} `))).toBeUndefined();
  await expect(Array.fromAsync(changed.download(upload))).rejects.toThrow();
});

function zipRequests(fetcher: ReturnType<typeof fixture>["fetcher"]): number {
  return fetcher.mock.calls.filter(([url]) => new URL(String(url)).pathname === `${artifactPath}/zip`).length;
}

it("does not request a ZIP and revokes admission when the attempt is stale before download", async () => {
  const { source, fetcher } = fixture("stale refresh");
  expect(await source.metadata(expected)).toBeDefined();
  await expect(Array.fromAsync(source.download(upload))).rejects.toThrow();
  expect(zipRequests(fetcher)).toBe(0);
  const attempts = fetcher.mock.calls.length;
  await expect(Array.fromAsync(source.download(upload))).rejects.toThrow(/no admitted/);
  expect(fetcher.mock.calls).toHaveLength(attempts);
});

it("revokes the matching admission if the attempt changes after the ZIP request", async () => {
  const { source, fetcher } = fixture("stale postflight");
  expect(await source.metadata(expected)).toBeDefined();
  const yielded: Uint8Array[] = [];
  async function collect() {
    for await (const chunk of source.download(upload)) yielded.push(chunk);
  }
  await expect(collect()).rejects.toThrow();
  expect(yielded).toEqual([]);
  expect(zipRequests(fetcher)).toBe(1);
  const attempts = fetcher.mock.calls.length;
  await expect(Array.fromAsync(source.download(upload))).rejects.toThrow(/no admitted/);
  expect(fetcher.mock.calls).toHaveLength(attempts);
});

it("does not start a superseded ZIP request or revoke the newer admission", async () => {
  const { source, fetcher } = fixture();
  expect(await source.metadata(expected)).toBeDefined();
  const liveFetch = fetcher.getMockImplementation();
  if (liveFetch === undefined) throw new Error("fixture fetch implementation is missing");
  const started = Promise.withResolvers<void>();
  const blocked = Promise.withResolvers<Response>();
  let first = true;
  fetcher.mockImplementation((url, options) => {
    if (new URL(String(url)).pathname === runPath && first) {
      first = false;
      started.resolve();
      return blocked.promise;
    }
    return liveFetch(url, options);
  });
  const oldDownload = Array.fromAsync(source.download(upload));
  await started.promise;
  expect(await source.metadata(expected)).toBeDefined();
  blocked.resolve(new Response(null, { status: 404 }));
  await expect(oldDownload).rejects.toThrow();
  expect(zipRequests(fetcher)).toBe(0);
  expect(Buffer.concat(await Array.fromAsync(source.download(upload)))).toEqual(content);
  expect(zipRequests(fetcher)).toBe(1);
});
