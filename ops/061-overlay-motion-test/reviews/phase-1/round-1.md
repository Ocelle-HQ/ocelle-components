---
phase: 1
round: 1
verdict: changes_requested
base: 1175979de0017f1adb99f4dcf78560187d310079
head: 3d2d832ffc2fd3bc63b9bdc2d5701cf2d1529050
tdd_check: fail
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R1-01 | blocking | [Canonical red](check-red-phase.log#L4) · [Final scope](test-scope.txt) | The canonical check replayed the historical red with the final six-file scope and exited class 2. A separate built dialog close-control row failed, so the replay accepted zero red assertions. The signed earlier two-file red still contains all four intended failures. | Establish an accepted canonical historical red for the four exact assertions while retaining all six runnable files for the corrected candidate. Resolve the replay scope through the planned operator decision, with the collateral result retained and the unrelated dialog assertion intact. |
| R1-02 | blocking | [Canonical base](check-final-tests-on-base.log#L1) · [Test overlay](../../../../gates/bin/story-evidence.ts#L329) | The canonical base arm selected zero tests and exited class 2 because the preceding replay supplied no proven assertions. Separately, the final overlay restores every changed runnable test file, including the corrected observer. The resulting base runnable files match the candidate before any tests execute. There is no measured canonical base verdict. | Prove the four final assertions against the genuine legacy observer through an approved, reproducible replay path and the corrected candidate through its full declared scope. Keep the static overlay limitation and the actual base result distinct. Leave T003 open until the canonical proof blocker is resolved. [Op tasks](../../tasks.md) |

The findings concern phase evidence. The reviewed diff and focused results show the correction delivering the requested behavior. [Motion evidence](motion.md)

## Test quality

The signed tests-only `a90bd343782edefe569506a103123b597357cec3` reached four exact full-observation assertion failures in the two original scoped witness files. For dialog and drawer in source and built Chromium, the failing value was `entry: []` after natural finish. Both standalone test files and their terminal assertion lines are byte-identical at this review head. The built assertion still independently requires the clean fixture record. [Signed red](red-phase.log) · [Source witness](../../../../packages/elements/test/overlay-entry-toggle.test.ts#L16) · [Built witness](../../../../packages/elements/test/browser/overlay-entry-toggle.test.ts#L24)

The page waits for the actual native animation, samples its running state, performs both property writes in one task, waits for the host update and requires the same sole running `Animation` afterward. The preserved full comparator still checks the overlay-specific frames, shown, modal and top-layer state, focus on `b1`, and an empty event record over the existing window. The delayed-delivery witness waits for the same animation's natural finish and independently verifies the actual late `ownAnimations` result is empty before returning the original observation unchanged. Missing, cancelled and genuinely distinct replacement animations fail at the expected stages in both harnesses. The edit stays within the four test paths, and the normal shared driver, production animation and unrelated row are outside the diff. [Page observation](../../../../packages/elements/test/scenarios/dialog.ts#L183) · [Original row](../../../../packages/elements/test/scenarios/dialog.ts#L2487) · [Delayed witness](../../../../packages/elements/test/scenarios/overlay-entry-toggle-witness.ts#L16) · [Native controls](motion.md#local-browser-results)

## Checks run

- Checked the raw focused receipts for `f1eea3f3f13d21e51cd8f659aa482e81a987b7c8`. They record 37 named source and built cases passing across six files and 20 real diagnostic controls. The canonical candidate check separately passed all six declared files with no deferrals. The reviewed commit after `f1eea3f3` adds phase evidence only. Type, Code lint, test lint and sandbox-path checks passed in the candidate receipts. [Local receipts](motion.md#local-browser-results) · [Canonical candidate](check-head.log)
- Repeated the base-pinned affected Plants selection. It exited 0 with zero of 326 selected and none judged, consistent with the phase receipt. Base-pinned changed-source Mutation exited 0 with no package or gate source line to mutate. [Plants](plants.md)
- Read the actual canonical verdict and compared the four changed runnable test paths with the overlay implementation. Canonical status stays `fail` despite the green candidate arm. The current review leaves the full hosted requirements due. [Canonical verdict](tdd-check.json)

## Earlier findings

This is the first phase review.
