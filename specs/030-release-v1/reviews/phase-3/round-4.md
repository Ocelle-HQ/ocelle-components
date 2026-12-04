---
phase: 3
round: 4
verdict: changes_requested
base: 3b4a8528fad7385d6ca61644182fcd71bca0fc65
head: b5729a1
tdd_check: pending
reviewer: human:jeroennouwsdev (operator round, recorded by the orchestrator)
---

# Phase 3, round 4: operator round, the pull request's CI and SonarCloud findings

<!-- Not a reviewer-renata review. During the /ocelle-land pass of PR #121 (2026-12-04) the orchestrator classified
every red check of CI run 46777904337 and Release dry run 46777904666 on b5729a13, and the open issues of the
SonarCloud quality gate of the pull request, and put the fix route to the operator. The answers are quoted verbatim.
Operator, answering "PR 121 (mission 030) has real CI defects in phases 1–4 ... How should I proceed?" with "Operator rounds (Recommended)": "Record one operator round per affected phase (1, 2, 3, 4) quoting this decision, then fix test-first with a review round per phase, as the constitution and /ocelle-land require."
The fix round that follows is label fix-4 (`red.sh 3 fix-4`); a review round 5 covers it. -->

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| O4-01 | blocking | gates/lib/release-workflow-rules.ts:197, 361, 411, 423, 450 (twice) | SonarCloud typescript:S2871 (Reliability, high), six times: `sort()` without a compare function. | As O3-01 of phase 2: red first where the order is observable, then an explicit comparator. |
| O4-02 | blocking | gates/test/release-workflow.test.ts | SonarCloud: 304 duplicated lines on new code, the largest part of the 4.5% that fails the 3% gate. Operator, answering "Sonar's duplication on new code is 4.5% against a 3% limit ... What should happen to it?" with "Refactor tests (Recommended)": "Pull the repeated setup and assertions in those two test files into shared helpers, with behaviour unchanged, as part of the phase 3 round." | Refactor the test file into shared helpers (or `it.each` tables) with every test name and assertion kept; the same tests pass, and their count is unchanged. No red commit: a behaviour-neutral refactor of tests; the reviewer checks no assertion was weakened. |
| O4-03 | blocking | gates/test/gates-readme.test.ts | SonarCloud: 131 duplicated lines on new code (phases 1 to 3). Same operator answer as O4-02. | As O4-02. |
| O4-04 | blocking | gates/plants/release-workflow/fail-destructive-npm/tree/.github/workflows/release.yml:121; gates/plants/release-workflow/fail-workflow-permissions/tree/.github/workflows/release.yml:19 | SonarCloud githubactions:S6505 and S8233 report the defects these plants plant on purpose. Operator, answering "Three Sonar security findings aren't real defects ... How should they be handled?" with "Add .sonarcloud.properties": "I add a .sonarcloud.properties that excludes gates/plants/** from analysis, as a recorded decision. The SHA-1 still needs marking in Sonar." | Add `.sonarcloud.properties` with `sonar.exclusions=gates/plants/**` and a comment citing this round. If a gate checks root files (pins, sandbox-paths, the plant configuration set), keep it green. |

## Verdict

changes_requested (operator round).
