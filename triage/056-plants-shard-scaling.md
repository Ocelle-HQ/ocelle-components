---
triage: 056
issues: [48]
decision: mission
target: "plants-shard-scaling"
in_scope: [48, 34]
out_of_scope: [28, 31, 39, 40, 41, 42, 55, 66, 68, 112]
semver: none
spec_prompt: "From #48, #34 and triage/056-plants-shard-scaling.md, design and prove a Plants CI execution model that scales with Storybook growth, bounds runner disk cleanup and addresses growth pressure in the named Visual, Axe and Plants robustness integration tests. Preserve the full required Plants verdict, every plant outcome and complete Visual and Accessibility coverage. Verify a complete hosted candidate with all Plants shard jobs at or below 570 seconds, at least 4 GiB free at each shard's end and exact planned and observed coverage, and record comparable timing and disk evidence. Keep the local affected-selection policy in #66."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T02:16:28Z
---

# Triage 056 for Plants shard scaling

## Issues read

- #48 asks to keep every hosted Plants shard at or below 570 seconds as the story set grows, and to bound cleanup. The follow-up comment explicitly includes the repository Visual, Axe and Plants robustness integration tests. The issue is open, has the operator assigned and has a claim. It has no labels, milestone, parent or sub-issues. The issue timeline links PRs #43 and #50 as evidence. No open implementation PR for the request was found. [Issue #48](https://github.com/Ocelle-HQ/ocelle-components/issues/48) · [Scope follow-up](https://github.com/Ocelle-HQ/ocelle-components/issues/48#issuecomment-7015740125)
- #34 asks for bounded Plants runner cleanup and proof that each shard finishes with at least 4 GiB free and within the same time budget. It is open and has no assignee. #66 asks for a safer, narrower fallback in the separate local `--affected` mode. [Issue #34](https://github.com/Ocelle-HQ/ocelle-components/issues/34) · [Issue #66](https://github.com/Ocelle-HQ/ocelle-components/issues/66)

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| #34 | Runner cleanup | In scope | Both issues ask for a cleanup change in the same hosted job and use the same final shard budget. Verify the disk floor together with the timing. |
| #41, op 016, PR #45 and #66 | Local affected Plants | Out of scope | The affected selector serves phase-local verification. Required hosted Plants must judge the complete registry. [Op 016](../ops/016-plants-affected/op.md) · [PR #45](https://github.com/Ocelle-HQ/ocelle-components/pull/45) |
| Missions 006, 009 and 012, PRs #24, #46 and #50 | Storybook and Plants | Landed inputs | Decisions 25, 29 and 30 establish cleanup, deterministic partitioning and the timing and disk criteria. Mission 012 reduced Visual and Axe shards to one plant and recorded the need for a new plant execution design. [Mission 006 plan](../specs/006-storybook-workbench/plan.md) · [Mission 012 timing](../specs/012-button-action-row/reviews/phase-6/ci-run.md) |
| PR #120 | Current measured baseline | Landed input | Its hosted run matches the scoped workflow, plant inventory, runner and relevant test files on pinned main `81f6b5ea`. It supplies the baseline timing evidence below. [PR #120](https://github.com/Ocelle-HQ/ocelle-components/pull/120) |
| #28, #31 and #68 | Registry, contracts and gate tooling | Out of scope | Registry documentation checks, the Storybook failure diagnostic, the local Podman issue and the separate plant-repo hook report have their own scope. Update documentation for any contract this mission changes. |
| #39, #40, #42 and #55 | Mutation CI | Out of scope | Mutation has its own shard timing, selectors and full-suite guarantees. Preserve its existing obligations. |
| #112 and release PR #121 | Parallel CI-facing work | Coordinate shared files | The scoped Visual observer and required release job inventory have their own review and must survive integration. Current #121 adds release jobs without changing the Plants shard body. [PR #124](https://github.com/Ocelle-HQ/ocelle-components/pull/124) · [PR #121](https://github.com/Ocelle-HQ/ocelle-components/pull/121) |

## Decision

