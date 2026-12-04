# Phase 2 review round 1 fix tasks

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R1-01 | Planned. Use attributed initial-run evidence for a definite cause. Retain ordinary process error context and the actual process exit fallback. | Invoke `mutation()` with a missing report and only a wrong-PID or malformed-clock timeout line. Require exit 2, empty stdout and the exact generic missing-report explanation. | `gates/test/mutation-split.test.ts`, `gates/test/mutation-report.test.ts`, `gates/lib/mutation/report.ts` |

The operator approved the fix. The [review](round-1.md) records a false timeout explanation on the phase 2 entry point. This is the no-attributable-record case under FR-005 and User Story 2 scenario 3.

## T010 [US2] — Record the red diagnostic assertion

Prerequisites none. One implementation owner writes `gates/test/mutation-split.test.ts` and `gates/test/mutation-report.test.ts`.

- In the existing `mutation gate: initial test run diagnostics` block, use `gate()` to call the actual `mutation()` entry point. Supply one changed gate file so the default configuration is invoked. The injected Stryker process returns `pid: 166` and `exitCode: 1` and writes no report. Give it only the terminal timeout line, with no start and no other error. Use `18:00:01 (167) ERROR DryRunExecutor Initial test run timed out!` in one case and `18:77:01 (166) ERROR DryRunExecutor Initial test run timed out!` in the other.
- Require `result.code` to be `2`, `result.out` to equal `[]`, and `result.err` to equal the single line `mutation: could not run: Stryker wrote no report (Stryker exited 1); run pnpm test and check stryker.config.json`. The exact stderr assertion must fail on the reviewed source because it currently uses `Initial test run timed out!` as the missing-report cause. No reliable initial-run record means no separate initial-run diagnostic line.
- Cover the unaccompanied `Stryker` summary `There were failed tests in the initial test run.` at the same entry point. It has the same generic missing-report expectation without an attributable start and outcome. With an ordinary tool error also present, check that an untrusted initial-run-looking line later in the captured output does not displace the ordinary error. Keep the genuine missing-plugin, generic error ordering and actual exit-code cases.
- Keep the existing attributed `cause indeterminate` case, confirmed failed-test case and confirmed deadline. The report-classifier failed-test fixture may supply the established attributed failed outcome explicitly so it keeps asserting the same exact cause. Its raw log alone cannot stand in for the entry point's attribution. Keep the two pinned Stryker integration witnesses for the failed test and effective 600 ms deadline.
- Commit the test changes alone with sign-off. Run `.specify/extensions/story/scripts/red.sh 2 fix-1` and confirm the new gate cases fail at the stderr equality assertion. Record the expected and actual messages.

## T011 [US2] — Make the missing-report diagnostic honor attribution

Prerequisite T010. The same implementation owner writes `gates/lib/mutation/report.ts`.

- Use the structured attributed outcome to select the initial-run cause. A confirmed failed initial test keeps `There were failed tests in the initial test run.` A confirmed deadline keeps `initial test run reached its deadline`. An attributable but ambiguous sequence keeps `initial test run cause indeterminate`.
- Keep the raw error fallback for ordinary process errors. Exclude raw initial-run markers and the generic initial-run failure summary from that fallback when attribution cannot establish a definite cause, including rejected PID, timestamp or forwarded records. Choose the last eligible ordinary error in the existing output order or use the actual Stryker exit value when none remains. No missing-report case emits mutant report lines or changes the gate's exit 2.
- Preserve the effective configured deadline and the existing timing and per-configuration diagnostic behavior. The usable report stays authoritative for exit 0 or 1 and output order. Keep existing unread-entry and malformed-report diagnostics, selection and standard and advisory verdict behavior.

## T012 [US2] — Verify the focused fix and preserve the review evidence

Prerequisite T011. The same owner updates this note and the evidence in `specs/046-elements-mutation-dry-run/reviews/phase-2/`: `red-commits`, `red-fix-1.log`, `plants.md`, `tdd-check.json`, `check-red-fix-1.log`, `check-final-tests-on-fix-1-base.log`, `check-final-tests-on-base.log` and `check-head.log` as produced by the canonical scripts.

- Run the focused gate tests in `gates/test/mutation-split.test.ts`, `gates/test/mutation-report.test.ts`, `gates/test/mutation-shards.test.ts` and the two bounded initial-run cases in `gates/test/integration/mutation.test.ts` with the pinned toolchain. Run the applicable typecheck, Code lint and Test lint. Preserve the red assertions in the canonical `.specify/extensions/story/scripts/tdd-check.sh 2` replay and record the green results.
- Refresh the affected Plants selection using the phase base. If shared gate source again selects all 326 plants, keep the standing CI-first selection-only reporting and record that full Plants and Mutation remain required on hosted CI. Update the finding row after the fix, then return the signed fix and evidence for the independent round 2 review.
