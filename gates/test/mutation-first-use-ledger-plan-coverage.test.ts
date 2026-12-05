import { describe, expect, it } from "vitest";
import { accountFirstUse } from "../bin/mutation-first-use-ledger.ts";

function job(key: string, run: number, role: string, needs: string[], selector?: string) {
  return { key, run, name: key, role, needs, selector, artifact: selector === undefined ? undefined : `timing-${key}` };
}

function fixture() {
  const jobs = [
    job("standard-plan", 10, "plan", []),
    job("standard-a", 10, "mutation", ["standard-plan"], "a"),
    job("standard-b", 10, "mutation", ["standard-plan"], "b"),
    job("standard-verdict", 10, "verdict", ["standard-a", "standard-b"]),
    job("candidate-plan", 20, "plan", []),
    job("compact", 20, "mutation", ["candidate-plan"], "b,a"),
    job("candidate-verdict", 20, "verdict", ["compact"]),
  ];
  return {
    pins: { head: "a".repeat(40), base: "b".repeat(40), tree: "c".repeat(40), runtime: "pinned runner" },
    runs: [
      { id: 10, attempt: 1, path: ".github/workflows/standard.yml" },
      { id: 20, attempt: 1, path: ".github/workflows/candidate.yml" },
    ],
    jobs,
    standard: { run: 10, verdict: "standard-verdict", jobs: jobs.filter(({ run }) => run === 10).map(({ key }) => key) },
    candidate: { run: 20, verdict: "candidate-verdict", jobs: jobs.filter(({ run }) => run === 20).map(({ key }) => key) },
  };
}

type Fixture = ReturnType<typeof fixture>;
type Job = Fixture["jobs"][number];

function changeJob(plan: Fixture, key: string, change: Partial<Job>): Fixture {
  return { ...plan, jobs: plan.jobs.map((item) => item.key === key ? { ...item, ...change } : item) };
}

const rejectPlan = { matched: false, reason: "plan" };
const rejectEvidence = { matched: false, reason: "evidence" };
const rejectCoverage = { matched: false, reason: "coverage" };

describe("advisory first-use ledger plan admission", () => {
  it("admits a valid plan with reordered compact inputs for evidence validation", () => {
    expect(accountFirstUse(fixture(), undefined)).toEqual(rejectEvidence);
  });

  it.each([
    { name: "null", make: () => null },
    { name: "a scalar", make: () => 1 },
    { name: "an array with plan properties", make: (plan: Fixture) => Object.assign([], plan) },
    { name: "a callable with plan properties", make: (plan: Fixture) => Object.assign(() => undefined, plan) },
    { name: "null pins", make: (plan: Fixture) => ({ ...plan, pins: null }) },
    { name: "a non-hash head", make: (plan: Fixture) => ({ ...plan, pins: { ...plan.pins, head: 12 } }) },
    { name: "an array that coerces to a valid head hash", make: (plan: Fixture) => ({ ...plan, pins: { ...plan.pins, head: [plan.pins.head] } }) },
    { name: "a head with trailing bytes", make: (plan: Fixture) => ({ ...plan, pins: { ...plan.pins, head: `${plan.pins.head}z` } }) },
    { name: "a head with leading bytes", make: (plan: Fixture) => ({ ...plan, pins: { ...plan.pins, head: `z${plan.pins.head}` } }) },
    { name: "an invalid base hash", make: (plan: Fixture) => ({ ...plan, pins: { ...plan.pins, base: "wrong" } }) },
    { name: "an invalid tree hash", make: (plan: Fixture) => ({ ...plan, pins: { ...plan.pins, tree: "wrong" } }) },
    { name: "a non-string runtime", make: (plan: Fixture) => ({ ...plan, pins: { ...plan.pins, runtime: 1 } }) },
    { name: "a blank runtime", make: (plan: Fixture) => ({ ...plan, pins: { ...plan.pins, runtime: "  \t" } }) },
    { name: "object-shaped run collection", make: (plan: Fixture) => ({ ...plan, runs: { standard: plan.runs[0] } }) },
    { name: "null run", make: (plan: Fixture) => ({ ...plan, runs: [null, plan.runs[1]] }) },
    { name: "a zero attempt", make: (plan: Fixture) => ({ ...plan, runs: plan.runs.map((run) => ({ ...run, attempt: 0 })) }) },
    { name: "a fractional attempt", make: (plan: Fixture) => ({ ...plan, runs: plan.runs.map((run) => ({ ...run, attempt: 0.5 })) }) },
    { name: "a string attempt", make: (plan: Fixture) => ({ ...plan, runs: plan.runs.map((run) => ({ ...run, attempt: "1" })) }) },
    { name: "one non-string workflow path", make: (plan: Fixture) => ({ ...plan, runs: [plan.runs[0], { ...plan.runs[1], path: 1 }] }) },
    { name: "an unsupported planned role", make: (plan: Fixture) => changeJob(plan, "standard-plan", { role: "other" }) },
    { name: "a timed job without a selector", make: (plan: Fixture) => changeJob(plan, "compact", { selector: undefined }) },
    { name: "a timed job without an artifact", make: (plan: Fixture) => changeJob(plan, "compact", { artifact: undefined }) },
    { name: "a non-timed job with a selector", make: (plan: Fixture) => changeJob(plan, "candidate-plan", { selector: "a" }) },
    { name: "a non-timed job with an artifact", make: (plan: Fixture) => changeJob(plan, "candidate-plan", { artifact: "extra" }) },
    { name: "an invalid standard arm", make: (plan: Fixture) => ({ ...plan, standard: null }) },
    { name: "an invalid candidate arm", make: (plan: Fixture) => ({ ...plan, candidate: null }) },
    { name: "a non-string arm verdict", make: (plan: Fixture) => ({ ...plan, standard: { ...plan.standard, verdict: 10 } }) },
    { name: "an object-shaped arm inventory", make: (plan: Fixture) => ({ ...plan, candidate: { ...plan.candidate, jobs: {} } }) },
    { name: "a zero arm run", make: (plan: Fixture) => ({
      ...plan,
      runs: plan.runs.map((run) => run.id === 10 ? { ...run, id: 0 } : run),
      jobs: plan.jobs.map((item) => item.run === 10 ? { ...item, run: 0 } : item),
      standard: { ...plan.standard, run: 0 },
    }) },
  ])("rejects $name before reconciling observations", ({ make }) => {
    expect(accountFirstUse(make(fixture()), undefined)).toEqual(rejectPlan);
  });
});

