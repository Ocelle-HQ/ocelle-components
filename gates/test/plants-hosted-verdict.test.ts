import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { collectPreparedPlantDiscovery } from "../lib/plants-hosted-collector.ts";
import { bindHostedPlantUpload, verifyHostedPlants } from "../lib/plants-hosted-verdict.ts";
import type { CollectedBrowserWork } from "../lib/plants-hosted-verdict.ts";

import { discoveryZip } from "./fixtures/plants-hosted-discovery-zip.ts";
import { fixturePreparedWork } from "./fixtures/plants-hosted-work.ts";

const registryPath = "gates/gates.json";
const workflowPath = ".github/workflows/ci.yml";
const contractPath = "specs/001-repository-foundation/contracts/ci-checks.md";
const registry = readFileSync(new URL("fixtures/registry/gates.json", import.meta.url), "utf8");
const workflow = readFileSync(new URL("fixtures/registry/ci.yml", import.meta.url), "utf8");
const contract = readFileSync(new URL("fixtures/registry/ci-checks.md", import.meta.url), "utf8");
const gates = (JSON.parse(registry) as readonly { id: string }[]).map(({ id }) => id);
const runId = 217;
const attempt = 2;
const roots: string[] = [];
const sample = "packages/tokens/src/sample.ts";
const digest = (text: string): string => createHash("sha256").update(text).digest("hex");

const expectedUpload = {
  repositoryId: 210, workflow: ".github/workflows/plants-scaling-shadow.yml", runId: 43, attempt: 2,
  apiPrHead: "a".repeat(40), jobName: "prepare-axe", uploadStep: "Upload prepared Axe inputs", artifactName: "prepare-axe-attempt-2",
};

function uploadObservations() {
  const { repositoryId, workflow, runId: id, attempt: run_attempt, apiPrHead: head_sha } = expectedUpload;
  const uploaded = { id: 701, name: expectedUpload.artifactName, digest: `sha256:${digest("prepared archive")}` };
  const step = {
    name: expectedUpload.uploadStep, number: 8, status: "completed", conclusion: "success",
    started_at: "2026-12-04T07:02:00Z", completed_at: "2026-12-04T07:03:00Z",
  };
  const job = {
    id: 431, name: expectedUpload.jobName, run_id: id, run_attempt, head_sha,
    status: "completed", conclusion: "success",
    started_at: "2026-12-04T07:01:00Z", completed_at: "2026-12-04T07:04:00Z", steps: [step],
  };
  const artifact = {
    ...uploaded, expired: false, created_at: "2026-12-04T07:02:30Z",
    workflow_run: { id, head_sha, repository_id: repositoryId },
  };
  return {
    runAttempt: { id, path: workflow, run_attempt, head_sha, repository: { id: repositoryId } },
    jobs: [job] as const,
    artifacts: [artifact] as const,
    uploadRecords: [{
      source: { repositoryId, runId: id, attempt: run_attempt, jobId: job.id, stepNumber: step.number },
      artifactId: uploaded.id, name: uploaded.name, digest: uploaded.digest,
    }] as const,
  };
}

