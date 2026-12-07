import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compareMutationCompactShadow, provesFirstUseMeasurement } from "../bin/mutation-compact-shadow.ts";
import type { Arm, CompactComparisonPlan, HostedArtifact, HostedJob } from "../bin/mutation-compact-shadow.ts";

const sources = JSON.parse(readFileSync(new URL("./fixtures/mutation-compact-hosted-sources.json", import.meta.url), "utf8")) as
  readonly { name: string; head: string; base: string; tree: string }[];
const canvas = sources.find(({ name }) => name === "canvas");
if (canvas === undefined) throw new Error("The recorded canvas source is missing");

const pins: CompactComparisonPlan["pins"] = {
  repository: "Ocelle-HQ/ocelle-components", workflow: ".github/workflows/mutation-compact-shadow.yml",
  runId: "987", attempt: 2, prNumber: 46, prHead: "a".repeat(40), prBase: "b".repeat(40), merge: "c".repeat(40),
  sourceHead: canvas.head, sourceBase: canvas.base, sourceTree: canvas.tree, runtime: "fixture runner",
};
const canvasPath = "packages/elements/src/ocelle-workflow-canvas.ts";
const viewportPath = "packages/elements/src/workflow-canvas-viewport.ts";
const canvasRange = `${canvasPath}:511-540`;
const viewportRange = `${viewportPath}:391-420`;
const first: Arm = { name: "canvas-first", selectors: [canvasRange], ranges: [canvasRange], verdict: 0 };
const second: Arm = { name: "canvas-second", selectors: [viewportRange], ranges: [viewportRange], verdict: 0 };
const candidate: Arm = { name: "canvas-candidate", selectors: [canvasRange, viewportRange], ranges: [canvasRange, viewportRange], verdict: 0 };
const arms = [first, second, candidate];
const canvasTest = {
  file: "packages/elements/test/workflow-canvas.touch.test.ts",
  name: "pans in every direction, zooms both ways and fits from single native taps",
};
const viewportTest = {
  file: "packages/elements/test/workflow-canvas.test.ts",
  name: "places the original action in the narrow overlap of two curved host clips",
};

const start = { line: 511, column: 0 };
const canvasMutant = {
  path: canvasPath, status: "Killed", mutatorName: "StringLiteral", replacement: "changed",
  location: { start, end: { line: 511, column: 4 } }, static: true, coveredBy: [canvasTest],
};
const viewportMutant = {
  ...canvasMutant, path: viewportPath, static: false, coveredBy: [viewportTest],
  location: { start: { line: 391, column: 0 }, end: { line: 391, column: 4 } },
};

const plan: CompactComparisonPlan = {
  pins, arms,
  witnesses: [
    { mutantPath: canvasPath, static: true, testFile: canvasTest.file, testName: canvasTest.name },
    { mutantPath: viewportPath, testFile: viewportTest.file, testName: viewportTest.name },
  ],
};

function receipt(arm: Arm, mutants: readonly unknown[], elapsedMs: number, totalMs: number, zeroEntries: readonly string[] = []) {
  return {
    arm: arm.name, pins, selectors: arm.selectors, ranges: arm.ranges, configuration: "stryker.elements.config.json", testSelection: "full",
    baseline: { tests: 20, elapsedMs }, totalMs, mutants, verdict: arm.verdict, zeroEntries,
  };
}

function hosted(entries: readonly Arm[]) {
  const jobs: HostedJob[] = entries.map(({ name }, index) => ({
    name, id: index + 10, attempt: pins.attempt, status: "completed", conclusion: "success",
    elapsedMs: 100 + index * 100, run_id: Number(pins.runId), head_sha: pins.prHead, run_attempt: pins.attempt,
  }));
  const artifacts: HostedArtifact[] = entries.map(({ name }, index) => ({
    name: `mutation-compact-${name}-${String(pins.attempt)}`, id: index + 50, runId: pins.runId, expired: false,
  }));
  return { jobs, artifacts };
}

