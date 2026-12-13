---
phase: 1
round: 2
verdict: changes_requested
base: 110917f2e4ab12cfffe6e85923480518a1dd0548
head: 2d2eae2e8241f4110f6b08ba29b8de045a3b9bd0
tdd_check: pass
---

# Phase 1 review, round 2

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R2-01 | blocking | `gates/bin/plants.ts:647–648,679–680,693–694`, `gates/test/integration/plants.test.ts:155–164,261–265`, `gates/plants/unit-tests/pass-affected-selector-consumers/tree/gates/test/affected-selector.test.ts:47–51` | The selector correctly falls back to all Plants when descriptor location proof is unavailable. The integration assertions and new passing Plant demand a narrow result regardless of that capability. With Linux descriptor observations unavailable, the normal integration test failed at line 164 because the CLI correctly returned 56 of 56 selected, exit 0. The placed passing Plant makes the same unconditional assertion on the live inventory. This can turn the expected affected fallback into a failure of the ordinary local Unit tests or Plants run. The documented local test and gate recipes have no descriptor prerequisite. | Preserve the exact narrow proof and its prior nonvacuity controls when the required capability is independently available. Exercise the full fallback with its exact output when that capability is unavailable. Make the normal local tests and the placed Plant succeed in both supported outcomes without deriving their expectation from the selector's own result. Document the narrowing prerequisite. |

## Test quality

Signed phase red `a0ede4e6e6670ea0ff28005a7ac2fe4f6289a404` and its final overlay contain the same eight intended assertion identities. Signed fix red `6e1af1c87b8a7e4d6b78f5a2647da2dbe7c54349` and the final overlay on `cb3cf7d4f3377beb77baeb18d04d15e25487434e` contain the same three. I compared their projects, files, tests and assertion text and occurrence. The fix red changes only the two runnable test files. There are no test edits after that red. The five canonical head files match the declared inventory, with no deferment. The recorded 252-test run and exact check passed on `74420b14fe064a6c222fe2943225cac3c3e3daf0`, and the pinned review head adds only the six replay evidence files. [Canonical replay](tdd-check.json) · [Phase overlay](check-final-tests-on-base.log) · [Fix overlay](check-final-tests-on-fix-1-base.log) · [Head replay](check-head.log)

The placed proof runs the real CLI from its producing checkout. Its nested invocation only lists. The signed normal-Plant receipt at the corrected candidate records one judged Plant and exit 0 in 9.2 seconds. The earlier isolated checks of the same fixture caught the legacy broad selection and an omitted Mutation reader. The corrected Linux results and those negative controls are valid within that runtime. R2-01 concerns the separate unavailable-capability outcome. [Placed Plant receipts](plants.md)

## Checks run

- The exact affected listing exited 0 against the original phase base. It selected all 327 because `gates/bin/plants.ts` is shared gate source and judged zero. The ordinary full plan returned shards 1 through 77. The signed five-file run includes the complete-report verdict controls and independent registry and structural checks. [Plants results](plants.md)
- Independently ran only the two checkout-observation cases and the missing release-family case. All three passed. In a disposable tracked fixture with the 327-case inventory, the actual selector reported 42 cases from the four audited families when descriptor observations were available. A harmless unavailable-capability test double rejected only descriptor observations. The same CLI then exited 0 with 327 of 327, no judgments and the exact `vitest.config.ts (not mapped)` diagnostic. With that same test double, the existing focused integration test exited 1 because it demanded the narrow output. The checkout and directory entries stayed in place for both runs.
- Recorded Typecheck, Code lint and Test lint passed. The prior scoped Mutation invocation returned 143 without a report. Under the standing CI-first decision, complete hosted Mutation, Plants and the remaining required checks are still pending. [Verification records](plants.md) · [Standing CI-first decision](../../../022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf)

## Earlier findings

- **R1-01 resolved.** `gates/lib/plant-runner.ts:424–443` requires an inventory case for every applicable registered release family before contributing a narrow selection. The regression covers a changelog without Release readiness even after a prior narrow path, and README, description and additive exports without Pack contents. The complete and unregistered controls preserve case and first-path order. [Fix replay](check-red-fix-1.log)
- **R1-02 resolved for the comparison and read.** `gates/bin/plants.ts:647–695` checks the pinned base entry and index mode, then walks from a held root and parent handles. The opened leaf has to match both the expected checkout location and the verified regular-file identity and mode. Contents are decoded from that same handle, and the root Vitest check uses the proof without reading bytes. Failure closes the opened handles and leaves the recognized path on the conservative fallback. Both harmless boundary tests use the real CLI decision and confirm zero reads for the unbound observation. The separate defect in expecting narrow output when descriptor proof is unavailable is R2-01. [Fix record](round-1-fixes.md)
