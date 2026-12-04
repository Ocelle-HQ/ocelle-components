import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, statSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { afterEach, describe, expect, it } from "vitest";
import type { AxeResults } from "../../lib/axe-verdict.ts";
import { configurationSet, packagePaths } from "../../lib/plant-repo.ts";
import { fixturePreparedWork } from "../fixtures/plants-hosted-work.ts";
import { baseEnv, cleanUp, repo, runGate, tempDir } from "./workspace.ts";

const hosted = "gates/bin/plants-hosted.ts";
const legacy = "gates/bin/plants.ts";
const registry = "gates/gates.json";
const workflow = ".github/workflows/ci.yml";
const contract = "specs/001-repository-foundation/contracts/ci-checks.md";
const stagedWorkflow = ".github/workflows/plants-scaling-shadow.yml";

function write(path: string, bytes: string | Buffer): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
}

function digest(bytes: string | Buffer): string {
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
}

function inputDigest(bytes: string | Buffer): string {
  return digest(bytes).slice("sha256:".length);
}

function json(text: string): unknown {
  return JSON.parse(text || "null") as unknown;
}

function readOptional(path: string): unknown {
  return existsSync(path) ? json(readFileSync(path, "utf8")) : null;
}

function copy(root: string, paths: readonly string[]): void {
  for (const path of paths) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    cpSync(join(repo, path), join(root, path), { recursive: true });
  }
}

function git(root: string, args: readonly string[]): string {
  return execFileSync("git", ["-c", "user.name=Plants fixture", "-c", "user.email=fixture@example.test", "-c", "commit.gpgsign=false", ...args],
    { cwd: root, encoding: "utf8" }).trim();
}

function checkout(root: string) {
  git(root, ["init", "--quiet", "--initial-branch=main"]);
  git(root, ["add", "."]);
  git(root, ["commit", "--quiet", "--allow-empty", "-m", "Base fixture"]);
  git(root, ["switch", "--quiet", "-c", "pull-request"]);
  write(join(root, "change.txt"), "Ordinary PR change\n");
  git(root, ["add", "change.txt"]);
  git(root, ["commit", "--quiet", "-m", "PR fixture"]);
  const head = git(root, ["rev-parse", "HEAD"]);
  git(root, ["switch", "--quiet", "main"]);
  write(join(root, "base.txt"), "Ordinary base change\n");
  git(root, ["add", "base.txt"]);
  git(root, ["commit", "--quiet", "-m", "Base change"]);
  const base = git(root, ["rev-parse", "HEAD"]);
  git(root, ["merge", "--quiet", "--no-ff", "--no-edit", head]);
  const commit = git(root, ["rev-parse", "HEAD"]);
  const tree = git(root, ["rev-parse", "HEAD^{tree}"]);
  return { pr: { number: 48, head, base }, checkout: { commit, tree, parents: [base, head] } };
}

function bytesOnDisk(path: string): number {
  if (!existsSync(path)) return 0;
  const entry = statSync(path, { throwIfNoEntry: false });
  if (entry === undefined) return 0;
  if (!entry.isDirectory()) return entry.size;
  try {
    return readdirSync(path).reduce((sum, name) => sum + bytesOnDisk(join(path, name)), 0);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return 0;
    throw error;
  }
}

function prepared() {
  const root = tempDir("plants-receive");
  const source = tempDir("plants-source");
  const independent = tempDir("plants-independent");
  const content = "<!doctype html><title>Plants fixture</title><p>Ordinary static repository fixture</p>\n";
  const index = "index.html";
  const sentinel = join(independent, "keep.txt");
  write(join(source, index), content);
  write(sentinel, "independent worker\n");
  const archive = execFileSync("zip", ["-q", "-X", "-0", "-", index], { cwd: source });
  const input = join(root, "receive.json");
  const staging = join(root, "staging");
  const extraction = join(root, "extraction");
  const ready = join(root, "ready");
  const tested = checkout(root);
  const bound = { ...tested, repositoryId: 210, workflow: stagedWorkflow, runId: 43, attempt: 2 };
  const producer = { jobId: 431, name: "prepare-axe", artifactId: 231, digest: digest(archive), compressedBytes: archive.length };
  const request = {
    schema: "hosted-plants-receive/v1",
    tested: bound,
    producer,
    authoritativeUpload: { ...bound, ...producer, conclusion: "success" },
    limits: { compressedBytes: archive.length, expandedBytes: Buffer.byteLength(content), files: 1, fileBytes: Buffer.byteLength(content) },
    files: [{ path: index, bytes: Buffer.byteLength(content), digest: digest(content) }],
    paths: { staging, extraction, ready },
  };
  return { root, input, staging, extraction, ready, index, content, archive, sentinel, request };
}

