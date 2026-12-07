---
phase: 1
round: 1
verdict: changes_requested
base: 98ed8a6abfd2d543958641118ea05e2fb027ec77
head: 79c5eff58b96744df171bf8a0dc22cb4f34408dc
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|---|---|---|---|---|
| R1-01 | blocking | `gates/bin/mutation-compact-shadow.ts:381–390`, `:423–436` | The hosted job adapter drops GitHub's `run_id`, `head_sha`, and `run_attempt`, then supplies the assumed attempt from the filename. The comparison accepted all three samples when every input job explicitly belonged to an unrelated run, head, and attempt. It reported the conflicting job as current. GitHub's attempt-jobs response includes all three fields. The current unit fixtures start after normalization and cannot catch this. | Validate the authoritative job identity against the expected run, candidate head, and each queried attempt before computing parity or elapsed time. Keep the rejected or missing job observable in the inventory. Add a retained in-process assertion for conflicting or missing raw identity and an end-to-end comparator assertion that this input exits 2. |
| R1-02 | note | `gates/bin/mutation-compact-shadow.ts:202–207`, `:463` | The first-use helper is reached only by tests. The command independently hard-codes the conservative advisory values, so the test does not demonstrate the command's reported disposition. | Prefer a command-level assertion for the advisory output, including the partial or repeat evidence case, when adding the metadata boundary coverage. Avoid a separate helper that the command does not use. |

The R1-01 reproduction executed the real `compare` command in a detached synthetic PR merge. Its event, run object, artifacts, receipts, selectors, and coverage witnesses described the expected candidate. All eight job objects carried `run_id: 551`, `run_attempt: 44`, and an unrelated `head_sha`, while the candidate expected run 987 and attempt 1. The command returned exit 0 and `matched: true` for canvas, chrome, and button. The first reported job showed attempt 1. Confirmed the field names against the hosted attempt-jobs response for [CI run 47235399789](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47235399789).

The required workflow file matches the phase base. The original selectors and toolchain pins were checked on all three historical source revisions. Historical button timing and paired hosted results are still needed. The branch cannot claim required promotion or a #55 headroom result from local evidence.

## Test quality

The fresh exact-head replay reproduced 15 assertion failures in test-only commit `c8912f08`. The final tests failed on both the base and the signature-only scaffold and passed at the candidate. The only post-red test edit added an explicit definition assertion. The real Stryker fixture exercised distinct control invocations and their pair, kept the same seeded survivor and asserted gate exits 1, 0, and 1. The raw metadata and positive command disposition gaps are described in the findings.

## Checks run

- Exact-head `tdd-check.sh 1` passed. All 292 focused gate tests passed independently. The exact replay included the mutation integration suite.
- Typecheck, changed-file code lint, changed-file test lint, sign-off, and diff whitespace checks passed.
- `gate:plants -- --affected <phase-base> --list` selected all 326 plants because of the new workflow, matching the phase record. The listing judged none. Full hosted Plants is pending under the standing CI-first decision.
- `gate:mutation -- --base <phase-base> --plan` produced 19 shards. Started the exact `gates/bin/mutation-compact-shadow.ts:391-420` shard and had no completed verdict when recording the confirmed blocker. No mutation pass is claimed.

## Earlier findings

First review round.