describe("hosted Plants producer metadata binding", () => {
  it("binds the current attempt's exact job, step and immutable artifact", () => {
    const observed = uploadObservations();
    expect(bindHostedPlantUpload(expectedUpload, observed)).toEqual({
      jobId: observed.jobs[0].id,
      upload: { artifactId: observed.artifacts[0].id, digest: observed.artifacts[0].digest },
    });
  });

  it.each([
    { path: ".github/workflows/ci.yml" },
    { run_attempt: 1 },
    { head_sha: "b".repeat(40) },
    { repository: { id: 211 } },
  ])("rejects a run-attempt record with a conflicting identity %j", (change) => {
    const observed = uploadObservations();
    expect(bindHostedPlantUpload(expectedUpload, { ...observed, runAttempt: { ...observed.runAttempt, ...change } })).toBeUndefined();
  });

  it("requires one complete successful producer and upload step", () => {
    const observed = uploadObservations();
    const [job] = observed.jobs;
    const [step] = job.steps;
    if (!step) throw new Error("Upload test fixture must contain one step");
    const altered = [
      [],
      [job, { ...job, id: job.id + 1 }],
      [{ ...job, run_attempt: 1 }],
      [{ ...job, conclusion: "cancelled" }],
      [{ ...job, steps: [{ ...step, conclusion: "failure" }] }],
      [{ ...job, steps: [step, { ...step, number: step.number + 1 }] }],
    ];
    expect(altered.map((jobs) => bindHostedPlantUpload(expectedUpload, { ...observed, jobs }))).toEqual(Array(altered.length).fill(undefined));
  });

  it("rejects an ambiguous or mismatched job-log upload record", () => {
    const observed = uploadObservations();
    const [trace] = observed.uploadRecords;
    const altered = [
      [],
      [trace, trace],
      [{ ...trace, source: { ...trace.source, attempt: 1 } }],
      [{ ...trace, source: { ...trace.source, jobId: trace.source.jobId + 1 } }],
      [{ ...trace, source: { ...trace.source, stepNumber: trace.source.stepNumber + 1 } }],
      [{ ...trace, artifactId: trace.artifactId + 1 }],
      [{ ...trace, digest: `sha256:${digest("different archive")}` }],
    ];
    expect(altered.map((uploadRecords) => bindHostedPlantUpload(expectedUpload, { ...observed, uploadRecords })))
      .toEqual(Array(altered.length).fill(undefined));
  });

  it("rejects expired, stale, differently owned and duplicate artifact records", () => {
    const observed = uploadObservations();
    const [artifact] = observed.artifacts;
    const altered = [
      [],
      [artifact, { ...artifact, id: artifact.id + 1 }],
      [{ ...artifact, expired: true }],
      [{ ...artifact, created_at: "2026-12-04T07:01:30Z" }],
      [{ ...artifact, created_at: "2026-12-04T07:03:30Z" }],
      [{ ...artifact, workflow_run: { ...artifact.workflow_run, repository_id: 211 } }],
      [{ ...artifact, workflow_run: { ...artifact.workflow_run, head_sha: "b".repeat(40) } }],
    ];
    expect(altered.map((artifacts) => bindHostedPlantUpload(expectedUpload, { ...observed, artifacts })))
      .toEqual(Array(altered.length).fill(undefined));
  });
});

type Kind = "pass" | "fail" | "error";

interface Checkout {
  readonly commit: string;
  readonly tree: string;
  readonly parents: readonly string[];
}

interface Case {
  readonly caseId: string;
  readonly gate: string;
  readonly kind: Kind;
  readonly earlyCause?: string;
  readonly finding?: { readonly location: string; readonly rule: string; readonly message: string };
}

function plantedFinding(gate: string): NonNullable<Case["finding"]> {
  if (gate === "visual") return { location: "sample/dark", rule: "differs", message: "the capture differs from its baseline sample.dark.png" };
  if (gate === "axe") return { location: "sample/dark", rule: "button-name", message: "critical: button" };
  return { location: `${sample}:1`, rule: "rule-a", message: "planted defect" };
}

const cases: readonly Case[] = [
  ...gates.flatMap((gate): Case[] => [
    { caseId: `${gate}/error-basic`, gate, kind: "error", earlyCause: `${gate}: could not run: broken input` },
    { caseId: `${gate}/fail-basic`, gate, kind: "fail", finding: plantedFinding(gate) },
    { caseId: `${gate}/pass-basic`, gate, kind: "pass" },
  ]),
  { caseId: "plants/fail-missing-entry", gate: "plants", kind: "fail", finding: {
    location: "gates.json", rule: "no-registry-entry", message: "gate csp has no registry entry",
  } },
  { caseId: "plants/pass-matching", gate: "plants", kind: "pass" },
];

