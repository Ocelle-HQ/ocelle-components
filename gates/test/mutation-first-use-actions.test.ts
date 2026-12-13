import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { crc32, deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { collectFirstUseActions } from "../lib/mutation/first-use-actions.ts";
import type { FirstUseProducerPins } from "../lib/mutation/first-use-provenance.ts";

const pins: FirstUseProducerPins = {
  repository: "fixture/components", repositoryId: 31, workflowId: 42, workflow: ".github/workflows/compare.yml",
  workflowBlob: "c".repeat(40), run: 55, attempt: 2, pr: 63, prHead: "1".repeat(40), prBase: "2".repeat(40),
  merge: "3".repeat(40), mergeTree: "4".repeat(40), sourceHead: "5".repeat(40), sourceBase: "6".repeat(40), sourceTree: "7".repeat(40),
  runtime: "pinned runner", arm: "chrome-first", jobName: "chrome-first", uploadStep: 6,
  uploadAction: "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9", artifactName: "mutation-compact-chrome-first-2",
};
const root = "/repos/fixture/components";
const runPath = `${root}/actions/runs/55`;
const attempt = `${runPath}/attempts/2`;
const jobsPath = `${attempt}/jobs?per_page=100&page=`;
const artifactsPath = `${runPath}/artifacts?per_page=100&page=`;
const artifactPath = `${root}/actions/artifacts/444`;
const logPath = `${root}/actions/jobs/999/logs`;
const logBlob = "https://productionresultssa1.blob.core.windows.net/action/jobs/999";
const attemptLogPath = `${attempt}/logs`;
const attemptLogBlob = "https://productionresultssa1.blob.core.windows.net/action/attempts/2";
const zipBlob = "https://productionresultssa1.blob.core.windows.net/action/artifacts/444";
const token = "inert-fixture-token";

const checkout = { workflowBlob: pins.workflowBlob, pr: pins.pr, ref: "refs/pull/63/merge",
  merge: pins.merge, mergeTree: pins.mergeTree, parents: [pins.prBase, pins.prHead], sourceHead: pins.sourceHead,
  sourceTree: pins.sourceTree, sourceBase: pins.sourceBase, sourceBaseIsAncestor: true };
const stamp = (seconds: number): string => new Date(Date.UTC(2026, 11, 4) + seconds * 1000).toISOString();
const logLine = (seconds: number, message: string): string => `${stamp(seconds)} ${message}`;

function fixtureArchive(content: Buffer): Buffer {
  const name = Buffer.from("receipt.json");
  const local = Buffer.alloc(30);
  const central = Buffer.alloc(46);
  const end = Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50);
  local.writeUInt16LE(20, 4);
  local.writeUInt32LE(crc32(content), 14);
  local.writeUInt32LE(content.length, 18);
  local.writeUInt32LE(content.length, 22);
  local.writeUInt16LE(name.length, 26);
  central.writeUInt32LE(0x02014b50);
  central.writeUInt16LE(0x032d, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt32LE(crc32(content), 16);
  central.writeUInt32LE(content.length, 20);
  central.writeUInt32LE(content.length, 24);
  central.writeUInt16LE(name.length, 28);
  central.writeUInt32LE(0o100644 * 0x10000, 38);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + name.length, 12);
  end.writeUInt32LE(local.length + name.length + content.length, 16);
  return Buffer.concat([local, name, content, central, name, end]);
}

function attemptArchive(name: string, log: string): Buffer {
  const filename = Buffer.from(name);
  const bytes = Buffer.from(log);
  const packed = deflateRawSync(bytes);
  const local = Buffer.alloc(30);
  const descriptor = Buffer.alloc(16);
  const central = Buffer.alloc(46);
  const end = Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(8, 6);
  local.writeUInt16LE(8, 8);
  local.writeUInt16LE(filename.length, 26);
  descriptor.writeUInt32LE(0x08074b50);
  descriptor.writeUInt32LE(crc32(bytes), 4);
  descriptor.writeUInt32LE(packed.length, 8);
  descriptor.writeUInt32LE(bytes.length, 12);
  central.writeUInt32LE(0x02014b50);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(8, 8);
  central.writeUInt16LE(8, 10);
  descriptor.copy(central, 16, 4);
  central.writeUInt16LE(filename.length, 28);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + filename.length, 12);
  end.writeUInt32LE(local.length + filename.length + packed.length + descriptor.length, 16);
  return Buffer.concat([local, filename, packed, descriptor, central, filename, end]);
}

