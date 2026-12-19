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
  - the same class recurred in the rm-2 run for the rest of the closure: the plants tree also lacked the element and
    token test helpers' own imports (the in-process driver's gates imports, `gates/lib/axe-rules.ts`, the token
    scripts and the `gates/types/pngjs.d.ts` ambient declarations) and the token src index the node tests read. Fixed
    in `9e5da797a`: the configuration set holds `packages/elements/test`, `packages/tokens/test`, the element and
    token scripts, `gates/lib`, `gates/types` and the token src files incl. `index.ts`. A simulated plant root built
    from these entries typechecks with zero errors; the plant-repo unit suite (120 tests) and the integration
    plant-repo suite (37 tests) pass on it.
  - the rm-5 run then judged all 347 plants and reported 74 problems, one root cause: the elements build script copies
    the root `LICENSE`, `NOTICE` and `THIRD_PARTY_NOTICES` into `dist/`, and the configuration set did not hold them,
    so every unit-tests and mutation plant that runs the build died with it. Fixed in `deb8ca2dd` (the three root
    licence files join the set); a simulated plant tree builds with them. The same run's two signoff findings were
    the unsigned fix commits, rewritten with `Signed-off-by` by the same rebase.
  - the visual plants could not run: `visual: could not run: the image cannot be obtained: See 'podman buildx
    --help'` - this machine has no container engine; the same plants run under docker in CI. Pre-existing
    environment, attributed like the unit-tests reds in `suite.md`.
- The receipt below is the plants gate's own verdict on the final candidate.
  Run `50534852085`, head `6c39143ed` (19 Dec 2026): plants plan and all 77 CI shards success. The two reds carried
  on `539c89fad` were plant-root defects, not gate defects. The repo-tree root has no git history of its own, so
  `fail-gates-test`'s revision lookup returned empty and its aggregate finding carried the wrong message; and
  `fail-mixed-survivors`' planted `src/x.ts` left the committed inventory stale, killing the mutation initial run.
  Both fixtures now take their root inputs from the producing checkout named in the materialized workspace state
  file (`6c39143ed`), verified by building each root in-process and running the plant's own tests inside it:
  `fail-gates-test` emits exactly its two expected findings and `pass-affected-selector-consumers` passes. A stray
  empty nested `.git` under `fail-gates-test/` (zero commits, zero content) was removed; it broke `git add -A` in
  sibling repo-tree builds.