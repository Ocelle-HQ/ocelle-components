---
phase: 1
round: 1
verdict: changes_requested
base: b8afb1dd604c7ae3d5db9d18e76ff8d0187738de
head: 85c6292cdb3a9ac5fb4054fa95c3ccc4c1a03f9f
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|---|---|---|---|---|
| R1-01 | blocking | `gates/bin/story-evidence.ts:468–495`, `:522–543` | Candidate and control run setup and tests at different working directories. The tracked-state check allows generated setup data to differ without establishing that the difference cannot explain a failure. A real red command recorded a tracked test that never reads the audited registry file. Setup generated a workspace-profile input from the checkout path, so the exact case failed for the candidate profile and passed for the control profile. Keeping the generated profile equal made both arms green while the Git revisions and audited fixture difference stayed the same. | Eliminate execution-context differences that can affect the tested result, and reject differing setup inputs that can explain a failure independently of the audited fixture. Cover the tracked test with a real negative regression and retain the existing positive and tracked-taint cases. |
| R1-02 | blocking | `gates/bin/story-evidence.ts:209–220`, `:513–538` | Discovery and source capture can use a generated runnable test that has no verified source blob in either revision. The real red command recorded a located assertion in a setup-generated test named by committed scope even though that test was absent from the entire red Git tree. Its source came from outside the repository. Neither tracked snapshot digest covered it. | Bind every selected consumer and source used to prove an assertion to verified revision input. Reject a declared test generated outside that provenance before running the comparison. Cover it with a real setup-generated consumer fixture while preserving support for ordinary generated dependencies and build output. |

R1-01 reproduced with a tracked test and a normal generated text input. With different setup profiles, the command returned `recorded: true`, `exit_code: 1` and a diagnostic about the workspace profile. With the same profile it returned `recorded: false`, `exit_code: 0`. R1-02 reproduced separately. The untracked consumer returned `recorded: true` with a located source line and complete-looking candidate and control snapshots. Git reported no tracked entry for that source.

## Test quality

The canonical replay passed on `b29c98dc`. The reviewed head adds only the generated replay records. The test-only commit `dcc62483` recorded exit 1 with 34 assertion failures, and the implemented source passed the exact replay. The only later test edits narrow TypeScript literal types, leaving the assertions intact. The current positive, exact inventory, missing-control, mixed failure, tracked setup taint, and direct evidence tests passed. The independent negative probes expose gaps outside the current tracked-input fixtures.

## Checks run

- Independently ran 281 focused unit tests in the selector, classifier, phase runner, and replay suites, and all six focused real Git causal tests. All passed.
- Typecheck, affected code and test ESLint, sign-off, and diff whitespace checks passed.
- Affected Plants listing selected all 326 plants and judged none. Full hosted Plants remains required before merge.
- The recorded scoped local Mutation command exited 2 during the initial run and wrote no mutation report. Diagnostic runs supplied no mutation outcomes. I did not repeat the heavyweight run. Full hosted Mutation remains required before merge.

## Earlier findings

First review round.
