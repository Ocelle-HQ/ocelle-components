import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { derivePreparedCaseWork, partitionsPreparedCaseWork, planHostedPlants } from "../lib/plants-hosted-plan.ts";

const digest = (text: string): string => createHash("sha256").update(text).digest("hex");
const checkout = { commit: "a".repeat(40), tree: "b".repeat(40), parents: ["c".repeat(40), "d".repeat(40)] };
const tested = {
  repositoryId: 42,
  workflow: ".github/workflows/plants-scaling-shadow.yml",
  runId: 701,
  attempt: 2,
  apiPrHead: "d".repeat(40),
  pullRequests: [],
  pr: { number: 214, head: "d".repeat(40), base: "c".repeat(40) },
  checkout,
};
const visualCase = "visual/pass-repository";
const axeCase = "axe/fail-unlabelled-button";
const ownedStory = "base-styles--base-page";
const omittedStory = "scope-proof--benign-story";
const axeStory = "unlabelled--button";
const themes = ["light", "dark"] as const;
const captureRuns = ["run-1", "run-2"] as const;
const visualKey = (caseId: string, story: string, theme: string, run: string): string => `${caseId}|${story}|${theme}|docker|${run}`;
const visualKeys = (story: string): string[] => themes.flatMap((theme) => captureRuns.map((run) => visualKey(visualCase, story, theme, run)));
const axeKeys = themes.map((theme) => `${axeCase}|${axeStory}|${theme}`);
const owned = visualKeys(ownedStory);
const omitted = visualKeys(omittedStory);
const axeFindings = themes.map((theme) => `${axeStory}/${theme}: axe: button-name: critical: #plant-unlabelled`);
const axeBlocker = themes.map((theme) => `${axeStory}/${theme}: axe: empty: the story root renders no content`);
const limit = 1_000_000;

interface Assignment {
  readonly lane: string;
  readonly keys: readonly string[];
}

const ordinaryAssignments: Assignment[] = [
  { lane: "visual-1", keys: owned },
  { lane: "visual-empty", keys: [] },
  { lane: "axe-1", keys: axeKeys },
];

function job(id: number, name: string, role: string) {
  return {
    id, name, role, headSha: tested.apiPrHead, runId: tested.runId, attempt: tested.attempt,
    status: "completed", conclusion: "success",
    startedAt: "2026-12-04T06:00:00Z", completedAt: "2026-12-04T06:01:00Z",
    upload: { artifactId: id + 900, digest: digest(name) },
  };
}

function bound(producer: ReturnType<typeof job>) {
  return {
    checkout, runId: producer.runId, attempt: producer.attempt, jobId: producer.id,
    artifactId: producer.upload.artifactId, digest: producer.upload.digest,
  };
}

function preparation(id: string, producer: ReturnType<typeof job>, storyIds: readonly string[]) {
  const inputDigest = digest(`${id} post-overlay input`);
  return {
    id,
    producer: producer.name,
    receipt: bound(producer),
    compressedBytes: 32_768,
    verifiedCompressedBytes: 32_768,
    inputDigest,
    index: { v: 5, entries: Object.fromEntries(storyIds.map((story) => [story, { id: story, type: "story" }])) },
    inventoryWitness: {
      schema: "hosted-plants-build-inventory/v1", source: "independent-post-overlay-discovery",
      checkout, inputDigest, storyIds: [...storyIds], complete: true,
    },
  };
}

function manifest(producer: ReturnType<typeof job>, preparations: readonly ReturnType<typeof preparation>[], assignments: readonly Assignment[]) {
  const planDigest = digest(JSON.stringify(assignments));
  const body = {
    schema: "hosted-plants-assignment/v1",
    checkout, runId: tested.runId, attempt: tested.attempt, planDigest, plannerJobId: producer.id,
    preparations: preparations.map((entry) => ({
      id: entry.id, archive: entry.receipt, compressedBytes: entry.compressedBytes, inputDigest: entry.inputDigest,
      indexDigest: digest(JSON.stringify(entry.index)),
    })),
    assignments,
  };
  const bytes = JSON.stringify(body);
  return {
    artifactId: producer.upload.artifactId,
    jobId: producer.id,
    size: Buffer.byteLength(bytes, "utf8"),
    digest: digest(bytes),
    bytes,
  };
}

