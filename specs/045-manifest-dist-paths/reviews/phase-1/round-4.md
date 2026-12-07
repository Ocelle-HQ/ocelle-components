---
phase: 1
round: 4
verdict: changes_requested
base: bd232e11b4f73d5c445b0e19b2f5dc7f83116c09
head: d5ef6c5
tdd_check: pass
reviewer: human:MOES-Media (operator round, recorded by the orchestrator)
---

# Phase 1, round 4: operator round from the landing pass

<!-- Not a reviewer-renata phase review. The /ocelle-land pass of PR #142 merged main (4b43c84, which holds #134's
superclass-chain resolution in packages/elements/scripts/manifest.ts) into the branch as d5ef6c5. Mutation of the
merged scripts/manifest.ts left one survivor in code that phase 1 built. On 2026-12-04 the operator chose to fold it
into this pull request, test-first, and settled how the phase's red/green evidence stands after the merge. Both answers
are quoted verbatim. -->

Operator's answer to "The merge brought one new surviving mutant … Fix it in the landing pass?": **"Fold it test-first
(Recommended)"** ("Record an operator round on phase 1. The implementer adds a normalise test with a named re-export of
../outside.ts that expects the outside-src/ rejection (red, proven by red.sh), then a review round.").

Operator's answer to "How should the evidence stand for landing?": **"Keep pre-merge evidence (Recommended)"** ("Both
phases' red/green checks stay as recorded: pass at df459c9, before the merge. The merge resolution is the landing's
own change, and the landing review checks it on the merged code. I record this as an operator round, and the tool
limitation as a retrospective item.").

The second answer explains `tdd_check: pass` above: it is the recorded pre-merge check. `tdd-check.sh` cannot replay
the phase with main pinned (`base.sh 1 --with-main 4b43c84`) because the replay merges main into the scaffold
snapshot, and that merge conflicts in `scripts/manifest.ts`. The landing review judges the merge resolution.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| O4-01 | blocking | packages/elements/scripts/manifest.ts:131 | Mutation of the merged generator (`pnpm run gate:mutation -- --base origin/main --files packages/elements/scripts/manifest.ts`) leaves a Regex survivor. The package-specifier test `/^(?:\.{1,2}\/\|\/\|src\/)/` mutated to `/^(?:\.\/\|\/\|src\/)/` makes a named re-export whose module is `../outside.ts` count as a package specifier, so it is moved to `package` instead of being rejected as outside `src/` (contracts/manifest-paths.md, "Package specifiers"; FR-003). No unit test covers it; only the `break-outside-reference` plant does, and plants are outside the mutation test set. | A `normalise` fixture with a named re-export (export `name` not `*`) whose module is `../outside.ts`, expecting the exact rejection `<from>: reference "../outside.ts" resolves outside src/`, and not calling `exists`. The code is already right, so this is a behaviour-neutral coverage fix (`/ocelle-land` step 2.5): show that the test fails with the mutant applied by hand and passes without it, and that a mutation run leaves no survivor. The reviewer decides whether that evidence stands in for a red commit. |

## Verdict

changes_requested: O4-01 is blocking.