const controlFirst = receipt(first, [canvasMutant], 60, 90);
const controlSecond = receipt(second, [viewportMutant], 100, 150);
const compacted = receipt(candidate, [viewportMutant, canvasMutant], 150, 220);
const receipts = [controlFirst, controlSecond, compacted];
const { jobs, artifacts } = hosted(arms);
const counts = { controls: 160, candidate: 150 };

describe("Mutation comparison with independently timed hosted arms", () => {
  it("joins each receipt to its own job even when the hosted inventory order differs", () => {
    expect(compareMutationCompactShadow(plan, receipts, [...jobs].reverse(), [...artifacts].reverse())).toMatchObject({
      matched: true, verdict: 0, baselineMs: counts,
    });
    expect(compareMutationCompactShadow(plan, receipts, jobs, artifacts)).toMatchObject({
      matched: true, verdict: 0, baselineMs: counts,
    });
  });

  it.each([
    ["jobs", [...jobs, ...hosted([{ ...first, name: "extra" }]).jobs.map((job) => ({ ...job, id: 90 }))], artifacts],
    ["artifacts", jobs, [...artifacts, ...hosted([{ ...first, name: "extra" }]).artifacts.map((artifact) => ({ ...artifact, id: 91 }))]],
  ] as const)("rejects extra %s when every required arm is already accounted for", (_kind, actualJobs, actualArtifacts) => {
    expect(compareMutationCompactShadow(plan, receipts, actualJobs, actualArtifacts)).toEqual({ matched: false, reason: "hosted" });
  });

  it.each([0, 1.5, Number.MAX_SAFE_INTEGER + 1])("rejects nonpositive or unsafe job and artifact ID %s independently", (id) => {
    const badJobs = jobs.map((job) => job.name === first.name ? { ...job, id } : job);
    const badArtifacts = artifacts.map((artifact, index) => index === 0 ? { ...artifact, id } : artifact);
    expect(compareMutationCompactShadow(plan, receipts, badJobs, artifacts)).toEqual({ matched: false, reason: "hosted" });
    expect(compareMutationCompactShadow(plan, receipts, jobs, badArtifacts)).toEqual({ matched: false, reason: "hosted" });
  });

  it.each([
    ["attempt bucket", { attempt: 1 }], ["raw attempt", { run_attempt: 1 }], ["run ID", { run_id: 988 }],
    ["PR head", { head_sha: "d".repeat(40) }], ["unfinished job", { status: "in_progress" }],
    ["failed job", { conclusion: "failure" }], ["unavailable elapsed time", { elapsedMs: null }],
  ] as const)("rejects a job whose %s disagrees with the otherwise complete hosted inventory", (_kind, fields) => {
    const rejected = jobs.map((job) => job.name === first.name ? { ...job, ...fields } : job);
    expect(compareMutationCompactShadow(plan, receipts, rejected, artifacts)).toEqual({ matched: false, reason: "hosted" });
  });

  it.each([
    ["expired", { expired: true }], ["from another run", { runId: "988" }],
  ] as const)("rejects an artifact marked %s even when its job succeeded", (_kind, fields) => {
    const rejected = artifacts.map((artifact, index) => index === 0 ? { ...artifact, ...fields } : artifact);
    expect(compareMutationCompactShadow(plan, receipts, jobs, rejected)).toEqual({ matched: false, reason: "hosted" });
  });

  it("rejects two jobs for one required arm even when the planned arm itself is repeated", () => {
    const repeatedPlan = { ...plan, arms: [first, first, candidate] };
    const repeatedJobs = jobs.map((job) => job.name === second.name ? { ...job, name: first.name } : job);
    const repeatedUploads = artifacts.map((artifact, index) => index === 1 ? {
      ...artifact, name: `mutation-compact-${first.name}-${String(pins.attempt)}`,
    } : artifact);
    expect(compareMutationCompactShadow(repeatedPlan, receipts, repeatedJobs, artifacts)).toEqual({ matched: false, reason: "hosted" });
    expect(compareMutationCompactShadow(repeatedPlan, receipts, jobs, repeatedUploads)).toEqual({ matched: false, reason: "hosted" });
    expect(compareMutationCompactShadow(repeatedPlan, receipts, jobs, artifacts)).toEqual({ matched: false, reason: "receipts" });
  });

  it("rejects extra receipts and duplicate receipts before assessing their individual provenance", () => {
    const invalidFirst = { ...controlFirst, pins: { ...pins, runtime: "a different runner" } };
    expect(compareMutationCompactShadow(plan, [...receipts, { ...controlFirst, arm: "extra" }], jobs, artifacts))
      .toEqual({ matched: false, reason: "receipts" });
    expect(compareMutationCompactShadow(plan, [invalidFirst, controlFirst, compacted], jobs, artifacts))
      .toEqual({ matched: false, reason: "receipts" });
  });

  it.each([
    ["an array", Object.assign([], compacted)],
    ["a function", Object.assign(() => undefined, compacted)],
  ] as const)("requires a receipt record even when %s carries all receipt fields", (_kind, other) => {
    expect(compareMutationCompactShadow(plan, [controlFirst, controlSecond, other], jobs, artifacts))
      .toEqual({ matched: false, reason: "receipts" });
  });

  it("rejects a two-arm plan before validating its receipts", () => {
    const shortPlan = { ...plan, arms: [first, candidate] };
    const inventory = hosted(shortPlan.arms);
    const invalid = { ...controlFirst, pins: { ...pins, runtime: "a different runner" } };
    expect(compareMutationCompactShadow(shortPlan, [invalid, compacted], inventory.jobs, inventory.artifacts))
      .toEqual({ matched: false, reason: "receipts" });
  });

  it("rejects four separately attested arms despite a matching first three inventories", () => {
    const third = { ...candidate, name: "preview" };
    const longPlan = { ...plan, arms: [first, second, third, candidate] };
    const inventory = hosted(longPlan.arms);
    expect(compareMutationCompactShadow(longPlan, [
      controlFirst, controlSecond, { ...compacted, arm: third.name }, compacted,
    ], inventory.jobs, inventory.artifacts)).toEqual({ matched: false, reason: "receipts" });
  });

  it.each(["canvas-control", "canvas-candidate-archive"])("requires the last arm %s to end with the candidate designation", (name) => {
    const other = { ...candidate, name };
    const renamedPlan = { ...plan, arms: [first, second, other] };
    const inventory = hosted(renamedPlan.arms);
    expect(compareMutationCompactShadow(renamedPlan, [controlFirst, controlSecond, { ...compacted, arm: name }], inventory.jobs, inventory.artifacts))
      .toEqual({ matched: false, reason: "receipts" });
  });

  it("rejects a receipt whose valid observed outcome disagrees with its planned outcome", () => {
    const requiringFailure = { ...plan, arms: [{ ...first, verdict: 1 as const }, second, candidate] };
    expect(compareMutationCompactShadow(requiringFailure, receipts, jobs, artifacts)).toEqual({ matched: false, reason: "verdict" });
  });

  it.each([first.name, second.name])("compares the initial test count for %s independently of the other control", (arm) => {
    const inconsistent = receipts.map((row) => row.arm === arm ? { ...row, baseline: { ...row.baseline, tests: 21 } } : row);
    expect(compareMutationCompactShadow(plan, inconsistent, jobs, artifacts)).toEqual({ matched: false, reason: "verdict" });
  });

  it("rejects the unanimous zero-entry sample despite complete hosted witnesses for the invocation", () => {
    const empty = receipts.map((row) => ({ ...row, mutants: [], zeroEntries: row.selectors }));
    expect(compareMutationCompactShadow({ ...plan, witnesses: [] }, empty, jobs, artifacts)).toEqual({ matched: false, reason: "verdict" });
  });
});