function axeObservation(key: string) {
  return {
    key, outcome: "evaluated",
    rendered: { empty: false, closed: [], outside: [] },
    evaluation: {
      violations: [{ id: "button-name", impact: "critical", nodes: [{ target: ["#plant-unlabelled"] }] }],
      incomplete: [],
    },
  };
}

function evidence() {
  const visualPreparation = job(21, "prepare-visual", "preparation");
  const axePreparation = job(22, "prepare-axe", "preparation");
  const planner = job(23, "plan-browser-work", "second-planner");
  const visualControl = job(24, "full-visual", "full-control");
  const axeControl = job(25, "full-axe", "full-control");
  const visualWorker = job(26, "staged-visual", "staged");
  const axeWorker = job(27, "staged-axe", "staged");
  const omittedVerifier = job(28, "prove-visual-omissions", "omitted-proof");
  const visual = preparation("visual-build", visualPreparation, [ownedStory, omittedStory]);
  const axe = preparation("axe-build", axePreparation, [axeStory]);
  const preparations = [visual, axe];
  const assignmentManifest = manifest(planner, preparations, ordinaryAssignments);
  const boundPlanner = {
    ...planner,
    upload: { artifactId: assignmentManifest.artifactId, digest: assignmentManifest.digest },
  };
  const visualResult = {
    caseId: visualCase, inputDigest: visual.inputDigest,
    gateExit: 0, findings: [], notes: [], stdout: [], stderr: [],
    reachedStages: ["inputs", "capture"], terminalStage: "capture",
  };
  const axeResult = {
    caseId: axeCase, inputDigest: axe.inputDigest,
    gateExit: 1, findings: axeFindings, notes: [], stdout: axeFindings, stderr: [],
    reachedStages: ["inputs", "audit", "evaluate"], terminalStage: "evaluate",
  };
  const visualWork = [...owned, ...omitted].map((key) => ({ key, outcome: "captured" }));
  const axeWork = axeKeys.map(axeObservation);
  return {
    schema: "hosted-plants-plan/v1",
    tested,
    jobs: [visualPreparation, axePreparation, boundPlanner, visualControl, axeControl, visualWorker, axeWorker, omittedVerifier],
    preparations: [visual, axe] as const,
    plan: {
      cases: [
        { caseId: visualCase, role: "visual", preparationId: visual.id, scheduledKeys: owned, omittedKeys: omitted },
        { caseId: axeCase, role: "axe", preparationId: axe.id, scheduledKeys: axeKeys, omittedKeys: [] },
      ],
      lanes: [
        { lane: "visual-1", preparationId: visual.id, maxKeys: 4 },
        { lane: "visual-empty", preparationId: visual.id, maxKeys: 4, empty: true },
        { lane: "axe-1", preparationId: axe.id, maxKeys: 2 },
      ],
      laneLimit: 40,
      maxJobOutputBytes: limit,
      maxWorkflowOutputBytes: 50_000_000,
      maxProducingJobs: 40,
    },
    control: [
      { ...visualResult, ...bound(visualControl), work: visualWork },
      { ...axeResult, ...bound(axeControl), work: axeWork },
    ] as const,
    staged: [
      { ...visualResult, ...bound(visualWorker), work: visualWork.slice(0, owned.length) },
      { ...axeResult, ...bound(axeWorker), work: axeWork },
    ] as const,
    omitted: omitted.map((key) => ({
      caseId: visualCase, key, outcome: "captured", checkout,
      inputDigest: visual.inputDigest, closureDigest: digest("visual closure"),
      baselineDigest: digest("baseline input"), pinsDigest: digest("capture pins"), isolationDigest: digest("capture isolation"),
      provenance: bound(visualControl), independentlyVerifiedBy: bound(omittedVerifier),
    })),
    closure: {
      caseId: visualCase, inputDigest: visual.inputDigest, digest: digest("visual closure"),
      baselineDigest: digest("baseline input"), pinsDigest: digest("capture pins"), isolationDigest: digest("capture isolation"),
    },
    assignmentManifest,
    auxiliaryOutputs: {},
  };
}

