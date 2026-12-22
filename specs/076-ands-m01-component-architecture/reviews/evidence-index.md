# Evidence index (T033, FR-019)

Every receipt under `reviews/`, what it proves, and its run link where applicable. Historical evidence is never
rewritten; `EVIDENCE.md` stays the PR-facing summary and this file is the full per-receipt index.

Run links:

- CI run `50534852085` (head `6c39143ed`, 19 Dec 2026): <https://github.com/Ocelle-HQ/ocelle-components/actions/runs/50534852085>
  — plants plan and all 77 plants shards success; mutation attempts 1-2: 190 of 192 shards green, the two affected
  groups at the documented non-elements shard cap (#40/#55/#48).
- Mutation shard receipts per head: `50437746467` (`abb62f66e`), `50446710124` (`787e22894`), `50454649096`
  (`9d799c40b`), `50460823807` (`3f2a9e35f`), `50486619486` (`539c89fad`) — table in `phase-5/mutation.md`.
- PR #164: <https://github.com/Ocelle-HQ/ocelle-components/pull/164> (the operator merges).

## Baseline and design governance

| Receipt | Location | What it proves |
|---|---|---|
| Pre-migration evidence baseline (T001) | `baseline/packed-files.txt`, `baseline/exports-map.json`, `baseline/test-inventory.md`, `baseline/story-index.json`, `baseline/visual-baselines.txt`, `baseline/forced-colors.md` | the frozen pre-migration surface on the reconciled tree `587e2c3b9` (`f99bd33fc` is triage-time evidence only, IR-005) |
| Pre-migration spike | `premigration-proof/spike.md` | co-located story resolution and production exclusion work end to end on the baseline tree |
| Independent design review | `independent-design-review.md`, `independent-design-review-receipts.md` | findings IR-001..IR-005 and their dispositions |
| Conflict decisions | `conflict-decisions.md` | the operator decisions (2026-12-14, issue #151) on the four escalated architectural conflicts |
| Spec check | `spec/check-1.md` | spec check 1 verdict: clean |
| Plan squad rounds | `plan/round-1/` … `plan/round-3/` (lens YAMLs, `refute.md`, `verify-1.md`, `fixes-1.md`, `base.sha`) | the adversarial plan review: findings, refutations, verification and fixes per round |

## Migration and compatibility receipts

| Receipt | Location | What it proves |
|---|---|---|
| CEM regeneration (T021) | `cem-regeneration.md` | `custom-elements.json` regenerates byte-identical modulo module paths; every module path resolves to a shipped file |
| Packed-package comparison (T022) | `packed-comparison.md` | the packed surface and export map equal the baseline plus the intended layout moves only |
| Forced-colours comparison (T023) | `forced-colours-comparison.md` | per-module `@media (forced-colors: active)` block sets identical before vs after |
| Visual and axe receipt (T024) | `visual-axe-receipt.md` | 904/904 visual comparisons pass with no baseline refresh; axe green |
| Story index comparison (T028) | `story-index-comparison.md` | story IDs, counts and variants identical to the baseline index |
| Sidebar trade-off (T029) | `phase-6/sidebar-tradeoff.md` | the SB 10.6.5 grouping trade-off presented for the operator; decision recorded, follow-up #165 scheduled |

## Per-phase gate receipts

| Receipt | Location | What it proves |
|---|---|---|
| Phase-1 plants (T002) | `phase-1/plants.md` (+ `phase-1/base.sha`) | affected plants run on `e4cbb83a1`: exit 2 from the mutation temp-dir `ENOTEMPTY` cleanup race only, recorded as an environment blocker; every other plant behaved as expected |
| Phase-1 TDD exemption | `phase-1/tdd-exempt.md` | phase 1 carries no behaviour-bearing unit, so the red step is skipped with this record |
| Phase-2 plants (T010) | `phase-2/plants.md` (+ `phase-2/base.sha`) | affected plants run on `bcb7bdc71`: exit 2, same `ENOTEMPTY` cleanup race, zero other findings |
| Phase-2 test-scope checks | `phase-2/check-final-tests-on-base.log`, `phase-2/check-head.log` | the `red.sh` test-selection logs captured for the phase-2 tdd-check replay |
| Phase-3 plants (T016) | `phase-3/plants.md` | affected plants run on `87905e80d`: exit 2, same `ENOTEMPTY` cleanup race, every other plant as expected |
| Phase-4 plants and gate proof (T019) | `phase-4/plants.md` | `gate:architecture` exit 0 on the migrated tree, 53 elements, no finding; plants post-fix confirmation |
| Phase-5 mutation proof (T025) | `phase-5/mutation.md` | mutation `--base 587e2c3b9`: changed-line selection accounts for relocations, the rename-delta plant proves moved-file detection, equivalent-mutant records intact; per-head CI shard receipts (run links above) |
| Phase-5 full required suite (T026) | `phase-5/suite.md` (+ `phase-5/receipts-rm10.log`) | the fifteen FR-017 gates on the landing candidate with every red attributed (mission regressions fixed in `9d5a9290f`; container-engine and local-rasterization cases red on `origin/main` too); the clean full verdict is carried by CI run `50534852085` on head `6c39143ed` |
| Phase-5 plants (T027) | `phase-5/plants.md` | the full plant set judged on the landing candidate: run `50534852085`, plants plan and all 77 shards success; records the full-set-selection precedent (`gates/lib/plant-repo.ts` is a shared gate source) |
| Phase-6 plants (T030) | `phase-6/plants.md` | backfilled: the same full-set verdict (run `50534852085`) covers this phase; story identity itself is proven by `story-index-comparison.md` |
| Phase-7 plants (T034) | `phase-7/plants.md` | backfilled: the same full-set verdict covers the amendment and authoring-guide tree |
| Phase-7 quickstart validation (T035) | `phase-7/quickstart.md` | `quickstart.md` § 1-5 and the three negative checks validated section by section against the receipts above |
| Phase-8 plants (T036) | `phase-8/plants.md` | backfilled: the same full-set verdict closes the end-to-end polish phase |
| TDD checks, all phases | `phase-1/tdd-check.json` … `phase-8/tdd-check.json` | the per-phase tdd-check outputs as recorded at backfill (`130b163b1`): phase 1 exempt; phases 3-8 record that no `base.sha` exists because the phases were not started by the story workflow; phase 2 records the replay blockers as observed |

## PR package

| Receipt | Location | What it proves |
|---|---|---|
| PR body (T033) | `pr-body.md` | the evidence package carried by PR #164: inventory, decisions, before/after evidence, gate receipts, amendment, sidebar trade-off, unresolved findings (#151), compatibility statement, operator-merges statement |
| PR-facing evidence summary | `EVIDENCE.md` | the condensed index the PR body cites |