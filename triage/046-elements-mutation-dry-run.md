---
triage: 046
issues: [40]
decision: mission
target: "046-elements-mutation-dry-run"
in_scope: [40, 38, 55]
out_of_scope: [23, 33, 35, 39, 42]
semver: patch
spec_prompt: "From #40 and triage/046-elements-mutation-dry-run.md, reduce repeated required elements mutation dry-run work with measured CI savings and fail-closed evidence that the required gate still catches the same survivors. Compare alternatives against the full control for equivalent inputs and per-mutant findings, including static mutants, shared tests, browser coverage and failure paths. Report initial-run durations and distinguish timeouts from failed tests for #38. Measure the button range from #55 against the equivalent control and verify headroom without raising the caps. Preserve existing required check, mutation scope, shard entry bounds and gate exit behavior."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T00:33:34Z
---

# Triage 046 — Repeated elements mutation dry runs

## Issues read

- The required Mutation testing matrix runs the complete elements dry run for every shard with elements source, even when the shard has few mutants. The issue suggests scoped test selection or sharing the dry run. The later mission 018 evidence records how the previous cap interrupted all element shards and how the slowest shard still used 67 of 75 minutes after the cap was increased. [#40](https://github.com/Ocelle-HQ/ocelle-components/issues/40) · [Run 46012196150](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46012196150)
- Initial-run timing is hidden in gate output. Mission 018 also found that Stryker classified a dry-run timeout with the same message as failed initial tests. [#38](https://github.com/Ocelle-HQ/ocelle-components/issues/38)
- A button shard consumed 2648 seconds of its then 2700-second limit. The report proposes reducing repeated dry-run work as one way to secure headroom. [#55](https://github.com/Ocelle-HQ/ocelle-components/issues/55)
- The three issues have no milestone, parent or sub-issues. The issue timelines and pull-request search show prior work and measurements. The current required gate still uses the full elements configuration and does not have a dedicated implementation PR for this change.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #40 | CI throughput and reliability | In scope | Resolve the repeated full elements initial runs while retaining a reliable blocking verdict. |
| #38 | Initial-run diagnostics | In scope | Report timing and distinguish an initial-run timeout from a failed baseline test. This provides measurement evidence for #40. |
| #55 | Button range headroom | In scope | Use the historical range or its traceable current equivalent as a representative measurement. Close only with demonstrated headroom. |
| #35 and PR #105 | Previous mitigation and data | Out of scope | Op 015 changed the timing limits. Mission 018 raised them again. Keep the limits and use the recorded measurements for context. |
| #23 and #42 | Existing shard bounds and prior count-based design | Out of scope | Preserve the entry bounds and avoid reopening mutant-count partitioning. Op 017's decision anticipated cheaper dry runs as distinct design work. |
| #33 | Per-mutant timeouts | Out of scope | Retrying a timed-out mutant changes verdict policy. Preserve the current policy and distinguish the initial-run diagnostic from that decision. |
| #39 | Record drift | Out of scope | Remains an independent CI documentation correction. |
| Ops 030, 034 and 037 | Existing experiments | Inputs | The optional grouped and related-file paths and their receipts provide prototypes and a comparison method. The required path still runs the full elements selection. |
| PRs #108 and #121 | Active PRs found in mutation search | Out of scope | Anchored popover and release work respectively. Neither owns the change to the required elements mutation initial run. |
| Constitution Principle VIII and repository foundation FR-013 | Gate guarantees | Apply | Preserve required mutation of changed source, fail-closed verdicts, and seeded defects that prove the gate can fail. |

## Decision

**Mission, PATCH.** The change is internal to CI and the mutation gate. Choosing how to remove repeated work while preserving browser test selection, coverage and mutation findings is a design decision. Reusing an initial run and selecting a smaller set of tests have different failure modes. Prior experiments establish candidate mechanisms without proving that either is ready for required CI. A single bounded op would fit #38 on its own, but combining the diagnostics with this mission gives the design a usable measurement surface.

## Scope

- Compare representative element shards between the full control and the proposed path using the same tested tree, selected ranges, pinned runtime and matching mutation identities and outcomes. Include shared and indirect coverage, static mutants, and browser suites. Compare initial-run duration, runner minutes, critical-path duration and worst shard headroom.
- Cover missing, mismatched and incomplete evidence with failing tests. If the proposed optimization cannot establish trustworthy coverage, the required gate must still enforce the complete contract. Record which baseline failures and timeouts are reported and how to verify the report.
- Keep existing required check and exit semantics, affected mutation targets, shard entry bounds and configured limits. No package API, release or unrelated gate changes.
- Measure #55 against a matched control at the historical range when reproducible, or a traceable current equivalent. Keep #55 open if its specific headroom has not been demonstrated.

## Risks and open questions

- Related files may omit coverage that only appears through shared helpers, setup or static imports. Shared evidence needs an exact provenance and compatibility rule. The spec and plan decide which path can be justified.
- A lower fixed cost can still increase the critical path if the proposed path adds a serial job before the matrix. Measure both aggregate and wall-clock costs.
- The mutation tool can report "failed tests" on both a baseline failure and a dry-run deadline. Distinguish the causes only when tool evidence supports the classification, and preserve a failing verdict when the cause cannot be established.

## What would change this decision

A landed required path that demonstrates this behavior on the current main tree would make #40 already done. An active feature with the same required-gate design and evidence would change the decision to fold into that feature. If the comparison disproves safe promotion of every considered path, keep the full required run and triage the diagnostics as a bounded op.
