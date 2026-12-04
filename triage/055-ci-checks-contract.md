---
triage: 055
issues: [32]
decision: op
target: "ops/055-ci-checks-contract"
in_scope: [32, 28]
out_of_scope: [11]
semver: none
spec_prompt: "Op for #32 and #28 (triage/055-ci-checks-contract.md): make the existing Plants registry check validate the CI contract's required check names and job IDs, helper job IDs, and current counts against the gate registry, FR-020 and ci.yml, bring the contract into alignment, and prove the validation with registry plants."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T02:16:29Z
---

# Triage 055 — Check the CI contract against the registry

## Issues read

- [#32](https://github.com/Ocelle-HQ/ocelle-components/issues/32) asks the registry gate to compare the
  required check names and job IDs and the helper-job IDs in the CI contract against the gate registry and
  workflow, with a plant that proves failure. It cites repeated drift in the landing reviews of missions
  002, 005 and 006. Open, assigned to MOES-Media with a claim from this session, and has no labels, milestone,
  parent or subissues. The timeline links the merged manifest and registry work in PR #24.
- [#28](https://github.com/Ocelle-HQ/ocelle-components/issues/28) asks for the same check of the first
  table and also its current count statements, with separate fail plants for a missing row and a stale
  count. Open and unassigned at triage, with no comments, labels, milestone, parent or subissues. Its
  timeline references #32 and merged PR #26. The cited 2026-11-09 diary entry also describes a stale
  count in `ocelle-land`. #28's requested check is specifically for the CI contract.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #32 and #28 | Open issues | In scope | One validator and one family of registry plants cover both. #28 adds current count assertions to #32's job IDs, check names and helper rows. |
| `specs/001-repository-foundation/contracts/ci-checks.md` | Live contract at `81f6b5ea` | In scope | The first table has 19 names matching the workflow and the current prose agrees with 18 registered gates and 19 required checks including Plants. The helper table lists four of the seven declared workflow helpers. |
| Op 025 / [PR #78](https://github.com/Ocelle-HQ/ocelle-components/pull/78) / `ddecd131` | Merged op | Source of current drift | It introduced `unit-tests-plan`, `unit-tests-shard` and `unit-tests-full` in both `gates/gates.json` and `.github/workflows/ci.yml`. All three are absent from the contract's helper table. |
| `gates/lib/registry.ts`, `gates/bin/plants.ts`, `gates/plants/plants/` | Existing registry check and plants | In scope | The check compares registry and FR-020 IDs with workflow job IDs after excluding registered helpers and Plants. Its current inputs omit the contract. A read-only probe returned zero findings with the live inputs, after renaming the workflow's Typecheck display name, and after removing the workflow's `unit-tests-plan` job from its input. |
| `gates/test/gates-readme.test.ts` | Documentation test | Reference | Contains assertions for `gates/README.md`. The foundation CI contract is a separate document. |
| Mission 002 L1-02, mission 005 L1-01 / [PR #26](https://github.com/Ocelle-HQ/ocelle-components/pull/26), mission 006 L1-01 | Merged precedents | Evidence | The 2026-11-12 and 2026-11-13 diary entries record drift in check names, counts and helper rows, first noted on 2026-11-09. Constitution VIII requires a plant to prove gate failure. |
| [#11](https://github.com/Ocelle-HQ/ocelle-components/issues/11) / [PR #121](https://github.com/Ocelle-HQ/ocelle-components/pull/121) | Open release mission / PR | Parallel work, shared files | PR head `b5729a13` adds Pack contents, Release readiness and Release workflow. It amends the contract to 21 gate IDs and 22 required check names and changes workflow, registry, Plants wiring and existing registry fixtures. Its contract mentions unit helper checkouts in the Unit tests row and still lists only four rows in the helper table. The PR is currently conflicting with main. |

## Decision

**Op, semver none.** #32 and #28 ask for one bounded consistency check in repository tooling. They use
the same source files, runtime entry point and plant harness. The change fits one implementation phase and
affects no published component surface. Keep the op independent of mission 030. PR #121 adds release
checks and updates counts for that branch, while the missing contract validation and helper rows are
already present on main and can be resolved there. The sources agree on required checks at the inspected
revision and disagree on helpers, so there is work now and enough evidence to scope it.

## Scope

1. Read the contract in the existing Plants registry validation. Compare the first table's required check
   names and job IDs with the workflow and the registry of gates, including FR-020 and the required Plants
   verdict. Account for the exact display name independently of the job ID, using explicit contract IDs
   where the current first table only implies them via commands.
2. Compare helper IDs in the contract, workflow and helper declarations in `gates/gates.json` and
   `plantHelperJobs`. Bring the helper table and its introduction into alignment with the unit-test helper
   jobs. Check that the current gate and required check counts agree with the live sources. The historical
   mission notes record counts at their own revisions.
3. Prove the behavior through the registry plant path. Include a matching case and failing cases for a
   missing required row, a stale current count, a changed required name or ID, and helper drift. Exercise
   the registry check in the full Plants workflow path that produces its required verdict.

## Risks and open questions

- PR #121 and this op edit several of the same files. Whichever lands second must reconcile its current
  tables, counts, fixtures and validation wiring against the integrated workflow. Keep counts derived from
  the current inputs so the same validator accepts either complete inventory. Tune fixtures accordingly
  when the release rows become current.
- Contract command and timeout prose, release workflow behavior and actual GitHub ruleset changes are
  outside this op's scope. The Plants check is the local guard for the contract's current inventory.
- Decide the table and count format in the short plan. Validate the current statements precisely enough
  to distinguish them from the historical notes and allow the normal addition of a complete gate.

## What would change this decision

A merged implementation that already validates both tables and the current counts through Plants would
make this op redundant. If mission 030 explicitly takes ownership of that validator, the helper correction
and all plants for both issues before this op starts, fold both into that mission and coordinate a single
implementation.