type Fixture = ReturnType<typeof evidence>;
type ReviewPlan = ReturnType<typeof planHostedPlants>;

function withManifest(input: Fixture, assignments: readonly Assignment[]): Fixture {
  const planner = input.jobs.find(({ role }) => role === "second-planner");
  if (planner === undefined) throw new Error("test fixture must define the second planner");
  const assignmentManifest = manifest(planner, input.preparations, assignments);
  return {
    ...input,
    assignmentManifest,
    jobs: input.jobs.map((entry) => entry.id === planner.id
      ? { ...entry, upload: { artifactId: assignmentManifest.artifactId, digest: assignmentManifest.digest } }
      : entry),
  };
}

function jsonOutput(result: ReviewPlan, name: string): unknown {
  const value = result.outputs[name];
  return value === undefined ? undefined : JSON.parse(value) as unknown;
}

function visualDispatch(input: Fixture) {
  const result = planHostedPlants(input);
  return { assignments: result.assignments, unresolved: result.unresolved, findings: jsonOutput(result, "findings") };
}

function rejectedVisual(reason: string) {
  return { assignments: [{ lane: "axe-1", keys: axeKeys }], unresolved: [reason], findings: axeFindings };
}

describe("prepared Plants case work inventory", () => {
  it("derives full case-qualified Visual and Axe keys without reading observations", () => {
    const { tested: source, jobs, preparations: [visual, axe], plan } = evidence();
    const [visualPlan, axePlan] = plan.cases;
    expect(derivePreparedCaseWork(source, jobs, visual, visualPlan)).toEqual({ caseId: visualCase, keys: [...owned, ...omitted] });
    expect(derivePreparedCaseWork(source, jobs, axe, axePlan)).toEqual({ caseId: axeCase, keys: axeKeys });
  });

  it("derives both Visual engines and capture roles but excludes docs entries", () => {
    const { tested: source, jobs, preparations: [visual], plan } = evidence();
    const [visualPlan] = plan.cases;
    const doc = { id: "scope-proof--docs", type: "docs" };
    const preparation = { ...visual, index: { ...visual.index, entries: { ...visual.index.entries, [doc.id]: doc } } };
    const engines = ["docker", "podman"];
    const expected = [ownedStory, omittedStory].flatMap((story) =>
      themes.flatMap((theme) => engines.flatMap((engine) =>
        captureRuns.map((run) => `${visualCase}|${story}|${theme}|${engine}|${run}`),
      )),
    );
    expect(derivePreparedCaseWork(source, jobs, preparation, { ...visualPlan, engines })).toEqual({ caseId: visualCase, keys: expected });
  });

  it("rejects a diminished index, a wrong preparation and a mismatched producer receipt", () => {
    const { tested: source, jobs, preparations: [visual, axe], plan } = evidence();
    const [visualPlan] = plan.cases;
    const diminished = { ...visual, index: { ...visual.index, entries: { [ownedStory]: { id: ownedStory, type: "story" } } } };
    const mismatched = { ...visual, receipt: { ...visual.receipt, jobId: axe.receipt.jobId } };
    expect(() => derivePreparedCaseWork(source, jobs, diminished, visualPlan)).toThrow("prepared index does not match complete inventory");
    expect(() => derivePreparedCaseWork(source, jobs, axe, visualPlan)).toThrow("browser case references a different preparation");
    expect(() => derivePreparedCaseWork(source, jobs, mismatched, visualPlan)).toThrow("preparation was uploaded by a different job");
  });

  it("requires a complete disjoint scheduled and omitted partition of the independently derived keys", () => {
    const { tested: source, jobs, preparations: [visual], plan } = evidence();
    const [visualPlan] = plan.cases;
    const inventory = derivePreparedCaseWork(source, jobs, visual, visualPlan);
    expect(partitionsPreparedCaseWork(inventory, owned, omitted)).toBe(true);
    expect(partitionsPreparedCaseWork(inventory, owned, omitted.slice(1))).toBe(false);
    expect(partitionsPreparedCaseWork(inventory, owned, [...owned.slice(0, 1), ...omitted.slice(1)])).toBe(false);
    expect(partitionsPreparedCaseWork(inventory, owned, [...axeKeys.slice(0, 1), ...omitted.slice(1)])).toBe(false);
  });
});

