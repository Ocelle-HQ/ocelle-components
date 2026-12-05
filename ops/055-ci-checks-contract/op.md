---
op: 055
triage: triage/055-ci-checks-contract.md
issues: [32, 28]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 055 — Check the CI contract against the registry

## Intent

Make the existing required Plants check catch drift in the foundation CI contract. Put job IDs and current counts in an explicit format, and document all helpers already declared by the workflow and registry.

## Acceptance

1. The live registry comparison and a matching registry Plant accept the same documented job IDs, required display names, helper IDs, and current counts as their registry and workflow inputs.
2. Separate registry Plants catch a missing required row and a stale current count. Additional cases catch a renamed required check, an incorrect required job ID, and an omitted helper.
3. Plants reports a workflow job name or declared-helper mismatch even when the contract only was untouched. The required Plants verdict rejects live contract drift with otherwise complete, passing shard reports.
4. A malformed current inventory produces a finding and an unreadable input prevents the check from running. Historical counts and descriptive table cells do not determine the verdict.

## Constitution principles touched

Principle VIII governs the test-first commit, runtime Plants cases, replay, and independent review. The op changes internal gate tooling and its contract without adding a required check or changing its merge policy.
