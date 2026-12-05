import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const repository = "Ocelle-HQ/ocelle-components";
const branch = "ci/040-a2-live-attempt-transport-bba4";
const workflowFile = ".github/workflows/a2-live-attempt-transport.yml";
const probeFile = "tooling/speckit/bin/a2-live-attempt-transport.mjs";
const trustedParent = "bba4a28db59585c8eebb9ee4ab8c306666359428";
const collectorHead = "8998a8a44a138a0090089332292632d75f874975";
const module = "gates/lib/mutation/first-use-actions.ts";
const inputs = {
  [module]: "2d4bc145ab8107827e7fdb37cebd89f5aae650ab",
  "gates/lib/mutation/first-use-attempt.ts": "2408c1c981b782d063ca2fe2d70109701f987442",
  "gates/lib/mutation/first-use-provenance.ts": "2ee900f08f32b1431874db2ca925d0dd92dfaffb",
};
const pins = {
  repository, repositoryId: 1442951599, workflowId: 440480346,
  workflow: ".github/workflows/mutation-compact-shadow.yml",
  workflowBlob: "87173b8c2b5f25c7faee74edf5dbcbbf46548cc1",
  run: 47274170666, attempt: 1, pr: 127,
  prHead: "5832e8b7eb28027cd96d681337ec23b9cd573e71",
  prBase: "8f9f306d07152725fe413f479440f0f70905d89b",
  merge: "1f9a0b52631632d554165e59059c0fd9d9516380",
  mergeTree: "9e1ee6c3bb7eac03e18753b6aa0b6966cbc9393f",
  sourceHead: "f44991a3c626614aa9ff20adc5128c7112a4e699",
  sourceBase: "b67940a47436a0cc97df09596743fe69c4b24ba0",
  sourceTree: "8bdd5714ae38efe8b79f7117d458988bbf4c584c",
  runtime: "ubuntu24/20261129.29.1/Linux/X64/Node-26.13.0/pnpm-12.16.1/Playwright-1.64.1/Stryker-10.1.1",
  arm: "chrome-first", jobName: "chrome-first", uploadStep: 6,
  uploadAction: "actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9",
  artifactName: "mutation-compact-chrome-first-1",
};
const targetJob = 144843873992;
const targetArtifact = 15814599443;
const targetDigest = "sha256:a50fcff2a44d4d16f456995d6a7ce638f785a7aacfd003bc4ca3e1a3b036c562";
const targetLogDigest = "34013eb1fcb05737143290ccbd0ba18d90ddc724ab7794799a5c4ebf464848eb";
const targetMemberDigest = "09a4809c6ed77951a76c2a324969512ca932248e73dc10c32665f3c71478943c";
const root = `/repos/${repository}`;
const run = `${root}/actions/runs/${pins.run}`;
const attempt = `${run}/attempts/${pins.attempt}`;
const artifact = `${root}/actions/artifacts/${targetArtifact}`;
const directLog = `${root}/actions/jobs/${targetJob}/logs`;
const api = "https://api.github.com";
const parentIds = [pins.prBase, pins.prHead];
const gitEnvironment = { ...process.env };
delete gitEnvironment.GH_TOKEN;
delete gitEnvironment.GITHUB_TOKEN;
const git = (cwd, ...args) => execFileSync("git", args, {
  cwd, env: gitEnvironment, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
}).trim();
const requireMatch = (flag, rejection) => { if (!flag) throw new Error(rejection); };

function verifyCollector(location) {
  const checkout = realpathSync(location);
  requireMatch(git(checkout, "rev-parse", "HEAD") === collectorHead, "collector-checkout");
  for (const [file, blob] of Object.entries(inputs)) {
    const path = join(checkout, file);
    requireMatch(lstatSync(path).isFile() && realpathSync(path) === path
      && git(checkout, "rev-parse", `HEAD:${file}`) === blob
      && git(checkout, "hash-object", "--no-filters", "--", file) === blob, "collector-materialization");
  }
  return checkout;
}