describe("hosted Plants scope and browser evidence", () => {
  it("assigns the actual owned keys once, verifies four omitted contributions and declares an empty lane", () => {
    const result = planHostedPlants(evidence());
    expect({ assignments: result.assignments, unresolved: result.unresolved }).toEqual({
      assignments: ordinaryAssignments,
      unresolved: [],
    });
    expect(jsonOutput(result, "matrix")).toEqual({ include: [{ lane: "visual-1" }, { lane: "axe-1" }] });
    expect(jsonOutput(result, "findings")).toEqual(axeFindings);
  });

  it.each([
    { missing: "scheduled execution", reason: "visual/pass-repository: missing scheduled observation" },
    { missing: "omitted proof", reason: "visual/pass-repository: missing omitted observation proof" },
    { missing: "disjoint ownership", reason: "visual/pass-repository: observation counted twice" },
    { missing: "current closure", reason: "visual/pass-repository: omitted observation closure differs" },
  ])("withholds only the visual lane when $missing cannot be proved", ({ missing, reason }) => {
    const input = evidence();
    const [visual, axe] = input.staged;
    const [proof] = input.omitted;
    if (proof === undefined) throw new Error("test fixture must have an omitted contribution");
    const scheduled = missing === "scheduled execution" ? visual.work.slice(1) : visual.work;
    const work = missing === "disjoint ownership" ? [...scheduled, { key: proof.key, outcome: "captured" }] : scheduled;
    const omittedProof = missing === "omitted proof" ? input.omitted.slice(1) : input.omitted;
    const closure = missing === "current closure" ? { ...input.closure, digest: digest("changed closure") } : input.closure;
    expect(visualDispatch({ ...input, staged: [{ ...visual, work }, axe], omitted: omittedProof, closure }))
      .toEqual(rejectedVisual(reason));
  });

  it("rejects a nonempty authenticated build index shorter than the independent inventory", () => {
    const input = evidence();
    const [visual, axe] = input.preparations;
    const entries = { [ownedStory]: { id: ownedStory, type: "story" } };
    const archiveDigest = digest("authenticated archive with a truncated index");
    const truncated = { ...visual, index: { v: 5, entries }, receipt: { ...visual.receipt, digest: archiveDigest } };
    const jobs = input.jobs.map((entry) => entry.name === visual.producer
      ? { ...entry, upload: { ...entry.upload, digest: archiveDigest } }
      : entry);
    expect(visualDispatch(withManifest({ ...input, jobs, preparations: [truncated, axe] }, ordinaryAssignments)))
      .toEqual(rejectedVisual("visual/pass-repository: prepared index does not match complete inventory"));
  });

  it("rejects absent Axe evaluation arrays while preserving a complete independent Visual assignment", () => {
    const input = evidence();
    const [visual, axe] = input.staged;
    const result = planHostedPlants({
      ...input,
      staged: [visual, { ...axe, work: axeKeys.map((key) => ({
        key, outcome: "evaluated", rendered: { empty: false, closed: [], outside: [] },
      })) }],
    });
    expect(result.assignments).toEqual(ordinaryAssignments.slice(0, 2));
    expect(result.unresolved).toEqual(["axe/fail-unlabelled-button: evaluated observation has no Axe result arrays"]);
  });

  it("accepts explicit empty Axe arrays and distinguishes a verified pre-audit blocker", () => {
    const input = evidence();
    const [visual, axe] = input.staged;
    const [controlVisual, controlAxe] = input.control;
    const cleanAxe = {
      gateExit: 0, findings: [], stdout: [],
      work: axeKeys.map((key) => ({
        key, outcome: "evaluated", rendered: { empty: false, closed: [], outside: [] }, evaluation: { violations: [], incomplete: [] },
      })),
    };
    const blockedAxe = {
      gateExit: 1, findings: axeBlocker, stdout: axeBlocker, reachedStages: ["inputs", "audit"],
      terminalStage: "pre-audit-blocker", work: axeKeys.map((key) => ({
        key, outcome: "pre-audit-blocker", rendered: { empty: true, closed: [], outside: [] },
      })),
    };
    const clean = planHostedPlants({ ...input, control: [controlVisual, { ...controlAxe, ...cleanAxe }], staged: [visual, { ...axe, ...cleanAxe }] });
    const blocked = planHostedPlants({ ...input, control: [controlVisual, { ...controlAxe, ...blockedAxe }], staged: [visual, { ...axe, ...blockedAxe }] });
    expect({ assignments: clean.assignments, unresolved: clean.unresolved, findings: jsonOutput(clean, "findings") })
      .toEqual({ assignments: ordinaryAssignments, unresolved: [], findings: [] });
    expect({ assignments: blocked.assignments, unresolved: blocked.unresolved, findings: jsonOutput(blocked, "findings") })
      .toEqual({ assignments: ordinaryAssignments, unresolved: [], findings: axeBlocker });
  });

  it("rejects a claimed pre-audit blocker without a supported render observation", () => {
    const input = evidence();
    const [visual, axe] = input.staged;
    const result = planHostedPlants({
      ...input,
      staged: [visual, {
        ...axe, reachedStages: ["inputs", "audit"], terminalStage: "pre-audit-blocker",
        work: axeKeys.map((key) => ({ key, outcome: "pre-audit-blocker", rendered: { empty: false, closed: [], outside: [] } })),
      }],
    });
    expect(result.assignments).toEqual(ordinaryAssignments.slice(0, 2));
    expect(result.unresolved).toEqual(["axe/fail-unlabelled-button: pre-audit blocker lacks a matching render observation"]);
  });
});