async function receive(fixture: ReturnType<typeof prepared>, mode: "exact" | "oversized" | "wrong") {
  const { archive, root, input, staging, extraction, ready, request } = fixture;
  const authoritativeUpload = mode === "wrong" ? { ...request.authoritativeUpload, jobId: request.producer.jobId + 1 } : request.authoritativeUpload;
  write(input, JSON.stringify({ ...request, authoritativeUpload }));
  const child = spawn(process.execPath, [join(repo, hosted), "receive", "--root", root, "--request", input], { cwd: root, env: baseEnv() });
  let stdout = "";
  let stderr = "";
  child.stdout.setEncoding("utf8").on("data", (chunk: string) => { stdout += chunk; });
  child.stderr.setEncoding("utf8").on("data", (chunk: string) => { stderr += chunk; });
  child.stdin.on("error", () => { /* The receiver can close its input while the sender is still writing. */ });
  const completion = new Promise<number | null>((resolve, reject) => {
    child.once("error", reject);
    child.once("close", resolve);
  });
  const timeout = setTimeout(() => child.kill(), 10_000);
  let highWater = 0;
  let exposed = false;
  const sample = () => {
    highWater = Math.max(highWater, bytesOnDisk(staging));
    exposed ||= existsSync(extraction) || existsSync(ready);
  };
  const sampling = setInterval(sample, 3);
  try {
    if (mode === "oversized") {
      const prefix = archive.subarray(0, archive.length - 1);
      child.stdin.write(prefix);
      while (child.exitCode === null && child.signalCode === null && highWater < prefix.length) await delay(5);
      child.stdin.end(Buffer.concat([archive.subarray(prefix.length), Buffer.from("ordinary excess bytes\n")]));
    } else {
      child.stdin.end(archive);
    }
    const code = await completion;
    sample();
    return { code, evidence: json(stdout), stderr, highWater, exposed };
  } finally {
    clearTimeout(timeout);
    clearInterval(sampling);
  }
}

afterEach(cleanUp);

describe("the native staged Plants receiver", () => {
  it("bounds an ordinary stream while receiving and keeps an aborted transfer private", async () => {
    const fixture = prepared();
    const result = await receive(fixture, "oversized");
    const independentlyBounded = result.highWater >= fixture.archive.length - 1 && result.highWater <= fixture.archive.length;
    expect({ ...result, independentlyBounded, stagingBytes: bytesOnDisk(fixture.staging), sentinel: readFileSync(fixture.sentinel, "utf8") }).toMatchObject({
      code: 2,
      evidence: { reachedStages: ["inputs", "receive"], terminalStage: "receive", cause: expect.stringMatching(/compressed.*(bound|length|limit)/i) as unknown },
      independentlyBounded: true,
      exposed: false,
      stagingBytes: 0,
      sentinel: "independent worker\n",
    });
  }, 15_000);

  it("materializes an exact-size archive read-only for the verified producer", async () => {
    const fixture = prepared();
    const result = await receive(fixture, "exact");
    const entry = join(fixture.ready, fixture.index);
    const directory = lstatSync(fixture.ready, { throwIfNoEntry: false });
    const file = lstatSync(entry, { throwIfNoEntry: false });
    const readOnlyWriteBits = ((directory?.mode ?? 0) | (file?.mode ?? 0)) & 0o222;
    // Let the harness remove its read-only fixture after observing the actual permissions.
    if (directory?.isDirectory() === true) chmodSync(fixture.ready, 0o700);
    expect({ ...result, contents: file === undefined ? null : readFileSync(entry, "utf8"),
      readOnlyWriteBits,
    }).toMatchObject({
      code: 0,
      evidence: {
        producer: fixture.request.producer,
        reachedStages: ["inputs", "receive", "extract", "ready"],
        terminalStage: "ready",
        compressedBytes: fixture.archive.length,
      },
      contents: fixture.content,
      readOnlyWriteBits: 0,
    });
  }, 15_000);

  it("rejects a different producer before writing even when the ordinary bytes match", async () => {
    const fixture = prepared();
    const result = await receive(fixture, "wrong");
    expect(result).toMatchObject({
      code: 2,
      evidence: { reachedStages: ["inputs"], terminalStage: "inputs", cause: expect.stringMatching(/producer/i) as unknown },
      highWater: 0,
      exposed: false,
    });
  }, 15_000);
});

