import { afterEach, assert, describe, expect, it } from "vitest";
import { compareMutationCompactShadow, provesFirstUseMeasurement } from "../bin/mutation-compact-shadow.ts";
import type { CompactComparisonPlan, HostedArtifact, HostedJob } from "../bin/mutation-compact-shadow.ts";
import { commandFixture, hostedFixture } from "./fixtures/mutation-compact-hosted.ts";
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

const matrixArms = [
  { name: "canvas-first", head: "6a6d74c246e3d64e3470f3d71e7c52c569db8f29", minutes: 75 },
  { name: "canvas-second", head: "6a6d74c246e3d64e3470f3d71e7c52c569db8f29", minutes: 75 },
  { name: "canvas-candidate", head: "6a6d74c246e3d64e3470f3d71e7c52c569db8f29", minutes: 75 },
  { name: "chrome-first", head: "f44991a3c626614aa9ff20adc5128c7112a4e699", minutes: 75 },
  { name: "chrome-second", head: "f44991a3c626614aa9ff20adc5128c7112a4e699", minutes: 75 },
  { name: "chrome-candidate", head: "f44991a3c626614aa9ff20adc5128c7112a4e699", minutes: 75 },
  { name: "button-first", head: "89648311c0db43152ac59b97aeeaef3dd8c82c58", minutes: 45 },
  { name: "button-second", head: "89648311c0db43152ac59b97aeeaef3dd8c82c58", minutes: 45 },
];

const receiptPrefix = "mutation shadow receipt: ";
const collectDiagnostic = "first note\n\nlast note\n";
const collectSourceOutput = "first finding\n\nlast finding\n";
const collectPayload = { configuration: "stryker.elements.config.json", testSelection: "full", verdict: 7, arm: "forged-arm", pins: { wrong: true } };

