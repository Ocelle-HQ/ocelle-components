# Probe receipt — RISK-009 (relayout of shared, owned-helper and styles shapes)

- **Assumption**: the post-build relayout's `classify()` and the manifest's `shipsFlat()` handle the R-9 target
  shapes — one `src/shared/` module move, one component-owned-helper move and one per-element `<tag>.styles.ts`
  emission — flattening each to the flat `dist/<name>.js` the exports map, the manifest and the packed file list
  name, with correct specifier and source-map rewrites; the packed file list stays the base build's set plus the
  sanctioned styles emissions and the regenerated manifest stays byte-identical (research R-1 clauses (a)–(d), R-9;
  squad round-1 CORRECTNESS-1-001 / FRESH-1-002).
- **Mode**: ci (the local mode is impossible in the mission checkout: no node_modules, node v22.22.2 vs the
  repo's pinned 26.13.0).
- **Run**: https://github.com/Ocelle-HQ/ocelle-components/actions/runs/52316154409
- **PR**: https://github.com/Ocelle-HQ/ocelle-components/pull/177 (draft, isolated probe branch)
- **Base**: d59b3e4522d0992802f75085d20fd26534e5475f (branch head of
  `workflow/design-evidence-and-execution-review`, verified equal to the assurance base)
- **Tested head**: f4fa51a9115136376821b26f34e607fb39854dc1 (branch `probe/component-colocation-run3`; the
  RISK-009 re-probe is commits 7b5432e … f4fa51a, four commits on top of the RISK-001/002 slice head 075e2f6,
  which already nested ocelle-icon, ocelle-button, ocelle-tooltip and ocelle-copy-field with barrels and the
  relayout)
- **The three R-9 moves this re-probe adds**:
  - `src/icons.ts` → `src/shared/icons.ts` — a multi-owner shared module (R-9); importers rewritten to
    `./shared/icons.ts` / `../../../shared/icons.ts`.
  - `src/spinner.ts` → `src/components/atoms/ocelle-button/spinner.ts` — a component-owned helper.
  - `src/components/atoms/ocelle-button/ocelle-button.styles.ts` — a new per-element styles emission.
- **Relayout / manifest changes**: `relayout.mjs` `classify()` accepts the shared, owned-helper, styles,
  component-barrel and root-module specifier shapes and throws on any relative specifier it cannot classify — the
  build completing is itself the assertion that `classify()` accepts every shape in the slice; `manifest.ts`
  `shipsFlat()` + `shippedPath()` map a `src/shared/` module and a component-owned helper or styles module to the
  flat `dist/<name>.js`, and `sourceFile()` gains a `src/shared/` candidate (dual-layout, R-2/R-9).
- **Command**: the run's `Unit tests` job — the `elements-build` vitest project runs `pnpm build` (tsc + vite +
  relayout with specifier rewriting) and the `relayout-flatten.test.ts` assertions over the produced dist.
- **Expected**: the build completes (classify() accepts all shapes); `dist/components/` and `dist/shared/` are
  removed and the shared module (`icons.js`/`.d.ts`), the owned helper (`spinner.js`/`.d.ts`) and the styles
  emission (`ocelle-button.styles.js`/`.js.map`/`.d.ts`) all flatten to the flat dist; the packed file list equals
  the base module set minus the source-only component barrels plus the sanctioned styles emissions, the root
  entries and `package.json` (`pnpm pack --dry-run --json` byte-compare); the regenerated `custom-elements.json`
  is byte-identical to the committed base manifest; and no `.styles.` target is importable via the exports map
  (build test exit 0).
- **Observed**: every job green — `Typecheck`, `Unit tests` (the elements-build flatten, manifest byte-compare,
  exports-map and pack-list assertions pass), `Custom-elements manifest`, `Storybook build`, `Visual regression`
  (the 904 baselines byte-identical), `axe`, `Plants` and `Mutation` (0 failed jobs). The four nested + shared +
  helper + styles slice builds and packs to the flat dist the contract names.
- **Exit**: 0 (run conclusion success; 0 failed jobs).
- **Toolchain**: node 26.13.0, pnpm 12.16.1 (package.json engines; CI setup action restores the pins).
- **Isolation**: the probe branch is isolated from the mission branch; the probe commits are never cherry-picked
  into the mission; operator authorization 2026-12-28 (MOES-Media) for the probe branch, the draft PR and this
  re-probe.
- **Limits**: the re-probe proves the relayout/manifest mechanism on one shared module, one owned helper and one
  styles emission within the 4-element nested slice; the full 53-element migration re-runs the same build, pack
  and manifest assertions as mission evidence.