function bulkEvidence() {
  const input = evidence();
  const baselineNames = readdirSync(new URL("../../storybook/baselines/", import.meta.url));
  const storyIds = baselineNames.filter((name) => name.endsWith(".light.png")).map((name) => name.slice(0, -".light.png".length)).sort();
  const source = job(51, "prepare-large-visual", "preparation");
  const planner = job(52, "plan-large-browser-work", "second-planner");
  const full = job(53, "full-large-visual", "full-control");
  const worker = job(54, "staged-large-visual", "staged");
  const prepared = preparation("large-visual-build", source, storyIds);
  const cases = Array.from({ length: 10 }, (_, index) => `visual/planner-fixture-${String(index + 1).padStart(2, "0")}`);
  const assignments = cases.flatMap((caseId) => themes.flatMap((theme) => captureRuns.map((run) => ({
    lane: `${caseId.slice("visual/".length)}-${theme}-${run}`,
    caseId,
    keys: storyIds.map((story) => visualKey(caseId, story, theme, run)),
  }))));
  const exactAssignments = assignments.map(({ lane, keys }) => ({ lane, keys }));
  const assignmentManifest = manifest(planner, [prepared], exactAssignments);
  const observedCases = cases.map((caseId) => {
    const keys = assignments.filter((entry) => entry.caseId === caseId).flatMap((entry) => entry.keys);
    return {
      caseId, inputDigest: prepared.inputDigest, gateExit: 0, findings: [], notes: [], stdout: [], stderr: [],
      reachedStages: ["inputs", "capture"], terminalStage: "capture", work: keys.map((key) => ({ key, outcome: "captured" })),
    };
  });
  return {
    storyIds,
    exactAssignments,
    input: {
      ...input,
      jobs: [source, { ...planner, upload: { artifactId: assignmentManifest.artifactId, digest: assignmentManifest.digest } }, full, worker],
      preparations: [prepared],
      plan: {
        ...input.plan,
        cases: observedCases.map(({ caseId, work }) => ({
          caseId, role: "visual", preparationId: prepared.id, scheduledKeys: work.map(({ key }) => key), omittedKeys: [],
        })),
        lanes: assignments.map(({ lane, keys, caseId }) => ({ lane, caseId, preparationId: prepared.id, maxKeys: keys.length })),
      },
      control: observedCases.map((entry) => ({ ...entry, ...bound(full) })),
      staged: observedCases.map((entry) => ({ ...entry, ...bound(worker) })),
      omitted: [],
      closure: undefined,
      assignmentManifest,
    },
  };
}