function filesForCases(): Map<string, string> {
  const files = new Map([[registryPath, registry], [workflowPath, workflow], [contractPath, contract]]);
  for (const { caseId, gate, kind, finding, earlyCause } of cases) {
    const folder = `gates/plants/${caseId}`;
    files.set(`${folder}/plant.json`, JSON.stringify({ expect: kind, why: `A ${kind} case for hosted verdicts`,
      ...(finding === undefined ? {} : { findings: [finding] }), ...(earlyCause === undefined ? {} : { cause: earlyCause }) }));
    if (gate === "axe") files.set(`${folder}/delta.json`, JSON.stringify({ exceptions: "repository" }));
    if (gate !== "plants" && kind === "fail") files.set(`${folder}/tree/${sample}`, "a planted fixture input\n");
  }
  for (const caseId of ["pass-matching", "fail-missing-entry"]) {
    const folder = `gates/plants/plants/${caseId}`;
    const listed = JSON.parse(registry) as readonly { id: string }[];
    const caseRegistry = caseId === "pass-matching" ? registry : JSON.stringify(listed.filter(({ id }) => id !== "csp"));
    files.set(`${folder}/gates.json`, caseRegistry);
    files.set(`${folder}/ci.yml`, workflow);
    files.set(`${folder}/ci-checks.md`, contract);
  }
  return files;
}

function file(root: string, path: string, text: string): void {
  const destination = join(root, path);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, text);
}

