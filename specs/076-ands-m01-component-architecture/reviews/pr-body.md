# PR body (T033) — draft for the operator

Title: `feat(elements): co-locate components under Atomic Design layers with a frozen public API (ANDS M01)`

Body:

## What

Mission 01 of the ANDS programme (epic #157, issue #151): move every element component from
`packages/elements/src/components/<tag>/` into its Atomic Design layer directory
(`src/components/{atoms,molecules,organisms,templates}/<tag>/`), keep one barrel per component as the only public
entry point, and add the architecture gate that enforces the layer rules (R1-R8) on every later change.

Zero observable change is the contract: the packed package surface, the declaration baseline, the visual baselines
and the Storybook index are all proven untouched (see the evidence index below).

## How it is proven

- `reviews/EVIDENCE.md` indexes every receipt: baseline freeze, CEM regeneration, packed-package comparison,
  forced-colours comparison, visual/axe receipt (904/904), story index and count comparison, phase plants records
  (phases 1-5), the mutation shard receipt, and the full required-suite receipt on the exact landing candidate.
- The migration runs in dependency-ordered waves, each wave committed and pushed separately; the branch history is
  the migration record.
- No gate weakened: the lint debt this migration introduced is cleared and the suite's three mission-side reds are
  fixed in `9d5a9290f`; the mutation gate's two surviving Regex mutants are recorded as equivalent with reasons, not
  disabled silently (`reviews/phase-5/mutation.md`).
- The plants tree grew with the mission: `a3eb7e7624` keeps the co-located element tests resolvable in it,
  `9ff3559a0a` and `2a70bde3f4` keep the integration and fixture roots consistent with that entry, and
  `db8ac3eb6d` (`7d5c8e6c95` for the lint rule) retries the plant cleanup that raced a gate child writing.
- The remaining unit-tests reds are pre-existing environment failures - no container engine on this machine, and
  three local-Chromium rasterization assertions that fail on `main` unchanged - attributed in
  `reviews/phase-5/suite.md`.

## Governance

- Design reviewed independently; findings IR-001..IR-005 dispositioned in `reviews/independent-design-review*.md`.
- Constitutional principle IX (layer boundaries) added in commit `9f11c1693` through the amendment process.
- No gate weakened: the lint debt this migration introduced is cleared (`5c414c712d`), and the mutation gate's two
  surviving Regex mutants are recorded as equivalent with reasons, not disabled silently
  (`reviews/phase-5/mutation.md`).

## Merge

The operator merges. This branch is not merged by the agent.