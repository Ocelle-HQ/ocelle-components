import { afterEach, assert, describe, expect, it } from "vitest";
import { compareMutationCompactShadow, provesFirstUseMeasurement } from "../bin/mutation-compact-shadow.ts";
import type { CompactComparisonPlan, HostedArtifact, HostedJob } from "../bin/mutation-compact-shadow.ts";
import { hostedFixture } from "./fixtures/mutation-compact-hosted.ts";
import { cleanUp } from "./integration/workspace.ts";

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
  const jobs = expected.arms.map(({ name }, index) => ({
    name, id: index + 10, attempt: pins.attempt, status: "completed", conclusion: "success", elapsedMs: 500,
    run_id: Number(pins.runId), head_sha: pins.prHead, run_attempt: pins.attempt,
  })) satisfies HostedJob[];
  const artifacts: HostedArtifact[] = expected.arms.map(({ name }, index) => ({
    name: `mutation-compact-${name}-${String(pins.attempt)}`, id: index + 50, runId: pins.runId, expired: false,
  }));
  return { expected, receipts, jobs, artifacts, survivor, killed };
}

afterEach(cleanUp);

describe("mutation compaction comparison", () => {
  it("matches exact arms and full test counts while preserving a blocking surviving mutant", async () => {
    const { expected, receipts, jobs, artifacts } = receiptFixture();
    expect(compareMutationCompactShadow(expected, receipts, jobs, artifacts)).toMatchObject({
      matched: true, verdict: 1, baselineMs: { controls: 400, candidate: 200 },
    });

    const hosted = hostedFixture();
    const valid = await hosted.compare(hosted.jobs);
    expect(valid.stderr).toEqual([]);
    expect(valid.code).toBe(0);
    expect(JSON.parse(valid.stdout.join("\n"))).toMatchObject({
      results: [{ matched: true }, { matched: true }, { matched: true }],
      firstUseMeasured: false, promotionEligible: false,
    });

    const [first, second, candidate, ...remaining] = hosted.jobs;
    assert.isDefined(first);
    assert.isDefined(second);
    assert.isDefined(candidate);
    const wrongRun = 551;
    const wrongHead = "d".repeat(40);
    const rejected = await hosted.compare([
      { ...first, run_id: wrongRun }, { ...second, head_sha: wrongHead }, { ...candidate, run_attempt: undefined }, ...remaining,
    ]);
    expect(rejected.stderr).toEqual([]);
    expect(rejected.code).toBe(2);
    expect(JSON.parse(rejected.stdout.join("\n"))).toMatchObject({
      histories: [
        { name: first.name, attempt: 1, jobs: [{ id: first.id, run_id: wrongRun, elapsedMs: null }] },
        { name: second.name, attempt: 1, jobs: [{ id: second.id, head_sha: wrongHead, elapsedMs: null }] },
        { name: candidate.name, attempt: 1, jobs: [{ id: candidate.id, run_attempt: null, elapsedMs: null }] },
        ...remaining.map(({ name }) => ({ name, attempt: 1 })),
      ],
      results: [{ matched: false, reason: "hosted" }, { matched: true }, { matched: true }],
      firstUseMeasured: false, promotionEligible: false,
    });
  }, 20_000);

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

  it.each([
    ["conflicting run", { run_id: 999 }],
    ["absent head", { head_sha: null }],
    ["conflicting raw attempt", { run_attempt: 1 }],
  ])("rejects a %s despite the expected attempt bucket", (_label, identity) => {
    const { expected, receipts, jobs, artifacts } = receiptFixture();
    const [first, ...remaining] = jobs;
    assert.isDefined(first);
    expect(compareMutationCompactShadow(expected, receipts, [{ ...first, ...identity }, ...remaining], artifacts).matched).toBe(false);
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

describe("mutation compaction verdict evidence", () => {
  it.each(["Survived", "NoCoverage"])("rejects matching exit-zero arms containing a %s mutant", (status) => {
    const { expected, receipts, jobs, artifacts } = receiptFixture();
    const passingPlan: CompactComparisonPlan = { ...expected, arms: expected.arms.map((arm) => ({ ...arm, verdict: 0 })) };
    const claimedPassing = receipts.map((receipt) => ({
      ...receipt, verdict: 0, mutants: receipt.mutants.map((mutant) => mutant.path === a ? { ...mutant, status } : mutant),
    }));
    expect(compareMutationCompactShadow(passingPlan, claimedPassing, jobs, artifacts))
      .toEqual({ matched: false, reason: "verdict" });
  });

  it("rejects an exit-one control without a blocking mutant when the other control really blocks", () => {
    const { expected, receipts, jobs, artifacts } = receiptFixture();
    const blockingPlan: CompactComparisonPlan = { ...expected, arms: expected.arms.map((arm) => ({ ...arm, verdict: 1 })) };
    const claimedBlocking = receipts.map((receipt) => ({
      ...receipt, verdict: 1, mutants: receipt.mutants.map((mutant) => ({ ...mutant, status: mutant.path === a ? "Killed" : "Survived" })),
    }));
    expect(compareMutationCompactShadow(blockingPlan, claimedBlocking, jobs, artifacts))
      .toEqual({ matched: false, reason: "verdict" });
  });
});

describe("historical Mutation button evidence", () => {
  it("uses exact Git requests and authenticates both attempts before computing the margin", async () => {
    const fixture = hostedFixture(2);
    const valid = await fixture.compare(fixture.jobs);
    const single = hostedFixture();
    const diagnostic = await single.compare(single.jobs.map((job) => job.name === "button-first" ? { ...job, completed_at: "invalid" } : job));
    const matchedSingle = await single.compare(single.jobs);
    expect({
      code: valid.code,
      comparison: JSON.parse(valid.stdout.join("\n")) as unknown,
      executable: [...new Set(fixture.gitRequests().map(({ executable }) => executable))],
      invalidTiming: JSON.parse(diagnostic.stdout.join("\n")) as unknown,
      single: JSON.parse(matchedSingle.stdout.join("\n")) as unknown,
      distinct: provesFirstUseMeasurement({
        previousEvidence: false, completePlan: true, expectedEligibilityJobs: ["e\u0301", "é"], observedEligibilityJobs: ["é", "e\u0301"],
      }),
      duplicates: provesFirstUseMeasurement({
        previousEvidence: false, completePlan: true, expectedEligibilityJobs: ["e\u0301", "é"], observedEligibilityJobs: ["é", "é"],
      }),
    }).toMatchObject({
      code: 0,
      comparison: { results: [{ matched: true }, { matched: true }, { matched: true, slowestMs: 20_000, marginMs: 2_670_000, headroom: true }],
        firstUseMeasured: false, promotionEligible: false },
      executable: ["/usr/bin/git"],
      invalidTiming: { histories: expect.arrayContaining([{ name: "button-first", attempt: 1, jobs: [expect.objectContaining({ elapsedMs: null })] }]) as unknown },
      single: { results: [{ matched: true }, { matched: true }, { matched: true, headroom: false }] },
      distinct: true,
      duplicates: false,
    });
  });

  it.each(["blocking gate", "missing receipt", "missing job", "duplicate job", "duplicate artifact", "failed job", "cancelled job", "stale receipt", "expired artifact"] as const)(
    "rejects %s in the earlier attempt despite passing current receipts",
    async (fault) => {
      const fixture = hostedFixture(2);
      const [original] = fixture.history;
      assert.isDefined(original);
      const earlier = original.find(({ name }) => name === "button-first");
      const artifact = fixture.artifacts.find(({ name }) => name === "mutation-compact-button-first-1");
      assert.isDefined(earlier);
      assert.isDefined(artifact);
      let jobs: readonly (typeof original)[number][] = original;
      let artifacts = fixture.artifacts;
      if (fault === "blocking gate") fixture.changeReceipt(earlier.name, 1, (receipt) => ({
        ...receipt, verdict: 1, mutants: (receipt.mutants as readonly Record<string, unknown>[]).map((mutant) => ({ ...mutant, status: "Survived" })),
      }));
      if (fault === "missing receipt") fixture.removeReceipt(earlier.name, 1);
      if (fault === "missing job") jobs = original.filter(({ id }) => id !== earlier.id);
      if (fault === "duplicate job") jobs = [...original, { ...earlier, id: 500 }];
      if (fault === "duplicate artifact") artifacts = [...artifacts, { ...artifact, id: 501 }];
      if (fault === "failed job" || fault === "cancelled job") jobs = original.map((job) => job.id === earlier.id
        ? { ...job, conclusion: fault === "failed job" ? "failure" : "cancelled" } : job);
      if (fault === "stale receipt") fixture.changeReceipt(earlier.name, 1, (receipt) => ({
        ...receipt, pins: { ...receipt.pins as Record<string, unknown>, attempt: 2 },
      }));
      if (fault === "expired artifact") artifacts = artifacts.map((upload) => upload.id === artifact.id ? { ...upload, expired: true } : upload);

      const result = await fixture.compare(fixture.jobs, [jobs], artifacts);
      expect({ code: result.code, report: JSON.parse(result.stdout.join("\n")) as unknown }).toMatchObject({
        code: 2,
        report: {
          histories: expect.arrayContaining([{ name: earlier.name, attempt: 1, jobs: jobs.filter(({ name }) => name === earlier.name)
            .map((job) => expect.objectContaining({ id: job.id, conclusion: job.conclusion, elapsedMs: 20_000 }) as unknown) }]) as unknown,
          results: [{ matched: true }, { matched: true }, expect.objectContaining({
            matched: false, reason: "button", history: expect.arrayContaining([expect.objectContaining({
              arm: earlier.name, attempt: 1, problem: expect.any(String) as unknown,
              verdict: fault === "blocking gate" ? 1 : null,
            })]) as unknown,
          })],
        },
      });
    },
  );
});
