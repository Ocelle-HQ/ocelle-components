---
phase: 4
round: 6
verdict: changes_requested
base: 4009aca211b9f5beae2d6c72ae6746de205c8641
head: 11b6918
tdd_check: pending
reviewer: human:jeroennouwsdev (operator round, recorded by the orchestrator)
---

# Phase 4, round 6: operator round, SonarCloud on the pushed fix of round 4

<!-- Not a reviewer-renata review. During the /ocelle-land pass of PR #121 (2026-12-04) the fixes of rounds 2-4 were
pushed as 11b6918e. The SonarCloud quality gate of the pull request failed on that head ("E Security Rating on New
Code", required ≥ A). Recorded under the operator's standing decisions of this landing pass, quoted verbatim:
"Operator rounds (Recommended)": "Record one operator round per affected phase (1, 2, 3, 4) quoting this decision, then
fix test-first with a review round per phase, as the constitution and /ocelle-land require."
and reviews/phase-4/operator-env-head-decision.md: "a red one there reopens the phase".
Round 5 (R5 notes) predicted this: "If Sonar's taint analysis does not accept the `realpath` + `startsWith` check as a
fix across the function boundary, the hotspot goes back to the operator."
The fix round that follows is label fix-6 (`red.sh 4 fix-6`, if any behaviour is red); a review round 7 covers it. -->

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| O6-01 | blocking | gates/bin/install-check.ts:50-55,66-73 | SonarCloud on 11b6918e still reports tssecurity:S2083 (Blocker, Path Traversal) at `:73` (`readFileSync(file)`) and tssecurity:S6549 (Major, Filesystem Oracle) at `:52` (`existsSync(file)`). The taint flow runs from the request URL (`:66`) through `path` (`:68`) into `servedFile`, where `join`, `existsSync`, `realpathSync` and `statSync` receive it, and the real path returned reaches `readFileSync`. The confinement check of round 4 is sound (round 5) but the request path still reaches the filesystem: an existence oracle on any path, and a check-then-read race (R5-01). | Keep the request path away from the filesystem. When the server starts, list the regular files whose real paths lie inside the real `<root>/@ocelle/` (walk it once; a symlink that leads out, a dangling one or a loop is left out), keyed by their request path; each request is answered by a lookup in that map only, and the server reads only paths from the map. Behaviour stays as rounds 4/5 pinned it (the browser test of T086 and the `servedFile` unit cases, rewritten against the new function without weakening any case). Red first only for behaviour that changes; otherwise state in the fix note why no red is possible. |
| O6-02 | note | gates/test/install-check-fixtures.ts:141; gates/bin/release-readiness.ts:71 | typescript:S4790 (SHA-1, npm `shasum`) and typescript:S4036 (`PATH`, disputed in phase 2 round 3, upheld in round 4) are still open on the pull request and also fail the security rating. | No code change. The operator marks both in SonarCloud. |

## Verdict

changes_requested (operator round).