function fixture(
  overrides: Partial<FirstUseProducerPins> = {}, credential = token, archiveReceipt = fixtureArchive,
) {
  const receipt = { arm: pins.arm, pins: { repository: pins.repository, workflow: pins.workflow, runId: "55", attempt: pins.attempt,
    prNumber: pins.pr, prHead: pins.prHead, prBase: pins.prBase, merge: pins.merge, sourceHead: pins.sourceHead,
    sourceBase: pins.sourceBase, sourceTree: pins.sourceTree, runtime: pins.runtime } };
  const archive = archiveReceipt(Buffer.from(JSON.stringify(receipt)));
  const digest = createHash("sha256").update(archive).digest("hex");
  const repository = { id: pins.repositoryId, full_name: pins.repository };
  const run = { id: pins.run, workflow_id: pins.workflowId, path: pins.workflow, run_attempt: pins.attempt,
    head_sha: pins.prHead, event: "pull_request", status: "completed", created_at: stamp(0), run_started_at: stamp(1),
    repository, head_repository: repository };
  const job = { id: 999, run_id: pins.run, run_attempt: pins.attempt, head_sha: pins.prHead, name: pins.jobName,
    status: "completed", conclusion: "success", created_at: stamp(2), started_at: stamp(10), completed_at: stamp(30),
    steps: [{ number: pins.uploadStep, name: `Run ${pins.uploadAction}`, status: "completed", conclusion: "success",
      started_at: stamp(21), completed_at: stamp(23) }] };
  const artifact = { id: 444, name: pins.artifactName, digest: `sha256:${digest}`, size_in_bytes: archive.length,
    expired: false, created_at: stamp(23), workflow_run: { id: pins.run, head_sha: pins.prHead,
      repository_id: pins.repositoryId, head_repository_id: pins.repositoryId } };
  const log = [
    logLine(21, `##[group]Run ${pins.uploadAction}`), logLine(21, "with:"),
    logLine(21, `  name: ${pins.artifactName}`), logLine(21, "##[endgroup]"),
    logLine(22, `SHA256 digest of uploaded artifact is ${digest}`),
    logLine(23, `Artifact ${pins.artifactName} has been successfully uploaded! Final size is ${String(archive.length)} bytes. Artifact ID is 444`),
  ].join("\n");
  const routes = new Map<string, () => Response | Promise<Response>>([
    [root, () => Response.json(repository)], [runPath, () => Response.json(run)], [attempt, () => Response.json(run)],
    [jobsPath + "1", () => Response.json({ total_count: 1, jobs: [job] })],
    [artifactsPath + "1", () => Response.json({ total_count: 1, artifacts: [artifact] })],
    [artifactPath, () => Response.json(artifact)],
    [logPath, () => Response.redirect(logBlob)],
    [artifactPath + "/zip", () => Response.redirect(zipBlob)],
    [logBlob, () => new Response(log)], [zipBlob, () => new Response(new Uint8Array(archive).buffer)],
  ]);
  const requests: {
    url: string; path: string; method: string | undefined; auth: string | null;
    accept: string | null; version: string | null; redirect: RequestRedirect | undefined;
  }[] = [];
  const fetcher: typeof globalThis.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const path = url.hostname === "api.github.com" ? url.pathname + url.search : url.href;
    const headers = new Headers(init?.headers);
    requests.push({
      url: url.href, path, method: init?.method, auth: headers.get("authorization"),
      accept: headers.get("accept"), version: headers.get("x-github-api-version"), redirect: init?.redirect,
    });
    return Promise.resolve(routes.get(path)?.() ?? new Response("", { status: 404 }));
  };
  return { collect: () => collectFirstUseActions({ ...pins, ...overrides }, checkout, { token: credential, fetch: fetcher }), routes, requests, repository, run, job, artifact, receipt, log };
}

function provideAttemptFallback(test: ReturnType<typeof fixture>, source = pins.sourceHead) {
  const logMember = "7_chrome-first.txt";
  const member = [
    logLine(10, "Complete job name: chrome-first"),
    logLine(11, "[command]/usr/bin/git log -1 --format=%H"), logLine(11, pins.merge),
    logLine(12, "[command]/usr/bin/git log -1 --format=%H"), logLine(12, source),
    test.log, logLine(30, "Cleaning up orphan processes"),
  ].join("\n");
  const archive = attemptArchive(logMember, member);
  test.routes.set(logBlob, () => new Response("", { status: 403 }));
  test.routes.set(attemptLogPath, () => Response.redirect(attemptLogBlob));
  test.routes.set(attemptLogBlob, () => new Response(new Uint8Array(archive).buffer));
  return { logMember, member, archive };
}

