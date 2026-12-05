---
phase: 1
round: 1
verdict: changes_requested
base: 3dc4431a252d8769c3789698e7d592b1419356b1
head: 8c756abe48f39743044e74cadf5291d27b943c55
tdd_check: fail
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R1-01 | Blocking | `tdd-check.json`, `final_tests_on_base_exit` and `problems` · `gates/bin/story-evidence.ts:327–330` | The canonical replay records `final tests on base: no failing assertion`. It restores the complete changed test file onto the base, including the two corrected helper bodies next to their assertions. The canonical red is valid, and independent inspection confirms the alternate replay's seven intended failures. This blocker is in the standard review procedure. | Obtain a canonical pass under a reviewed replay procedure, or use the formal phase-acceptance route for the documented alternate proof. If using that route, explicitly resolve the separate canonical-pass requirements at fold and landing. Preserve the recorded `fail`. |

No implementation defects found. The review found one procedural blocker and no weakened browser assertions.

## Test quality

The signed red `4ede938e92e469f87932ad568bdb4460935cd99d` changes only the test file and records five scroll observations and two diagnostic assertions. The revised observer requires movement beyond the starting offset followed by a matching moved sample. The controls exercise delayed movement, no movement, ongoing movement, a first positive sample at the bound and a missing target. The real browser still uses native Tab and two ArrowRight presses. LTR caption geometry follows a settled positive offset, and the linked-cell row retains focus, ring, scroll and page containment checks. Both 320 px themes retain exact focus IDs, outline values, ring bounds, focused AX role/name and the outside-ring fixtures. [Signed red](red-phase.log) · [Test source](../../../../packages/styles/test/browser/prose.test.ts)

I compared the alternate replay patch with the signed red and final Git trees. The final source blob is `816b0d24b13f2275b869b75e0d9d8510e048623c`. Substituting only the bodies of `settledScroll` and `assertKeyboardRows` from the signed red yields `3d53b42f22351f334868481f5d5462620cc8b384`. I verified that the actual replay input matches that reconstruction. The seven recorded failures have the same case identities as the canonical red and each is an assertion failure. The sample sequence distinguishes the legacy return of zero from the corrected settled offset of 80. The historical one-off dark failure remains unattributed. [Implementation checks](checks.md#canonical-replay-disposition)

## Checks run

- Inspected the exact executable candidate replay at `7d53158287861540d93a862ace1152b14fa78989`. The full `styles-browser` prose file passed. The reviewed head adds only task and evidence records. The focused receipt records all 13 passing cases. I verified both intentional native Unit tests findings, including the dark single-field line and the light first line that attributes separate outline and missing-name measurements to their exact tables. [Head replay](check-head.log) · [Browser and gate checks](checks.md#real-browser-evidence)
- The implementation records passing repository Typecheck and scoped Code lint and Test lint. I independently ran the affected Plants listing on `base.sha`. It selected zero of 326, agreeing with the signed exit-0 receipt. Changed-source Mutation planned zero shards. Required hosted checks remain a landing condition. [Affected Plants](plants.md)
- The exact base and head replay records confirm that final test overlay and head both ran green. The story review procedure requires `changes_requested` while the canonical check is `fail`. `accept.sh` records acceptance for the latest review and lets `units.sh` close the phase. The normal fold still requires a passing post-fold canonical replay, and landing separately requires a passing report for each phase. Phase acceptance alone leaves those checks unresolved. [Base replay](check-final-tests-on-base.log) · [Canonical report](tdd-check.json)

## Earlier findings

First review round.
