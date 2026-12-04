---
phase: 2
round: 3
verdict: changes_requested
base: 7bf0d39216d4ab83147c90352bec028555a6e1d6
head: b5729a1
tdd_check: pending
reviewer: human:jeroennouwsdev (operator round, recorded by the orchestrator)
---

# Phase 2, round 3: operator round, the pull request's CI and SonarCloud findings

<!-- Not a reviewer-renata review. During the /ocelle-land pass of PR #121 (2026-12-04) the orchestrator classified
every red check of CI run 46777904337 and Release dry run 46777904666 on b5729a13, and the open issues of the
SonarCloud quality gate of the pull request, and put the fix route to the operator. The answers are quoted verbatim.
Operator, answering "PR 121 (mission 030) has real CI defects in phases 1–4 ... How should I proceed?" with "Operator rounds (Recommended)": "Record one operator round per affected phase (1, 2, 3, 4) quoting this decision, then fix test-first with a review round per phase, as the constitution and /ocelle-land require."
The fix round that follows is label fix-3 (`red.sh 2 fix-3`); a review round 4 covers it. -->

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| O3-01 | blocking | gates/bin/release-readiness.ts:158 | SonarCloud typescript:S2871 (Reliability, high): `sort()` without a compare function sorts by UTF-16 code units of the default string conversion. | Red first if the order is observable (a test with names whose code-unit and locale orders differ, or that are not strings), then `.sort((a, b) => a.localeCompare(b))` or an explicit comparator that states the intended order; if code-unit order is the intended, deterministic one, use an explicit comparator that says so. |
| O3-02 | blocking | gates/lib/plant-repo.ts:134 | Mutation survivor: ArrayDeclaration → `["Stryker was here"]` in `configurationSet`'s spread of the release inputs and spec-dir verification files (added in this phase). | Red first: a test that pins the exact configuration set, so an extra entry fails it. |
| O3-03 | blocking | mutation shards `gates/lib/secret-scan.ts:31-60` and `:61-90` | Both shards were cancelled at the 10-minute job limit in both runs (00:20:15 → 00:30:34), while the other secret-scan shards finished in 4 to 8 minutes. Research.md R-08: a cancelled shard is the code's. | Find what makes those lines' tests slow (likely full-history scans or repositories built per test) and bring each shard under the limit, measured locally with the exact `--files`. Record the times in the fix note. Every surviving mutant those shards then report is fixed in this round too. |
| O3-04 | non-blocking | gates/bin/release-readiness.ts:71 | SonarCloud typescript:S4036: the `PATH` the child process inherits may contain writable directories. | Resolve the executables the gate runs against a fixed PATH, or record in the fix note why the inherited PATH is the intended one, so the operator can mark the issue in SonarCloud. |

## Verdict

changes_requested (operator round).
