# Verification — Shared test data red evidence

## Phase 1

- The signed test-only commit `dcc62483` produced 34 assertion failures on the existing runner. It recorded red in all five changed suites, including the real fixture-only and mixed Git replays and the rejected comparison cases. [Recorded red replay](reviews/phase-1/red-phase.log)
- With causal recording implemented, all 308 tests in the focused selector, evidence, phase runner, replay and worker suites passed. The unchanged direct-record controls ran with them.
- All six focused real Git causal cases passed. The runner records exact located fixture-only and mixed assertions and rejects coincident failures, missing consumers, unaudited inputs and tracked setup changes without recording a red checkpoint.
- The repository typecheck, changed-file ESLint checks and implementation scope check passed.
- The selected repository mutation command `pnpm run gate:mutation -- --base b8afb1dd604c7ae3d5db9d18e76ff8d0187738de --files gates/lib/story-selection.ts` returned exit 2. Stryker reported failed initial tests and wrote no mutation report. The lower-concurrency diagnostic attempts stopped before producing results to release the shared runner for another replay. The required hosted Mutation check is pending.
- The full affected Plants inventory contains 326 plants. The local affected list judged zero plants. [Plants receipt](reviews/phase-1/plants.md)

The [round 4 review](reviews/phase-1/round-4.md) approved phase 1 after [all 125 jobs](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49002028189) passed. The full Unit run and six shards matched on 440 files and 15,212 tests. The [updated Plants record](reviews/phase-1/plants.md) covers 335 plants. The [hosted evidence](reviews/phase-1/round-3-hosted-evidence.md) distinguishes individual mutant timeouts from job outcomes.

Ten inherited main merges precede the final fixes. The stock tool folded the 19 commits after the last merge, `6c638a20`, to three. Both [mapped trees](reviews/history-map.txt) matched and the first four checkpoints retained their original IDs. The [archived tip](https://github.com/Ocelle-HQ/ocelle-components/commit/d95830506804f9912cf74f867d09b62a5d662feb) preserves the signed review. Cold replay after the fold matched 44 assertion keys across five checkpoints and passed all 11 head files.

## Phase 2

The [tests-only red checkpoint](reviews/phase-2/red-phase.log) at `6846040c` recorded 31 failures. The 28 in-process assertions cover original consumer selection, comparator and observation identity, effective overlays and completed head cases. Three native tests reached the data-only replay failure after recording their original causal evidence. The attached fold changed both the red and parent IDs and preserved their trees.

Independent review found a deletion gap. Identical setup output could recreate a deleted helper on both sides. The [second checkpoint](reviews/phase-2/red-fix-1.log) at `5cb233b8` reproduced four cases with recreated regular files or dangling links during setup and execution. The runner now checks deleted paths at the tracked verification boundaries.

The [cold replay](reviews/phase-2/tdd-check.json) at `af05c4b0` matched all 31 phase assertion keys and four correction keys on the final overlays and passed all four selected files at head. All 831 in-process tests passed, as did Typecheck, scoped Code and Test lint and the three native cases. The native tests verify rederived scope, stale-record rejection, both remapped trees and the separate follow-up after the first fixture version lands. The [Plants selector](reviews/phase-2/plants.md) returned all 335 plants.
