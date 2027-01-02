---
name: speckit-squad-fix
description: Apply the confirmed fixes and the operator's fork decisions to spec, plan and design artifacts
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: squad:commands/speckit.squad.fix.md
---

# Squad Fix

Apply the confirmed findings of the current squad round to the feature's spec and design artifacts: `spec.md`,
`plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`. No source code exists yet and none is
written here.

## User Input

```text
$ARGUMENTS
```

For `mode=assurance-prepare base=<full SHA>`, act as Planner Pim and follow
`tooling/speckit/design-assurance.md` and `ocelle-change-impact`. Write only the assurance artifact and
its probe receipts, then stop. New missions use assurance v3 and the complete populations + mechanism controls in tooling/speckit/discovery-proof.md. Confirmed plan fixes may update the assurance artifact with the plan.
No input is needed for plan fixes. If the argument is `mode=execution-prepare`, follow the task-contract preparation/remediation procedure in `tooling/speckit/design-contract.md` instead, then stop. In this mode you may change only `tasks.md`, `execution-contract.json` and the numbered remediation impact report, never the approved spec or plan.

## Steps

1. Run `.specify/extensions/squad/scripts/status.sh` and read `round`, `undecided` and `dir`. If `undecided` is not 0,
   stop with an error: the operator has not decided every fork.
2. Read `tooling/speckit/remediation-impact.md` and the controller's pinned before receipt; never open or overwrite it yourself. Read `refute.md`, the lens files, the latest `verify-*.md` of the round if any (its `unresolved` rows are the
   work of this pass), and the artifacts.
3. For each confirmed `fix` (and each unresolved row of the latest verify), apply the remedy. For each `fork`, apply
   the option the operator chose in `Decision`. Keep the artifacts consistent with each other; a change to a
   requirement updates its acceptance scenarios and the plan's tests.
4. Perform root-cause and collateral impact analysis per remediation-impact.md: trace actual affected files,
   requirements, consumers, owners, dependencies, proofs and negative controls. Check the real tool/selector paths
   and other instances of the defect, not only the listed remedy. Run the remediation preview and write its exact
   impact report. For policy v2, include the defect-class search inventory, inspect equivalent instances and refresh affected discovery populations and empirical proof. If existing tasks need revalidation, record downstream revalidate-tasks, not silent task edits.
   If the plan's Constitution Check changes, update it before the final preview.
5. Write `<dir>/fixes-<k>.md`, `<k>` one more than the highest existing: `| ID | Resolution | Where |`,
   Resolution `fixed`, `decided: (<letter>)` or `disputed: <reason>`.
6. Commit the artifacts, impact report and the note together: `docs(plan): squad round <R> fixes <k>`, signed off. Do not push.
