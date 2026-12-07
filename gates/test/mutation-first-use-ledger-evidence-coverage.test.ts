import { describe, expect, it } from "vitest";
import * as firstUseLedger from "../bin/mutation-first-use-ledger.ts";

const { accountFirstUse } = firstUseLedger;

const pins = { head: "a".repeat(40), base: "b".repeat(40), tree: "c".repeat(40), runtime: "pinned runner" };
const input = "src/alpha.ts";
const secondInput = "src/beta.ts";
const selector = [input, secondInput].join(",");
const standardRun = 10;
const candidateRun = 20;
const acquireRun = 30;
const standardJob = 101;
const standardVerdict = 102;
const candidateJob = 103;
const acquireJob = 104;
const candidateVerdict = 105;
const standardArtifact = 201;
const candidateArtifact = 203;
const acquireArtifact = 204;

function stamp(seconds: number): string {
  return new Date(Date.UTC(2026, 11, 4) + seconds * 1000).toISOString();
}

function planned(key: string, run: number, name: string, role: string, needs: string[], timed = false) {
  return timed ? { key, run, name, role, needs, selector, artifact: `timing-${key}` } : { key, run, name, role, needs };
}

function fixture() {
  const runs = [
    { id: standardRun, attempt: 2, path: ".github/workflows/standard.yml" },
    { id: candidateRun, attempt: 3, path: ".github/workflows/candidate.yml" },
    { id: acquireRun, attempt: 4, path: ".github/workflows/acquire.yml" },
  ];
  const plan = {
    pins,
    runs,
    standard: { run: standardRun, verdict: "standard-verdict", jobs: ["standard-mutation", "standard-verdict"] },
    candidate: { run: candidateRun, verdict: "candidate-verdict", jobs: ["candidate-mutation", "acquire", "candidate-verdict"] },
    jobs: [
      planned("standard-mutation", standardRun, "Mutation", "mutation", [], true),
      planned("standard-verdict", standardRun, "Verdict", "verdict", ["standard-mutation"]),
      planned("candidate-mutation", candidateRun, "Mutation", "mutation", [], true),
      planned("acquire", acquireRun, "Acquire", "acquire", [], true),
      planned("candidate-verdict", candidateRun, "Verdict", "verdict", ["candidate-mutation", "acquire"]),
    ],
  };
  const observations = {
    runs: runs.map(({ id, attempt, path }) => ({
      id, path, run_attempt: attempt, head_sha: pins.head,
      created_at: stamp(0), run_started_at: stamp(1),
    })),
    jobs: [
      { id: standardJob, run_id: standardRun, run_attempt: 2, name: "Mutation", start: 2, end: 14 },
      { id: standardVerdict, run_id: standardRun, run_attempt: 2, name: "Verdict", start: 14, end: 16 },
      { id: candidateJob, run_id: candidateRun, run_attempt: 3, name: "Mutation", start: 2, end: 11 },
      { id: acquireJob, run_id: acquireRun, run_attempt: 4, name: "Acquire", start: 3, end: 9 },
      { id: candidateVerdict, run_id: candidateRun, run_attempt: 3, name: "Verdict", start: 11, end: 14 },
    ].map(({ start, end, ...job }) => ({
      ...job, head_sha: pins.head, created_at: stamp(0), started_at: stamp(start), completed_at: stamp(end),
      status: "completed", conclusion: "success",
    })),
    timings: [
      { job: standardJob, run: standardRun, attempt: 2, artifact: standardArtifact, initialRuns: 1, initialMs: 5000,
        outcomes: [
          { input, ranges: ["1-2", "5-6"], mutants: ["41:Killed", "43:Timeout"] },
          { input: secondInput, ranges: ["9-11"], mutants: [] },
        ] },
      { job: candidateJob, run: candidateRun, attempt: 3, artifact: candidateArtifact, initialRuns: 1, initialMs: 3000,
        outcomes: [
          { input: secondInput, ranges: ["9-11"], mutants: [] },
          { input, ranges: ["5-6", "1-2"], mutants: ["43:Timeout", "41:Killed"] },
        ] },
      { job: acquireJob, run: acquireRun, attempt: 4, artifact: acquireArtifact, initialRuns: 0, initialMs: 0 },
    ].map((timing) => ({ ...timing, pins, selector, artifactDigest: digest(timing.artifact) })),
    artifacts: [
      { id: standardArtifact, name: "timing-standard-mutation", uploader_job_id: standardJob, run_attempt: 2, run: standardRun, created_at: stamp(2) },
      { id: candidateArtifact, name: "timing-candidate-mutation", uploader_job_id: candidateJob, run_attempt: 3, run: candidateRun, created_at: stamp(11) },
      { id: acquireArtifact, name: "timing-acquire", uploader_job_id: acquireJob, run_attempt: 4, run: acquireRun, created_at: stamp(6) },
    ].map(({ run, ...artifact }) => ({
      ...artifact, workflow_run: { id: run, head_sha: pins.head }, expired: false, digest: digest(artifact.id),
    })),
  };
  return { plan, observations };
}