describe("Mutation comparison ranges and coverage evidence", () => {
  it.each([
    ["a null position", null],
    ["a missing line", { column: 0 }],
    ["a string line", { line: "511", column: 0 }],
    ["a fractional line", { line: 511.5, column: 0 }],
    ["a string column", { line: 511, column: "0" }],
    ["a fractional column", { line: 511, column: 0.5 }],
    ["a negative column", { line: 511, column: -1 }],
  ] as const)("rejects %s in a mutant position within an otherwise valid declaration", (_kind, point) => {
    const invalid = { ...canvasMutant, location: { start: point, end: { line: 512, column: 2 } } };
    expect(compareMutationCompactShadow(plan, [controlFirst, controlSecond, { ...compacted, mutants: [invalid, viewportMutant] }], jobs, artifacts))
      .toEqual({ matched: false, reason: "inventory" });
  });

  it("rejects line zero even when the mutation arguments appear to include it", () => {
    const range = `${canvasPath}:0-540`;
    const firstAtZero = { ...first, ranges: [range] };
    const invalid = { ...canvasMutant, location: { ...canvasMutant.location, start: { line: 0, column: 0 } } };
    expect(compareMutationCompactShadow({ ...plan, arms: [firstAtZero, second, candidate] }, [
      { ...controlFirst, ranges: [range], mutants: [invalid] }, controlSecond, compacted,
    ], jobs, artifacts)).toEqual({ matched: false, reason: "inventory" });
  });

  it.each([`extra line\n${canvasRange}`, `${canvasRange}.backup`, "range unavailable"])("requires the entire effective range %j to parse", (range) => {
    const invalid = { ...first, ranges: [range] };
    expect(compareMutationCompactShadow({ ...plan, arms: [invalid, second, candidate] }, [
      { ...controlFirst, ranges: invalid.ranges }, controlSecond, compacted,
    ], jobs, artifacts)).toEqual({ matched: false, reason: "inventory" });
  });

  it.each([
    ["an unselected path", { path: "packages/elements/src/unrelated.ts" }],
    ["a start below the range", { location: { start: { line: 510, column: 0 }, end: { line: 512, column: 0 } } }],
    ["an end above the range", { location: { start, end: { line: 541, column: 0 } } }],
  ] as const)("rejects a mutant with %s before checking parity", (_label, variation) => {
    expect(compareMutationCompactShadow(plan, [
      { ...controlFirst, mutants: [{ ...canvasMutant, ...variation }] }, controlSecond, compacted,
    ], jobs, artifacts)).toEqual({ matched: false, reason: "inventory" });
  });

  it("rejects a mutant placed in the selected range of a different file", () => {
    const inOtherRange = { ...canvasMutant, location: viewportMutant.location };
    expect(compareMutationCompactShadow(plan, [
      controlFirst, controlSecond, { ...compacted, mutants: [inOtherRange, viewportMutant] },
    ], jobs, artifacts)).toEqual({ matched: false, reason: "inventory" });
  });

  it.each([
    ["exact point", { start, end: start }],
    ["end column below the start column on a later line", { start: { line: 511, column: 8 }, end: { line: 512, column: 0 } }],
  ] as const)("accepts %s within the exact scoped mutation range", (_label, location) => {
    const observed = { ...canvasMutant, location };
    expect(compareMutationCompactShadow(plan, [
      { ...controlFirst, mutants: [observed] }, controlSecond, { ...compacted, mutants: [viewportMutant, observed] },
    ], jobs, artifacts)).toMatchObject({ matched: true, verdict: 0, baselineMs: counts });
  });

  it.each([`label\n${canvasRange}`, `${canvasRange}.backup`])("retains the whole literal selector %j as a separate zero entry", (literal) => {
    const mixed = { ...first, selectors: [canvasRange, literal] };
    const reported = { ...controlFirst, selectors: mixed.selectors, zeroEntries: [literal] };
    expect(compareMutationCompactShadow({ ...plan, arms: [mixed, second, candidate] }, [
      reported, controlSecond, compacted,
    ], jobs, artifacts)).toMatchObject({ matched: true, verdict: 0, baselineMs: counts });
  });

  it("requires a static coverage witness from the requested path even when a different mutant has the same test", () => {
    const wrongOwnCoverage = { ...canvasMutant, static: false, coveredBy: [] };
    const otherPath = { ...viewportMutant, static: true, coveredBy: [viewportTest, canvasTest] };
    expect(compareMutationCompactShadow(plan, [
      controlFirst, controlSecond, { ...compacted, mutants: [wrongOwnCoverage, otherPath] },
    ], jobs, artifacts)).toEqual({ matched: false, reason: "coverage" });
  });

  it.each([
    ["the same test observed only dynamically", { static: false }],
    ["a static observation with no matching test", { coveredBy: [viewportTest] }],
  ] as const)("rejects %s on the correct path when the required evidence is static and named", (_label, fields) => {
    expect(compareMutationCompactShadow(plan, [
      controlFirst, controlSecond, { ...compacted, mutants: [viewportMutant, { ...canvasMutant, ...fields }] },
    ], jobs, artifacts)).toEqual({ matched: false, reason: "coverage" });
  });
});

