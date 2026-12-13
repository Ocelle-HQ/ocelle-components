---
op: 067
triage: triage/067-mutation-budget-record.md
issues: [39]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 067 — Record the current Mutation shard limits

## Intent

Bring the foundation research and workflow explanation up to date with the required Mutation job limits and the gate's element-source rule. [Issue #39](https://github.com/Ocelle-HQ/ocelle-components/issues/39) · [Approved triage](../../triage/067-mutation-budget-record.md)

## Acceptance

- R-08 adds a dated amendment to the original sharded CI record. It cites the 2026-11-15 change to 45 minutes for element-containing shards, the 2026-11-18 change to 75 minutes for those shards, and the ten-minute ceiling for other shards. The original record and measurements are preserved verbatim.
- The amendment distinguishes the current 45-minute Stryker element initial-test deadline from the historical 45-minute hosted job limit, the current 75/10 ceilings, and timeouts of individual mutants.
- The existing workflow header names `elementSource(path)` in `gates/bin/mutation.ts`. It explains that GitHub checks the comma-joined entries using `contains()`, so each gate prefix match receives the longer job limit and a future substring overmatch can receive it too.
- The workflow diff is confined to that ordinary comment block. The focused workflow tests still pass. Record the evidence against the pinned phase base and the exact integrated candidate when the base changes.

## Constitution principles touched

- Principle VIII permits the documented exemption for a Markdown and YAML-comment edit. The exact workflow diff and existing checks verify behavior preservation.
- Principle VII and repository workflow governance keep the public surface, required checks and independent review in their existing roles.