describe("authenticated first-use Actions acquisition", () => {
  it("verifies the exact attempt and returns one checked producer through read-only requests", async () => {
    const test = fixture();
    expect(await test.collect()).toEqual({ ok: true, run: 55, attempt: 2, job: 999, artifact: 444,
      artifactDigest: test.artifact.digest, receipt: test.receipt });
    expect(test.requests.map(({ path }) => path)).toEqual([
      root, runPath, attempt, jobsPath + "1", artifactsPath + "1", artifactPath, logPath, logBlob, artifactPath + "/zip", zipBlob, runPath,
    ]);
    expect(test.requests.map(({ url, auth, accept, version, method, redirect }) => ({ method, redirect, auth, accept, version, provider: new URL(url).hostname === "api.github.com" })))
      .toEqual(test.requests.map(({ url }) => new URL(url).hostname === "api.github.com"
        ? { method: "GET", redirect: "manual", auth: `Bearer ${token}`, accept: "application/vnd.github+json", version: "2022-11-28", provider: true }
        : { method: "GET", redirect: "error", auth: null, accept: null, version: null, provider: false }));
  });

  it("joins the original exact-attempt job log and artifact in one acquisition when direct delivery is unavailable", async () => {
    const test = fixture();
    const { logMember, member, archive } = provideAttemptFallback(test);

    expect(await test.collect()).toEqual({
      ok: true, run: 55, attempt: 2, job: 999, artifact: 444, artifactDigest: test.artifact.digest,
      receipt: test.receipt, logMember, logArchiveDigest: createHash("sha256").update(archive).digest("hex"),
      logMemberDigest: createHash("sha256").update(member).digest("hex"),
    });
    expect(test.requests.slice(6).map(({ path, auth }) => [path, auth])).toEqual([
      [logPath, `Bearer ${token}`], [logBlob, null],
      [attemptLogPath, `Bearer ${token}`], [attemptLogBlob, null],
      [artifactPath + "/zip", `Bearer ${token}`], [zipBlob, null], [runPath, `Bearer ${token}`],
    ]);
  });

  it.each([404, 410])("recovers the job log after HTTP %i", async (status) => {
    const test = fixture();
    const { logMember, member, archive } = provideAttemptFallback(test);
    test.routes.set(logBlob, () => new Response("", { status }));

    expect(await test.collect()).toEqual({
      ok: true, run: 55, attempt: 2, job: 999, artifact: 444, artifactDigest: test.artifact.digest,
      receipt: test.receipt, logMember, logArchiveDigest: createHash("sha256").update(archive).digest("hex"),
      logMemberDigest: createHash("sha256").update(member).digest("hex"),
    });
    expect(test.requests.map(({ path, auth }) => [path, auth])).toEqual([
      [root, `Bearer ${token}`], [runPath, `Bearer ${token}`], [attempt, `Bearer ${token}`],
      [jobsPath + "1", `Bearer ${token}`], [artifactsPath + "1", `Bearer ${token}`], [artifactPath, `Bearer ${token}`],
      [logPath, `Bearer ${token}`], [logBlob, null],
      [attemptLogPath, `Bearer ${token}`], [attemptLogBlob, null],
      [artifactPath + "/zip", `Bearer ${token}`], [zipBlob, null], [runPath, `Bearer ${token}`],
    ]);
  });

  it("refuses an attempt archive whose complete job checked out a different source", async () => {
    const test = fixture();
    provideAttemptFallback(test, "8".repeat(40));
    expect(await test.collect()).toEqual({ ok: false, reason: "attempt-archive" });
  });

  it("rechecks the current attempt after taking the original archive fallback", async () => {
    const test = fixture();
    provideAttemptFallback(test);
    let reads = 0;
    test.routes.set(runPath, () => {
      reads += 1;
      return Response.json({ ...test.run, run_attempt: reads === 1 ? 2 : 3 });
    });
    expect(await test.collect()).toEqual({ ok: false, reason: "run" });
    expect(test.requests.at(-1)?.path).toBe(runPath);
  });

  it("pages both inventories at the exact pinned endpoints and matches by name", async () => {
    const test = fixture();
    const anotherJob = { ...test.job, id: 888, name: "unrelated job" };
    const priorArtifact = { ...test.artifact, id: 333, name: "mutation-compact-chrome-first-1" };
    test.routes.set(jobsPath + "1", () => Response.json({ total_count: 2, jobs: [anotherJob] }));
    test.routes.set(jobsPath + "2", () => Response.json({ total_count: 2, jobs: [test.job] }));
    test.routes.set(artifactsPath + "1", () => Response.json({ total_count: 2, artifacts: [priorArtifact] }));
    test.routes.set(artifactsPath + "2", () => Response.json({ total_count: 2, artifacts: [test.artifact] }));
    expect(await test.collect()).toMatchObject({ ok: true, job: 999, artifact: 444 });
    const pages = test.requests.map(({ path }) => path).filter((path) => path.includes("per_page"));
    expect(pages).toEqual([jobsPath + "1", jobsPath + "2", artifactsPath + "1", artifactsPath + "2"]);
  });

  it("refuses a provider repository that disagrees with the caller pin", async () => {
    const test = fixture();
    test.routes.set(root, () => Response.json({ ...test.repository, id: 32 }));
    expect(await test.collect()).toEqual({ ok: false, reason: "repository" });
    expect(test.requests.map(({ path }) => path)).toEqual([root]);
  });

  it.each([{ run_attempt: 1 }, { id: 56 }, { workflow_id: 43 }, { head_sha: pins.sourceHead }])(
    "stops before jobs when the fetched attempt changes %j",
    async (change) => {
      const test = fixture();
      test.routes.set(attempt, () => Response.json({ ...test.run, ...change }));
      expect(await test.collect()).toEqual({ ok: false, reason: "run" });
      expect(test.requests.map(({ path }) => path)).toEqual([root, runPath, attempt]);
    },
  );

  it("rejects a completed historical attempt if the provider already advanced the run", async () => {
    const test = fixture();
    test.routes.set(runPath, () => Response.json({ ...test.run, run_attempt: 3 }));
    expect(await test.collect()).toEqual({ ok: false, reason: "run" });
    expect(test.requests.map(({ path }) => path)).toEqual([root, runPath]);
  });

  it("rechecks the current attempt after downloading the bytes before returning a verified producer", async () => {
    const test = fixture();
    let reads = 0;
    test.routes.set(runPath, () => {
      reads += 1;
      return Response.json({ ...test.run, run_attempt: reads === 1 ? 2 : 3 });
    });
    expect(await test.collect()).toEqual({ ok: false, reason: "run" });
    expect(test.requests.slice(-2).map(({ path }) => path)).toEqual([zipBlob, runPath]);
  });

  it("refuses an inconsistent or truncated job inventory", async () => {
    const test = fixture();
    test.routes.set(jobsPath + "1", () => Response.json({ total_count: 2, jobs: [test.job] }));
    test.routes.set(jobsPath + "2", () => Response.json({ total_count: 1, jobs: [] }));
    expect(await test.collect()).toEqual({ ok: false, reason: "jobs" });
    expect(test.requests.at(-1)?.path).toBe(jobsPath + "2");
  });

  it("refuses an attempt page with repeated job identities", async () => {
    const test = fixture();
    test.routes.set(jobsPath + "1", () => Response.json({ total_count: 2, jobs: [test.job, { ...test.job, name: "other job" }] }));
    expect(await test.collect()).toEqual({ ok: false, reason: "jobs" });
  });

  it.each([null, [], 1])("rejects a job inventory row that is not an object (%j)", async (entry) => {
    const test = fixture();
    test.routes.set(jobsPath + "1", () => Response.json({ total_count: 2, jobs: [test.job, entry] }));
    expect(await test.collect()).toEqual({ ok: false, reason: "jobs" });
    expect(test.requests.map(({ path }) => path)).toEqual([root, runPath, attempt, jobsPath + "1"]);
  });

  it.each([
    { name: "another producer" }, { run_attempt: 1 }, { run_id: 54 }, { conclusion: "cancelled" },
  ])("rejects a missing, stale or unsuccessful expected producer (%j) before fetching an upload", async (change) => {
    const test = fixture();
    test.routes.set(jobsPath + "1", () => Response.json({ total_count: 1, jobs: [{ ...test.job, ...change }] }));
    expect(await test.collect()).toEqual({ ok: false, reason: "job" });
    expect(test.requests.at(-1)?.path).toBe(jobsPath + "1");
  });

  it("refuses a job name shared by two distinct hosted job IDs", async () => {
    const test = fixture();
    test.routes.set(jobsPath + "1", () => Response.json({ total_count: 2, jobs: [test.job, { ...test.job, id: 998 }] }));
    expect(await test.collect()).toEqual({ ok: false, reason: "job" });
  });

  it("refuses a truncated artifact listing even when its first row looks admissible", async () => {
    const test = fixture();
    test.routes.set(artifactsPath + "1", () => Response.json({ total_count: 2, artifacts: [test.artifact] }));
    expect(await test.collect()).toEqual({ ok: false, reason: "artifacts" });
    expect(test.requests.at(-1)?.path).toBe(artifactsPath + "2");
  });

  it("refuses duplicate current-attempt artifact names", async () => {
    const test = fixture();
    test.routes.set(artifactsPath + "1", () => Response.json({ total_count: 2, artifacts: [test.artifact, { ...test.artifact, id: 445 }] }));
    expect(await test.collect()).toEqual({ ok: false, reason: "artifact" });
    expect(test.requests.at(-1)?.path).toBe(artifactsPath + "1");
  });

  it.each([
    { expired: true },
    { size_in_bytes: 0 },
    { size_in_bytes: 2 * 1024 * 1024 + 1 },
    { digest: ` sha256:${"a".repeat(64)}` },
    { digest: `sha256:${"a".repeat(64)} ` },
  ])("rejects invalid current-attempt artifact metadata before reading its detail (%j)", async (change) => {
    const test = fixture();
    test.routes.set(artifactsPath + "1", () => Response.json({ total_count: 1, artifacts: [{ ...test.artifact, ...change }] }));
    expect(await test.collect()).toEqual({ ok: false, reason: "artifact" });
    expect(test.requests.map(({ path }) => path)).toEqual([root, runPath, attempt, jobsPath + "1", artifactsPath + "1"]);
  });

  it.each([
    { expired: true }, { digest: `sha256:${"f".repeat(64)}` }, { size_in_bytes: 0 }, { name: "other artifact" },
    { workflow_run: { id: 40, head_sha: pins.prHead, repository_id: pins.repositoryId, head_repository_id: pins.repositoryId } },
  ])("refuses independently fetched immutable artifact metadata that disagrees with inventory (%j)", async (change) => {
    const test = fixture();
    test.routes.set(artifactPath, () => Response.json({ ...test.artifact, ...change }));
    expect(await test.collect()).toEqual({ ok: false, reason: "artifact" });
    expect(test.requests.at(-1)?.path).toBe(artifactPath);
  });

  it("refuses a foreign or insecure blob redirect before sending credentials or following it", async () => {
    const test = fixture();
    test.routes.set(logPath, () => Response.redirect("https://example.invalid/job"));
    expect(await test.collect()).toEqual({ ok: false, reason: "log" });
    expect(test.requests.at(-1)?.path).toBe(logPath);
  });

  it.each([
    "http://objects.githubusercontent.com/job",
    "https://reader@objects.githubusercontent.com/job", "https://:secret@objects.githubusercontent.com/job",
    "https://objects.githubusercontent.com:8443/job", "https://objects.githubusercontent.com/job#fragment",
    "https://prefix.objects.githubusercontent.com/job", "https://objects.githubusercontent.com.suffix.invalid/job",
  ])("rejects an inadmissible storage location %s at the redirect", async (destination) => {
    const test = fixture();
    test.routes.set(logPath, () => new Response(null, { status: 302, headers: { location: destination } }));
    expect(await test.collect()).toEqual({ ok: false, reason: "log" });
    expect(test.requests.at(-1)?.path).toBe(logPath);
  });

  it("accepts a multi-character Actions storage host without API credentials", async () => {
    const test = fixture();
    const destination = "https://jobs-artifacts.actions.githubusercontent.com/job";
    test.routes.set(logPath, () => Response.redirect(destination));
    test.routes.set(destination, () => new Response(test.log));
    expect(await test.collect()).toMatchObject({ ok: true, job: 999, artifact: 444 });
    expect(test.requests.find(({ path }) => path === destination)).toMatchObject({
      auth: null, accept: null, version: null, redirect: "error",
    });
  });

  it("refuses a second blob redirect instead of following it", async () => {
    const test = fixture();
    test.routes.set(logBlob, () => Response.redirect(zipBlob));
    expect(await test.collect()).toEqual({ ok: false, reason: "log" });
    expect(test.requests.at(-1)?.path).toBe(logBlob);
  });

  it("refuses transfer of a job log claiming an oversized body", async () => {
    const test = fixture();
    test.routes.set(logBlob, () => new Response("short stub", { headers: { "content-length": String(5 * 1024 * 1024) } }));
    expect(await test.collect()).toEqual({ ok: false, reason: "log" });
    expect(test.requests.at(-1)?.path).toBe(logBlob);
  });

  it.each([
    { label: "partial content", status: 206, header: "content-range", value: "bytes 0-5/12" },
    { label: "oversized length", status: 200, header: "content-length", value: String(4 * 1024 * 1024 + 1) },
  ])("cancels the unread job log body for $label", async ({ status, header, value }) => {
    const test = fixture();
    let cancellations = 0;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("prefix"));
        controller.close();
      },
      cancel() { cancellations += 1; },
    });
    test.routes.set(logBlob, () => new Response(body, { status, headers: { [header]: value } }));

    expect(await test.collect()).toEqual({ ok: false, reason: "log" });
    expect(cancellations).toBe(1);
    expect(test.requests.map(({ path }) => path)).toEqual([
      root, runPath, attempt, jobsPath + "1", artifactsPath + "1", artifactPath, logPath, logBlob,
    ]);
  });

  it("classifies an unavailable ZIP independently after the exact job log", async () => {
    const test = fixture();
    test.routes.set(zipBlob, () => new Response("", { status: 403 }));
    expect(await test.collect()).toEqual({ ok: false, reason: "archive" });
    expect(test.requests.slice(-3).map(({ path }) => path)).toEqual([logBlob, artifactPath + "/zip", zipBlob]);
  });

  it.each([
    [{ repository: "fixture/components/extra" }, token, "repository"],
    [{ repository: "fixture/bad$tail" }, token, "repository"],
    [{ repository: "fixture/$bad" }, token, "repository"],
    [{ repository: "fixture/." }, token, "repository"],
    [{ repository: "../components" }, token, "repository"],
    [{ repositoryId: 0 }, token, "repository"],
    [{ repositoryId: 1.5 }, token, "repository"],
    [{}, " unsafe", "repository"],
    [{}, "unsafe ", "repository"],
    [{ run: 0 }, token, "run"],
    [{ attempt: 0 }, token, "run"],
    [{ workflowId: 0 }, token, "run"],
  ] as const)("refuses malformed request pins %j before any provider request", async (overrides, credential, reason) => {
    const test = fixture(overrides, credential);
    expect(await test.collect()).toEqual({ ok: false, reason });
    expect(test.requests).toEqual([]);
  });

  it.each(["created_at", "run_started_at"] as const)("rejects an attempt with a changed %s clock", async (clock) => {
    const test = fixture();
    test.routes.set(attempt, () => Response.json({ ...test.run, [clock]: "2026-12-04T05:29:00Z" }));
    expect(await test.collect()).toEqual({ ok: false, reason: "run" });
    expect(test.requests.map(({ path }) => path)).toEqual([root, runPath, attempt]);
  });

  it.each([{ run_attempt: 1 }, { uploader_job_id: 998 }])(
    "refuses a mismatched explicit artifact binding %j before downloading",
    async (change) => {
      const test = fixture();
      test.routes.set(artifactPath, () => Response.json({ ...test.artifact, ...change }));
      expect(await test.collect()).toEqual({ ok: false, reason: "artifact" });
      expect(test.requests.at(-1)?.path).toBe(artifactPath);
    },
  );

  it("accepts matching explicit artifact annotations", async () => {
    const test = fixture();
    const artifact = { ...test.artifact, run_attempt: pins.attempt, uploader_job_id: test.job.id };
    test.routes.set(artifactsPath + "1", () => Response.json({ total_count: 1, artifacts: [artifact] }));
    test.routes.set(artifactPath, () => Response.json(artifact));

    expect(await test.collect()).toEqual({
      ok: true, run: 55, attempt: 2, job: 999, artifact: 444,
      artifactDigest: test.artifact.digest, receipt: test.receipt,
    });
    expect(test.requests.map(({ path }) => path)).toEqual([
      root, runPath, attempt, jobsPath + "1", artifactsPath + "1", artifactPath, logPath, logBlob,
      artifactPath + "/zip", zipBlob, runPath,
    ]);
  });

  it("retains a failed producer verdict without refreshing the run", async () => {
    const test = fixture();
    test.routes.set(logBlob, () => new Response(test.log.replace("Artifact ID is 444", "Artifact ID is 443")));
    expect(await test.collect()).toEqual({ ok: false, reason: "artifact" });
    expect(test.requests.at(-1)?.path).toBe(zipBlob);
    expect(test.requests.filter(({ path }) => path === runPath)).toHaveLength(1);
  });

  it("cancels and unlocks an unadvertised stream above the byte limit", async () => {
    const test = fixture();
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      start(controller) { controller.enqueue(new Uint8Array(4 * 1024 * 1024 + 1)); },
      cancel() { cancelled = true; },
    });
    test.routes.set(logBlob, () => new Response(body));
    expect(await test.collect()).toEqual({ ok: false, reason: "log" });
    expect(test.requests.at(-1)?.path).toBe(logBlob);
    expect(cancelled).toBe(true);
    expect(body.locked).toBe(false);
  });

  it("retains an exact-limit advertised and streamed job log and releases its reader", async () => {
    const test = fixture();
    const limit = 4 * 1024 * 1024;
    const prefix = test.log + "\n";
    const content = Buffer.from(prefix.padEnd(limit));
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(content.subarray(0, 2048));
        controller.enqueue(content.subarray(2048));
        controller.close();
      },
    });
    test.routes.set(logBlob, () => new Response(body, { headers: { "content-length": String(limit) } }));
    expect(await test.collect()).toMatchObject({ ok: true, job: 999, artifact: 444 });
    expect(body.locked).toBe(false);
  });
});