describe("Mutation and first-use inventories with equivalent collation", () => {
  const composed = "é";
  const decomposed = "e\u0301";

  it("matches differently ordered, separately retained mutant keys including duplicate exact keys", () => {
    const one = { ...canvasMutant, replacement: composed };
    const two = { ...canvasMutant, replacement: decomposed };
    expect(compareMutationCompactShadow(plan, [
      { ...controlFirst, mutants: [one, two, one] }, controlSecond, { ...compacted, mutants: [viewportMutant, two, one, one] },
    ], jobs, artifacts)).toMatchObject({ matched: true, verdict: 0, baselineMs: counts });
    expect(compareMutationCompactShadow(plan, [
      { ...controlFirst, mutants: [one, two, one] }, controlSecond, { ...compacted, mutants: [viewportMutant, two, two, one] },
    ], jobs, artifacts)).toEqual({ matched: false, reason: "parity" });
  });

  it.each([
    [composed, decomposed, "capture"],
    [decomposed, composed, "capture"],
  ])("accepts unique first-use jobs in independently observed order for %s and %s", (one, two, third) => {
    expect(provesFirstUseMeasurement({
      previousEvidence: false, completePlan: true, expectedEligibilityJobs: [one, two, third],
      observedEligibilityJobs: [third, two, one],
    })).toBe(true);
  });
});

