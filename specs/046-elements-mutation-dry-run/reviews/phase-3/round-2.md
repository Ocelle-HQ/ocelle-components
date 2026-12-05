---
phase: 3
round: 2
verdict: approved
base: b0a483b7e1d6b60bb9ffad4aad9aa644b07bc516
head: efb76a3435a263177865a2aa2993e6c31a2fba77
tdd_check: pass
---

# Phase 3 review, round 2

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R2-01 | note | A2 and A3 | The ledger consumes normalized records with independently verified uploader, attempt, archive digest and runtime provenance. Hosted metadata acquisition, source/range authentication and archive verification must establish those inputs before a real sample is eligible. | Complete and review the trusted hosted assembly and first-use admission evidence in A2/A3 before making a hosted savings or required-route claim. |

## Test quality

The canonical replay names implementation head `d5d6e8d9979c07c7b5d6f2535e874ae5afaf01d4` and passes with no problems. The review head adds only its canonical receipt and replay logs. I compared the prior and current signed phase receipts by project, file, full case, assertion source and occurrence. All 12 original assertions matched, and the signed fix added ten reached assertions. The scaffold replay had assertion red and the head passed the declared ledger test file. [Canonical receipt](tdd-check.json) · [Red ledger](red-commits) · [Scope](test-scope.txt)

## Checks run

I independently ran the exported accounting command against the original defect patterns using the current fixture.

- Removing a standard input from the compact selector and corresponding timing receives `coverage`. Preserving the selector but changing its effective range receives `parity`.
- Pre-window artifact creation, a wrong uploader, a mismatched archive digest and an unrelated run attempt each receive `timings`. Enqueuing the dependency before the candidate's workflow creation boundary receives `window`.
- A verified acquisition with zero initial tests remains in the totals. The control reported a 29-second acquisition job, 63 seconds of candidate runner work and a 34-second workflow window. The two actual remaining initial runs account for 20 seconds.

The affected Plants list command exited 0 and matched the recorded selection of 326 cases, judging zero. The diff leaves the required workflow and existing Mutation dispatcher, reports and shard implementation outside the A1 change. Stock Mutation, required hosted CI and landing review remain separate checkpoints. [Affected listing](plants.md) · [Advisory input and follow-on plan](../first-use-continuation-plan.md)

## Earlier findings

R3-01 is resolved by exact requested-input multiset reconciliation and matching observed effective ranges and mutant outcomes. R3-02 is resolved at the A1 boundary by binding verified artifact provenance to the completed uploader, active attempt, digest and creation window and checking the dependent workflow queue boundary. R3-03 is resolved by accounting for an explicit zero-work timing row without dropping the acquisition job. I approve the bounded advisory ledger and its tests. The required path and the separate #33 and #55 work retain their existing owners and acceptance. [Round 1 corrections](round-1-fixes.md)