const themes = ["light", "dark"] as const;
const isAxe = (caseId: string) => caseId.startsWith("axe/");
const fixtureFinding = "fixture: lint: sample-finding: ordinary fixture finding";
const mismatchFinding = "gates/plants/lint/fail-basic: plants: not-caught: expected exit 1 with the plant's 1 finding, got exit 0";

interface FixtureWork {
  readonly key: string;
  readonly outcome: string;
  readonly result: { readonly imageDigest: string; readonly baselineDigest: string } | AxeResults;
}

type JobConclusion = "success" | "skipped" | "failure";
type EvidenceVariant = "matching" | "mismatch" | "missing artifact" | "skipped" | "failed" | "stale" | "summary" | "mixed" | "shared omission" | "missing inventory" | "wrong case bytes" | "wrong preparation" | "incomplete partition" | "unproved partition omission" | "missing early inventory" | "stale early inventory";

function fixtureJobs(tested: { readonly attempt: number; readonly runId: number; readonly apiPrHead: string }) {
  const roles = [
    { name: "structural", role: "structural" },
    { name: "full-control", role: "full-control" },
    { name: "staged-other", role: "staged" },
    { name: "staged-axe", role: "staged" },
  ] as const;
  const job = ({ name, role }: typeof roles[number], id: number) => {
    return {
      id, name, role, headSha: tested.apiPrHead, runId: tested.runId, attempt: tested.attempt, status: "completed",
      conclusion: "success" as JobConclusion, startedAt: "2026-01-15T01:00:00Z", completedAt: "2026-01-15T01:01:00Z",
      upload: { artifactId: id + 100, digest: digest(name) },
    };
  };
  return [job(roles[0], 314), job(roles[1], 315), job(roles[2], 316), job(roles[3], 317)] as const;
}