describe("advisory Mutation command in the ordinary Gate project", () => {
  it("uses process arguments to produce every historical arm with its original pin and limit", async () => {
    const fixture = commandFixture();
    const { scopePathspecs } = await import("../lib/mutation/ranges.ts");
    const result = await fixture.run(undefined, { argv: ["matrix", fixture.runtime] });
    expect([result.code, result.stdout, result.stderr]).toEqual([0, `${JSON.stringify(matrixArms)}\n`, ""]);
    expect(result.requests.map(({ executable, encoding, maxBuffer }) => [executable, encoding, maxBuffer])).toEqual(
      Array.from({ length: 11 }, () => ["/usr/bin/git", "utf8", 16 * 1024 * 1024]),
    );
    expect(result.requests.map(({ args }) => args.slice(0, 4))).toEqual([
      ["rev-parse", "HEAD"], ["show", "-s", "--format=%P", fixture.inputs.GITHUB_SHA],
      ...fixture.sources.flatMap(({ head, base }) => [
        ["rev-parse", `${head}^{tree}`], ["merge-base", "--is-ancestor", base, head], ["diff", "--unified=0", "--no-color", "--no-ext-diff"],
      ]),
    ]);
    expect(result.requests.filter(({ args }) => args[0] === "diff").map(({ args }) => args.slice(4))).toEqual(
      fixture.sources.map(({ base, head }) => [base, head, "--", ...scopePathspecs]),
    );
  });

  it.each([
    { args: ["matrix"], diagnostic: "a measured runtime is required" },
    { args: ["unknown", "runtime"], diagnostic: "expected compact shadow matrix, collect, or compare" },
    { args: ["compare", "runtime"], diagnostic: "expected compact shadow matrix, collect, or compare" },
    { args: ["collect", "runtime"], diagnostic: "expected compact shadow matrix, collect, or compare" },
    { args: ["collect", "runtime", "canvas-first"], diagnostic: "expected compact shadow matrix, collect, or compare" },
    { args: ["collect", "runtime", "canvas-first", "checkout"], diagnostic: "expected compact shadow matrix, collect, or compare" },
  ])("rejects incomplete or unknown command $args without touching Git", async ({ args, diagnostic }) => {
    const fixture = commandFixture();
    const result = await fixture.run(args);
    expect(result).toEqual({ code: 2, stdout: "", stderr: `${diagnostic}\n`, requests: [], spawned: [] });
  });

  it.each([
    ["GITHUB_SHA", "", "missing workflow input GITHUB_SHA"],
    ["PR_HEAD", undefined, "missing workflow input PR_HEAD"],
    ["PR_BASE", "other", "the checkout is not the event's tested pull request merge"],
    ["GITHUB_REPOSITORY", "Different/repository", "pull request event pins differ"],
    ["PR_NUMBER", "47", "pull request event pins differ"],
    ["PR_NUMBER", "046", "invalid numeric workflow input"],
    ["GITHUB_RUN_ID", "9007199254740992", "invalid numeric workflow input"],
    ["GITHUB_RUN_ATTEMPT", "0", "invalid numeric workflow input"],
  ] as const)("rejects mismatched or malformed %s %s", async (variable, value, diagnostic) => {
    const fixture = commandFixture();
    const result = await fixture.run(["matrix", fixture.runtime], { env: { [variable]: value } });
    expect([result.code, result.stdout, result.stderr, result.spawned]).toEqual([2, "", `${diagnostic}\n`, []]);
  });

  it.each([
    { event: {}, diagnostic: "pull request event pins differ" },
    { event: { pull_request: { number: 46, head: { sha: "wrong" } } }, diagnostic: "pull request event pins differ" },
    { event: { pull_request: { number: 46, head: { sha: "a".repeat(40), repo: { full_name: "Ocelle-HQ/ocelle-components" } } } }, diagnostic: "pull request event pins differ" },
    { event: { pull_request: { number: 46, head: { sha: "a".repeat(40), repo: { full_name: "Ocelle-HQ/ocelle-components" } }, base: { sha: "b".repeat(40), repo: { full_name: "Different/repository" } } } }, diagnostic: "pull request event pins differ" },
    { event: { pull_request: { number: 46, head: { sha: "a".repeat(40), repo: { full_name: "Different/repository" } }, base: { sha: "b".repeat(40), repo: { full_name: "Ocelle-HQ/ocelle-components" } } } }, diagnostic: "pull request event pins differ" },
  ])("rejects independently malformed same-repository event evidence $event", async ({ event, diagnostic }) => {
    const fixture = commandFixture();
    fixture.put("event.json", event);
    const result = await fixture.run(["matrix", fixture.runtime]);
    expect([result.code, result.stdout, result.stderr]).toEqual([2, "", `${diagnostic}\n`]);
  });

  it.each([
    { subject: "checked-out candidate", command: ["rev-parse", "HEAD"], diagnostic: "the checkout is not the event's tested pull request merge" },
    { subject: "historical source tree", command: ["rev-parse", "6a6d74c246e3d64e3470f3d71e7c52c569db8f29^{tree}"], diagnostic: "historical source tree differs" },
    { subject: "historical source ancestry", command: ["merge-base", "--is-ancestor"], diagnostic: "fixture base is not an ancestor" },
    { subject: "historical standard selection", command: ["diff", "--unified=0"], diagnostic: "changed shard plan for canvas" },
  ])("fails closed when the $subject changes", async ({ command, diagnostic }) => {
    const fixture = commandFixture();
    const result = await fixture.run(["matrix", fixture.runtime], { git: (request, fallback) => {
      if (!command.every((value, i) => request.args[i] === value)) return fallback();
      if (command[0] === "merge-base") throw new Error(diagnostic);
      return "";
    } });
    expect([result.code, result.stdout, result.stderr]).toEqual([2, "", `${diagnostic}\n`]);
  });

  it.each([0, 1])("collects a completed child exit %i as its exact verdict without exposing the receipt line", async (status) => {
    const fixture = commandFixture();
    const child = { status, stdout: collectSourceOutput, stderr: `first note\n${receiptPrefix}${JSON.stringify(collectPayload)}\n\nlast note\n` };
    const result = await fixture.run(fixture.collectArgs, { child });
    expect([result.code, result.stdout, result.stderr]).toEqual([0, collectSourceOutput, collectDiagnostic]);
    expect(result.spawned).toEqual([{
      executable: process.execPath, args: [expect.stringMatching(/\/gates\/bin\/mutation\.ts$/u) as unknown, "--root", fixture.collectRoot,
        "--base", fixture.canvas.base, "--shadow-compact-elements", "--files", "packages/elements/src/ocelle-workflow-canvas.ts:511-540"],
      cwd: fixture.collectRoot, encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
    }]);
    expect(result.requests.filter(({ cwd }) => cwd === fixture.collectRoot).map(({ args }) => args)).toEqual([
      ["rev-parse", "HEAD"], ["rev-parse", "HEAD^{tree}"], ["status", "--porcelain", "--untracked-files=no"],
      ["status", "--porcelain", "--untracked-files=no"],
    ]);
    expect(fixture.collected()).toBe(`${JSON.stringify({ ...collectPayload, verdict: status, arm: "canvas-first", pins: {
      repository: "Ocelle-HQ/ocelle-components", workflow: ".github/workflows/mutation-compact-shadow.yml", runId: "987",
      attempt: 1, prNumber: 46, prHead: "a".repeat(40), prBase: "b".repeat(40), merge: "c".repeat(40), runtime: fixture.runtime,
      sourceHead: fixture.canvas.head, sourceBase: fixture.canvas.base, sourceTree: fixture.canvas.tree,
    } })}\n`);
  });

  it.each([
    { fault: "no completed receipt", status: 0, body: "", diagnostic: "sample did not produce one completed full report" },
    { fault: "two completed receipts", status: 0, body: `${receiptPrefix}{}\n${receiptPrefix}{}\n`, diagnostic: "sample did not produce one completed full report" },
    { fault: "exit 2 with a receipt", status: 2, body: `${receiptPrefix}{}\n`, diagnostic: "sample did not produce one completed full report" },
    { fault: "signal exit with a receipt", status: null, body: `${receiptPrefix}{}\n`, diagnostic: "sample did not produce one completed full report" },
    { fault: "non-object receipt", status: 0, body: `${receiptPrefix}null\n`, diagnostic: "sample produced malformed data or changed tracked inputs" },
    { fault: "spawn error", status: null, body: "", error: new Error("fixture spawn failed"), diagnostic: "fixture spawn failed" },
  ])("rejects $fault instead of writing collection evidence", async ({ body, status, diagnostic, ...failure }) => {
    const fixture = commandFixture();
    const result = await fixture.run(fixture.collectArgs, { child: { status, stdout: "", stderr: body, ...failure } });
    expect([result.code, result.stdout, result.stderr, fixture.collected()]).toEqual([2, "", `${diagnostic}\n`, undefined]);
  });

  it.each(["HEAD", "HEAD^{tree}", "tracked inputs"])("checks the sample checkout's %s before executing Mutation", async (fault) => {
    const fixture = commandFixture();
    const result = await fixture.run(fixture.collectArgs, { git: ({ cwd, args }, fallback) => {
      if (cwd === fixture.collectRoot && (args[1] === fault || (fault === "tracked inputs" && args[0] === "status"))) return "changed";
      return fallback();
    } });
    expect([result.code, result.stderr, result.spawned, fixture.collected()]).toEqual([
      2, "sample checkout differs from its pin\n", [], undefined,
    ]);
  });

  it("rejects a tracked change after the originally clean sample check", async () => {
    const fixture = commandFixture();
    let statusReads = 0;
    const result = await fixture.run(fixture.collectArgs, {
      git: ({ cwd, args }, fallback) => cwd === fixture.collectRoot && args[0] === "status" && ++statusReads === 2 ? " M tracked.ts" : fallback(),
      child: { status: 1, stdout: "", stderr: `${receiptPrefix}{}\n` },
    });
    expect([result.code, result.stderr, result.spawned.length, statusReads, fixture.collected()]).toEqual([
      2, "sample produced malformed data or changed tracked inputs\n", 1, 2, undefined,
    ]);
  });
});

