import { describe, expect, it, vi } from "vitest";
import { runFirstUseVerifier } from "../../tooling/speckit/bin/mutation-first-use-acquire.ts";

const sourceHead = "5".repeat(40);
const sourceBase = "6".repeat(40);
const workflow = ".github/workflows/mutation-compact-shadow.yml";
const manifest = {
  repository: "Ocelle-HQ/ocelle-components", repositoryId: 1442951599, workflowId: 440480346,
  workflow, workflowBlob: "c".repeat(40), run: 55, attempt: 2, pr: 63,
  prHead: "1".repeat(40), prBase: "2".repeat(40), merge: "3".repeat(40), mergeTree: "4".repeat(40),
  sourceHead, sourceBase, sourceTree: "7".repeat(40), runtime: "pinned runner",
  arm: "chrome-first", jobName: "chrome-first", uploadStep: 6,
  uploadAction: "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9",
  artifactName: "mutation-compact-chrome-first-2",
};

function tools() {
  const carrier = {
    sha: manifest.merge, tree: { sha: manifest.mergeTree },
    parents: [{ sha: manifest.prBase }, { sha: manifest.prHead }],
  };
  const routes = new Map<string, unknown>([
    [`/git/commits/${manifest.merge}`, carrier],
    [`/git/commits/${sourceHead}`, { sha: sourceHead, tree: { sha: manifest.sourceTree } }],
    [`/contents/${workflow}?ref=${manifest.merge}`, { sha: manifest.workflowBlob, type: "file", path: workflow }],
    [`/compare/${sourceBase}...${sourceHead}`, {
      base_commit: { sha: sourceBase }, merge_base_commit: { sha: sourceBase }, status: "ahead",
    }],
  ]);
  const fetcher = vi.fn<typeof globalThis.fetch>((url, init) => {
    const target = new URL(url instanceof Request ? url.url : url);
    expect(target.origin).toBe("https://api.github.com");
    expect(init).toMatchObject({ method: "GET", credentials: "omit", redirect: "error" });
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer fixture-token");
    const route = target.pathname.replace(/^\/repos\/Ocelle-HQ\/ocelle-components/, "") + target.search;
    return Promise.resolve(Response.json(routes.get(route)));
  });
  const collect = vi.fn().mockResolvedValue({
    ok: true, run: 55, attempt: 2, job: 81, artifact: 82, artifactDigest: "sha256:" + "d".repeat(64),
    receipt: { privateMarker: "never return the original receipt" },
  });
  return { fetch: fetcher, routes, collect };
}

describe("manual advisory producer verification", () => {
  it("authenticates the separate checkout identities and emits only a bounded producer result", async () => {
    const fixture = tools();
    const result = await runFirstUseVerifier(manifest, "fixture-token", fixture);
    expect(result).toEqual({ ok: true, run: 55, attempt: 2, job: 81, artifact: 82, artifactDigest: "sha256:" + "d".repeat(64) });
    expect(fixture.fetch).toHaveBeenCalledTimes(4);
    expect(fixture.collect).toHaveBeenCalledWith(manifest, {
      workflowBlob: manifest.workflowBlob, pr: 63, ref: "refs/pull/63/merge", merge: manifest.merge,
      mergeTree: manifest.mergeTree, parents: [manifest.prBase, manifest.prHead],
      sourceHead, sourceTree: manifest.sourceTree, sourceBase, sourceBaseIsAncestor: true,
    }, { token: "fixture-token", fetch: fixture.fetch });
  });

  it("refuses an untrusted repository, caller-supplied host and missing credential without requesting data", async () => {
    const fixture = tools();
    for (const [input, token, reason] of [
      [{ ...manifest, repository: "other/components" }, "fixture-token", "manifest"],
      [{ ...manifest, host: "https://example.test" }, "fixture-token", "manifest"],
      [manifest, undefined, "credential"],
    ] as const) {
      expect(await runFirstUseVerifier(input, token, fixture)).toEqual({ ok: false, reason });
    }
    expect(fixture.fetch).not.toHaveBeenCalled();
    expect(fixture.collect).not.toHaveBeenCalled();
  });

  it("refuses mismatched carrier parents before reading the Actions producer", async () => {
    const fixture = tools();
    fixture.routes.set(`/git/commits/${manifest.merge}`, {
      sha: manifest.merge, tree: { sha: manifest.mergeTree }, parents: [{ sha: manifest.prHead }, { sha: manifest.prBase }],
    });
    expect(await runFirstUseVerifier(manifest, "fixture-token", fixture)).toEqual({ ok: false, reason: "checkout" });
    expect(fixture.collect).not.toHaveBeenCalled();
  });

  it("retains a stale attempt refusal without echoing provider output", async () => {
    const fixture = tools();
    fixture.collect.mockResolvedValue({ ok: false, reason: "run", detail: "private provider data" });
    expect(await runFirstUseVerifier(manifest, "fixture-token", fixture)).toEqual({ ok: false, reason: "run" });
  });

  it("refuses an oversized Git evidence response", async () => {
    const fixture = tools();
    fixture.fetch.mockResolvedValue(new Response("fixture", { headers: { "content-length": String(5 * 1024 * 1024) } }));
    expect(await runFirstUseVerifier(manifest, "fixture-token", fixture)).toEqual({ ok: false, reason: "checkout" });
    expect(fixture.collect).not.toHaveBeenCalled();
  });
});