async function liveEvidence(token) {
  async function get(path) {
    const response = await fetch(api + root + path, { method: "GET", headers: {
      Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28",
    }, redirect: "error", signal: AbortSignal.timeout(15_000), credentials: "omit", cache: "no-store" });
    requireMatch(response.ok && response.body !== null, "git-evidence-transport");
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      requireMatch(size <= 4 * 1024 * 1024, "git-evidence-limit");
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  }

  const [carrier, source, workflow, comparison] = await Promise.all([
    get(`/git/commits/${pins.merge}`), get(`/git/commits/${pins.sourceHead}`),
    get(`/contents/${pins.workflow}?ref=${pins.merge}`),
    get(`/compare/${pins.sourceBase}...${pins.sourceHead}?per_page=1`),
  ]);
  requireMatch(carrier?.sha === pins.merge && carrier?.tree?.sha === pins.mergeTree
    && JSON.stringify(carrier.parents?.map(({ sha }) => sha)) === JSON.stringify(parentIds), "carrier-git-evidence");
  requireMatch(source?.sha === pins.sourceHead && source?.tree?.sha === pins.sourceTree
    && comparison?.base_commit?.sha === pins.sourceBase && comparison?.merge_base_commit?.sha === pins.sourceBase
    && comparison?.status === "ahead" && workflow?.sha === pins.workflowBlob, "sampled-source-evidence");
  return { workflowBlob: pins.workflowBlob, pr: pins.pr, ref: `refs/pull/${pins.pr}/merge`, merge: pins.merge,
    mergeTree: pins.mergeTree, parents: parentIds, sourceHead: pins.sourceHead, sourceTree: pins.sourceTree,
    sourceBase: pins.sourceBase, sourceBaseIsAncestor: true };
}

const fetchFromProvider = () => {
  const authorized = new Set([root, run, attempt, artifact, `${attempt}/logs`, `${artifact}/zip`]);
  const pages = [`${attempt}/jobs`, `${run}/artifacts`];
  const storage = new Map();
  const evidence = new Set();
  const transport = async (target, options) => {
    const url = new URL(String(target));
    requireMatch(options?.method === "GET", "request-method");
    if (url.origin !== api) {
      const transfer = storage.get(url.href);
      requireMatch(transfer !== undefined && !new Headers(options?.headers).has("authorization")
        && options?.redirect === "error" && options.credentials === "omit", "storage-boundary");
      storage.delete(url.href);
      const response = await fetch(url, options);
      if (response.ok) evidence.add(transfer);
      return response;
    }
    // Force exactly the admitted branch without substituting any archive or artifact bytes.
    if (url.pathname === directLog && url.search === "") return new Response(null, { status: 410 });
    const page = pages.includes(url.pathname) && /^\?per_page=100&page=(?:[1-9]|1\d|20)$/.test(url.search);
    requireMatch((authorized.has(url.pathname) && url.search === "") || page, "endpoint-scope");
    const response = await fetch(url, options);
    if (url.pathname === `${attempt}/logs` || url.pathname === `${artifact}/zip`) {
      if (response.ok) evidence.add(url.pathname);
      const destination = response.headers.get("location");
      if (destination !== null && response.status >= 300 && response.status < 400) storage.set(destination, url.pathname);
    }
    return response;
  };
  return { transport, evidence };
};

