---
phase: 2
round: 1
verdict: changes_requested
base: 7ed141cbb6eae050684f428b2c236028a7543a0e
head: 1eaf97a3eb648c39b96fd8c95d9f6bd5f1c63c4d
tdd_check: pass
---

# Phase 2 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | `gates/lib/mutation/report.ts:64–73`, `:172–175`, `:382–386` | A missing report can promote an unattributed line to a definite initial-run cause. I passed the `mutation()` entry point a Stryker process with a missing report and only a timeout line from a different PID, with no matching start. Exit 2 and empty stdout were correct, but stderr reported `Stryker wrote no report (Initial test run timed out!)`. A malformed clock value with the same output had the same result. The scoped parser discards the record, then the missing-report fallback takes the original line from the merged streams. This fails FR-005 and User Story 2 scenario 3, and conflicts with the output contract's rule against making a claim from an unidentified process. | Add a red gate case for a missing report and a timeout marker without a trusted start or attributable terminal record. Prevent untrusted initial-run markers from establishing the final missing-report cause. Keep exit 2, empty stdout and the existing exact confirmed-failed-test cause. |

## Test quality

The canonical replay passed. The signed red commit `ac4169d2` changes two test files only. The red and final-tests-on-base logs each record 17 assertion failures for missing diagnostic behavior. The checked implementation `f893a3e2` passes both replay files and the review head adds only the four replay records. The test changes after the red commit retain the exact prior unread-entry error and assert the new baseline line and the total number of stderr lines. No test scope was deferred to CI by the replay.

The real failure and deadline cases assert the gate exit, both output streams and report absence. The ambiguity cases in `gates/test/mutation-split.test.ts:433–449` always prepend a valid start from the launched process. That fixture misses the absent-start path in R1-01, where the fallback can reuse the rejected text. Full mutation testing is left to the required hosted gate under the standing CI-first decision.

## Checks run

- The pinned Node 26.13.0 and pnpm 12.16.1 ran 118 focused gate tests successfully. Both pinned Stryker 10.1.1 integration cases passed independently, including the 600 ms effective deadline and the retained failed-test cause. The additional direct `mutation()` check reproduced R1-01.
- Repository typecheck, scoped source and test ESLint, sign-off inspection and diff whitespace checks passed.
- The required workflow and both standard Stryker configurations have the same contents as the phase base. The default dry-run limit remains five minutes and the elements configuration remains 45 minutes. The report classification and stdout order are covered by the focused replay. Verified `--plan`, exit 0, exit 1 and exit 2 cases retain their existing formats or exit meanings.
- The independent affected Plants listing selected all 326 plants and matched the phase record. Full hosted Plants and Mutation remain required before merge.

## Earlier findings

This is the first review of phase 2.