interface CommandComparison {
  readonly candidate: CompactComparisonPlan["pins"];
  readonly histories: readonly { readonly name: string; readonly attempt: number; readonly jobs: readonly HostedJob[] }[];
  readonly results: readonly {
    readonly arms: readonly string[];
    readonly matched: boolean;
    readonly reason?: string;
    readonly headroom?: boolean;
    readonly slowestMs?: number;
    readonly marginMs?: number;
    readonly history?: readonly {
      readonly arm: string;
      readonly attempt: number;
      readonly jobId: number | null;
      readonly artifactId: number | null;
      readonly elapsedMs: number | null;
      readonly verdict: number | null;
      readonly problem?: string;
    }[];
  }[];
  readonly firstUseMeasured: boolean;
  readonly promotionEligible: boolean;
}

const successfulRun = {
  id: 987, run_attempt: 2, path: ".github/workflows/mutation-compact-shadow.yml", event: "pull_request", head_sha: "a".repeat(40),
  repository: { full_name: "Ocelle-HQ/ocelle-components" }, head_repository: { full_name: "Ocelle-HQ/ocelle-components" },
};

describe("advisory Mutation hosted comparison in process", () => {
  it("preserves physical success and admits exactly both attempt histories with no promotion", async () => {
    const fixture = commandFixture(2);
    const processResult = await fixture.compare(fixture.jobs);
    const { code, stdout, stderr } = await fixture.run(fixture.compareArgs);
    expect([code, stdout.trimEnd(), stderr]).toEqual([processResult.code, processResult.stdout.join("\n"), ""]);
    const report = JSON.parse(stdout) as CommandComparison;
    expect(report.candidate).toEqual({ repository: "Ocelle-HQ/ocelle-components", workflow: successfulRun.path, runId: "987",
      attempt: 2, prNumber: 46, prHead: "a".repeat(40), prBase: "b".repeat(40), merge: "c".repeat(40), runtime: fixture.runtime,
      sourceHead: fixture.canvas.head, sourceBase: fixture.canvas.base, sourceTree: fixture.canvas.tree });
    expect(report.histories.map(({ name, attempt, jobs }) => [name, attempt, jobs.map(({ id }) => id)])).toEqual(
      fixture.history.flatMap((jobs, index) => jobs.map(({ name, id }) => [name, index + 1, [id]])),
    );
    expect(report.results.map(({ arms, matched }) => ({ arms, matched }))).toEqual([
      { arms: ["canvas-first", "canvas-second", "canvas-candidate"], matched: true },
      { arms: ["chrome-first", "chrome-second", "chrome-candidate"], matched: true },
      { arms: ["button-first", "button-second"], matched: true },
    ]);
    expect(report.results[2]).toMatchObject({ headroom: true, slowestMs: 20_000, capMs: 2_700_000, marginMs: 2_670_000, history: [
      { arm: "button-first", attempt: 1, jobId: 106, artifactId: 212, elapsedMs: 20_000, verdict: 0 },
      { arm: "button-second", attempt: 1, jobId: 107, artifactId: 214, elapsedMs: 5_000, verdict: 0 },
      { arm: "button-first", attempt: 2, jobId: 116, artifactId: 213, elapsedMs: 5_000, verdict: 0 },
      { arm: "button-second", attempt: 2, jobId: 117, artifactId: 215, elapsedMs: 5_000, verdict: 0 },
    ] });
    expect([report.firstUseMeasured, report.promotionEligible]).toEqual([false, false]);
  });

  it.each([
    { id: 988 }, { run_attempt: 1 }, { path: "ci.yml" }, { event: "push" }, { head_sha: "f".repeat(40) },
    { repository: { full_name: "Different/repository" } }, { head_repository: { full_name: "Different/repository" } },
  ])("rejects conflicting authoritative run fields %j", async (change) => {
    const fixture = commandFixture(2);
    fixture.put("run.json", { ...successfulRun, ...change });
    const result = await fixture.run(fixture.compareArgs);
    expect([result.code, result.stdout, result.stderr]).toEqual([2, "", "authoritative workflow run identity does not match the event\n"]);
  });

  it.each([
    { fault: "wrong upload head", alter: { workflow_run: { id: 987, head_sha: "d".repeat(40) } } },
    { fault: "wrong upload run", alter: { workflow_run: { id: 988, head_sha: "a".repeat(40) } } },
    { fault: "non-numeric upload ID", alter: { id: "200" } },
    { fault: "zero upload ID", alter: { id: 0 } },
    { fault: "unknown expiration", alter: { expired: undefined } },
  ])("marks only the affected sample unavailable for a $fault", async ({ alter }) => {
    const fixture = commandFixture(2);
    fixture.put("artifacts.json", fixture.artifacts.map((artifact) => artifact.name === "mutation-compact-canvas-first-2" ? { ...artifact, ...alter } : artifact));
    const result = await fixture.run(fixture.compareArgs);
    const { results } = JSON.parse(result.stdout) as CommandComparison;
    expect([result.code, result.stderr, results.map(({ matched, reason }) => [matched, reason])]).toEqual([
      2, "", [[false, "hosted"], [true, undefined], [true, undefined]],
    ]);
  });

  it("admits irrelevant artifacts but rejects an unexpected current artifact", async () => {
    const fixture = commandFixture(2);
    const others = [null, {}, { name: "other-2" }, { name: "mutation-compact-comparison-2" }, { name: "mutation-compact-unknown-1" }];
    fixture.put("artifacts.json", [...fixture.artifacts, ...others]);
    const allowed = await fixture.run(fixture.compareArgs);
    expect([allowed.code, (JSON.parse(allowed.stdout) as CommandComparison).results.map(({ matched }) => matched)]).toEqual([0, [true, true, true]]);
    fixture.put("artifacts.json", [...fixture.artifacts, ...others, { name: "mutation-compact-unknown-2" }]);
    const rejected = await fixture.run(fixture.compareArgs);
    expect([rejected.code, rejected.stdout, rejected.stderr]).toEqual([2, "", "unexpected current-attempt artifact\n"]);
  });

  it.each([
    { fault: "wrong job run", alter: { run_id: 988 }, elapsedMs: null },
    { fault: "wrong job attempt", alter: { run_attempt: 1 }, elapsedMs: null },
    { fault: "wrong job head", alter: { head_sha: "d".repeat(40) }, elapsedMs: null },
    { fault: "missing completion time", alter: { completed_at: undefined }, elapsedMs: null },
    { fault: "missing start time", alter: { started_at: undefined }, elapsedMs: null },
    { fault: "zero job time", alter: { completed_at: "2026-12-04T01:00:00Z" }, elapsedMs: 0 },
    { fault: "failed conclusion", alter: { conclusion: "failure" }, elapsedMs: 5_000 },
    { fault: "unfinished status", alter: { status: "in_progress" }, elapsedMs: 5_000 },
  ])("marks only the affected sample unavailable for a $fault", async ({ alter, elapsedMs }) => {
    const fixture = commandFixture(2);
    const jobs = fixture.jobs.map((job) => job.name === "canvas-first" ? { ...job, ...alter } : job);
    fixture.put("jobs-2.json", [...jobs, null, { name: 2 }, { name: "unplanned unrelated job" }]);
    const result = await fixture.run(fixture.compareArgs);
    const { histories, results } = JSON.parse(result.stdout) as CommandComparison;
    expect(histories).toHaveLength(16);
    expect(histories.find(({ name, attempt }) => name === "canvas-first" && attempt === 2)?.jobs[0]?.elapsedMs).toBe(elapsedMs);
    expect([result.code, result.stderr, results.map(({ matched, reason }) => [matched, reason])]).toEqual([
      2, "", [[false, "hosted"], [true, undefined], [true, undefined]],
    ]);
  });

  it.each([
    { completed_at: "2026-12-04T01:30:00.000Z", slowestMs: 1_800_000, marginMs: 0, headroom: true },
    { completed_at: "2026-12-04T01:30:00.001Z", slowestMs: 1_800_001, marginMs: -1.5, headroom: false },
  ])("reports exact 1.5× cap margin from independently completed jobs as $marginMs", async ({ completed_at, ...timing }) => {
    const fixture = commandFixture(2);
    fixture.put("jobs-2.json", fixture.jobs.map((job) => job.name === "button-second" ? { ...job, completed_at } : job));
    const result = await fixture.run(fixture.compareArgs);
    const report = JSON.parse(result.stdout) as CommandComparison;
    expect(report.results[2]).toMatchObject({ matched: true, capMs: 2_700_000, ...timing });
    expect([result.code, result.stderr, report.firstUseMeasured, report.promotionEligible]).toEqual([0, "", false, false]);
  });

  it("keeps a complete one-attempt button repeat matched without qualifying headroom", async () => {
    const fixture = commandFixture();
    const result = await fixture.run(fixture.compareArgs);
    const { results, firstUseMeasured, promotionEligible } = JSON.parse(result.stdout) as CommandComparison;
    expect(results[2]).toMatchObject({ matched: true, slowestMs: 20_000, marginMs: 2_670_000, headroom: false });
    expect([result.code, firstUseMeasured, promotionEligible]).toEqual([0, false, false]);
  });

  it.each(["prior receipt", "prior baseline count", "prior exact status", "job id across attempts", "artifact id across attempts"])(
    "retains successful current samples but rejects the historical button comparison on %s", async (fault) => {
      const fixture = commandFixture(2);
      const attempt = 1;
      const name = "button-first";
      if (fault === "prior receipt") fixture.removeReceipt(name, attempt);
      if (fault === "prior baseline count") fixture.changeReceipt(name, attempt, (receipt) => ({ ...receipt, baseline: { tests: 2, elapsedMs: 100 } }));
      if (fault === "prior exact status") fixture.changeReceipt(name, attempt, (receipt) => ({ ...receipt,
        mutants: (receipt.mutants as readonly Record<string, unknown>[]).map((mutant) => ({ ...mutant, status: "Ignored" })),
      }));
      if (fault === "job id across attempts") fixture.put("jobs-1.json", fixture.history[0]?.map((job) => job.name === name ? { ...job, id: 116 } : job));
      if (fault === "artifact id across attempts") fixture.put("artifacts.json", fixture.artifacts.map((artifact) => artifact.name === "mutation-compact-button-first-1" ? { ...artifact, id: 213 } : artifact));
      const result = await fixture.run(fixture.compareArgs);
      const report = JSON.parse(result.stdout) as CommandComparison;
      expect([result.code, report.results.map(({ matched, reason }) => [matched, reason])]).toEqual([
        2, [[true, undefined], [true, undefined], [false, "button"]],
      ]);
      const history = report.results[2]?.history;
      expect(history?.map((row) => [row.arm, row.attempt])).toEqual([["button-first", 1], ["button-second", 1], ["button-first", 2], ["button-second", 2]]);
      const problem = fault === "prior receipt" ? "receipts" : fault.includes("id across attempts") ? "hosted" : undefined;
      expect(history?.[0]?.problem).toBe(problem);
    },
  );
});

