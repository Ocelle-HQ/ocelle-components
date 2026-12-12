# Verification — Shared test data red evidence

## Phase 1

- The signed test-only commit `dcc62483` produced 34 assertion failures on the existing runner. It recorded red in all five changed suites, including the real fixture-only and mixed Git replays and the rejected comparison cases. [Recorded red replay](reviews/phase-1/red-phase.log)
- With causal recording implemented, all 308 tests in the focused selector, evidence, phase runner, replay and worker suites passed. The unchanged direct-record controls ran with them.
- All six focused real Git causal cases passed. The runner records exact located fixture-only and mixed assertions and rejects coincident failures, missing consumers, unaudited inputs and tracked setup changes without recording a red checkpoint.
- The repository typecheck, changed-file ESLint checks and implementation scope check passed.
- The selected repository mutation command `pnpm run gate:mutation -- --base b8afb1dd604c7ae3d5db9d18e76ff8d0187738de --files gates/lib/story-selection.ts` returned exit 2. Stryker reported failed initial tests and wrote no mutation report. The lower-concurrency diagnostic attempts stopped before producing results to release the shared runner for another replay. The required hosted Mutation check is pending.
- The full affected Plants inventory contains 326 plants. The local affected list judged zero plants. [Plants receipt](reviews/phase-1/plants.md)

Phase 2 owns the independent historical red/base/head replay and fold proof. The complete hosted run, including Plants, remains required on the landing candidate.
