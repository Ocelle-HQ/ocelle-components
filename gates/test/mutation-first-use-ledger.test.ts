import { describe, expect, it } from "vitest";
import { accountFirstUse } from "../bin/mutation-first-use-ledger.ts";

const head = "b".repeat(40);
const pins = { head, base: "a".repeat(40), tree: "c".repeat(40), runtime: "pinned runner" };
const workflows = {
  standard: { id: 10, attempt: 1, path: ".github/workflows/standard.yml" },
  candidate: { id: 20, attempt: 1, path: ".github/workflows/candidate.yml" },
  evidence: { id: 30, attempt: 1, path: ".github/workflows/acquire.yml" },
};

function stamp(seconds: number): string {
  return new Date(Date.UTC(2026, 11, 4) + seconds * 1000).toISOString();
}

function planned(
  key: string, run: number, role: string, needs: string[], selector?: string,
) {
  return { key, run, name: key, role, needs, selector, artifact: selector === undefined ? undefined : `timing-${key}-1` };
}

function fixture() {
  const plan = {
    pins,
    runs: Object.values(workflows),
    standard: { run: 10, verdict: "standard-verdict", jobs: ["standard-plan", "standard-a", "standard-b", "standard-unchanged", "standard-verdict"] },
    candidate: { run: 20, verdict: "candidate-verdict", jobs: ["candidate-plan", "compact", "candidate-unchanged", "acquire", "verify", "candidate-verdict"] },
    jobs: [
      planned("standard-plan", 10, "plan", []),
      planned("standard-a", 10, "mutation", ["standard-plan"], "a"),
      planned("standard-b", 10, "mutation", ["standard-plan"], "b"),
      planned("standard-unchanged", 10, "mutation", ["standard-plan"], "unchanged"),
      planned("standard-verdict", 10, "verdict", ["standard-a", "standard-b", "standard-unchanged"]),
      planned("candidate-plan", 20, "plan", []),
      planned("compact", 20, "mutation", ["candidate-plan"], "a,b"),
      planned("candidate-unchanged", 20, "mutation", ["candidate-plan"], "unchanged"),
      planned("acquire", 30, "acquire", ["candidate-plan"], "a,b"),
      planned("verify", 20, "verify", ["acquire"]),
      planned("candidate-verdict", 20, "verdict", ["compact", "candidate-unchanged", "verify"]),
    ],
  };
  const schedules = [[1, 3], [3, 33], [3, 33], [3, 13], [33, 35],
    [1, 3], [3, 23], [3, 13], [3, 32], [32, 33], [33, 34]] as const;
  const initialSeconds = [0, 20, 20, 5, 0, 0, 15, 5, 28, 0, 0];
  const jobs = plan.jobs.map(({ run, name }, index) => {
    const [start, end] = schedules[index] ?? [0, 0];
    return { id: index + 100, run_id: run, run_attempt: 1, head_sha: head, name,
      started_at: stamp(start), completed_at: stamp(end), status: "completed", conclusion: "success" };
  });
  const timings = plan.jobs.flatMap(({ run, selector, artifact }, index) => selector === undefined ? [] : [{
    job: index + 100, run, attempt: 1, artifact: index + 200, pins, selector, initialRuns: 1, initialMs: (initialSeconds[index] ?? 0) * 1000,
    artifactName: artifact,
  }]);
  const observations = {
    runs: Object.values(workflows).map(({ id, attempt, path }) => ({
      id, run_attempt: attempt, path, head_sha: head, run_started_at: stamp(id === 30 ? 3 : 0),
    })),
    jobs,
    timings,
    artifacts: timings.map(({ artifact, artifactName, run }) => ({
      id: artifact, name: artifactName, expired: false, workflow_run: { id: run, head_sha: head },
    })),
  };
  return { plan, observations };
}

