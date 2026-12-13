# Phase 1 review round 2 fixes

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R2-01 | fixed | The old focused root Vitest integration test failed at its exact output assertion when the disposable runner could not observe descriptor locations. It expected 12 of 56. The actual CLI exited 0, mapped the edit to the full 56 of 56, and judged none. | `gates/test/integration/plants.test.ts`, the placed `unit-tests/pass-affected-selector-consumers` test, and the local CLI description in `gates/README.md`. |

The baseline was `0147c1390532142d88116d768e7cea56d41abcae`, with the same executable and test files as reviewed `64e6c7acffe7da22e4c22683b7069018ea6d84d0`. The witness used `pnpm exec vitest run --project gates-integration gates/test/integration/plants.test.ts -t 'four actual root Vitest readers'` with a process-local test double that returns `ENOENT` for descriptor-location reads. The test exited 1 at the existing assertion. Its received stderr was exactly `note: affected: every plant, by vitest.config.ts (not mapped)`, and its received CLI status was 0. The production behavior is correct. This round corrects test expectations under the story-fix provision for a defective test. The existing phase and fix-1 canonical red records remain the behavior proofs.

The integration and placed tests now choose their one exact expected result using independent descriptor-relative traversal and location observation of their own fixture. Tests with supported comparisons on Linux retain their exact narrow result. Tests without proof expect the exact full inventory and first selecting path. A test-local unavailable observation also checks that neither the unverified manifest nor the Vitest input is read. Independent prose and unchanged trees still select zero. Linux control expectations, original test names and all eight phase and three fix-1 source-text occurrence anchors in the existing canonical record were checked on the candidate. No whole-repository or canonical replay was run during this scoped implementation. [Existing canonical record](tdd-check.json)

The five declared native files passed all 252 tests. The `-t 'affected'` integration selection passed all nine selected cases with only the descriptor-location observation unavailable. Typecheck, changed-file Code lint and Test lint passed. [Plants outcomes](plants.md)

## Placed proof controls

Each result below used `node gates/bin/plants.ts --root <scratch> --affected HEAD` with only an untracked probe inside the ordinary Plant. The corrected Plant assertion was identical across all five runs, Git blob `2cc7671af463f21bcc57a8f36a2c99d8cedffd97`. The native runtime provided descriptor observations. The unavailable runtime rejected only descriptor-location observations in the scratch processes. Neither lane moved or redirected fixture paths.

| Input | Scratch HEAD | Selector blob | Outer result |
| --- | --- | --- | --- |
| Legacy broad selector from phase base `110917f2`, native | `f09a63b52c24c8657cc378eb5b7921d0288eb02c` | `e2f7269e9372a78186ab59e6f383007d342c0acd` | Exit 1, the exact root Vitest result test reported a finding. |
| Native selector with the Mutation reader omitted | `ca4571009847829b943a58e22f1419acbbcd60f4` | `d83ac40990229b5d568abede09864fd946ba8d75` | Exit 1, the same exact root Vitest result test rejected the omitted family. |
| Unavailable observation with a deliberately empty result for unproved Vitest | `8a60d01708a7eb6edd5bc1844c00b9d738b61ca0` | `9dddbd932790939e05ec87c4c956a3201c0ca3a0` | Exit 1, the same test rejected the zero result where it requires full fallback. |
| Restored candidate, native | `56b3857bc4ef5749eecddc2417b7eaafd4c66058` | `f81955a2b35499ba8d2077a5bbfcb7b3e2eff17b` | Exit 0, one Plant judged as expected. |
| Restored candidate, unavailable observation | `56b3857bc4ef5749eecddc2417b7eaafd4c66058` | `f81955a2b35499ba8d2077a5bbfcb7b3e2eff17b` | Exit 0, one Plant judged as expected. |

All three negative runs reported `gates/test/affected-selector.test.ts:30` and named the test that checks the exact affected root Vitest result and zero selection for independent prose. They used disposable selector variants with the same config, Plant inventory and test. Scratch source was restored and byte-compared with the candidate for both passing controls.