function fixtureCases(root: string) {
  const entries = JSON.parse(readFileSync(join(root, registry), "utf8")) as { id: string }[];
  const cases = entries.flatMap(({ id }) => (["pass", "fail", "error"] as const).map((kind) => {
    const caseId = `${id}/${kind}-basic`;
    const gateExit = { pass: 0, fail: 1, error: 2 }[kind];
    const cause = kind === "error" ? "sample early input error" : undefined;
    const finding = id === "visual" ? { location: "sample/dark", rule: "differs", message: "the capture differs from its baseline sample.dark.png" }
      : id === "axe" ? { location: "sample/dark", rule: "button-name", message: "critical: button" }
        : { location: "fixture", rule: "sample-finding", message: "ordinary fixture finding" };
    const findings = kind === "fail" ? [`${finding.location}: ${id}: ${finding.rule}: ${finding.message}`] : [];
    const descriptor = { expect: kind, why: "Exercise the native verifier with ordinary exact fixture outcomes", cause, findings: kind === "fail" ? [finding] : undefined };
    write(join(root, "gates/plants", caseId, "plant.json"), JSON.stringify(descriptor));
    if (id === "axe") write(join(root, "gates/plants", caseId, "delta.json"), JSON.stringify({ exceptions: "repository" }));
    const stages = id === "visual" ? ["build", "capture"] : id === "axe" ? ["build", "render", "audit"] : [];
    const reachedStages = kind === "error" ? ["inputs"] : ["inputs", ...stages, "evaluate"];
    const work = kind === "error" ? [] : themes.flatMap<FixtureWork>((theme) => {
      if (id === "visual") return ["docker", "podman"].flatMap((engine) => ["first", "second"].map((run) => {
        const imageDigest = inputDigest(`${caseId}/${theme}`);
        const baselineDigest = kind === "fail" && theme === "dark" ? inputDigest(`${caseId}/${theme}/baseline`) : imageDigest;
        return { key: `sample/${theme}/${engine}/${run}`, outcome: "captured", result: { imageDigest, baselineDigest } };
      }));
      if (id === "axe") {
        const violations = kind === "fail" && theme === "dark" ? [{ id: "button-name", impact: "critical", nodes: [{ target: ["button"] }] }] : [];
        return [{ key: `sample/${theme}`, outcome: "evaluated", result: { violations, incomplete: [] } }];
      }
      return [];
    });
    return { caseId, gateExit, cause, findings, notes: [], stdout: findings, stderr: cause === undefined ? [] : [cause], reachedStages, terminalStage: kind === "error" ? "inputs" : "evaluate", work };
  }));
  const plants = [
    { caseId: "plants/pass-matching", gateExit: 0, findings: [] },
    { caseId: "plants/fail-gate-without-entry", gateExit: 1, findings: ["gates.json: plants: no-registry-entry: gate csp has no registry entry"] },
  ];
  for (const { caseId } of plants) {
    copy(root, [`gates/plants/${caseId}/plant.json`]);
    const folder = join(root, "gates/plants", caseId);
    const registryInputs = caseId === "plants/pass-matching" ? entries : entries.filter(({ id }) => id !== "csp");
    write(join(folder, "gates.json"), JSON.stringify(registryInputs));
    write(join(folder, "ci.yml"), readFileSync(join(root, workflow)));
    write(join(folder, "ci-checks.md"), readFileSync(join(root, contract)));
  }
  return [...cases, ...plants.map((item) => ({ ...item, cause: undefined, notes: [], stdout: item.findings, stderr: [], reachedStages: ["inputs", "evaluate"], terminalStage: "evaluate", work: [] }))];
}

