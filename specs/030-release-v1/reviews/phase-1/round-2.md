---
phase: 1
round: 2
verdict: changes_requested
base: 44fd04282f99f0395a4580b3a101ac527fdd3f9c
head: b5729a1
tdd_check: pending
reviewer: human:jeroennouwsdev (operator round, recorded by the orchestrator)
---

# Phase 1, round 2: operator round, the pull request's CI and SonarCloud findings

<!-- Not a reviewer-renata review. During the /ocelle-land pass of PR #121 (2026-12-04) the orchestrator classified
every red check of CI run 46777904337 and Release dry run 46777904666 on b5729a13, and the open issues of the
SonarCloud quality gate of the pull request, and put the fix route to the operator. The answers are quoted verbatim.
Operator, answering "PR 121 (mission 030) has real CI defects in phases 1–4 ... How should I proceed?" with "Operator rounds (Recommended)": "Record one operator round per affected phase (1, 2, 3, 4) quoting this decision, then fix test-first with a review round per phase, as the constitution and /ocelle-land require."
The fix round that follows is label fix-2 (`red.sh 1 fix-2`); a review round 3 covers it. -->

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| O2-01 | blocking | gates/lib/pack-contents.ts:64, 95, 139, 172, 173, 188, 196, 262 | Mutation shards of CI run 46777904337 (and of the gates run in 46777904666) report survivors: `:64` ConditionalExpression → true; `:95` ObjectLiteral → {}; `:139` Regex → `/\.\//`; `:172` Regex anchors dropped (`/\d+ path=(.*)$/`, `/^\d+ path=(.*)/`); `:173` ConditionalExpression → true; `:188` ArithmeticOperator → `at - 512`; `:196` Regex anchors dropped (`/[0-7]+$/`, `/^[0-7]+/`); `:262` BlockStatement → {}. The tar and pax parsing is not pinned by any test. | Red first: tests that kill each survivor (a pax record with text before or after `<len> path=…`, a size field with surrounding non-octal bytes, the 512-byte header step, the branches at :64, :173 and :262, the object at :95), shown failing on the mutant by hand or by a red commit; an equivalent mutant is recorded within research.md R-08 with its reason. `gate:mutation -- --files gates/lib/pack-contents.ts` exits 0. |
| O2-02 | blocking | gates/bin/pack-contents.ts:18, 19, 137; gates/lib/plant-repo.ts:913 | NoCoverage: the StringLiterals at `bin/pack-contents.ts:18-19` (the usage text), the BlockStatement at `:137`, and the `finally` block at `plant-repo.ts:913` (buildPackTree's staging clean-up) run under no unit test of the mutation run. | Cover them with a unit test, or, for a process boundary already covered by gates-integration, a `Stryker disable` comment naming that covering test, the form `plant-repo.ts` uses beside it. |
| O2-03 | blocking | mutation shards `install-check.ts:571-588,pack-contents.ts:1-30` and `pack-contents.ts:391-391,pins-rules.ts,plant-judge.ts,plant-repo.ts:5-122` | Both shards were cancelled at the 10-minute job limit in both runs (00:20:14 → 00:30:30), so their mutants were never judged. Research.md R-08: a cancelled shard is the code's, not a flake. | Find what makes those tests slow (the shard's test selection, or a test that builds packages or launches Chromium per mutant) and make each shard finish under the limit, measured locally with the shard's exact `--files`. Record the times in the fix note. |
| O2-04 | non-blocking | gates/lib/pack-contents.ts:197 | SonarCloud typescript:S7773, "Prefer `Number.parseInt` over `parseInt`". | Use `Number.parseInt`. |
| O2-05 | blocking | gates/test/gates-readme.test.ts (and the pack-contents tests) | SonarCloud: 4.5% duplicated lines on new code against the 3% gate; 131 duplicated lines in `gates-readme.test.ts`, which phases 1 to 3 extended. Operator, answering the duplication question with "Refactor tests (Recommended)": "Pull the repeated setup and assertions in those two test files into shared helpers, with behaviour unchanged, as part of the phase 3 round." | Phase 3's round (O4-03) refactors `gates-readme.test.ts`; this phase's fix keeps any test it adds free of copied blocks. |

## Verdict

changes_requested (operator round).