describe("advisory first-use Mutation ledger", () => {
  it("counts parallel eligibility work even when its candidate reaches the verdict sooner", () => {
    const { plan, observations } = fixture();
    expect(accountFirstUse(plan, observations)).toEqual({
      matched: true,
      standard: { jobs: 5, initialRuns: 3, initialMs: 45_000, jobMs: 74_000, wallMs: 35_000 },
      candidate: { jobs: 6, initialRuns: 3, initialMs: 48_000, jobMs: 63_000, wallMs: 34_000 },
      supportsSavings: false,
    });
  });

  it("recognizes less initial work only with a nonlonger whole-path wall time", () => {
    const { plan, observations } = fixture();
    const timings = observations.timings.map((row) => row.run === 30 ? { ...row, initialMs: 10_000 } : row);
    expect(accountFirstUse(plan, { ...observations, timings })).toMatchObject({
      matched: true, candidate: { initialMs: 30_000 }, supportsSavings: true,
    });
    const jobs = observations.jobs.map((job) => job.name === "candidate-verdict" ? { ...job, completed_at: stamp(36) } : job);
    expect(accountFirstUse(plan, { ...observations, timings, jobs })).toMatchObject({
      matched: true, candidate: { wallMs: 36_000 }, supportsSavings: false,
    });
  });

  it.each(["acquire", "candidate-unchanged"])("rejects omitted %s even with a passing-looking verdict", (name) => {
    const { plan, observations } = fixture();
    expect(accountFirstUse(plan, { ...observations, jobs: observations.jobs.filter((job) => job.name !== name) }))
      .toEqual({ matched: false, reason: "jobs" });
  });

  it("rejects an acquisition workflow already started before the first-use boundary", () => {
    const { plan, observations } = fixture();
    const runs = observations.runs.map((run) => run.id === 30 ? { ...run, run_started_at: stamp(-1) } : run);
    expect(accountFirstUse(plan, { ...observations, runs })).toEqual({ matched: false, reason: "window" });
  });

  it("rejects a job from another attempt and rejects duplicate job identities", () => {
    const { plan, observations } = fixture();
    const jobs = observations.jobs.map((job) => job.name === "acquire" ? { ...job, run_attempt: 2 } : job);
    expect(accountFirstUse(plan, { ...observations, jobs })).toEqual({ matched: false, reason: "jobs" });
    expect(accountFirstUse(plan, { ...observations, jobs: [...observations.jobs, observations.jobs[0]] }))
      .toEqual({ matched: false, reason: "jobs" });
  });

  it("rejects a receipt from a different tested tree or artifact owner", () => {
    const { plan, observations } = fixture();
    const timings = observations.timings.map((row) => row.run === 30 ? { ...row, pins: { ...row.pins, tree: "e".repeat(40) } } : row);
    expect(accountFirstUse(plan, { ...observations, timings })).toEqual({ matched: false, reason: "timings" });
    const artifacts = observations.artifacts.map((artifact) => artifact.workflow_run.id === 30
      ? { ...artifact, workflow_run: { ...artifact.workflow_run, id: 20 } } : artifact);
    expect(accountFirstUse(plan, { ...observations, artifacts })).toEqual({ matched: false, reason: "timings" });
  });

  it("rejects missing and negative initial-run totals", () => {
    const { plan, observations } = fixture();
    expect(accountFirstUse(plan, { ...observations, timings: observations.timings.filter((row) => row.run !== 30) }))
      .toEqual({ matched: false, reason: "timings" });
    const timings = observations.timings.map((row) => row.run === 30 ? { ...row, initialMs: -1 } : row);
    expect(accountFirstUse(plan, { ...observations, timings })).toEqual({ matched: false, reason: "timings" });
  });

  it.each(["failure", "cancelled"])("rejects an acquisition job with conclusion %s", (conclusion) => {
    const { plan, observations } = fixture();
    const jobs = observations.jobs.map((job) => job.name === "acquire" ? { ...job, conclusion } : job);
    expect(accountFirstUse(plan, { ...observations, jobs })).toEqual({ matched: false, reason: "jobs" });
  });

  it("rejects a verification step that began before its acquisition job completed", () => {
    const { plan, observations } = fixture();
    const jobs = observations.jobs.map((job) => job.name === "verify" ? { ...job, started_at: stamp(31) } : job);
    expect(accountFirstUse(plan, { ...observations, jobs })).toEqual({ matched: false, reason: "window" });
  });

  it("rejects a plan that leaves a work job unaccounted for", () => {
    const { plan, observations } = fixture();
    const candidate = { ...plan.candidate, jobs: plan.candidate.jobs.filter((key) => key !== "acquire") };
    expect(accountFirstUse({ ...plan, candidate }, observations)).toEqual({ matched: false, reason: "plan" });
  });
});
