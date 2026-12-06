---
triage: 073
issues: [33]
decision: fold
target: "PR #146, stock Mutation report ownership from mission 057 T024"
in_scope: [33]
out_of_scope: [11, 27, 40, 55, 66]
semver: none
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-05T01:32:56Z
landing: RESCOPE
pr: 146
---

# Triage 073 — Land stock Mutation report ownership separately

## Issues read

[#33](https://github.com/Ocelle-HQ/ocelle-components/issues/33) asks for verified serial rechecks of timed-out mutants. Its existing assignment and claim continue to apply. [PR #146](https://github.com/Ocelle-HQ/ocelle-components/pull/146) isolates the original stock invocation's report, which is independently useful when concurrent runs share a checkout. The broader timeout recheck remains open under the [approved mission triage](https://github.com/Ocelle-HQ/ocelle-components/blob/codex/33-mutation-timeout-recheck/triage/057-mutation-timeout-recheck.md).

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| #33, mission 057 T024 | Existing mission task | In scope | Give each ordinary stock invocation its own report for classification. |
| #33, mission 057 T009 and T010 | Existing mission tasks | Out of scope | Runner delegation, eligibility and exact retry evidence require separate proof. |
| #40 and #55 | Advisory Mutation and headroom work | Out of scope | Preserve grouped, related and compact routing, the existing eligibility evidence and runner budgets. |
| #11 and PR #121 | Release work | Out of scope | Preserve the release workflow and existing invocation inputs. |
| #27 and #66 | Concurrent backlog work | Out of scope | This PR changes no manifest or Plants selection paths. |

## Decision

**RESCOPE PR #146 to stock report ownership.** Preserve the substantive, independently testable T024 change in the existing PR. Keep the broader mission phase open. The PR references #33 without closing it. The operator preapproved scoped triage and lifecycle gates for the backlog, with independent review and exact required CI still due before merge.

## Scope

- Keep the stock default and Elements configurations, selection ranges and child invocation semantics. Classify each invocation from its own complete report, or its own missing-report result. Publish complete bytes at the existing diagnostic alias after the child exits. Preserve the existing exit contract and remove the private directory after the run.
- Keep grouped, related and compact advisory routes, workflow checks, package and lock files, timeout policy, retry eligibility, protected runner requirements and job ceilings unchanged.
- Retain the signed evidence on candidate `e44999317ac5c358ece868566a45dc42d980790c` reconciled with main `aa99e4b8b1266857a267cdef6d0448330a6eb6c4`. Existing evidence includes the matched ordinary Elements red and green, 11 passing native cases, 222 passing in-process parity cases, and 22 proved physical alternatives over the eight-case stock fixture. [Matched Elements proof](../specs/057-mutation-timeout-recheck/reviews/phase-1/stock-report-isolation-elements-ownership-review.md) · [Native checks](../specs/057-mutation-timeout-recheck/reviews/phase-1/stock-report-isolation-current-full-native-review.md) · [Stock Mutation witnesses](../specs/057-mutation-timeout-recheck/reviews/phase-1/stock-report-isolation-mutation-witness-receipt.md)

## Risks and open questions

The shared alias remains diagnostic. Concurrent ordinary runs may publish their completed reports in different orders, while each run classifies its own report. The focused evidence leaves exact required CI and a fresh scoped landing verdict open. The earlier failed required Mutation shards remain part of the record.

## What would change this decision

Hold the PR if integration changes the reviewed executable inputs, stock and advisory behavior diverge from the scoped evidence, or required CI fails on the exact candidate. Any change to timeout policy, protected-runner admission or retry execution returns to the broader mission's independent gates.
