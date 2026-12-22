# Forced-colours block-set comparison (T023)

Date: 2026-12-14. Branch `076-ands-m01-component-architecture`, HEAD `efc8973a9`. Compared against `reviews/baseline/forced-colors.md` (T001 capture on tree `e4cbb83a1`: every `@media (forced-colors: active) { … }` block extracted verbatim per module — 33 element modules + 4 shared modules, 37 sections, 38 blocks).

## Method (re-derived, matching the baseline capture)

Current tree: every `@media (forced-colors: active) { … }` block extracted verbatim (brace-matched from the opening `{` to its closing `}`) from all non-test, non-story `.ts` files under `packages/elements/src/` (node script, same extraction rule the baseline documents). Baseline: the 37 `## packages/elements/src/<module> (N blocks)` sections of `reviews/baseline/forced-colors.md`, blocks re-extracted with the same rule. Comparison per module: block lists equal, verbatim.

The migration moved each module (T011–T015 co-located layout, T013 stylesheet split), so the baseline's flat `src/<tag>.ts` / `src/<name>.ts` paths map to the current locations:

- 33 element modules: `src/<tag>.ts` → `src/components/<layer>/<tag>/<tag>.styles.ts` (the block lives in the extracted stylesheet; the element `.ts` itself holds none).
- 4 shared modules: `src/<name>.ts` → `src/shared/<name>.ts`.

## Result

**All 37 modules identical, verbatim; all 38 blocks preserved; no block added or removed.**

| Module set | Baseline | Current | Verbatim match |
|---|---|---|---|
| 33 element modules (`ocelle-action-row` … `ocelle-workflow-node`), incl. `overflow-region`-style multi-block cases | 33 blocks | 33 blocks in `src/components/<layer>/<tag>/<tag>.styles.ts` | yes |
| `src/shared/control.ts` | 1 block | 1 block | yes |
| `src/shared/form-control.ts` | 1 block | 1 block | yes |
| `src/shared/overflow-region.ts` | 2 blocks (ordered) | 2 blocks | yes |
| `src/shared/overlay.ts` | 1 block | 1 block | yes |

Checks run: per-module section counts and block counts equal; per-module block text compared byte-for-byte (ordered equality for the multi-block `overflow-region.ts`). Result: 0 missing modules, 0 added modules, 0 differing modules.

FR-015 satisfied: the forced-colours surface is unchanged by the migration; the 14 forced-colours scenario drivers listed in the baseline (test/app-shell-reflow, test/browser/{action-row,anchored-popover}, test/commands, test/node/{brand,progress,records,selection}-pairs-check, test/node/{readme,selection-pairs}, test/scenarios/{brand-mark,card,list-detail,personal-rail}) now live at their co-located paths (moved by T014/T015), and the styles they exercise carry identical blocks.