describe("Mutation and first-use inventories with a strict superset", () => {
  it("rejects a remaining candidate occurrence after consuming every control mutant", () => {
    expect(compareMutationCompactShadow(plan, receipts, jobs, artifacts)).toMatchObject({
      matched: true, verdict: 0, baselineMs: counts,
    });

    const additionalOccurrence = { ...canvasMutant };
    const supersets = [controlFirst, controlSecond, { ...compacted, mutants: [...compacted.mutants, additionalOccurrence] }];
    expect(compareMutationCompactShadow(plan, supersets, jobs, artifacts)).toEqual({ matched: false, reason: "parity" });
  });

  it("rejects an extra observed job after matching every expected first-use job", () => {
    const expectedEligibilityJobs = [
      "canvas-first", "canvas-second", "canvas-candidate", "chrome-first",
      "chrome-second", "chrome-candidate", "button-first", "button-second",
    ];
    const observedEligibilityJobs = [...expectedEligibilityJobs].reverse();
    const measurement = { previousEvidence: false, completePlan: true, expectedEligibilityJobs, observedEligibilityJobs };
    expect(provesFirstUseMeasurement(measurement)).toBe(true);

    expect(provesFirstUseMeasurement({ ...measurement, observedEligibilityJobs: [...observedEligibilityJobs, "extra-capture"] })).toBe(false);
  });
});
