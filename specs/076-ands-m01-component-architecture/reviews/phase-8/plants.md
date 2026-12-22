# T036 phase-8 plants (polish)

Command: `pnpm run gate:plants -- --affected <phase base>` (the phase-8 base). No `base.sha` was recorded for this
phase — `tdd-check.json` records that the phase was not started by the story workflow — and no phase-scoped local
plants run was made for it. The selection argument is moot in any case: `gates/lib/plant-repo.ts` is a shared gate
source, so the affected selection for a phase base is the full plant set; the phase-5 receipt records this precedent
(`affected: every plant, by gates/lib/plant-repo.ts (shared gate source)`).

## What the run proves

- End-to-end: the full plant set — including the quickstart's three negative checks, which are plants (the
  architecture fail plants for R7/R3 and the visual `differs` plant) — is judged green on the final tree, next to the
  quickstart validation record `reviews/phase-7/quickstart.md`.

## Receipt

Run `50534852085`, head `6c39143ed` (19 Dec 2026): the plants plan and all 77 plants shards are success — the same
full-set verdict the phase-5 receipt cites, which covers this phase because the affected selection is the full plant
set. The run's overall conclusion is `cancelled` only because two mutation shard groups sit at the documented
non-elements shard cap (`reviews/phase-5/mutation.md`; issues #40/#55/#48); every plants job is green.