function caseFiles(root: string, caseId: string): string[] {
  const relative = `gates/plants/${caseId}`;
  return readdirSync(join(root, relative), { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
    .map((entry) => `${entry.parentPath.slice(root.length + 1)}/${entry.name}`).sort();
}

function caseDigest(root: string, caseId: string): string {
  return inputDigest(JSON.stringify(caseFiles(root, caseId).map((file) => [file, readFileSync(join(root, file), "utf8")])));
}

function caseBytesDigest(root: string, caseId: string): string {
  return inputDigest(JSON.stringify(caseFiles(root, caseId).map((file) => {
    const bytes = readFileSync(join(root, file));
    return [file, bytes.byteLength, inputDigest(bytes)];
  })));
}

async function verify(variant: EvidenceVariant) {
  const root = tempDir("plants-verify");
  copy(root, [registry, workflow, contract]);
  const observations = fixtureCases(root);
  const source = checkout(root);
  const tested = { ...source, repositoryId: 210, workflow: stagedWorkflow, runId: 43, attempt: 2, apiPrHead: source.pr.head, pullRequests: [] };
  const jobs = fixtureJobs(tested);
  const [structuralJob, controlJob, otherJob, axeJob] = jobs;
  const binding = (job: typeof jobs[number]) => ({
    checkout: tested.checkout, runId: job.runId, attempt: job.attempt, jobId: job.id, artifactId: job.upload.artifactId, digest: job.upload.digest,
  });
  const inputDigests = {
    registry: inputDigest(readFileSync(join(root, registry))),
    workflow: inputDigest(readFileSync(join(root, workflow))),
    contract: inputDigest(readFileSync(join(root, contract))),
  };
  const bind = (observation: typeof observations[number], job: typeof jobs[number]) => ({
    ...observation,
    ...binding(job),
    inputDigest: caseDigest(root, observation.caseId),
    inputBytesDigest: caseBytesDigest(root, observation.caseId),
    work: variant === "shared omission" && observation.caseId === "axe/pass-basic"
      ? observation.work.filter(({ key }) => key !== "sample/dark")
      : observation.work,
  });
  const rejectAxe = variant === "missing artifact" || variant === "mixed";
  if (variant === "skipped") axeJob.conclusion = "skipped";
  if (variant === "failed") axeJob.conclusion = "failure";
  if (variant === "stale") axeJob.attempt -= 1;
  const staged = observations.filter(({ caseId }) => !rejectAxe || !isAxe(caseId)).map((observation) => {
    const axe = isAxe(observation.caseId);
    const receipt = bind(observation, axe ? axeJob : otherJob);
    if ((variant === "mismatch" || variant === "mixed") && observation.findings.includes(fixtureFinding)) {
      return { ...receipt, gateExit: 0, findings: [], stdout: [] };
    }
    if (variant === "summary" && observation.caseId === "axe/pass-basic") {
      return { ...receipt, reachedStages: undefined, terminalStage: undefined, work: undefined };
    }
    return receipt;
  });
  const prepared = fixturePreparedWork(tested, ["visual", "axe"].flatMap((gate) => ["pass", "fail", "error"].map((kind) => {
    const caseId = `${gate}/${kind}-basic`;
    return { caseId, caseInputBytesDigest: caseBytesDigest(root, caseId), earlyInputError: kind === "error" ? true as const : undefined };
  })));
  const preparedWork = variant === "missing inventory" ? undefined : {
    ...prepared,
    earlyInputCases: prepared.earlyInputCases.flatMap((entry) => {
      if (entry.caseId !== "axe/error-basic") return [entry];
      if (variant === "missing early inventory") return [];
      if (variant === "stale early inventory") return [{ ...entry, attempt: entry.attempt - 1 }];
      return [entry];
    }),
    cases: prepared.cases.map((entry) => {
      if (entry.caseId !== "axe/pass-basic") return entry;
      if (variant === "wrong case bytes") return { ...entry, preparation: { ...entry.preparation, caseInputBytesDigest: inputDigest("different case") } };
      if (variant === "wrong preparation") return { ...entry, preparationId: "some-other-preparation" };
      if (variant === "incomplete partition") return { ...entry, scheduledKeys: entry.scheduledKeys.slice(0, 1) };
      if (variant === "unproved partition omission") return { ...entry, scheduledKeys: entry.scheduledKeys.slice(0, 1), omittedKeys: entry.scheduledKeys.slice(1) };
      return entry;
    }),
  };
  const envelope = {
    preparedWork,
    schema: "hosted-plants-verdict/v1",
    tested,
    plan: { expectedJobs: jobs.map(({ name, role }) => ({ name, role })), cases: observations.map(({ caseId }) => caseId) },
    jobs: jobs.map((job) => rejectAxe && job.id === axeJob.id ? { ...job, upload: undefined } : job),
    structural: { ...binding(structuralJob), inputDigests, exit: 0, findings: [], unresolved: [] },
    control: observations.map((observation) => bind(observation, controlJob)),
    staged,
  };
  const evidence = join(root, "evidence.json");
  write(evidence, JSON.stringify(envelope));
  const result = await runGate(hosted, ["verify", "--root", root, "--evidence", evidence], { cwd: root, env: baseEnv() });
  return { code: result.code, evidence: json(result.stdout.join("\n")), stderr: result.stderr };
}

describe("the native staged Plants verifier", () => {
  it("certifies complete current stages with matching case outcomes on the tested merge", async () => {
    expect(await verify("matching")).toMatchObject({ code: 0, evidence: { exit: 0, findings: [], unresolved: [] } });
  });

  it("reports incomplete coverage when both valid-looking receipts omit the same work key", async () => {
    expect(await verify("shared omission")).toMatchObject({ code: 2, evidence: { exit: 2, findings: [],
      unresolved: expect.arrayContaining([expect.stringMatching(/axe\/pass-basic.*(?:work|inventory)/i) as unknown]) as unknown,
    } });
  });

  it.each(["missing inventory", "wrong case bytes", "wrong preparation", "incomplete partition", "unproved partition omission"] as const)(
    "refuses independent browser coverage with %s even when both receipts match", async (variant) => {
      expect(await verify(variant)).toMatchObject({ code: 2, evidence: { exit: 2, findings: [],
        unresolved: expect.arrayContaining([expect.stringMatching(/axe\/pass-basic.*(?:work|inventory)/i) as unknown]) as unknown,
      } });
    },
  );

  it.each(["missing early inventory", "stale early inventory"] as const)(
    "refuses %s even when both receipts agree on an early browser refusal", async (variant) => {
      expect(await verify(variant)).toMatchObject({ code: 2, evidence: { exit: 2, findings: [],
        unresolved: expect.arrayContaining([expect.stringMatching(/axe\/error-basic.*(?:work|inventory)/i) as unknown]) as unknown,
      } });
    },
  );

  it("returns an attributable mismatch when all planned stages completed", async () => {
    expect(await verify("mismatch")).toMatchObject({ code: 1, evidence: { exit: 1, findings: [mismatchFinding], unresolved: [] } });
  });

  it.each([
    { variant: "missing artifact", reason: /staged-axe.*(artifact|upload|missing)/i },
    { variant: "skipped", reason: /staged-axe.*skipped/i },
    { variant: "failed", reason: /staged-axe.*(fail|success)/i },
    { variant: "stale", reason: /staged-axe.*(attempt|stale)/i },
    { variant: "summary", reason: /axe\/pass-basic.*(work|observations|stage)/i },
  ] as const)("reports unresolved exact-attempt evidence for $variant", async ({ variant, reason }) => {
    expect(await verify(variant)).toMatchObject({ code: 2, evidence: { exit: 2, findings: [], unresolved: expect.arrayContaining([expect.stringMatching(reason) as unknown]) as unknown } });
  });

  it("keeps a known independent mismatch in the incomplete execution verdict", async () => {
    expect(await verify("mixed")).toMatchObject({ code: 2, evidence: {
      exit: 2,
      findings: expect.arrayContaining([mismatchFinding]) as unknown,
      unresolved: expect.arrayContaining([expect.stringMatching(/staged-axe.*(artifact|upload|missing)/i) as unknown]) as unknown,
    } });
  });
});

const visualStory = "unused-face--declared";
const axeStory = "ordinary-button--button";
const axeButtonTarget = 'button[type="button"]';
const visualError = "visual: could not run: no container engine: ocelle-no-such-engine not found";
const axeError = "axe: could not run: storybook/a11y-exceptions.json#0: reason must be a non-empty string";
const visualBaseline = `gates/plants/visual/pass-unused-face/tree/storybook/baselines/${visualStory}`;
const visualWork = (missing: boolean) => themes.flatMap((theme) => ["first", "second"].map((run) => {
  const imageDigest = inputDigest(readFileSync(join(repo, `${visualBaseline}.${theme}.png`)));
  return { key: `${visualStory}/${theme}/docker/${run}`, outcome: "captured", result: { imageDigest, baselineDigest: missing && theme === "light" ? null : imageDigest } };
}));
const axeWork = (unlabelled: boolean) => [axeStory, visualStory].flatMap((story) => themes.map((theme) => ({
  key: `${story}/${theme}`,
  outcome: "evaluated",
  result: {
    kind: "rendered",
    closed: [],
    empty: false,
    outside: [],
    violations: unlabelled && story === axeStory
      ? [{ id: "button-name", impact: "critical", nodes: [{ impact: "critical", target: [axeButtonTarget] }] }]
      : [],
    incomplete: [],
  },
})));
const legacyCases = [
  { caseId: "visual/error-no-engine", shard: 2, gateExit: 2, cause: visualError, reachedStages: ["inputs"], work: [] },
  { caseId: "visual/fail-missing-baseline", shard: 3, gateExit: 1, reachedStages: ["inputs", "build", "capture", "evaluate"], work: visualWork(true) },
  { caseId: "visual/pass-unused-face", shard: 4, gateExit: 0, reachedStages: ["inputs", "build", "capture", "evaluate"], work: visualWork(false) },
  { caseId: "axe/error-bad-exceptions", shard: 5, gateExit: 2, cause: axeError, reachedStages: ["inputs"], work: [] },
  { caseId: "axe/fail-unlabelled-button", shard: 6, gateExit: 1, reachedStages: ["inputs", "build", "render", "audit", "evaluate"], work: axeWork(true) },
  { caseId: "axe/pass-labelled-button", shard: 7, gateExit: 0, reachedStages: ["inputs", "build", "render", "audit", "evaluate"], work: axeWork(false) },
] as const;

function browserRoot(axe: boolean) {
  const root = tempDir("plants-native-legacy");
  const configuration = configurationSet(packagePaths(readdirSync(join(repo, "packages"))));
  const copyConfig = configuration.filter((path) => path !== "storybook/stories" && path !== "storybook/baselines" && existsSync(join(repo, path)));
  copy(root, [registry, workflow, contract, "gates/bin", "gates/lib", "gates/visual", "storybook/stories/render.ts", "storybook/stories/base-content.json", ...copyConfig]);
  const story = "storybook/stories/unused-face.stories.ts";
  const fixture = join(repo, "gates/plants/visual/pass-unused-face/tree");
  write(join(root, story), readFileSync(join(fixture, story)));
  cpSync(join(fixture, "storybook/baselines"), join(root, "storybook/baselines"), { recursive: true });
  for (const caseId of ["visual/error-no-engine", "axe/error-bad-exceptions"]) {
    copy(root, [`gates/plants/${caseId}`]);
  }
  copy(root, ["gates/plants/visual/pass-unused-face/plant.json"]);
  const missingBaseline = "gates/plants/visual/fail-missing-baseline";
  write(join(root, missingBaseline, "plant.json"), JSON.stringify({ expect: "fail", why: "The light baseline is missing", findings: [{ location: `${visualStory}/light`, rule: "missing-baseline" }] }));
  write(join(root, missingBaseline, "delta.json"), JSON.stringify({ baselines: [{ file: `${visualStory}.light.png`, edit: "remove" }] }));
  const axePass = "gates/plants/axe/pass-labelled-button";
  write(join(root, axePass, "plant.json"), JSON.stringify({ expect: "pass", why: "The button has a visible text label" }));
  write(join(root, axePass, "delta.json"), JSON.stringify({ exceptions: "repository" }));
  const buttonPath = "storybook/stories/ordinary-button.stories.ts";
  const button = (label: string) => `export default { title: "Ordinary button" };\nexport const Button = { render: () => '<button type="button">${label}</button>' };\n`;
  const axeFinding = "gates/plants/axe/fail-unlabelled-button";
  write(join(root, axeFinding, "plant.json"), JSON.stringify({ expect: "fail", why: "The button lacks a label in both themes", findings: themes.map((theme) => ({ location: `${axeStory}/${theme}`, rule: "button-name", message: "critical: " })) }));
  write(join(root, axeFinding, "delta.json"), JSON.stringify({ exceptions: "repository" }));
  write(join(root, axeFinding, "tree", buttonPath), button(""));
  if (axe) write(join(root, buttonPath), button("Save"));
  write(join(root, "storybook/a11y-exceptions.json"), "[]\n");
  if (!axe) {
    // Let the stock Docker runner mount the checkout that owns Visual's dependencies.
    const visualGate = "gates/bin/visual.ts";
    unlinkSync(join(root, visualGate));
    symlinkSync(join(repo, visualGate), join(root, visualGate));
  }
  const identity = checkout(root);
  symlinkSync(join(repo, "node_modules"), join(root, "node_modules"), "dir");
  symlinkSync(join(repo, "storybook/node_modules"), join(root, "storybook/node_modules"), "dir");
  return { root, identity };
}

const visualFinding = `${visualStory}/light: visual: missing-baseline: no baseline ${visualStory}.light.png`;
const axeFindings = themes.map((theme) => `${axeStory}/${theme}: axe: button-name: critical: ${axeButtonTarget}`);
const legacyOutputs = {
  "visual/error-no-engine": { findings: [], stdout: [], stderr: [visualError] },
  "visual/fail-missing-baseline": { findings: [visualFinding], stdout: [visualFinding, "visual: 1 finding in 2 story-themes (docker only: no cross-engine comparison)"], stderr: [] },
  "visual/pass-unused-face": { findings: [], stdout: ["visual: 2 captures match their baselines (docker only: no cross-engine comparison)"], stderr: [] },
  "axe/error-bad-exceptions": { findings: [], stdout: [], stderr: [axeError] },
  "axe/fail-unlabelled-button": { findings: axeFindings, stdout: [...axeFindings, "axe: 2 findings in 4 story-theme runs"], stderr: [] },
  "axe/pass-labelled-button": { findings: [], stdout: ["axe: 4 story-theme runs, 0 serious or critical; 0 notes (0 incomplete, 0 excepted)"], stderr: [] },
};

function timeless(line: string): string {
  return line.replace(/: \d+\.\d s$/, ": <seconds> s");
}

describe("the ordinary Plants caller with real Visual and Axe", () => {
  it.each(legacyCases)("keeps real legacy judgment and captures the reached work for $caseId", async ({ caseId, shard, gateExit, reachedStages, work, ...terminal }) => {
    const { root, identity } = browserRoot(isAxe(caseId));
    const observations = tempDir("plant-observations");
    const request = join(observations, "request.json");
    const receipt = join(observations, "receipt.json");
    const runId = 43;
    const attempt = 2;
    const jobId = 431;
    const inputDigest = caseDigest(root, caseId);
    write(request, JSON.stringify({ schema: "hosted-plants-observation/v1", ...identity, runId, attempt, jobId, caseId, inputDigest }));
    const env = baseEnv();
    delete env.CI;
    delete env.GITHUB_ACTIONS;
    // Keep the Node compile cache outside the directory used to verify plant disposal.
    const ordinary = {
      ...env,
      OCELLE_VISUAL_ENGINE: "docker",
      TMPDIR: tempDir("plant-case-roots"),
      NODE_COMPILE_CACHE: tempDir("plant-node-compile-cache"),
    };
    const receiptEnv = { ...ordinary, OCELLE_PLANTS_OBSERVATION_REQUEST: request, OCELLE_PLANTS_OBSERVATION_RECEIPT: receipt };
    const run = await runGate(legacy, ["--root", root, "--shard", String(shard)], { cwd: root, env: receiptEnv });
    expect({ ...run, stderr: run.stderr.map(timeless) }).toEqual({
      code: 0,
      stdout: [`plants: shard ${String(shard)} of 7: 1 plant judged, every plant as expected`],
      stderr: [`note: plant time: ${caseId}: <seconds> s`],
    });
    expect(readOptional(join(root, "storybook/.visual/plant-shards", `${String(shard)}.json`))).toEqual({
      shard, of: 7, plants: [{ plant: caseId, asExpected: true, lines: [], seconds: expect.any(Number) as unknown }], skipped: [], notRun: [],
    });
    expect(readdirSync(ordinary.TMPDIR)).toEqual([]);
    const observed = readOptional(receipt);
    expect(observed).toMatchObject({
      caseId, checkout: identity.checkout, runId, attempt, jobId, inputDigest, gateExit, reachedStages,
      terminalStage: reachedStages.at(-1),
      ...legacyOutputs[caseId],
      notes: [],
      work: expect.arrayContaining([...work]) as unknown,
      ...terminal,
    });
    expect(observed).toHaveProperty("work.length", work.length);
  }, 180_000);
});