describe("advisory first-use ledger graph and input coverage", () => {
  it.each([
    { name: "duplicate job keys", make: (plan: Fixture) => ({
      ...plan, jobs: [...plan.jobs, job("standard-plan", 10, "plan", [])].map((item, index) =>
        index === plan.jobs.length ? { ...item, name: "duplicate-key-job" } : item),
    }) },
    { name: "duplicate planned runs with the same distinct work count", make: (plan: Fixture) => ({
      ...changeJob(plan, "standard-plan", { run: 30 }), runs: [...plan.runs, { id: 20, attempt: 2, path: "other" }],
    }) },
    { name: "extra used run even though all planned runs are used", make: (plan: Fixture) => changeJob(plan, "standard-plan", { run: 30 }) },
    { name: "different planned run with equal used run count", make: (plan: Fixture) => ({
      ...plan, runs: plan.runs.map((run) => run.id === 10 ? { ...run, id: 90 } : run),
    }) },
    { name: "the same verdict workflow for both arms", make: (plan: Fixture) => ({
      ...changeJob(plan, "candidate-verdict", { run: 10 }), candidate: { ...plan.candidate, run: 10 },
    }) },
    { name: "duplicate job display names in one run", make: (plan: Fixture) => changeJob(plan, "standard-plan", { name: "standard-a" }) },
    { name: "duplicate timing artifact names in one run", make: (plan: Fixture) => changeJob(plan, "standard-b", { artifact: "timing-standard-a" }) },
    { name: "a known but unassigned job", make: (plan: Fixture) => ({ ...plan, jobs: [...plan.jobs, job("orphan", 20, "verify", [])] }) },
    { name: "a verdict carrying the wrong role", make: (plan: Fixture) => changeJob(plan, "candidate-verdict", { role: "verify" }) },
    { name: "a verdict in a different workflow run", make: (plan: Fixture) => changeJob(plan, "candidate-verdict", { run: 10 }) },
    { name: "an arm with a duplicate job entry", make: (plan: Fixture) => ({
      ...plan, candidate: { ...plan.candidate, jobs: [...plan.candidate.jobs, "compact"] },
    }) },
    { name: "an arm that has no mutation job", make: (plan: Fixture) => changeJob(plan, "compact", { role: "acquire" }) },
    { name: "an assigned job unreachable from the verdict", make: (plan: Fixture) => changeJob(plan, "standard-verdict", { needs: ["standard-a"] }) },
  ])("rejects $name in an otherwise valid topology", ({ make }) => {
    expect(accountFirstUse(make(fixture()), undefined)).toEqual(rejectPlan);
  });

  it("accepts reversed standard inventory order and checks exact compact membership and multiplicity", () => {
    const plan = fixture();
    const reordered = {
      ...plan, standard: { ...plan.standard, jobs: ["standard-plan", "standard-b", "standard-a", "standard-verdict"] },
    };
    expect(accountFirstUse(changeJob(reordered, "compact", { selector: "a,b" }), undefined)).toEqual(rejectEvidence);
    expect(accountFirstUse(changeJob(reordered, "compact", { selector: "a,b,c" }), undefined)).toEqual(rejectCoverage);
    expect(accountFirstUse(changeJob(reordered, "compact", { selector: "a,a" }), undefined)).toEqual(rejectCoverage);
  });

  it("refuses a blank selector member even when both inventories match", () => {
    const plan = changeJob(fixture(), "standard-a", { selector: "a," });
    expect(accountFirstUse(changeJob(plan, "compact", { selector: ",a,b" }), undefined)).toEqual(rejectCoverage);
  });
});