describe("direct Actions job-log encoding", () => {
  const priorStep = logLine(20, "Finished prior step: ");

  it("accepts an encoded replacement character in unrelated job-log text", async () => {
    const test = fixture();
    test.routes.set(logBlob, () => new Response(`${priorStep}\uFFFD\n${test.log}`));
    expect(await test.collect()).toMatchObject({ ok: true, job: 999, artifact: 444 });
    expect(test.requests.slice(-4).map(({ path }) => path)).toEqual([
      logBlob, artifactPath + "/zip", zipBlob, runPath,
    ]);
  });

  it("refuses malformed direct job-log bytes before requesting the artifact archive", async () => {
    const test = fixture();
    const invalid = Buffer.concat([Buffer.from(priorStep), Buffer.from([0xff]), Buffer.from(`\n${test.log}`)]);
    test.routes.set(logBlob, () => new Response(new Uint8Array(invalid).buffer));
    expect(await test.collect()).toEqual({ ok: false, reason: "log" });
    expect(test.requests.map(({ path }) => path)).toEqual([
      root, runPath, attempt, jobsPath + "1", artifactsPath + "1", artifactPath, logPath, logBlob,
    ]);
  });
});

describe("Actions job inventory pagination bounds", () => {
  it("accepts an empty job inventory and reports the missing producer", async () => {
    const test = fixture();
    test.routes.set(jobsPath + "1", () => Response.json({ total_count: 0, jobs: [] }));

    expect(await test.collect()).toEqual({ ok: false, reason: "job" });
    expect(test.requests.map(({ path }) => path)).toEqual([root, runPath, attempt, jobsPath + "1"]);
  });

  it("finds the producer on the last page of a full job inventory", async () => {
    const test = fixture();
    const pages = Array.from({ length: 20 }, (_, page) => {
      const jobs = Array.from({ length: 100 }, (_, index) => {
        const id = 1000 + page * 100 + index;
        return { ...test.job, id, name: `job-${String(id)}` };
      });
      if (page === 19) jobs[99] = test.job;
      const path = jobsPath + String(page + 1);
      test.routes.set(path, () => Response.json({ total_count: 2000, jobs }));
      return path;
    });

    expect(await test.collect()).toMatchObject({ ok: true, job: 999, artifact: 444 });
    expect(test.requests.map(({ path }) => path)).toEqual([
      root, runPath, attempt, ...pages, artifactsPath + "1", artifactPath, logPath, logBlob,
      artifactPath + "/zip", zipBlob, runPath,
    ]);
  });

  it("stops at an empty job page before completing the declared inventory", async () => {
    const test = fixture();
    test.routes.set(jobsPath + "1", () => Response.json({ total_count: 2, jobs: [test.job] }));
    test.routes.set(jobsPath + "2", () => Response.json({ total_count: 2, jobs: [] }));
    test.routes.set(jobsPath + "3", () => Response.json({
      total_count: 2, jobs: [{ ...test.job, id: 888, name: "unrelated job" }],
    }));

    expect(await test.collect()).toEqual({ ok: false, reason: "jobs" });
    expect(test.requests.map(({ path }) => path)).toEqual([root, runPath, attempt, jobsPath + "1", jobsPath + "2"]);
  });

  it("refuses a single job page larger than the requested page size", async () => {
    const test = fixture();
    const laterJobs = Array.from({ length: 100 }, (_, index) => {
      const id = 1000 + index;
      return { ...test.job, id, name: `unrelated job ${String(id)}` };
    });
    const jobs = [test.job, ...laterJobs];
    test.routes.set(jobsPath + "1", () => Response.json({ total_count: 101, jobs }));

    expect(await test.collect()).toEqual({ ok: false, reason: "jobs" });
    expect(test.requests.map(({ path }) => path)).toEqual([root, runPath, attempt, jobsPath + "1"]);
  });

  it("rejects a smaller second-page total even when the accumulated inventory matches it", async () => {
    const test = fixture();
    const other = { ...test.job, id: 888, name: "unrelated job" };
    test.routes.set(jobsPath + "1", () => Response.json({ total_count: 3, jobs: [other] }));
    test.routes.set(jobsPath + "2", () => Response.json({ total_count: 2, jobs: [test.job] }));

    expect(await test.collect()).toEqual({ ok: false, reason: "jobs" });
    expect(test.requests.map(({ path }) => path)).toEqual([root, runPath, attempt, jobsPath + "1", jobsPath + "2"]);
  });

  it("stops when two individually bounded pages together exceed their shared total", async () => {
    const test = fixture();
    const other = { ...test.job, id: 888, name: "unrelated job" };
    test.routes.set(jobsPath + "1", () => Response.json({ total_count: 2, jobs: [other] }));
    test.routes.set(jobsPath + "2", () => Response.json({ total_count: 2, jobs: [test.job, { ...other, id: 889 }] }));

    expect(await test.collect()).toEqual({ ok: false, reason: "jobs" });
    expect(test.requests.map(({ path }) => path)).toEqual([root, runPath, attempt, jobsPath + "1", jobsPath + "2"]);
  });

  it("stops when a job page exceeds the declared total", async () => {
    const test = fixture();
    test.routes.set(jobsPath + "1", () => Response.json({
      total_count: 1, jobs: [test.job, { ...test.job, id: 888, name: "unrelated job" }],
    }));

    expect(await test.collect()).toEqual({ ok: false, reason: "jobs" });
    expect(test.requests.map(({ path }) => path)).toEqual([root, runPath, attempt, jobsPath + "1"]);
  });

  it.each([1.5, -1, 2001])("rejects an invalid job inventory total (%j)", async (totalCount) => {
    const test = fixture();
    test.routes.set(jobsPath + "1", () => Response.json({ total_count: totalCount, jobs: [test.job] }));
    expect(await test.collect()).toEqual({ ok: false, reason: "jobs" });
    expect(test.requests.map(({ path }) => path)).toEqual([root, runPath, attempt, jobsPath + "1"]);
  });
});