function git(root: string, ...args: readonly string[]): string {
  return execFileSync("git", ["-c", "user.name=Plants fixture", "-c", "user.email=plants@example.invalid", "-c", "commit.gpgsign=false", ...args],
    { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function checkedOut(root: string, commit: string): Checkout {
  return { commit, tree: git(root, "rev-parse", `${commit}^{tree}`), parents: git(root, "show", "-s", "--format=%P", commit).split(" ").filter(Boolean) };
}

function successfulJob(id: number, name: string, role: string, headSha: string) {
  return { id, name, role, headSha, runId, attempt, status: "completed", conclusion: "success",
    startedAt: "2026-12-04T07:00:00Z", completedAt: "2026-12-04T07:01:00Z",
    upload: { artifactId: id + 100, digest: `sha256:${digest(`immutable ${name} receipt`)}` } };
}

function binding(job: ReturnType<typeof successfulJob>, checkout: Checkout) {
  return { checkout, runId, attempt, jobId: job.id, artifactId: job.upload.artifactId, digest: job.upload.digest };
}

function caseReceipt(plant: Case, job: ReturnType<typeof successfulJob>, checkout: Checkout, inputDigest: string) {
  const { caseId, gate, kind, finding, earlyCause } = plant;
  const findings = finding === undefined ? [] : [`${finding.location}: ${gate}: ${finding.rule}: ${finding.message}`];
  const notes: readonly string[] = [];
  const stdout = kind === "error" ? [] : [...findings, `${gate}: ${kind === "pass" ? "1 file checked, no finding" : "1 finding in 1 file"}`];
  const stderr = earlyCause === undefined ? [] : [earlyCause];
  const phases = {
    inputs: ["inputs"], visual: ["inputs", "build", "capture", "evaluate"], axe: ["inputs", "build", "render", "audit", "evaluate"],
    atomic: ["inputs", "evaluate"],
  };
  const terminalStage = kind === "error" ? "inputs" : "evaluate";
  const reachedStages = kind === "error" ? phases.inputs : gate === "visual" ? phases.visual : gate === "axe" ? phases.axe : phases.atomic;
  const themes = ["light", "dark"];
  const work = kind === "error" ? [] : gate === "visual"
    ? themes.flatMap((theme) => ["docker", "podman"].flatMap((engine) => ["first", "second"].map((capture) => {
      const imageDigest = digest(`${caseId}/${theme}`);
      const baselineDigest = kind === "fail" && theme === "dark" ? digest(`${caseId}/${theme}/baseline`) : imageDigest;
      return { key: `sample/${theme}/${engine}/${capture}`, outcome: "captured", result: { imageDigest, baselineDigest } };
    })))
    : gate === "axe" ? themes.map((theme) => ({ key: `sample/${theme}`, outcome: "evaluated",
      result: { violations: kind === "fail" && theme === "dark" ? [{ id: "button-name", impact: "critical", nodes: [{ target: ["button"] }] }] : [], incomplete: [] } })) : [];
  return { ...binding(job, checkout), caseId, inputDigest, gateExit: kind === "pass" ? 0 : kind === "fail" ? 1 : 2,
    findings, notes, stdout, stderr, reachedStages, terminalStage, ...(earlyCause === undefined ? {} : { cause: earlyCause }), work };
}

interface FixtureOptions {
  readonly change?: (files: Map<string, string>) => void;
  readonly missingCase?: string;
  readonly unreadable?: string;
  readonly structuralFindings?: readonly string[];
}

function fixture(options: FixtureOptions = {}) {
  const root = mkdtempSync(join(tmpdir(), "ocelle-hosted-plants-verdict-"));
  roots.push(root);
  const files = filesForCases();
  options.change?.(files);
  for (const [path, content] of files) if (path !== options.unreadable) file(root, path, content);
  if (options.unreadable !== undefined) mkdirSync(join(root, options.unreadable), { recursive: true });
  git(root, "init", "-q", "-b", "main");
  git(root, "add", "--all");
  git(root, "commit", "-qm", "full Plants fixture");
  git(root, "switch", "-qc", "pull-request");
  file(root, "README.md", "A benign change in the pull request.\n");
  git(root, "add", "README.md");
  git(root, "commit", "-qm", "sample pull request change");
  const head = git(root, "rev-parse", "HEAD");
  git(root, "switch", "-q", "main");
  file(root, "main.txt", "A separate benign change on the base branch.\n");
  git(root, "add", "main.txt");
  git(root, "commit", "-qm", "sample base branch change");
  const base = git(root, "rev-parse", "HEAD");
  git(root, "merge", "-q", "--no-ff", "--no-edit", head);
  const checkout = checkedOut(root, git(root, "rev-parse", "HEAD"));
  const headCheckout = checkedOut(root, head);
  const structuralJob = successfulJob(11, "structural", "structural", head);
  const controlJob = successfulJob(12, "full-control", "full-control", head);
  const stagedOther = successfulJob(13, "staged-other", "staged", head);
  const stagedAxe = successfulJob(14, "staged-axe", "staged", head);
  const jobs = [structuralJob, controlJob, stagedOther, stagedAxe];
  const inventory = cases.filter(({ caseId }) => caseId !== options.missingCase);
  const expectedJobs = jobs.map(({ name, role }) => ({ name, role }));
  const records = (job: (plant: Case) => ReturnType<typeof successfulJob>) => inventory.map((plant) => {
    const folder = `gates/plants/${plant.caseId}/`;
    const inputs = [...files].filter(([path]) => path.startsWith(folder)).sort(([first], [second]) =>
      first === second ? 0 : first < second ? -1 : 1);
    const inputBytesDigest = digest(JSON.stringify(inputs.map(([path, text]) => [path, Buffer.byteLength(text), digest(text)])));
    return { ...caseReceipt(plant, job(plant), checkout, digest(JSON.stringify(inputs))), inputBytesDigest };
  });
  const tested = { repositoryId: 1001, workflow: ".github/workflows/plants-scaling-shadow.yml", runId, attempt,
    apiPrHead: head, pullRequests: [], pr: { number: 48, head, base }, checkout };
  const preparedWork = fixturePreparedWork(tested, inventory.filter(({ gate }) =>
    gate === "axe" || gate === "visual").map(({ caseId, kind }) => {
    const folder = `gates/plants/${caseId}/`;
    const inputs = [...files].filter(([path]) => path.startsWith(folder)).sort(([first], [second]) => first < second ? -1 : 1);
    return { caseId, earlyInputError: kind === "error", caseInputBytesDigest: digest(JSON.stringify(inputs.map(([path, text]) => [path, Buffer.byteLength(text), digest(text)]))) };
  }));
  const findings = options.structuralFindings ?? [];
  const evidence = {
    schema: "hosted-plants-verdict/v1",
    tested,
    preparedWork,
    plan: { expectedJobs, cases: inventory.map(({ caseId }) => caseId) },
    jobs,
    structural: { ...binding(structuralJob, checkout), inputDigests: {
      registry: digest(files.get(registryPath) ?? registry), workflow: digest(files.get(workflowPath) ?? workflow),
      contract: digest(files.get(contractPath) ?? contract),
    }, exit: findings.length === 0 ? 0 : 1, findings, unresolved: [] },
    control: records(() => controlJob),
    staged: records(({ gate }) => gate === "axe" ? stagedAxe : stagedOther),
  };
  return { root, evidence, headCheckout };
}

async function collectFixtureWork({ tested, preparedWork }: ReturnType<typeof fixture>["evidence"]) {
  const cases = new Map<string, CollectedBrowserWork>();
  for (const [index, row] of preparedWork.cases.entries()) {
    const { inventoryWitness, ...preparation } = row.preparation;
    const { repositoryId, workflow, apiPrHead, runId, attempt } = tested;
    const expected = {
      repositoryId, workflow, apiPrHead, runId, attempt,
      jobName: `discover-${row.caseId}`, uploadStep: "Upload discovery", artifactName: `inventory-${row.caseId}`,
    };
    const archive = discoveryZip(Buffer.from(JSON.stringify({
      ...inventoryWitness, runId, attempt, preparationId: preparation.id, preparationArchiveDigest: preparation.receipt.digest,
    })));
    const archiveDigest = `sha256:${createHash("sha256").update(archive).digest("hex")}`;
    const jobId = 3000 + index;
    const artifactId = 4000 + index;
    const stamp = "2026-01-15T01:02:00Z";
    const step = { name: expected.uploadStep, number: 1, started_at: stamp, completed_at: stamp,
      status: "completed", conclusion: "success" };
    const observations = {
      runAttempt: { id: runId, run_attempt: attempt, path: workflow, head_sha: apiPrHead, repository: { id: repositoryId } },
      jobs: [{ id: jobId, name: expected.jobName, run_id: runId, run_attempt: attempt, head_sha: apiPrHead,
        status: "completed", conclusion: "success", started_at: stamp, completed_at: stamp, steps: [step] }],
      artifacts: [{ id: artifactId, name: expected.artifactName, digest: archiveDigest, size_in_bytes: archive.length,
        expired: false, created_at: stamp, workflow_run: { id: runId, head_sha: apiPrHead, repository_id: repositoryId } }],
      uploadRecords: [{ source: { repositoryId, runId, attempt, jobId, stepNumber: step.number },
        artifactId, name: expected.artifactName, digest: archiveDigest }],
    };
    // These are the fixture's independent preparation and discovery transports. Neither reads a case result.
    const result = await collectPreparedPlantDiscovery({
      tested, discovery: expected, preparation, preparationJobs: preparedWork.jobs, casePlan: row,
      caseInputBytesDigest: preparation.caseInputBytesDigest,
    }, {
      metadata: () => Promise.resolve(observations),
      download: async function* () { yield await Promise.resolve(archive); },
    });
    if ("unresolved" in result) throw new Error(result.unresolved);
    cases.set(row.caseId, { tested, caseInputBytesDigest: preparation.caseInputBytesDigest, inventory: result.inventory,
      preparation: preparation.receipt, discovery: result.discovery });
  }
  return cases;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

const clean = { exit: 0, findings: [], unresolved: [] };

describe("hosted Plants verdict on a live tested checkout", () => {
  it("accepts complete clean, matching finding and verified early-error cases on the actual merge tree", async () => {
    const { root, evidence, headCheckout } = fixture();
    expect(evidence.tested.checkout.parents).toEqual([evidence.tested.pr.base, evidence.tested.apiPrHead]);
    expect(evidence.tested.checkout.commit).not.toBe(evidence.tested.apiPrHead);
    expect(evidence.tested.checkout.tree).not.toBe(headCheckout.tree);
    expect(await verifyHostedPlants(root, evidence)).toEqual(clean);
  });

  it("reduces complete collected browser work and verified early errors on the actual merge tree", async () => {
    const { root, evidence } = fixture();
    const collected = await collectFixtureWork(evidence);
    expect(collected.get("axe/pass-basic")?.inventory.keys).toEqual(["axe/pass-basic|sample|light", "axe/pass-basic|sample|dark"]);
    expect(collected.get("axe/fail-basic")?.inventory.keys).toEqual(["axe/fail-basic|sample|light", "axe/fail-basic|sample|dark"]);
    expect(collected.has("axe/error-basic")).toBe(false);
    expect(evidence.preparedWork.earlyInputCases).toEqual(expect.arrayContaining([expect.objectContaining({ caseId: "axe/error-basic" })]));
    expect(evidence.control.find(({ caseId }) => caseId === "axe/fail-basic")?.findings).toHaveLength(1);
    const collectedEvidence = { ...evidence, preparedWork: { ...evidence.preparedWork, jobs: [], cases: [] } };
    expect(await verifyHostedPlants(root, collectedEvidence, collected)).toEqual(clean);
    const { control, staged } = missedLintFinding(evidence);
    expect(await verifyHostedPlants(root, { ...collectedEvidence, control, staged }, collected))
      .toEqual({ exit: 1, findings: [missedLint], unresolved: [] });
  });

  it("reports an unknown on-disk gate directory with complete receipts for the registered cases", async () => {
    const finding = "gates/plants/extra-gate: plants: unknown-gate: plants of extra-gate, which has no registry entry";
    const { root, evidence } = fixture({ structuralFindings: [finding], change: (files) => {
      files.set("gates/plants/extra-gate/pass-basic/plant.json", JSON.stringify({ expect: "pass", why: "unregistered case" }));
    } });
    expect(await verifyHostedPlants(root, evidence)).toEqual({ exit: 1, findings: [finding], unresolved: [] });
  });

  it("reports a gate missing its last error descriptor with all remaining receipts complete", async () => {
    const missingCase = "lint/error-basic";
    const finding = "gates/plants/lint: plants: missing-plant: gate lint has no error plant";
    const { root, evidence } = fixture({ missingCase, structuralFindings: [finding], change: (files) => {
      files.delete(`gates/plants/${missingCase}/plant.json`);
    } });
    expect(await verifyHostedPlants(root, evidence)).toEqual({ exit: 1, findings: [finding], unresolved: [] });
  });

  it("reports the existing invalid-descriptor finding without treating that directory as executed", async () => {
    const path = "gates/plants/lint/fail-odd/plant.json";
    const finding = `${path}: plants: invalid-plant: a fail plant lists its findings`;
    const { root, evidence } = fixture({ structuralFindings: [finding], change: (files) => {
      files.set(path, JSON.stringify({ expect: "fail", why: "no findings" }));
    } });
    expect(await verifyHostedPlants(root, evidence)).toEqual({ exit: 1, findings: [finding], unresolved: [] });
  });

  it("retains the exact live CI contract drift finding alongside complete case evidence", async () => {
    const finding = `${contractPath}: plants: contract-required-count: Required check names is 15, expected 19`;
    const { root, evidence } = fixture({ structuralFindings: [finding], change: (files) => {
      files.set(contractPath, contract.replace("Required check names: 19", "Required check names: 15"));
    } });
    expect(await verifyHostedPlants(root, evidence)).toEqual({ exit: 1, findings: [finding], unresolved: [] });
  });

  it.each([registryPath, workflowPath, contractPath])("does not certify case receipts when the live input %s is missing", async (path) => {
    const { root, evidence } = fixture({ change: (files) => { files.delete(path); } });
    expect(await verifyHostedPlants(root, evidence)).toEqual({ exit: 2, findings: [],
      unresolved: [`plants: could not run: ${path} is missing; restore it from git`] });
  });

  it("reports an unreadable live contract as an inability to judge", async () => {
    const { root, evidence } = fixture({ unreadable: contractPath });
    const result = await verifyHostedPlants(root, evidence);
    expect(result).toMatchObject({ exit: 2, findings: [], unresolved: expect.arrayContaining([expect.stringContaining(contractPath)]) as unknown });
  });

  it("does not certify complete case receipts when the live registry cannot be used", async () => {
    const { root, evidence } = fixture({ change: (files) => { files.set(registryPath, "{}"); } });
    expect(await verifyHostedPlants(root, evidence)).toEqual({ exit: 2, findings: [],
      unresolved: ["plants: could not run: gates.json is not a list of gates; fix gates/gates.json"] });
  });

  it("rejects a full-control receipt for the bare PR head despite the matching API head and attempt", async () => {
    const { root, evidence, headCheckout } = fixture();
    const control = evidence.control.map((receipt) => receipt.caseId === "lint/pass-basic" ? { ...receipt, checkout: headCheckout } : receipt);
    expect(await verifyHostedPlants(root, { ...evidence, control })).toMatchObject({ exit: 2, findings: [],
      unresolved: expect.arrayContaining([expect.stringMatching(/lint\/pass-basic.*(?:checkout|tested (?:commit|tree))/i)]) as unknown });
  });

  it("rejects a full-control receipt from an earlier attempt despite otherwise matching inputs", async () => {
    const { root, evidence } = fixture();
    const control = evidence.control.map((receipt) => receipt.caseId === "lint/pass-basic" ? { ...receipt, attempt: attempt - 1 } : receipt);
    expect(await verifyHostedPlants(root, { ...evidence, control })).toMatchObject({ exit: 2, findings: [],
      unresolved: expect.arrayContaining([expect.stringMatching(/lint\/pass-basic.*attempt/i)]) as unknown });
  });

  it.each(["wrong", "missing", "stale readable digest"] as const)("rejects agreeing receipts with %s exact case bytes", async (variant) => {
    const { root, evidence } = fixture();
    const change = (receipt: (typeof evidence.control)[number]) => {
      if (receipt.caseId !== "lint/pass-basic") return receipt;
      if (variant === "stale readable digest") return { ...receipt, inputDigest: digest("other readable bytes") };
      return { ...receipt, inputBytesDigest: variant === "wrong" ? digest("other case bytes") : undefined };
    };
    expect(await verifyHostedPlants(root, {
      ...evidence, control: evidence.control.map(change), staged: evidence.staged.map(change),
    })).toMatchObject({ exit: 2, findings: [],
      unresolved: expect.arrayContaining([expect.stringMatching(/lint\/pass-basic.*(?:bytes|digest)/i)]) as unknown });
  });

  it("rejects a plausible full-control summary when the actual Axe stages and work outcomes are absent", async () => {
    const { root, evidence } = fixture();
    const control = evidence.control.map((receipt) => {
      if (receipt.caseId !== "axe/pass-basic") return receipt;
      const summary: Partial<typeof receipt> = { ...receipt };
      delete summary.reachedStages;
      delete summary.terminalStage;
      delete summary.work;
      return { ...summary, asExpected: true };
    });
    expect(await verifyHostedPlants(root, { ...evidence, control })).toMatchObject({ exit: 2, findings: [],
      unresolved: expect.arrayContaining([expect.stringMatching(/axe\/pass-basic.*(?:stage|work|observation)/i)]) as unknown });
  });

  it("reports a verified case mismatch at exit one with complete evidence", async () => {
    const { root, evidence } = fixture();
    const { control, staged } = missedLintFinding(evidence);
    expect(await verifyHostedPlants(root, { ...evidence, control, staged })).toEqual({ exit: 1, findings: [missedLint], unresolved: [] });
  });

  it("retains a verified finding at exit two with an independently absent Axe case and producer", async () => {
    const { root, evidence } = fixture();
    const { control, staged } = missedLintFinding(evidence);
    const jobs = evidence.jobs.filter(({ name }) => name !== "staged-axe");
    const received = staged.filter(({ caseId }) => !caseId.startsWith("axe/"));
    expect(await verifyHostedPlants(root, { ...evidence, control, staged: received, jobs })).toMatchObject({ exit: 2,
      findings: [missedLint], unresolved: expect.arrayContaining([expect.stringMatching(/staged-axe|axe\/pass-basic/)]) as unknown });
  });
});

const missedLint = "gates/plants/lint/fail-basic: plants: not-caught: expected exit 1 with the plant's 1 finding, got exit 0";

function missedLintFinding({ control, staged }: ReturnType<typeof fixture>["evidence"]) {
  const miss = (receipt: (typeof control)[number]) => receipt.caseId === "lint/fail-basic"
    ? { ...receipt, gateExit: 0, findings: [], stdout: ["lint: 1 file checked, no finding"] } : receipt;
  return { control: control.map(miss), staged: staged.map(miss) };
}
