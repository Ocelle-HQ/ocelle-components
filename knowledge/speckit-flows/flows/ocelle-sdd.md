---
type: Workflow
title: ocelle-sdd
description: specify, spec check, plan, plan squad, tasks and analyze with operator gates, then implementation by user story with review rounds
resource: /tooling/speckit/workflows/ocelle-sdd/workflow.yml
tags: [spec-kit, workflow]
version: 1.10.0
generated: { by: claude-code/agent, at: 2026-11-02T14:00:00Z }
status: draft
---

# Steps

1. `speckit.specify`, then [ocelle-spec-check](/flows/ocelle-spec-check.md) (ends with the spec gate).
2. Authorized early draft PR or explicit feasible local-only choice. `speckit.plan`, design assurance v3 (invariants, impacts, pinned discovery populations, verification mechanisms and required feasibility/control proof), then [ocelle-plan-squad](/flows/ocelle-plan-squad.md), then a gate to review the plan, its Constitution Check and the squad results.
3. `speckit.tasks`, v2 execution contract including move endpoints and semantic proof mappings, blind Vera receipt, analysis, independent Andy, Renata and Timmy receipts, Vera reconciliation, bounded defect-class remediation and the fail-closed tasks gate.
4. Baseline reconciliation after upstream landing for dependent missions; independent missions proceed.
5. [ocelle-implement](/flows/ocelle-implement.md).

# Gates

| Gate | When | Review |
|---|---|---|
| spec (in ocelle-spec-check) | after the spec check | `spec.md`, operator questions in `reviews/spec/` |
| early draft | after spec approval | approved target, draft and CI delegation, or explicit feasible local-only choice |
| plan | after the plan squad | `plan.md`, Constitution Check, `design-assurance.json`, probes and `reviews/plan/` |
| tasks | after independent execution reviews | `tasks.md`, `execution-contract.json`, `analysis-report.md` and current Andy/Renata/Timmy/Vera receipts (zero unresolved mandatory, medium+ or operator blockers; exact human medium deferrals only) |

Approve continues, reject stops; edit files before approving to change anything.

# Run

`specify workflow run ocelle-sdd -i spec="<what to build>"`

# History

- 1.10.0: complete selected discovery populations, empirical control pairs, defect-class investigations, independent population/mechanism coverage and task move reconciliation. New missions only.
- 1.9.0: remediation impact inventories and independent collateral closure.

- 1.8.0: Timmy testability and execution receipts, strict probe and per-requirement proof, provisional upstream design with fail-closed reconciliation before implementation.

- 1.7.0: mandatory fresh-eyes round after plan fixes; v2 move and requirement-proof contract, separate blind execution receipt, strict finding classification and operator-only bound medium deferrals.

- 1.6.0: early authorized draft, plan assurance, high-risk feasibility proofs, impact/invariant ownership mapping and independent Renata regression receipt.
- 1.3.0: `link.sh` after specify: the run stops unless an approved mission triage record exists.
- 1.2.0: the analysis is saved to `analysis-report.md` and summarised in the tasks gate.
- 1.1.0: spec check after specify; adversarial plan squad after plan.
- 1.0.0: specify, plan, tasks, analyze with gates, then ocelle-implement.

# Open questions

- Whether `/speckit-clarify` should be a workflow step rather than advice in the spec gate message.

