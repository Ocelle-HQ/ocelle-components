# Verification — Shared test data red evidence

## Phase 1

- The signed test-only commit `dcc62483` produced 34 assertion failures on the existing runner. It recorded red in all five changed suites, including the real fixture-only and mixed Git replays and the rejected comparison cases. [Recorded red replay](reviews/phase-1/red-phase.log)
- With causal recording implemented, all 308 tests in the focused selector, evidence, phase runner, replay and worker suites passed. The unchanged direct-record controls ran with them.
- All six focused real Git causal cases passed. The runner records exact located fixture-only and mixed assertions and rejects coincident failures, missing consumers, unaudited inputs and tracked setup changes without recording a red checkpoint.
- The repository typecheck, changed-file ESLint checks and implementation scope check passed.
- The selected repository mutation command `pnpm run gate:mutation -- --base b8afb1dd604c7ae3d5db9d18e76ff8d0187738de --files gates/lib/story-selection.ts` returned exit 2. Stryker reported failed initial tests and wrote no mutation report. The lower-concurrency diagnostic attempts stopped before producing results to release the shared runner for another replay. The later hosted Mutation run passed as recorded below.
- The full affected Plants inventory contains 326 plants. The local affected list judged zero plants. [Plants receipt](reviews/phase-1/plants.md)

The [round 4 review](reviews/phase-1/round-4.md) approved phase 1 after [all 125 jobs](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49002028189) passed. The full Unit run and six shards matched on 440 files and 15,212 tests. The [updated Plants record](reviews/phase-1/plants.md) covers 335 plants. The [hosted evidence](reviews/phase-1/round-3-hosted-evidence.md) distinguishes individual mutant timeouts from job outcomes.