describe("advisory Mutation receipt comparison boundaries", () => {
  it.each([{ row: [] }, { row: null }, { row: "mutant" }])("rejects malformed mutant row %j", ({ row }) => {
    const { expected, receipts, jobs, artifacts, killed } = receiptFixture();
    const [first, second, candidate] = receipts;
    expect(compareMutationCompactShadow(expected, [first, second, { ...candidate, mutants: [row, killed] }], jobs, artifacts))
      .toEqual({ matched: false, reason: "inventory" });
  });

  it.each([
    ["numeric path", { path: 12 }], ["blank mutator", { mutatorName: "" }], ["missing mutator type", { mutatorName: 12 }],
    ["unknown status", { status: "InProgress" }], ["numeric status", { status: 0 }], ["null replacement", { replacement: null }],
    ["non-boolean static", { static: "true" }], ["non-array coverage", { coveredBy: {} }], ["null covering test", { coveredBy: [null] }],
    ["invalid covering file", { coveredBy: [{ file: 0, name: staticTest.name }] }],
    ["invalid covering name", { coveredBy: [{ file: staticTest.file, name: 0 }] }],
    ["missing location", { location: undefined }], ["boolean start", { location: { start: true, end: { line: 12, column: 2 } } }],
    ["missing end", { location: { start: { line: 12, column: 0 } } }],
    ["numeric string line", { location: { start: { line: "12", column: 0 }, end: { line: 12, column: 2 } } }],
    ["fractional line", { location: { start: { line: 12.5, column: 0 }, end: { line: 13, column: 2 } } }],
    ["zero line", { location: { start: { line: 0, column: 0 }, end: { line: 12, column: 2 } } }],
    ["fractional column", { location: { start: { line: 12, column: 0.5 }, end: { line: 12, column: 2 } } }],
    ["negative column", { location: { start: { line: 12, column: -1 }, end: { line: 12, column: 2 } } }],
    ["reversed line bounds", { location: { start: { line: 13, column: 0 }, end: { line: 12, column: 2 } } }],
    ["reversed same-line columns", { location: { start: { line: 12, column: 2 }, end: { line: 12, column: 1 } } }],
    ["end outside range", { location: { start: { line: 12, column: 0 }, end: { line: 16, column: 2 } } }],
    ["start outside range", { location: { start: { line: 11, column: 0 }, end: { line: 12, column: 2 } } }],
    ["reaches across a range gap", { location: { start: { line: 6, column: 0 }, end: { line: 12, column: 2 } } }],
    ["unselected path", { path: "gates/bin/mutation.ts" }],
  ] as const)("rejects an otherwise exact candidate mutant with %s", (_label, change) => {
    const { expected, receipts, jobs, artifacts, survivor, killed } = receiptFixture();
    const [first, second, candidate] = receipts;
    expect(compareMutationCompactShadow(expected, [first, second, { ...candidate, mutants: [{ ...survivor, ...change }, killed] }], jobs, artifacts))
      .toEqual({ matched: false, reason: "inventory" });
  });

  it.each([
    { label: "missing attestation", fields: { pins: undefined }, reason: "provenance" },
    { label: "wrong runtime configuration", fields: { configuration: "stryker.config.json" }, reason: "selection" },
    { label: "related-only test selection", fields: { testSelection: "related" }, reason: "selection" },
    { label: "selectors in reverse order", fields: { selectors: [b, a] }, reason: "selection" },
    { label: "ranges in reverse order", fields: { ranges: [b + ":1-1", a + ":12-15", a + ":2-6"] }, reason: "selection" },
    { label: "non-array mutants", fields: { mutants: {} }, reason: "inventory" },
    { label: "invented zero result", fields: { zeroEntries: [a] }, reason: "inventory" },
    { label: "empty baseline object", fields: { baseline: {} }, reason: "timing" },
    { label: "zero initial tests", fields: { baseline: { elapsedMs: 200, tests: 0 } }, reason: "timing" },
    { label: "fractional initial tests", fields: { baseline: { elapsedMs: 200, tests: 0.5 } }, reason: "timing" },
    { label: "zero baseline duration", fields: { baseline: { elapsedMs: 0, tests: 20 } }, reason: "timing" },
    { label: "infinite baseline duration", fields: { baseline: { elapsedMs: Infinity, tests: 20 } }, reason: "timing" },
    { label: "gate runtime shorter than the baseline", fields: { totalMs: 199 }, reason: "timing" },
    { label: "missing gate runtime", fields: { totalMs: undefined }, reason: "timing" },
    { label: "gate runtime longer than hosted time", fields: { totalMs: 501 }, reason: "timing" },
    { label: "different initial test count", fields: { baseline: { elapsedMs: 200, tests: 21 } }, reason: "verdict" },
    { label: "wrong claimed verdict", fields: { verdict: 0 }, reason: "verdict" },
    { label: "missing arm", fields: { arm: undefined }, reason: "receipts" },
  ])("rejects $label without changing the authenticated hosted inventory", ({ fields, reason }) => {
    const { expected, receipts, jobs, artifacts } = receiptFixture();
    const [first, second, candidate] = receipts;
    expect(compareMutationCompactShadow(expected, [first, second, { ...candidate, ...fields }], jobs, artifacts))
      .toEqual({ matched: false, reason });
  });

  it.each([
    ["status", { status: "Ignored" }], ["mutator", { mutatorName: "ObjectLiteral" }], ["absent versus empty replacement", { replacement: undefined }],
    ["start column", { location: { start: { line: 12, column: 1 }, end: { line: 12, column: 2 } } }],
    ["end column", { location: { start: { line: 12, column: 0 }, end: { line: 12, column: 1 } } }],
    ["contained line", { location: { start: { line: 15, column: 0 }, end: { line: 15, column: 2 } } }],
  ] as const)("distinguishes exact stable mutant %s despite the same witnessed test", (_label, fields) => {
    const { expected, receipts, jobs, artifacts, survivor, killed } = receiptFixture();
    const [first, second, candidate] = receipts;
    const altered = "status" in fields ? { ...killed, ...fields } : { ...survivor, ...fields };
    const mutants = "status" in fields ? [survivor, altered] : [altered, killed];
    expect(compareMutationCompactShadow(expected, [first, second, { ...candidate, mutants }], jobs, artifacts))
      .toEqual({ matched: false, reason: "parity" });
  });

  it("uses deterministic order for equally collating replacements while requiring each separate entry", () => {
    const { expected, receipts, jobs, artifacts, survivor, killed } = receiptFixture();
    const [first, second, candidate] = receipts;
    const decomposed = { ...survivor, replacement: "e\u0301" };
    const composed = { ...survivor, replacement: "é" };
    const controls = [{ ...first, mutants: [composed, decomposed] }, second];
    const reordered = compareMutationCompactShadow(expected, [...controls, { ...candidate, mutants: [killed, decomposed, composed] }], jobs, artifacts);
    const duplicated = compareMutationCompactShadow(expected, [...controls, { ...candidate, mutants: [killed, composed, composed] }], jobs, artifacts);
    expect(reordered).toMatchObject({ matched: true, verdict: 1, baselineMs: { controls: 400, candidate: 200 } });
    expect(duplicated).toEqual({ matched: false, reason: "parity" });
  });

  it("retains exact coverage roles and a fully qualified test name through accepted duration equality boundaries", () => {
    const { expected, receipts, jobs, artifacts, survivor, killed } = receiptFixture();
    const [first, second, candidate] = receipts;
    const witness = { ...survivor, coveredBy: [{ file: staticTest.file, name: `suite > ${staticTest.name}` }] };
    const jobRows = jobs.map((job) => ({ ...job, elapsedMs: 200 }));
    const result = compareMutationCompactShadow(expected, [
      { ...first, totalMs: 200, mutants: [witness] }, { ...second, totalMs: 200 }, { ...candidate, totalMs: 200, mutants: [killed, witness] },
    ], jobRows, artifacts);
    expect(result).toEqual({ matched: true, verdict: 1, baselineMs: { controls: 400, candidate: 200 }, coverage: [
      { arm: "first", witness: expected.witnesses[0], mutant: JSON.stringify([a, survivor.location.start, survivor.location.end, "StringLiteral", "", "Survived"]) },
      { arm: "second", witness: expected.witnesses[1], mutant: JSON.stringify([b, killed.location.start, killed.location.end, "StringLiteral", "", "Killed"]) },
      { arm: "candidate", witness: expected.witnesses[0], mutant: JSON.stringify([a, survivor.location.start, survivor.location.end, "StringLiteral", "", "Survived"]) },
      { arm: "candidate", witness: expected.witnesses[1], mutant: JSON.stringify([b, killed.location.start, killed.location.end, "StringLiteral", "", "Killed"]) },
    ] });
  });

  it.each([
    { static: false }, { coveredBy: [{ file: "a different path", name: staticTest.name }] },
    { coveredBy: [{ file: staticTest.file, name: `wrong prefix ${staticTest.name}` }] },
  ])("requires specific coverage even with a matching stable inventory %j", (fields) => {
    const { expected, receipts, jobs, artifacts, survivor, killed } = receiptFixture();
    const [first, second, candidate] = receipts;
    expect(compareMutationCompactShadow(expected, [first, second, { ...candidate, mutants: [{ ...survivor, ...fields }, killed] }], jobs, artifacts))
      .toEqual({ matched: false, reason: "coverage" });
  });

  it("retains explicitly zero ranged entries beside a completed nonempty inventory", () => {
    const { expected, receipts, jobs, artifacts, killed } = receiptFixture();
    const [first, second, candidate] = receipts;
    const empty = `${a}:2-15`;
    const arms = expected.arms.map((arm) => ({ ...arm, verdict: 0 as const, selectors: arm.selectors.map((path) => path === a ? empty : path) }));
    const withZero: CompactComparisonPlan = { ...expected, arms, witnesses: [{ mutantPath: b, testFile: touchTest.file }] };
    const qualified = [{ ...first, selectors: [empty], mutants: [], zeroEntries: [empty], verdict: 0 }, second,
      { ...candidate, selectors: [empty, b], mutants: [killed], zeroEntries: [empty], verdict: 0 }];
    expect(compareMutationCompactShadow(withZero, qualified, jobs, artifacts)).toMatchObject({ matched: true, verdict: 0 });
    expect(compareMutationCompactShadow(withZero, [{ ...qualified[0], zeroEntries: [a] }, ...qualified.slice(1)], jobs, artifacts))
      .toEqual({ matched: false, reason: "inventory" });
  });

  it("does not qualify a compact sample whose entire control inventory is empty", () => {
    const { expected, receipts, jobs, artifacts } = receiptFixture();
    const empty = { ...expected, witnesses: [], arms: expected.arms.map((arm) => ({ ...arm, verdict: 0 as const })) };
    const zero = receipts.map((receipt) => ({ ...receipt, mutants: [], zeroEntries: receipt.selectors, verdict: 0 }));
    expect(compareMutationCompactShadow(empty, zero, jobs, artifacts)).toEqual({ matched: false, reason: "verdict" });
  });

  it.each(["jobs", "artifacts"])("rejects duplicate IDs with all distinct arm names still present in %s", (kind) => {
    const { expected, receipts, jobs, artifacts } = receiptFixture();
    const duplicatedJobs = kind === "jobs" ? jobs.map((job) => job.name === "candidate" ? { ...job, id: 10 } : job) : jobs;
    const duplicatedUploads = kind === "artifacts" ? artifacts.map((artifact) => artifact.name === "mutation-compact-candidate-2"
      ? { ...artifact, id: 50 } : artifact) : artifacts;
    expect(compareMutationCompactShadow(expected, receipts, duplicatedJobs, duplicatedUploads)).toEqual({ matched: false, reason: "hosted" });
  });

  it("rejects duplicate first-use jobs even when both receipts have the same members and multiplicities", () => {
    expect(provesFirstUseMeasurement({ previousEvidence: false, completePlan: true,
      expectedEligibilityJobs: ["parallel control", "parallel control"], observedEligibilityJobs: ["parallel control", "parallel control"],
    })).toBe(false);
  });
});

describe("advisory Mutation cross-sample hosted provenance", () => {
  it.each(["job", "artifact"])("rejects a reused current %s ID assigned to two distinct historical samples", async (kind) => {
    const fixture = commandFixture(2);
    const valid = await fixture.run(fixture.compareArgs);
    expect((JSON.parse(valid.stdout) as CommandComparison).results.map(({ matched }) => matched)).toEqual([true, true, true]);
    const job = fixture.jobs.find(({ name }) => name === "canvas-first");
    const artifact = fixture.artifacts.find(({ name }) => name === "mutation-compact-canvas-first-2");
    assert.isDefined(job);
    assert.isDefined(artifact);

    if (kind === "job") {
      fixture.put("jobs-2.json", fixture.jobs.map((row) => row.name === "chrome-first" ? { ...row, id: job.id } : row));
    } else {
      fixture.put("artifacts.json", fixture.artifacts.map((row) => row.name === "mutation-compact-chrome-first-2" ? { ...row, id: artifact.id } : row));
    }

    const reused = await fixture.run(fixture.compareArgs);
    expect(reused.code).toBe(2);
  });
});