describe("Actions direct job log outcomes", () => {
  const requestsThroughLog = [root, runPath, attempt, jobsPath + "1", artifactsPath + "1", artifactPath, logPath];

  it("uses a successful direct job log response", async () => {
    const test = fixture();
    test.routes.set(logPath, () => new Response(test.log));

    expect(await test.collect()).toEqual({
      ok: true, run: 55, attempt: 2, job: 999, artifact: 444,
      artifactDigest: test.artifact.digest, receipt: test.receipt,
    });
    expect(test.requests.map(({ path }) => path)).toEqual([
      ...requestsThroughLog, artifactPath + "/zip", zipBlob, runPath,
    ]);
  });

  it("follows an allowed job log redirect at HTTP 300", async () => {
    const test = fixture();
    test.routes.set(logPath, () => new Response(null, { status: 300, headers: { location: logBlob } }));

    expect(await test.collect()).toEqual({
      ok: true, run: 55, attempt: 2, job: 999, artifact: 444,
      artifactDigest: test.artifact.digest, receipt: test.receipt,
    });
    expect(test.requests.map(({ path }) => path)).toEqual([
      ...requestsThroughLog, logBlob, artifactPath + "/zip", zipBlob, runPath,
    ]);
  });

  it("does not follow a job log Location at HTTP 400", async () => {
    const test = fixture();
    test.routes.set(logPath, () => new Response(null, { status: 400, headers: { location: logBlob } }));

    expect(await test.collect()).toEqual({ ok: false, reason: "log" });
    expect(test.requests.map(({ path }) => path)).toEqual(requestsThroughLog);
  });

  it("does not follow a redirect for repository metadata", async () => {
    const test = fixture();
    test.routes.set(root, () => Response.redirect(logBlob));
    test.routes.set(logBlob, () => Response.json(test.repository));

    expect(await test.collect()).toEqual({ ok: false, reason: "repository" });
    expect(test.requests.map(({ path }) => path)).toEqual([root]);
  });

  it.each([400, 503])("reports direct job log HTTP %i", async (status) => {
    const test = fixture();
    test.routes.set(logPath, () => new Response(null, { status }));

    expect(await test.collect()).toEqual({ ok: false, reason: "log" });
    expect(test.requests.map(({ path }) => path)).toEqual(requestsThroughLog);
  });

  it.each(["8 bytes", "bytes 8"])("rejects a job log with nondecimal Content-Length %j", async (advertised) => {
    const test = fixture();
    const response = new Response(test.log, { headers: { "content-length": advertised } });
    const retained = response.headers.get("content-length");
    expect(retained).toBe(advertised);
    expect(Number(retained)).toBeNaN();
    test.routes.set(logBlob, () => response);

    expect(await test.collect()).toEqual({ ok: false, reason: "log" });
    expect(test.requests.map(({ path }) => path)).toEqual([...requestsThroughLog, logBlob]);
  });

  it("reports a rejected direct job log request", async () => {
    const test = fixture();
    test.routes.set(logPath, () => Promise.reject(new TypeError("fetch failed")));

    expect(await test.collect()).toEqual({ ok: false, reason: "log" });
    expect(test.requests.map(({ path }) => path)).toEqual(requestsThroughLog);
  });
});

