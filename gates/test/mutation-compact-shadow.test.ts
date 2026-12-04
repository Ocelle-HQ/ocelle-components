import { assert, describe, expect, it } from "vitest";
import { compareMutationCompactShadow, provesFirstUseMeasurement } from "../bin/mutation-compact-shadow.ts";
import type { CompactComparisonPlan, HostedArtifact, HostedJob } from "../bin/mutation-compact-shadow.ts";

const a = "packages/elements/src/a.ts";
const b = "packages/elements/src/b.ts";
const staticTest = { file: "packages/elements/test/element.test.ts", name: "checks the initial value" };
const touchTest = { file: "packages/elements/test/element.touch.test.ts", name: "checks the exposed result" };

function receiptFixture() {
  const pins: CompactComparisonPlan["pins"] = {
    repository: "Ocelle-HQ/ocelle-components", workflow: ".github/workflows/mutation-compact-shadow.yml",
    runId: "123", attempt: 2, prHead: "head", prBase: "pr-base", merge: "merge", sourceHead: "source",
    sourceBase: "source-base", sourceTree: "source-tree", runtime: "pinned runner",
  };
  const expected: CompactComparisonPlan = {
    pins,
    arms: [
      { name: "first", selectors: [a], ranges: [a + ":2-6", a + ":12-15"], verdict: 1 },
      { name: "second", selectors: [b], ranges: [b + ":1-1"], verdict: 0 },
      { name: "candidate", selectors: [a, b], ranges: [a + ":2-6", a + ":12-15", b + ":1-1"], verdict: 1 },
    ],
    witnesses: [
      { mutantPath: a, static: true, testFile: staticTest.file, testName: staticTest.name },
      { mutantPath: b, testFile: touchTest.file, testName: touchTest.name },
    ],
  };
  const survivor = {
    path: a, status: "Survived", mutatorName: "StringLiteral", replacement: "",
    location: { start: { line: 12, column: 0 }, end: { line: 12, column: 2 } },
    static: true, coveredBy: [staticTest],
  };
  const killed = {
    ...survivor, path: b, status: "Killed", static: false,
    location: { start: { line: 1, column: 0 }, end: { line: 1, column: 2 } },
    coveredBy: [touchTest],
  };
  const inventories = [[survivor], [killed], [killed, survivor]];
  const receipts = expected.arms.map((arm, index) => ({
    arm: arm.name, pins, selectors: arm.selectors, ranges: arm.ranges, verdict: arm.verdict,
    configuration: "stryker.elements.config.json", testSelection: "full",
    baseline: { tests: 20, elapsedMs: 200 }, totalMs: 400,
    mutants: inventories[index] ?? [], zeroEntries: [],
  }));
  const jobs: HostedJob[] = expected.arms.map(({ name }, index) => ({
    name, id: index + 10, attempt: pins.attempt, status: "completed", conclusion: "success", elapsedMs: 500,
  }));
  const artifacts: HostedArtifact[] = expected.arms.map(({ name }, index) => ({
    name: `mutation-compact-${name}-${String(pins.attempt)}`, id: index + 50, runId: pins.runId, expired: false,
  }));
  return { expected, receipts, jobs, artifacts, survivor, killed };
}

describe("mutation compaction comparison", () => {
  it("matches exact arms and full test counts while preserving a blocking surviving mutant", () => {
    const { expected, receipts, jobs, artifacts } = receiptFixture();
    expect(compareMutationCompactShadow(expected, receipts, jobs, artifacts)).toMatchObject({
      matched: true, verdict: 1, baselineMs: { controls: 400, candidate: 200 },
    });
  });

  it.each([
    ["missing hunk", [a + ":2-6", b + ":1-1"]],
    ["widened gap", [a + ":2-15", b + ":1-1"]],
  ])("rejects a %s in actual mutation arguments when requested selectors still match", (_description, ranges) => {
    const { expected, receipts, jobs, artifacts } = receiptFixture();
    const [first, second, candidate] = receipts;
    expect(compareMutationCompactShadow(expected, [first, second, { ...candidate, ranges }], jobs, artifacts))
      .toMatchObject({ matched: false, reason: "selection" });
  });

  it("rejects a stale attempt or missing current hosted job even when receipts claim completion", () => {
    const { expected, receipts, jobs, artifacts } = receiptFixture();
    const stale = jobs.map((job) => ({ ...job, attempt: 1 }));
    expect(compareMutationCompactShadow(expected, receipts, stale, artifacts)).toMatchObject({ matched: false, reason: "hosted" });
    expect(compareMutationCompactShadow(expected, receipts, jobs.slice(1), artifacts)).toMatchObject({ matched: false, reason: "hosted" });
  });

  it("rejects duplicate or expired current artifacts", () => {
    const { expected, receipts, jobs, artifacts } = receiptFixture();
    const [first, ...rest] = artifacts;
    assert.isDefined(first);
    const duplicate = [...artifacts, { ...first, id: 100 }];
    const expired = [{ ...first, expired: true }, ...rest];
    expect(compareMutationCompactShadow(expected, receipts, jobs, duplicate)).toMatchObject({ matched: false, reason: "hosted" });
    expect(compareMutationCompactShadow(expected, receipts, jobs, expired)).toMatchObject({ matched: false, reason: "hosted" });
  });

  it("rejects a mismatched arm runtime, missing coverage witness or changed mutant status", () => {
    const { expected, receipts, jobs, artifacts, survivor, killed } = receiptFixture();
    const [first, second, candidate] = receipts;
    expect(compareMutationCompactShadow(expected, [first, second, { ...candidate, pins: { ...expected.pins, runtime: "wrong" } }], jobs, artifacts))
      .toMatchObject({ matched: false, reason: "provenance" });
    expect(compareMutationCompactShadow(expected, [first, second, { ...candidate, mutants: [survivor, { ...killed, coveredBy: [] }] }], jobs, artifacts))
      .toMatchObject({ matched: false, reason: "coverage" });
    expect(compareMutationCompactShadow(expected, [first, second, { ...candidate, mutants: [survivor, { ...killed, status: "CompileError" }] }], jobs, artifacts))
      .toMatchObject({ matched: false, reason: "parity" });
  });

  it("distinguishes complete first-use evidence from a paired or exact-repeat sample", () => {
    const measured = {
      previousEvidence: false, completePlan: true,
      expectedEligibilityJobs: ["parallel control", "verification"],
      observedEligibilityJobs: ["verification", "parallel control"],
    };
    expect(provesFirstUseMeasurement(measured)).toBe(true);
    expect(provesFirstUseMeasurement({ ...measured, completePlan: false })).toBe(false);
    expect(provesFirstUseMeasurement({ ...measured, previousEvidence: true })).toBe(false);
    expect(provesFirstUseMeasurement({ ...measured, observedEligibilityJobs: ["verification"] })).toBe(false);
    expect(provesFirstUseMeasurement({ ...measured, observedEligibilityJobs: ["verification", "verification"] })).toBe(false);
  });
});
