---
phase: 1
round: 1
verdict: approved
base: ed92241d2648a8d8ddce37484182d14975b45867
head: d04f18b362969dc57e664cfb75f1a872e680dbf3
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | note | `packages/elements/test/scenarios/form-input.ts:154` | One in-process US2-22 legacy row measured a 672.1 ms settling interval outside its 200–400 ms range. The isolated row then passed in both harnesses, and the 19-row in-process repeat passed. | Keep the existing timing test and require the hosted Unit verdict. |

## Test quality

The test-only checkpoint `5043d0a8` failed eight intended native FormData comparisons, four per harness. The final replay against the old source failed those same eight comparisons and passed on `ec46cbdf`. The reviewed head adds only those replay records to that source and test tree. The replay defers no tests to hosted CI.

The shared fixture now constructs the control empty, adds its options and then connects it. Both form-data snapshots occur in the insertion task and directly confirm that the shadow select has yet to render. Both harnesses assert nonempty native controls, the legitimate empty entry, and omissions. The strengthened fixture retains the original assertions and proves that synchronous connection supplies the value. The retained rules assert native rendered omissions and the error announcement after reconnection. The existing FR-024 browser scenarios independently show the default after a reset in the insertion task.

The implementation uses the existing ordered light-DOM default rules before the first render and submits a value only for an enabled selected option. It uses the existing rendered selection logic after the first update. Connection retains the superclass announcement path and synchronizes form data without introducing an event or render request.

I checked the recorded mutation dispositions against the final source and its tests. The reduced related gate failed during its baseline without a report. The exact-line run with a passing baseline reported nine survivors. The replacement replays cover the connection and rendered-selection survivors, and the redundant connection guard identified by the remaining equivalent replacement is removed. The final isolated hook seeds failed at the form-data and reconnection-announcement assertions as expected. Full required Mutation remains pending. [Mutation evidence](mutation.md)

## Checks run

- Independent focused run passed all 29 tests across the in-process and built strict-CSP initial submission suites and form-select rules. The built suite verified a clean violation, request failure and console record.
- The initial legacy sample passed 35 of 36 tests. The only failure is R1-01. The independent isolated follow-up passed all four US2-22 and FR-024 rows across the two harnesses. The in-process 19-row repeat passed, including the prior timing row, the native reset tests and the FR-027 cases.
- Typecheck passed. The repository Code lint and Test lint configurations passed on all changed source and test files. Manifest checked 52 elements with no findings, and sign-off checked all six phase commits.
- The affected inventory exactly matches all 21 recorded Plants. The local subset judged 15 as expected. The five Visual cases and the full Axe case remain for required hosted Plants under the standing CI-first decision. The mutation plan selects one form-select shard. No hosted check result is asserted in this review.

## Earlier findings

First round.