function digest(id: number): string {
  return `sha256:${id.toString(16).padStart(64, "0")}`;
}

function replaceRow<T>(rows: readonly T[], key: keyof T, id: number, patch: Readonly<Record<string, unknown>>) {
  return rows.map((row) => row[key] === id ? { ...row, ...patch } : row);
}

function rejected(reason: string) {
  return { matched: false, reason };
}

const matching = {
  matched: true,
  standard: { jobs: 2, initialRuns: 1, initialMs: 5000, jobMs: 14_000, wallMs: 16_000 },
  candidate: { jobs: 3, initialRuns: 1, initialMs: 3000, jobMs: 18_000, wallMs: 14_000 },
  supportsSavings: true,
};

describe("ordinary first-use ledger evidence coverage", () => {
  it("binds repeated display names separately and accepts ordered work in any receipt order", () => {
    const { plan, observations } = fixture();
    expect(accountFirstUse(plan, observations)).toEqual(matching);
    expect(accountFirstUse(plan, {
      runs: observations.runs.toReversed(),
      jobs: observations.jobs.toReversed(),
      timings: observations.timings.toReversed(),
      artifacts: observations.artifacts.toReversed(),
    })).toEqual(matching);
  });

  it.each([{ value: undefined }, { value: null }, { value: [] }, { value: "observations" }])(
    "requires an evidence object (%j)", ({ value }) => {
      expect(accountFirstUse(fixture().plan, value)).toEqual(rejected("evidence"));
    },
  );

  it("refuses a null run row and duplicate row keys with the planned count", () => {
    const { plan, observations } = fixture();
    const [first, second] = observations.runs;
    let report: unknown;
    expect(() => { report = accountFirstUse(plan, { ...observations, runs: [first, second, null] }); }).not.toThrow();
    expect(report).toEqual(rejected("runs"));
    expect(accountFirstUse(plan, { ...observations, runs: [first, second, second] })).toEqual(rejected("runs"));
  });

  it.each([
    { run_attempt: 9 },
    { path: ".github/workflows/other.yml" },
    { head_sha: "f".repeat(40) },
    { created_at: "invalid" },
    { run_started_at: "invalid" },
    { created_at: stamp(2) },
    { created_at: stamp(0).replace("Z", "+00:00") },
    { run_started_at: stamp(1).replace("Z", "+00:00") },
  ])("rejects a run with only %j changed", (patch) => {
    const { plan, observations } = fixture();
    const runs = replaceRow(observations.runs, "id", candidateRun, patch);
    expect(accountFirstUse(plan, { ...observations, runs })).toEqual(rejected("runs"));
  });

  it.each([
    { id: -1 },
    { run_id: String(candidateRun) },
    { name: ["Mutation"] },
    { run_attempt: 2 },
    { head_sha: "f".repeat(40) },
    { status: "in_progress" },
    { conclusion: "failure" },
    { created_at: "invalid" },
    { started_at: "invalid" },
    { completed_at: "invalid" },
    { created_at: stamp(-1) },
    { created_at: stamp(3) },
    { started_at: stamp(0) },
    { completed_at: stamp(2) },
  ])("rejects a job with only %j changed", (patch) => {
    const { plan, observations } = fixture();
    const jobs = replaceRow(observations.jobs, "id", candidateJob, patch);
    expect(accountFirstUse(plan, { ...observations, jobs })).toEqual(rejected("jobs"));
  });

  it("requires nonempty job duration even when the job has no timing receipt", () => {
    const { plan, observations } = fixture();
    const jobs = replaceRow(observations.jobs, "id", standardVerdict, { completed_at: stamp(14) });
    expect(accountFirstUse(plan, { ...observations, jobs })).toEqual(rejected("jobs"));
  });

  it("rejects reused job IDs even when neither job produces timing evidence", () => {
    const { plan, observations } = fixture();
    const jobs = replaceRow(observations.jobs, "id", candidateVerdict, { id: standardVerdict });
    expect(accountFirstUse(plan, { ...observations, jobs })).toEqual(rejected("jobs"));
  });

  it.each([
    { run: standardRun },
    { attempt: 2 },
    { selector: [secondInput, input].join(",") },
    { pins: { ...pins, head: "f".repeat(40) } },
    { pins: { ...pins, base: "f".repeat(40) } },
    { pins: { ...pins, tree: "f".repeat(40) } },
    { pins: { ...pins, runtime: "other runner" } },
    { artifact: String(candidateArtifact) },
    { artifactDigest: 1 },
    { artifact: standardArtifact, artifactDigest: digest(standardArtifact) },
  ])("rejects mismatched timing receipt %j", (patch) => {
    const { plan, observations } = fixture();
    const timings = replaceRow(observations.timings, "job", candidateJob, patch);
    expect(accountFirstUse(plan, { ...observations, timings })).toEqual(rejected("timings"));
  });

  it.each([
    { name: "timing-elsewhere" },
    { expired: true },
    { run_attempt: 9 },
    { uploader_job_id: standardJob },
    { workflow_run: { id: standardRun, head_sha: pins.head } },
    { workflow_run: { id: candidateRun, head_sha: "f".repeat(40) } },
    { workflow_run: null },
    { digest: digest(999) },
    { created_at: stamp(1) },
    { created_at: stamp(12) },
  ])("rejects mismatched artifact %j", (patch) => {
    const { plan, observations } = fixture();
    const artifacts = replaceRow(observations.artifacts, "id", candidateArtifact, patch);
    expect(accountFirstUse(plan, { ...observations, artifacts })).toEqual(rejected("timings"));
  });

  it("reports missing artifact evidence without throwing when its indexed ID does not match", () => {
    const { plan, observations } = fixture();
    const artifacts = replaceRow(observations.artifacts, "id", candidateArtifact, { id: 999 });
    let report: unknown;
    expect(() => { report = accountFirstUse(plan, { ...observations, artifacts }); }).not.toThrow();
    expect(report).toEqual(rejected("timings"));
  });

  it("refuses a shared non-string digest that coerces to a canonical value", () => {
    const { plan, observations } = fixture();
    const coercesToDigest = [digest(candidateArtifact)];
    const timings = replaceRow(observations.timings, "job", candidateJob, { artifactDigest: coercesToDigest });
    const artifacts = replaceRow(observations.artifacts, "id", candidateArtifact, { digest: coercesToDigest });
    expect(accountFirstUse(plan, { ...observations, timings, artifacts })).toEqual(rejected("timings"));
  });

  it.each([`prefix-${digest(candidateArtifact)}`, `${digest(candidateArtifact)}-suffix`])(
    "requires the digest to be canonical even when both receipts agree (%s)",
    (badDigest) => {
      const { plan, observations } = fixture();
      const timings = replaceRow(observations.timings, "job", candidateJob, { artifactDigest: badDigest });
      const artifacts = replaceRow(observations.artifacts, "id", candidateArtifact, { digest: badDigest });
      expect(accountFirstUse(plan, { ...observations, timings, artifacts })).toEqual(rejected("timings"));
    },
  );

  it("allows all initial work to occupy the measured job window", () => {
    const { plan, observations } = fixture();
    const timings = replaceRow(observations.timings, "job", candidateJob, { initialMs: 9000 });
    expect(accountFirstUse(plan, { ...observations, timings })).toEqual({
      ...matching, candidate: { ...matching.candidate, initialMs: 9000 }, supportsSavings: false,
    });
  });

  it.each([
    { initialRuns: 0, initialMs: 0 },
    { initialRuns: 1, initialMs: 0 },
    { initialMs: 9001 },
    { initialMs: Number.POSITIVE_INFINITY },
  ])("refuses impossible initial work on a mutation job (%j)", (patch) => {
    const { plan, observations } = fixture();
    const timings = replaceRow(observations.timings, "job", candidateJob, patch);
    expect(accountFirstUse(plan, { ...observations, timings })).toEqual(rejected("timings"));
  });

  it.each([{ initialRuns: 1 }, { initialMs: 1 }, { outcomes: null }])(
    "requires an acquisition without outcome evidence to report exactly zero initial work (%j)",
    (patch) => {
      const { plan, observations } = fixture();
      const timings = replaceRow(observations.timings, "job", acquireJob, patch);
      expect(accountFirstUse(plan, { ...observations, timings })).toEqual(rejected("timings"));
    },
  );

  it("orders exact UTF-16 code units in both directions and ties identical identities", () => {
    expect(firstUseLedger).toHaveProperty("compareIdentity");
    const { compareIdentity } = firstUseLedger;
    const supplementary = "\u{10000}";
    const privateUse = "\uE000";
    expect([
      compareIdentity(supplementary, privateUse),
      compareIdentity(privateUse, supplementary),
      compareIdentity("\u00e9", "\u00e9"),
    ]).toEqual([-1, 1, 0]);
  });

  it.each([
    { candidate: ["e\u0301", "\u00e9", "\u00e9"], expected: matching },
    { candidate: ["e\u0301", "e\u0301", "\u00e9"], expected: rejected("parity") },
    { candidate: ["e\u0301", "\u00e9"], expected: rejected("parity") },
  ])("compares exact mutant identities and multiplicities for $candidate", ({ candidate, expected }) => {
    const { plan, observations } = fixture();
    const [standard, compact] = observations.timings;
    const standardOutcomes = standard?.outcomes?.map((row) =>
      row.input === input ? { ...row, mutants: ["\u00e9", "\u00e9", "e\u0301"] } : row);
    const candidateOutcomes = compact?.outcomes?.map((row) =>
      row.input === input ? { ...row, mutants: candidate } : row);
    const withStandard = replaceRow(observations.timings, "job", standardJob, { outcomes: standardOutcomes });
    const timings = replaceRow(withStandard, "job", candidateJob, { outcomes: candidateOutcomes });
    expect(accountFirstUse(plan, { ...observations, timings })).toEqual(expected);
  });

  it("accepts validated acquisition outcomes without treating them as mutation parity evidence", () => {
    const { plan, observations } = fixture();
    const outcomes = [
      { input, ranges: ["101-110"], mutants: [] },
      { input: secondInput, ranges: ["109-120"], mutants: [] },
    ];
    const timings = replaceRow(observations.timings, "job", acquireJob, { outcomes });
    expect(accountFirstUse(plan, { ...observations, timings })).toEqual(matching);
  });

  it.each([
    { outcomes: undefined },
    { outcomes: [] },
    { outcomes: [{ input, ranges: [], mutants: [] }, { input: secondInput, ranges: ["9-11"], mutants: [] }] },
    { outcomes: [{ input, ranges: ["2-3", "2-3"], mutants: [] }, { input: secondInput, ranges: ["9-11"], mutants: [] }] },
    { outcomes: [{ input, ranges: ["1-2", "5-6"], mutants: [0] }, { input: secondInput, ranges: ["9-11"], mutants: [] }] },
    { outcomes: [null, { input: secondInput, ranges: ["9-11"], mutants: [] }] },
  ])("refuses malformed mutation outcomes before comparing parity (%j)", ({ outcomes }) => {
    const { plan, observations } = fixture();
    const timings = replaceRow(observations.timings, "job", candidateJob, { outcomes });
    let report: unknown;
    expect(() => { report = accountFirstUse(plan, { ...observations, timings }); }).not.toThrow();
    expect(report).toEqual(rejected("timings"));
  });

  it("requires nonempty outcome input even on a separately scoped acquire receipt", () => {
    const { plan, observations } = fixture();
    const acquireSelector = `${input},`;
    const jobs = plan.jobs.map((job) => job.key === "acquire" ? { ...job, selector: acquireSelector } : job);
    const outcomes = [{ input, ranges: ["1-2"], mutants: [] }, { input: "", ranges: ["3-4"], mutants: [] }];
    const timings = replaceRow(observations.timings, "job", acquireJob, { selector: acquireSelector, outcomes });
    expect(accountFirstUse({ ...plan, jobs }, { ...observations, timings })).toEqual(rejected("timings"));
  });
});