**Mission with no package release impact.** Current main covers 445 Storybook stories and plans 77 Plants shards for 326 plants. The split is four other shards, 48 single-plant Visual shards and 25 single-plant Axe shards. Lowering the plants-per-shard count cannot shorten a single plant. The work needs an execution design that proves equivalent coverage for costly individual cases, alongside distinct cleanup and integration-test proofs. There is no existing active feature that owns those deliverables.

PR #43 measured 10 of 28 jobs above 570 seconds, with a maximum job time of 726 seconds. PR #50 measured 30 of 77 jobs above the threshold, with peaks of 728 seconds for jobs and 616 seconds for the Plants step. At the current story count, PR #120 attempt 1 passed all 77 shards and the aggregate. GitHub job timestamps show 60 of 77 jobs over 570 seconds, a peak of 1,677 seconds and 18.78 total runner-hours. At least 43 Plants steps exceeded 570 seconds, with a recorded peak of 1,183 seconds in shard 41 (`visual/fail-token-changed`). Five gate steps have missing or zero-length API durations. Cleanup spans 34 to 330 seconds. Shard 17 (`visual/fail-font-file-missing`) spent 945 seconds in Plants and 330 seconds in cleanup, starting with 85G free and finishing with 98G after cleanup. That one disk observation does not establish the minimum across the matrix. [PR #43 run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/43794497845) · [PR #50 run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/44556435164) · [PR #120 run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47235399789) · [Shard 17](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47235399789/job/144713335476) · [Shard 41](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47235399789/job/144713335892)

## Scope

- Measure the expensive individual cases and the overheads on the current Storybook inventory. Design how to separate repository-wide proofs from fixture-local work or partition the work of an expensive case. Prove that the required Plants check still accounts for every registered case and its exact expected verdict, and fails closed on incomplete, unexpected, duplicate or unexecuted work. Preserve relevant positive, negative and infrastructure-error cases and the independent full Visual and Accessibility checks, including their current browser, theme and engine coverage.
- Replace unconditional broad runner cleanup with a bounded policy supported by observed disk demand. Verify the whole matrix, including other shards, with each shard at or below 570 seconds and at least 4 GiB free at its end. Record separate cleanup, gate-step, job-wall and runner-hour measures from an exact hosted candidate alongside the baseline and the aggregate verdict. Exercise the low-space path and compare the growing-story case so today's budget is meaningful beyond one runner image.
- Examine the existing repository-wide Visual integration test at 1,200 seconds and the Axe and Plants robustness tests at 600 seconds. Measure those named cases, preserve their assertions and the same failure classes, and address growth without relying on raised timeouts alone. The robustness test exercises contrast and brand-rule plants in a synthetic workspace. Its performance must be measured independently of the hosted Storybook shard trend.
- Use test-first evidence for new execution and verdict behavior. Preserve the separate phase-local `--affected` policy and #66's conservative fallback obligation. Coordinate changes to `.github/workflows/ci.yml` and its registry fixtures with parallel work before integrating.

## Risks and open questions

- A case-local fixture must retain the shared inputs and failure mode that made its original result informative. Repository-dependent cases such as a changed token need proof that omitted story-theme interactions cannot hide a failure, or complete coverage across the new partitions.
- Setup, image copies and hosted reporting vary. Preserve separate wall and step measures and report unavailable measurements. Cleanup needs a measured disk test on constrained and well-provisioned runners as well as the final full-matrix check. A job cancellation alone would leave a missing shard verdict.
- Partitioning within a plant may require versioning or adapting plan and report validation. Review deterministic ownership, duplicate and missing results and the mapping from execution units back to the original plant. Preserve authoritative exit and failure behavior in all supported modes.

## What would change this decision

If measurement demonstrates that a single bounded tweak closes the timing gap with existing coverage and report contracts, reassess an op. If the time budget is unattainable under the current coverage, use measured tradeoffs to request an explicit decision before changing the budget or the required evidence. A cleanup-only interim change would address #34, with #48 still tracking the verified scaling and integration work.
