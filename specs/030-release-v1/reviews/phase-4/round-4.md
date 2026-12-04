---
phase: 4
round: 4
verdict: changes_requested
base: 4009aca211b9f5beae2d6c72ae6746de205c8641
head: b5729a1
tdd_check: pending
reviewer: human:jeroennouwsdev (operator round, recorded by the orchestrator)
---

# Phase 4, round 4: operator round, the pull request's CI and SonarCloud findings

<!-- Not a reviewer-renata review. During the /ocelle-land pass of PR #121 (2026-12-04) the orchestrator classified
every red check of CI run 46777904337 and Release dry run 46777904666 on b5729a13, and the open issues of the
SonarCloud quality gate of the pull request, and put the fix route to the operator. The answers are quoted verbatim.
Operator, answering "PR 121 (mission 030) has real CI defects in phases 1–4 ... How should I proceed?" with "Operator rounds (Recommended)": "Record one operator round per affected phase (1, 2, 3, 4) quoting this decision, then fix test-first with a review round per phase, as the constitution and /ocelle-land require."
The fix round that follows is label fix-4 (`red.sh 4 fix-4`); a review round 5 covers it. -->

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| O4-01 | blocking | gates/bin/install-check.ts:59-60 | SonarCloud tssecurity:S2083 (two Blocker vulnerabilities, Path Traversal) and S6549 (Filesystem Oracle): the local server of `browserCheck` joins the request path to `root` and reads it. `new URL` and `normalize` remove `..` today, but the read is not confined to `root/@ocelle/` by an explicit check. | Red first: a request for a path that resolves outside `<root>/@ocelle/` (an encoded or doubled separator, `..` after normalisation, a symlink inside `@ocelle/` pointing out of it) answers 404 and reads nothing. Then resolve the path (`resolve`, and `realpath` for the file) and serve only when it is inside `<root>/@ocelle/`. |
| O4-02 | note | gates/test/install-check-fixtures.ts:141 | SonarCloud typescript:S4790 (weak hash): the SHA-1 builds the npm `shasum` field, which the registry's packument format requires next to `integrity`. Operator: "The SHA-1 still needs marking in Sonar." | No code change. The operator marks the issue Safe in SonarCloud; recorded here and in the landing notes. |

## Verdict

changes_requested (operator round).