const refusals = new Set([
  "arguments", "node-version", "collector-checkout", "collector-materialization", "preflight-token",
  "event-pin", "carrier-checkout", "credential-missing", "git-evidence-transport", "git-evidence-limit",
  "carrier-git-evidence", "sampled-source-evidence", "request-method", "storage-boundary", "endpoint-scope",
  "original-archive-pins", "live-bytes-missing",
]);
function verifyCarrierEvent(carrier, env) {
  requireMatch(env.GITHUB_ACTIONS === "true" && env.GITHUB_EVENT_NAME === "push" && env.GITHUB_REPOSITORY === repository
    && env.GITHUB_REPOSITORY_ID === String(pins.repositoryId) && env.GITHUB_ACTOR === "MOES-Media"
    && env.GITHUB_REF === `refs/heads/${branch}` && env.GITHUB_RUN_ATTEMPT === "1"
    && env.GITHUB_WORKFLOW_REF === `${repository}/${workflowFile}@refs/heads/${branch}`
    && env.GITHUB_SHA === env.GITHUB_WORKFLOW_SHA && /^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? "")
    && typeof env.GITHUB_EVENT_PATH === "string", "event-pin");
  const eventFile = lstatSync(env.GITHUB_EVENT_PATH);
  requireMatch(eventFile.isFile() && eventFile.size <= 1024 * 1024, "event-pin");
  const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
  requireMatch(event.created === true && event.deleted === false && event.before === "0".repeat(40)
    && event.after === env.GITHUB_SHA && event.ref === env.GITHUB_REF
    && event.repository?.id === pins.repositoryId && event.repository?.full_name === repository
    && event.sender?.login === env.GITHUB_ACTOR, "event-pin");
  requireMatch(git(carrier, "rev-list", "--parents", "-1", "HEAD") === `${env.GITHUB_SHA} ${trustedParent}`
    && git(carrier, "diff-tree", "--no-commit-id", "--name-status", "-r", "HEAD")
      === `A\t${workflowFile}\nA\t${probeFile}`, "carrier-checkout");
  for (const file of [workflowFile, probeFile]) {
    const path = join(realpathSync(carrier), file);
    requireMatch(lstatSync(path).isFile() && realpathSync(path) === path
      && git(carrier, "rev-parse", `HEAD:${file}`) === git(carrier, "hash-object", "--no-filters", "--", file), "carrier-checkout");
  }
}

async function main() {
  const [mode, location, carrier, extra] = process.argv.slice(2);
  requireMatch(extra === undefined && location !== undefined
    && ((mode === "--preflight" && carrier === undefined)
      || ((mode === "--live" || mode === "--event-preflight") && carrier !== undefined)), "arguments");
  requireMatch(process.versions.node === "26.13.0", "node-version");
  const checkout = verifyCollector(location);
  const env = process.env;
  if (mode !== "--preflight") verifyCarrierEvent(carrier, env);
  if (mode !== "--live") {
    requireMatch(env.GH_TOKEN === undefined, "preflight-token");
    console.log(mode === "--preflight" ? "Pinned collector checkout/materialization verified (inert)."
      : "Pinned event, carrier and collector verified (inert).");
    return;
  }
  const token = env.GH_TOKEN;
  requireMatch(typeof token === "string" && /^[^\s]+$/.test(token), "credential-missing");
  const historicalCheckout = await liveEvidence(token);
  const { collectFirstUseActions } = await import(pathToFileURL(join(checkout, module)).href);
  const { transport, evidence } = fetchFromProvider();
  const result = await collectFirstUseActions(pins, historicalCheckout, { token, fetch: transport });
  if (!result.ok) {
    const reasons = new Set(["repository", "run", "checkout", "jobs", "job", "artifacts", "artifact", "log", "attempt-archive", "archive", "upload", "receipt"]);
    console.error(`Live transport refused: ${reasons.has(result.reason) ? result.reason : "producer-rejected"}`);
    process.exitCode = 2;
    return;
  }
  requireMatch(result.job === targetJob && result.artifact === targetArtifact && result.artifactDigest === targetDigest
    && result.logArchiveDigest === targetLogDigest && result.logMemberDigest === targetMemberDigest
    && result.logMember === "7_chrome-first.txt", "original-archive-pins");
  requireMatch(evidence.has(`${attempt}/logs`) && evidence.has(`${artifact}/zip`), "live-bytes-missing");
  // No raw provider bodies, credential, redirected URL, or decoded receipt leaves this process.
  console.log(`Verified live immutable attempt and artifact transport for target ${pins.run}/${pins.attempt}.`);
}
try {
  await main();
} catch (error) {
  const reason = error instanceof Error && refusals.has(error.message) ? error.message : "unexpected";
  console.error(`Transport qualification failed: ${reason}`);
  process.exitCode = 2;
}
