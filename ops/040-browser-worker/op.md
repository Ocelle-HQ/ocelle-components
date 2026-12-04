---
op: 040
triage: triage/048-browser-worker.md
issues: [97]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 040: Restore complete Chromium unit-shard execution

## Intent

The required Unit tests check should receive a complete Chromium result when the selected tests pass. Two PR #80 runs left `list-detail.test.ts` pending and omitted the same seven files. PR #101 now identifies missing files and the runner error. This op investigates and repairs the interruption described in the approved triage.

## Acceptance

- Demonstrate a concrete cause using a browser or runner reproduction that fails on the previous behavior. Tie the reproduction to the historical pending file, missing inventory, and runner error using a matched control. A matching error string alone is insufficient.
- Add a focused assertion that fails before the causal correction and passes after it. Use the affected shard or an equivalent selection to verify that the pending file and all previously missing files complete, with every assigned file present once and no unhandled runner error.
- Keep the existing required verdict failing on a genuinely failed test, pending file, missing file, or runner error. Keep Chromium file isolation and serial execution for timing-sensitive tests.
- If the experiment cannot isolate the cause, record the attempted controls and the evidence still needed. Leave the repair tasks open.

## Constitution principles touched

Principle VIII requires an assertion-level red/green proof and passing required checks. Principle VII applies to the absence of public changes. The Development Workflow and Quality Gates section governs the Spec Kit review flow.
