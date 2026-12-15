# T027 phase-5 plants (US3)

Command: `pnpm run gate:plants -- --affected ed5364ab9` (the phase-5 base, the US2 commit). The gate itself reports
the selection: `affected: every plant, by gates/lib/plant-repo.ts (shared gate source)` - `plants: affected since
ed5364ab9: 347 of 347 plants selected`. Because the plants library is a shared gate source, the affected selection
for this base is the full plant set, so the receipt is the `gate:plants` line of the full required-suite run on the
landing candidate (`reviews/phase-5/suite.md`), not a second multi-hour run of the same plants.

## What the run proves

- Every plant of every gate is judged on the migrated tree: placement, layer direction, cycles, undeclared edges,
  shared boundary, barrel, inventory freshness, the architecture rules' fail plants, the mutation rename-delta plant
  and the pass controls.
- The first full run on `9d5a9290f` exposed two classes of non-plant failures, both recorded and resolved:
  - the typecheck plants (`fail-gate-source`, `fail-implicit-any`, `fail-test-code`, …) failed with unexpected
    TS2307/TS2339 findings in the co-located element tests: the plants configuration set omitted
    `packages/elements/test`, so the co-located tests' imports of the in-process driver and scenario bodies did not
    resolve in the plants tree. Fixed in `a3eb7e7624` (`configurationSet` gains `packages/elements/test`); the
    plant-repo unit suite (120 tests) passes with the new entry.
  - the visual plants could not run: `visual: could not run: the image cannot be obtained: See 'podman buildx
    --help'` - this machine has no container engine; the same plants run under docker in CI. Pre-existing
    environment, attributed like the unit-tests reds in `suite.md`.
- The receipt below is the plants gate's own verdict on the final candidate.