Ten inherited main merges precede the final fixes. The stock tool folded the 19 commits after the last merge, `6c638a20`, to three. Both [mapped trees](reviews/history-map.txt) matched and the first four checkpoints retained their original IDs. The [archived tip](https://github.com/Ocelle-HQ/ocelle-components/commit/d95830506804f9912cf74f867d09b62a5d662feb) preserves the signed review. Cold replay after the fold matched 44 assertion keys across five checkpoints and passed all 11 head files.

## Phase 2

The [tests-only red checkpoint](reviews/phase-2/red-phase.log) at `6846040c` recorded 31 failures. The 28 in-process assertions cover original consumer selection, comparator and observation identity, effective overlays and completed head cases. Three native tests reached the data-only replay failure after recording their original causal evidence. The attached fold changed both the red and parent IDs and preserved their trees.

Independent review found a deletion gap. Identical setup output could recreate a deleted helper on both sides. The [second checkpoint](reviews/phase-2/red-fix-1.log) at `5cb233b8` reproduced four cases with recreated regular files or dangling links during setup and execution. The runner now checks deleted paths at the tracked verification boundaries.

The [cold replay](reviews/phase-2/tdd-check.json) at `af05c4b0` matched all 31 phase assertion keys and four correction keys on the final overlays and passed all four selected files at head. All 831 in-process tests passed, as did Typecheck, scoped Code and Test lint and the three native cases. The native tests verify rederived scope, stale-record rejection, both remapped trees and the separate follow-up after the first fixture version lands. The [Plants selector](reviews/phase-2/plants.md) returned all 335 plants.

## Phase 2 hosted Mutation follow-up

The [first integrated run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49020365940) tested `c7eaf31cdbc9c1c3d06538f8f02d29de745c21ae` from PR head `6d6a57b4` and main `803de702`. Nine shards reported 56 findings. No quality gate, threshold, timeout or test exclusion changed.

| Prior line and job | Findings | Follow-up |
| --- | ---: | --- |
| [253](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49020365940/job/150780440049) | 1 | Collect sources once in insertion order. A separate helper-source test fails when the helper read is removed. |
| [331, 336](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49020365940/job/150780440045) | 2 | Distinguish an absent committed scope from a read failure. |
| [690, 693](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49020365940/job/150780440117) | 3 | Check the exact mismatched fixture and missing overlay path before dispatch. |
| [737](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49020365940/job/150780440088) | 2 | Verify replay with no effective restore paths. |
| [1466](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49020365940/job/150780440132) | 1 | Refuse a red verdict without an observed assertion. |
| [1467–1488](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49020365940/job/150780440196) | 14 | Distinguish mislabeled, incomplete and duplicate observations and mismatched case locations. |
| [1592–1624](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49020365940/job/150780440227) | 21 | Compare hunk boundaries, partial consumer selection, changed declarations and exact diagnostics. |
| [1665–1689](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49020365940/job/150780440203) | 11 | Verify overlay assertion identity, control outcomes and project-qualified head selection. |
| [Classifier 434](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49020365940/job/150780440385) | 1 | Check the reason for rejecting a nominal pass with errors. |

At equal cardinality each unique candidate identity requires a matching control location. A duplicate in the control necessarily leaves at least one candidate unmatched. The simplified comparison agreed with the original on 69,905 pairs of inventories of length zero through four over four possible identities.

The stock local 1564–1627 shard on the original PR head reproduced all 21 rows. Direct fault checks covered the timeout variants at lines 1574 and 1582 and both possible substitutions at 283. Forcing direct selection through the causal branch exposed an additional test gap. The added assertion fails under that mutation for both ordinary and merged histories. All 182 phase tests passed on the restored source.

The [next workflow](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49026876442) cleared 23 of 24 Mutation shards. The [remaining finding](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49026876442/job/150801512414) forced causal source collection in direct mode at line 254. A new paired test holds the selected files fixed and varies which one changed. Only the new test failed under the exact replacement. All 112 replay tests passed on the unchanged runner. The [phase check](reviews/phase-2/tdd-check.json) reused the two unchanged historical red runs, matched 31 and four keys on fresh overlays and passed the five selected files on the updated head.

### Phase 2 candidate verification

All 130 jobs in [CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49029171012) passed for head `93f50cf6995c1a8ea3bc9ea3d39ea443ac02373f` on main `803de702c68f5e4383716117a34029ed8a254957`, tested as `e5d128712c2b2284d540f0f226cce5289aec4ff4`. [SonarCloud](https://github.com/Ocelle-HQ/ocelle-components/runs/150809403206) and [Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49029171012/job/150815647028) passed. The affected list still selects all 335 plants. After checking all eight archive digests, the repository verifier matched the six Unit shards and the [full run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49029171012/job/150808789931) to the same merge inventory of 440 files and 15,278 tests.

All 24 [Mutation shards](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49029171012/job/150811306107) passed with no survivors among 1,363 mutants. Five individual mutations timed out. Direct substitutions at lines 441, 472, 570 (all five possible conditions), 752 and 1578 failed focused tests in every case. The unchanged runner passed 371 tests.

A private clone used a local main mirror at the verified base. Phase 1 reran all five historical records, matched all 44 keys on fresh overlays and passed 11 final files. Phase 2 reused the unchanged historical results, matched 31 plus four keys on fresh overlays and passed all five final files. The hosted checks apply to this candidate only. A fold requires renewed proof.

### Integrated replay after the phase folds

On `65f684cfbe50bdff2740a03c1c32809096289e9c`, both phases used the integrated main revision `803de702c68f5e4383716117a34029ed8a254957`. The runner rebuilt all seven historical runs and all overlays without cache reuse. It matched 44 and 35 original assertions and passed 11 and five final files respectively. The [mapping](reviews/history-map.txt) preserves both red commits and both parents from phase 2.

[CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49040031941) tested `7789367ac0a39c384e89f44c3aea6850aba46d5f`. All 24 Mutation jobs passed after removal of the obsolete exclusion. Four individual mutations timed out. Direct substitutions at lines 335, 441, 694 and 1577 failed one, 22, one and one tests respectively. All 380 passed on the unchanged source.
