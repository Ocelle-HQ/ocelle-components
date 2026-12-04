# Phase 1 implementation checks

The phase starts from `3dc4431a252d8769c3789698e7d592b1419356b1`. The signed test-only `4ede938e92e469f87932ad568bdb4460935cd99d` changed only `packages/styles/test/browser/prose.test.ts`. Canonical `red.sh 1 phase` recorded all seven intended assertions in 58.262 seconds. [Canonical red](red-phase.log)

- The controlled delay supplies `[0, 0, 18, 61, 80, 80]`. The old observation returned zero after two reads. The current observer samples from the measured starting offset, waits for positive movement and requires a second matching moved offset. Four bounded controls cover no movement, ongoing movement, a first positive value on the final read and a missing target. Positive movement, stage, sample values and table identity remain available to the consumers.
- The controlled report witnesses pass actual assertion stacks through the Unit tests classifier and emitter. The browser row checks reachability, the focused ID, computed ring fields and all four bounds, the focused AX name and role, scroll movement and document overflow independently. A missing AX result stays distinguishable from an empty accessible name. The outside-ring fixtures in light and dark still reject both tables.

## Real browser evidence

The pinned Chromium at a 320 px viewport measured these samples after native Tab and two ArrowRight presses. Each starting table offset was zero. Both viewport and document horizontal scroll widths were 320 px. The `wide` inset ring ran from x 0 to x 320 within the viewport. CDP reported the exact caption for `wide` and an empty name for `wide-plain`, both with role `table`.

| Theme | `wide` scrollLeft samples | `wide-plain` scrollLeft samples |
| --- | --- | --- |
| Light | `[1, 23, 63, 80, 80]` | `[0, 19, 72, 80, 80]` |
| Dark | `[3, 28, 75, 80, 80]` | `[0, 12, 63, 80, 80]` |

The native samples show that a zero reading can precede movement. The controlled sequence proves the earlier settling decision can return too soon. The historical dark failure did not identify its differing field and remains unattributed.

A disposable phase-base checkout with the final test overlaid captured the native values, then changed only test observations after collection. The normal Unit tests entry point returned exit 1 with two findings. The dark row reported only `dark 320 px #wide outline-width expected "3px", actual "2px"`. The light row reported `light 320 px #wide outline-width expected "3px", actual "2px" | light 320 px #wide-plain name expected "", actual <missing>` on the same first line with the original case name. Both rows had full native measurements with no injected CSS or fixture changes. Scratch receipts `native-measurements.jsonl` and `native-unit-test-findings.log` are under `/workspace/work/ocelle-tools/op062-phase1.vxC3Qj`.

The 13 focused Vitest cases passed. The selection included all seven controlled witnesses, the captioned and uncaptioned keyboard rows with the outside-ring plant in both themes, the LTR caption geometry and its three negative plants in both themes, and the linked-cell keyboard rows. The linked-cell rows continue to assert focus on `cell-link`, the exact link outline, positive settled scroll of `wide-link`, and page horizontal offset and overflow of zero and false. [Browser tests](../../../../packages/styles/test/browser/prose.test.ts)

The disposable phase-base checkout also replayed the final witnesses with only the old `settledScroll` and `assertKeyboardRows` bodies restored from signed red. All seven intended assertions failed again. The delayed control showed actual zero and expected 80. The scratch files `old-behavior.patch` and `final-witness-old-behavior.json` identify the only method-body changes and record all seven test results. [Affected Plants](plants.md)

Repository typecheck and the scoped Code lint and Test lint configurations passed. The changed path is test-only and no affected repository Plants were selected. The required hosted checks and independent review still gate landing.

## Canonical replay disposition

Ran `.specify/extensions/story/scripts/tdd-check.sh 1` with warmed offline dependencies on Node 26.13.0, pnpm 12.16.1 and Chromium 156.0.8078.4. It reused the successful signed red with seven located assertions. The full `styles-browser` prose file passed at `7d53158287861540d93a862ace1152b14fa78989` in 60.778 seconds. [Red replay](check-red-phase.log) · [HEAD replay](check-head.log)

The runner overlaid the final `packages/styles/test/browser/prose.test.ts` blob `816b0d24b13f2275b869b75e0d9d8510e048623c` onto `3dc4431a252d8769c3789698e7d592b1419356b1`. The witness and both corrected method bodies live in that one tracked test file, so the overlay brought the correction onto the base before running the selected assertions. The base returned green in 23.274 seconds. The canonical status is `fail` with the sole problem `final tests on base: no failing assertion`. [Base replay](check-final-tests-on-base.log) · [Canonical receipt](tdd-check.json)

The approved comparison for independent review is the signed canonical red plus the final witnesses on the same phase base with only the two legacy bodies restored. That exact comparison failed all seven assertions for the intended reasons. The candidate retains the original assertions and the complete canonical receipt for review. [Implementation plan](../../plan.md)