describe("Actions jobs metadata", () => {
  it("reports truncated jobs JSON before requesting artifacts", async () => {
    const jobsPage = jobsPath + "1";
    const requestsThroughJobs = [root, runPath, attempt, jobsPage];
    const valid = fixture();
    expect(await valid.collect()).toEqual({
      ok: true, run: 55, attempt: 2, job: 999, artifact: 444,
      artifactDigest: valid.artifact.digest, receipt: valid.receipt,
    });
    expect(valid.requests.map(({ path }) => path)).toEqual([
      ...requestsThroughJobs, artifactsPath + "1", artifactPath, logPath, logBlob, artifactPath + "/zip", zipBlob, runPath,
    ]);

    const truncated = fixture();
    const jobsBody = JSON.stringify({ total_count: 1, jobs: [truncated.job] });
    truncated.routes.set(jobsPage, () => new Response(jobsBody.slice(0, -1), {
      headers: { "content-type": "application/json" },
    }));

    expect(await truncated.collect()).toEqual({ ok: false, reason: "jobs" });
    expect(truncated.requests.map(({ path }) => path)).toEqual(requestsThroughJobs);
  });
});

it("collects a valid receipt ZIP at the inclusive archive size limit", async () => {
  const limit = 2 * 1024 * 1024;
  const test = fixture({}, token, (receipt) => {
    const padding = limit - fixtureArchive(receipt).length;
    return fixtureArchive(Buffer.concat([receipt, Buffer.alloc(padding, " ")]));
  });
  const result = await test.routes.get(zipBlob)?.();
  if (result === undefined) throw new Error("expected the in-memory receipt ZIP");
  const archive = await result.arrayBuffer();
  expect(archive.byteLength).toBe(limit);
  expect(test.artifact.size_in_bytes).toBe(limit);
  test.routes.set(zipBlob, () => new Response(archive, { headers: { "content-length": String(limit) } }));

  expect(await test.collect()).toEqual({
    ok: true, run: 55, attempt: 2, job: 999, artifact: 444,
    artifactDigest: test.artifact.digest, receipt: test.receipt,
  });
  expect(test.requests.slice(-4).map(({ path }) => path)).toEqual([
    logBlob, artifactPath + "/zip", zipBlob, runPath,
  ]);
});
