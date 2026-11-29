# Replaced tests of phase 3 (030 US3)

Constitution VIII: an existing test that this phase's change makes wrong is replaced in the red commit by a stricter
one, never edited in the green commit. Each replaced test carries a comment naming 030 and the reason. Line numbers are
those of the red commit.

## ci.yml (T037; contracts/release-workflow.md § ci.yml change, FR-044)

Reason: "030 US3: ci.yml gains workflow_call with the inputs base and release; the mutation base reads inputs.base
first; Release workflow is a required check".

| File and line | Old assertion | New assertion | Why stricter or equal |
|---|---|---|---|
| `gates/test/ci-workflow.test.ts:24-35` (mutation-plan) | the last six lines with `BASE: ${{ github.event.pull_request.base.sha }}` | the same six lines with `BASE: ${{ inputs.base \|\| github.event.pull_request.base.sha }}` | the same lines, the new expression in full |
| `gates/test/ci-workflow.test.ts:37-61` (mutation-shard) | the first ten and last four lines with the old `BASE` | the same lines with the new `BASE` | as above |
| `gates/test/ci-workflow.test.ts:160-164` (release-readiness job) | the job's lines and the header's "requires the twenty-one check names" | the job's lines alone; the header's "twenty-two" is asserted by the new release-workflow job test | the count moves to the test of the job that changes it, one more |

New, beside them: the `on:` block exactly (`pull_request`, `workflow_call` with `base` string and `release` boolean
default `false`), the Sign-off job's `if: ${{ !inputs.release }}` with its range from `github.event.pull_request`,
`inputs.base` read only in `mutation-plan` and `mutation-shard` and `inputs.release` only in `signoff`, and the
release-workflow job with the header's twenty-two.

## Gate counts and lists (T037; FR-026, FR-044)

Reason, for each: "030 US3: release-workflow is a gate of FR-020 and Release workflow a required check".

| File and line | Old assertion | New assertion | Why stricter or equal |
|---|---|---|---|
| `gates/test/registry.test.ts:12` (`ids`) | twenty ids ending `release-readiness` | twenty-one, ending `release-workflow` | adds the new gate |
| `gates/test/registry.test.ts:19-23` | `last: fr020.slice(-2)` | `last: fr020.slice(-3)`, ending `release-workflow` | pins the three last ids |
| `gates/test/registry.test.ts:137-144` | empty registry and workflow: 40 findings, two name `release-readiness` | 42, two name `release-workflow` | adds the gate's two findings |
| `gates/test/registry.test.ts:166-171` | twenty gates | twenty-one (the ids list) | adds the gate |
| `gates/test/registry.test.ts`, "gives each new gate a CI job ..." | eight job shapes | also the release-workflow job's shape | one assertion more |
| `gates/test/registry-parts.test.ts:39-43` | twenty gates of FR-020 | twenty-one, `release-workflow` last | adds the gate |
| `gates/test/gates-readme.test.ts:86-117` | "twenty-one checks", the last three | "twenty-two checks", the last four Pack contents, Release readiness, Release workflow, Plants, then the full list | adds the check and its position |
| `gates/test/plant-runner.test.ts:764-776` "deals the repository's plants ..." | `others: 302`, four other shards | `others: 335`, five other shards | the thirty-three release-workflow plants |
| `gates/test/plants.test.ts`, `gates/test/plants-job.test.ts` (the fixture world) | `N plants of 20 gates`, `problems in N plants`, `toHaveLength(60)`, `2 * 51`, `ran: 60`, `others: 57`, shard `55 plants judged`, `ran: 53` | each count three more plants and one more gate (`21 gates`, `toHaveLength(63)`, `2 * 54`, `ran: 63`, `others: 60`, `58 plants judged`, `ran: 56`, ...); the affected-mode counts of selected plants stay | the registry fixture holds the new gate with a fail, a pass and a breaking plant |
| `gates/test/fixtures/registry/gates.json`, `ci.yml` | twenty gates and jobs | the `release-workflow` entry (`repo-tree`) and job | fixture data of the counts above |
| `gates/test/integration/plants.test.ts:118-124`, `213-219`, `268-274` | `missing("release-readiness", [])`, `56 problems` | also `missing("release-workflow", [])`, `59 problems` | the root lacks the new gate's plants too |
| `gates/test/integration/plants-robustness.test.ts:180-183` | `others: 18` | `others: 19` | one other gate more |
| `gates/test/evidence-reuse-shadow.test.ts:8-15` (`requiredJobs`) | twenty-one names | twenty-two, Release workflow after Release readiness; new cases reject a prior or current run without it | the observer's list gains the check (operator decision on recheck item 2b, option (a)) |
| `gates/test/integration/evidence-reuse-observe.test.ts:15-21` (`jobNames`) | twenty-one required names | twenty-two, Release workflow after Release readiness | as above |

New, beside them: `gates/test/plant-runner.test.ts` "selects the release-workflow plants beside the registry plants
for the workflow, which they read (030 US3)": a ci.yml change selects the release-workflow plants as well as the
registry's (the existing test of the registry plants, whose plant list has no release-workflow plant, is unchanged).

The changes to the registry fixture, `requiredJobs` and `jobNames` are shared test data: tests that read them fail on
the red commit on assertion lines it does not change, because release-workflow is not registered yet (the cause of
phases 1 and 2, #111; `reviews/phase-1/operator-red-decision.md`, `reviews/phase-2/operator-red-decision.md`).

## Shared-data failures of the red commit (#111)

`red.sh 3 phase` rejected red commit `22597239` (`tests_only: true`, `red: false`, `evidence.status: invalid`, first
problem `unchanged assertion in gates/test/plants.test.ts:92`). This is the shared-data cause of phases 1 and 2 (#111).
The operator decision for it is recorded in this directory by the orchestrator. The red commit was amended once before
this run. That amend made the four tests that read repository files fail on their assertions rather than on a read
error, and made the rule-coverage test fail while the gate has no rules.

The selected files ran at the red commit: 565 tests, 255 failing, every failure an `AssertionError`. Every new test
fails, and none passes. **127** fail on lines the red commit changed. These are the new behaviour. **128** fail on
lines it did not change:

| File | Failing tests | Shared data |
|---|---|---|
| `gates/test/evidence-reuse-shadow.test.ts` | 67 | `requiredJobs` holds Release workflow, the observer's list (`gates/bin/evidence-reuse-shadow.ts`) did not |
| `gates/test/plants.test.ts` | 44 | the registry fixture holds `release-workflow`, the FR-020 list did not (`not-fr-020`) |
| `gates/test/registry.test.ts` | 7 | the registry fixture and `ids`, as above |
| `gates/test/plants-job.test.ts` | 4 | the registry fixture, as above |
| `gates/test/integration/plants.test.ts` | 3 | the expected output names the release-workflow gate, which the real registry did not hold |
| `gates/test/ci-workflow.test.ts` | 2 | ci.yml data: the replaced mutation-plan and mutation-shard tests expect the `inputs.base` line (changed lines inside the expected array), and ci.yml did not have it yet. Their `expect(` lines are unchanged |
| `gates/test/integration/evidence-reuse-observe.test.ts` | 1 | `jobNames` holds Release workflow, the observer's list did not |

Check: the red commit's tests, with the scaffold, were run again on top of the shared data only, taken from the green
change: `gates/lib/registry.ts` (FR-020 list), `gates/bin/evidence-reuse-shadow.ts` (`requiredJobs`),
`gates/gates.json`, `.github/workflows/ci.yml` and the observer's ci.yml pin. All 128 passed (329 tests in those seven
files, none failing). So the shared data is their only cause.
