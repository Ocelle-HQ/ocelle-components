# T030 phase-6 plants (US4)

Command: `pnpm run gate:plants -- --affected <phase base>` (the phase-6 base). No `base.sha` was recorded for this
phase — `tdd-check.json` records that the phase was not started by the story workflow — and no phase-scoped local
plants run was made for it. The selection argument is moot in any case: `gates/lib/plant-repo.ts` is a shared gate
source, so the affected selection for a phase base is the full plant set; the phase-5 receipt records this precedent
(`affected: every plant, by gates/lib/plant-repo.ts (shared gate source)`).

## What the run proves

- Every plant of every gate is judged on the migrated tree with the stories co-located under
  `packages/elements/src/components/<layer>/<tag>/`: the story-evidence path widening (T009) keeps the story plants
  green, and the registry coordination plants judge `gates/gates.json` ↔ `ci.yml` ↔ `ci-checks.md` ↔ registry.
- Story identity itself (IDs, counts, variants) is proven by the T028 comparison
  (`reviews/story-index-comparison.md`), not by the plants gate; the sidebar-layering trade-off is presented for the
  operator decision in `reviews/phase-6/sidebar-tradeoff.md` (decided; follow-up #165 scheduled).

## Receipt

Run `50534852085`, head `6c39143ed` (19 Dec 2026): the plants plan and all 77 plants shards are success — the same
full-set verdict the phase-5 receipt cites, which covers this phase because the affected selection is the full plant
set. The run's overall conclusion is `cancelled` only because two mutation shard groups sit at the documented
non-elements shard cap (`reviews/phase-5/mutation.md`; issues #40/#55/#48); every plants job is green.