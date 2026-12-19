# Evidence index (T033, FR-019)

Every receipt the pull request carries, where it lives, and what it proves. Historical review evidence is never
rewritten; this index only points at it.

## Design and governance

| Evidence | Location |
|---|---|
| Spec, plan, research, data model, contracts | `specs/076-ands-m01-component-architecture/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`) |
| Independent design review and its dispositions | `reviews/independent-design-review.md`, `reviews/independent-design-review-receipts.md` |
| The four escalated architectural conflicts, owners and decisions | `reviews/conflict-decisions.md`, issue #151 |
| Constitutional principle IX | commit `9f11c1693` (`.specify/memory/constitution.md`) |
| Cross-artifact analysis after the review corrections | `reviews/plan/`, `reviews/spec/` |

## Migration and compatibility

| Evidence | Location |
|---|---|
| Pre-migration public API baseline (frozen migration evidence) | `reviews/baseline/`, `packages/elements/architecture/public-api-baseline.json` |
| CEM regeneration after the move | `reviews/cem-regeneration.md` |
| Packed-package comparison (baseline plus intended layout, identical exports map) | `reviews/packed-comparison.md` |
| Forced-colours module block comparison | `reviews/forced-colours-comparison.md` |
| Visual and axe evidence (904/904, clean) | `reviews/visual-axe-receipt.md` |
| Story index and count comparison, sidebar trade-off | `reviews/story-index-comparison.md`, `reviews/phase-6/sidebar-tradeoff.md` |
| Phase plants records (phases 1-5) | `reviews/phase-1/` … `reviews/phase-5/` (`plants.md`, `mutation.md`) |

## Gate receipts on the landing candidate

| Receipt | Where |
|---|---|
| `gate:architecture` exit 0, 53 elements, no finding | `reviews/phase-4/plants.md` |
| `gate:plants` full run: exit 2 with the documented `ENOTEMPTY` mutation cleanup race only, zero findings | `reviews/phase-4/plants.md` (post-fix confirmation) |
| Mutation shard receipt (CI form): 4 mutants on changed lines, none survived, 1 equivalent record, exit 0 | `reviews/phase-5/mutation.md` |
| Full required suite (15 gates): 14 green; `gate:unit-tests` red on one pre-existing font-sensitive assertion attributed to `origin/main` and PR #145's green CI | `reviews/phase-5/suite.md`, `/tmp/t026-receipts.log` |

## Statements the PR carries


- Zero observable change: the packed surface, the declaration baseline and the visual baselines are untouched by the
  migration; behaviour and pixels are proven against the captured baseline (`quickstart.md` validation, phase 8).
- Compatibility: existing package entry points are preserved by the `flatten-dist.ts` identity (T020), proven by the
  packed-package comparison and the plants records.
- The operator merges; this branch is not merged by the agent.