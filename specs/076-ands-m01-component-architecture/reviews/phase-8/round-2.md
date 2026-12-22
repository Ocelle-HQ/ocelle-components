---
phase: 8
round: 2
verdict: changes_requested
base: ed7ae0b6c
head: ed7ae0b6c
tdd_check: pending
reviewer: human:MOES-Media (operator round, recorded by the orchestrator)
---

# Phase 8, round 2: operator round, the cancelled mutation shard groups fold as PR defects

<!-- Not a reviewer-renata review. CI run 50534852085 on head 6c39143ed cancelled two mutation shard groups at the
10-minute non-elements shard cap: gates/lib/plant-repo.ts:97-537 and the gates/bin group (architecture.ts:631-636,
manifest.ts, plants.ts and the grouped gate files). The epic attributes shard bounds to #40/#55/#48 and the
phase-5 mutation receipt records them as infrastructure with their own lifecycle. During the /ocelle-land pass of
PR #164 the orchestrator put the two reds to the operator on 2026-12-20 with the options "accept both as
infrastructure reds with their own lifecycle" and "treat them as PR defects to fold"; the operator chose the latter.
The answer is quoted verbatim. The fold follows the landing pass step 5: planner task, implementer-ivan story fix,
tdd-check, reviewer-renata round and verdict on this phase. -->

## Operator decision

> fix

Meaning, per the option offered: treat the two cancelled mutation shard groups as PR defects to fold in this pass.

## Required change

The mutation shard bound must cover the gates-side groups' initial-run cost within the 10-minute non-elements job
cap, or the caps must change, so that a gates-side shard of this mission's diff completes: one of the shard-cut
bounds in `gates/lib/mutation/shards.ts` or the job timeout expression in `.github/workflows/ci.yml`, whichever the
evidence supports, test-first, with the bound decisions recorded where `shards.ts` records them.

## Findings

None. This round records the decision only; the fix round carries the findings.