describe("hosted Plants prepared dispatch", () => {
  it("keeps the bound tested merge distinct from the authoritative API PR head", () => {
    const input = evidence();
    const result = planHostedPlants(input);
    expect(jsonOutput(result, "dispatch")).toMatchObject({
      schema: "hosted-plants-dispatch/v1", tested, planDigest: digest(JSON.stringify(ordinaryAssignments)),
      manifest: {
        artifactId: input.assignmentManifest.artifactId,
        size: input.assignmentManifest.size,
        digest: input.assignmentManifest.digest,
      },
    });
  });

  it.each([
    { drift: "tested checkout", reason: "visual/pass-repository: preparation has the wrong tested checkout" },
    { drift: "API head", reason: "visual/pass-repository: preparation job has the wrong API PR head" },
    { drift: "attempt", reason: "visual/pass-repository: preparation job has the wrong attempt" },
    { drift: "producer", reason: "visual/pass-repository: preparation was uploaded by a different job" },
    { drift: "terminal state", reason: "visual/pass-repository: preparation job did not complete successfully" },
  ])("withholds the prepared visual lane on a mismatched $drift", ({ drift, reason }) => {
    const input = evidence();
    const [visual, axe] = input.preparations;
    const jobs = input.jobs.map((entry) => {
      if (entry.name !== visual.producer) return entry;
      if (drift === "API head") return { ...entry, headSha: tested.checkout.commit };
      if (drift === "attempt") return { ...entry, attempt: tested.attempt - 1 };
      if (drift === "terminal state") return { ...entry, conclusion: "failure" };
      return entry;
    });
    const receipt = drift === "tested checkout"
      ? { ...visual.receipt, checkout: { ...checkout, commit: tested.pr.head, parents: [] } }
      : drift === "producer" ? { ...visual.receipt, jobId: axe.receipt.jobId } : visual.receipt;
    expect(visualDispatch(withManifest({ ...input, jobs, preparations: [{ ...visual, receipt }, axe] }, ordinaryAssignments)))
      .toEqual(rejectedVisual(reason));
  });

  it("rejects an authenticated manifest that reverses the two lanes' work", () => {
    const input = evidence();
    const wrongLanes = [
      { lane: "visual-1", keys: axeKeys },
      { lane: "visual-empty", keys: [] },
      { lane: "axe-1", keys: owned },
    ];
    const result = planHostedPlants(withManifest(input, wrongLanes));
    expect(result.assignments).toEqual([]);
    expect(result.unresolved).toEqual(["assignment manifest does not match the verified lane keys"]);
  });

  it("rejects a dispatch whose approved digest does not identify the immutable manifest bytes", () => {
    const input = evidence();
    const result = planHostedPlants({
      ...input,
      assignmentManifest: { ...input.assignmentManifest, digest: digest("other assignment manifest") },
    });
    expect(result.assignments).toEqual([]);
    expect(result.unresolved).toEqual(["assignment manifest digest does not match the prepared dispatch"]);
  });

  it("preserves 17,800 exact keys across 40 lanes while emitting only compact workflow dispatch", () => {
    const { input, storyIds, exactAssignments } = bulkEvidence();
    const keys = exactAssignments.flatMap(({ keys }) => keys);
    expect({ storyCount: storyIds.length, keys: keys.length, distinct: new Set(keys).size, lanes: exactAssignments.length }).toEqual({
      storyCount: 445, keys: 17_800, distinct: 17_800, lanes: 40,
    });
    expect(Buffer.byteLength(JSON.stringify({ matrix: { include: exactAssignments } }), "utf16le")).toBeGreaterThan(limit);
    const result = planHostedPlants(input);
    expect({ assignments: result.assignments, unresolved: result.unresolved }).toEqual({ assignments: exactAssignments, unresolved: [] });
    expect(jsonOutput(result, "matrix")).toEqual({ include: exactAssignments.map(({ lane }) => ({ lane })) });
    expect(jsonOutput(result, "dispatch")).toMatchObject({
      planDigest: digest(JSON.stringify(exactAssignments)),
      manifest: {
        artifactId: input.assignmentManifest.artifactId,
        size: input.assignmentManifest.size,
        digest: input.assignmentManifest.digest,
      },
    });
    const published = JSON.stringify(result.outputs);
    expect(Buffer.byteLength(published, "utf16le")).toBeLessThanOrEqual(limit);
    expect(published).not.toContain(keys[0]);
  });

  it("rejects the valid 40-lane dispatch when the configured matrix cap is 39", () => {
    const { input } = bulkEvidence();
    const result = planHostedPlants({ ...input, plan: { ...input.plan, laneLimit: 39 } });
    expect(result.assignments).toEqual([]);
    expect(result.unresolved).toEqual(["browser matrix has 40 jobs, exceeding the lane limit of 39"]);
  });

  it("rejects 257 nonempty browser jobs even if the configured lane cap is higher", () => {
    const { input, exactAssignments } = bulkEvidence();
    const [first, ...assignments] = exactAssignments;
    const [firstLane, ...lanes] = input.plan.lanes;
    const planner = input.jobs.find(({ role }) => role === "second-planner");
    if (first === undefined || firstLane === undefined || planner === undefined) throw new Error("large fixture lacks its first lane or planner");
    const split = Array.from({ length: 218 }, (_, band) => ({
      lane: `${first.lane}-${String(band)}`,
      keys: first.keys.filter((_, index) => index % 218 === band),
    }));
    const assignmentManifest = manifest(planner, input.preparations, [...split, ...assignments]);
    const jobs = input.jobs.map((entry) => entry.id === planner.id
      ? { ...entry, upload: { artifactId: assignmentManifest.artifactId, digest: assignmentManifest.digest } }
      : entry);
    const plan = {
      ...input.plan, laneLimit: 300,
      lanes: [...split.map(({ lane, keys }) => ({ ...firstLane, lane, maxKeys: keys.length })), ...lanes],
    };
    const result = planHostedPlants({ ...input, jobs, plan, assignmentManifest });
    expect(result.assignments).toEqual([]);
    expect(result.unresolved).toEqual(["browser matrix has 257 jobs, exceeding the platform limit of 256"]);
  });

  it("accounts for UTF-16 supplementary characters across auxiliary output values at a valid lane count", () => {
    const input = evidence();
    const ascii = "a".repeat(250_000);
    const supplementary = "🚀".repeat(250_000);
    const accepted = planHostedPlants({ ...input, auxiliaryOutputs: { details: ascii } });
    const rejected = planHostedPlants({ ...input, auxiliaryOutputs: { details: supplementary } });
    expect(Buffer.byteLength(JSON.stringify({ details: supplementary }), "utf16le")).toBeGreaterThan(limit);
    expect({ assignments: accepted.assignments, unresolved: accepted.unresolved }).toEqual({ assignments: ordinaryAssignments, unresolved: [] });
    expect(accepted.outputs.details).toBe(ascii);
    expect(rejected.assignments).toEqual([]);
    expect(rejected.unresolved).toEqual(["serialized job outputs exceed 1000000 UTF-16 bytes"]);
  });

  it("rejects output allocations that exceed the combined workflow budget", () => {
    const input = evidence();
    const result = planHostedPlants({ ...input, plan: { ...input.plan, maxProducingJobs: 51 } });
    expect(result.assignments).toEqual([]);
    expect(result.unresolved).toEqual(["workflow output allocation exceeds 50000000 UTF-16 bytes"]);
  });
});
