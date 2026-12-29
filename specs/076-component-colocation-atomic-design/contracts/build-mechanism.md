# Contract: build mechanism (staging-flatten)

Goal: nested sources, **byte-identical flat `dist/`**.

## Pipeline

1. `node scripts/flatten-for-build.ts` — generates the staging tree (location:
   `packages/elements/.staging/`, gitignored):
   - `src/components/<l>/<t>/ocelle-<t>.ts` → `src/ocelle-<t>.ts`;
   - component-private helpers → `src/<helper>.ts`;
   - `src/shared/<n>.ts` → `src/<n>.ts`;
   - `src/index.ts` → `src/index.ts` with specifiers `./components/<l>/<t>/index.ts` →
     `./ocelle-<t>.ts`; `src/browser.ts` copied;
   - every relative specifier rewritten: `../../../shared/<n>.ts` → `./<n>.ts` (and
     `../../../<n>.ts` → `./<n>.ts` while shared modules are still unrelocated, W4–W7);
     sibling barrel `../../<layer>/<short>/index.ts` → `./ocelle-<short>.ts` (one notation
     across research.md R-02 precedence 3, this step and R-08's wave lists — PLAN-FRESH-2-005;
     `<short>` per the data-model, PLAN-FRESH-3-002);
     shared→component element-module import (the sharedBoundaries seed overlay→icon):
     `./components/<l>/<t>/ocelle-<t>.ts` (W4–W7S, importer still flat in `src/`) and
     `../components/<l>/<t>/ocelle-<t>.ts` (W7S+, importer in `src/shared/`) →
     `./ocelle-<t>.ts` (PLAN-FRESH-3-003);
     same-directory `./<h>.ts` unchanged;
   - component barrels are not staged;
   - `src/components/<l>/<t>/ocelle-<t>.styles.ts` (extracted component styles, FR-004) are
     **not staged**: the staged element module is reconstructed **exactly** to the baseline
     bytes from the styles file's `@ocelle-styles-record` header (byte-exact JSON record: the
     original lit import statement verbatim + its restore anchor, the identifier→fragment
     map, the anchored fragments) — styles import removed, each recorded identifier replaced
     by its verbatim fragment, each anchored fragment re-inserted before its anchor line, and
     the original lit import restored verbatim (`css` back at its original binding position
     for the 50 combined-import elements — never a separate import line; the standalone
     `import { css } from "lit";` line re-inserted at its anchor for dialog/drawer); any
     record mismatch → non-zero exit (research.md R-13; round-2 finding
     PLAN-ARCHITECTURE-2-001);
   - basename collision across staged files → build error (exit non-zero).
2. `tsc -p tsconfig.build.json` — `rootDir: .staging/src`, `outDir: dist`, same compiler
   options as today (`declaration`, `sourceMap`, `stripInternal`,
   `rewriteRelativeImportExtensions`, `allowImportingTsExtensions`).
3. Map fixup — every emitted `*.map` (`sources`) rewritten from staging paths to the real
   nested source paths via the inverse of ShippedMapping (data-model.md).
4. `vite build -c vite.browser.config.ts` — unchanged (entry `src/browser.ts`, real nested
   tree; self-contained bundle).
5. Staging tree removed.

The staged/shipped module set = element files, component-private helpers, shared modules,
root `index.ts`, `browser.ts` — exactly the set the architecture gate's rules and the
duplicate-basename rule cover (round-1 findings PLAN-ARCHITECTURE-1-004 / PLAN-FRESH-1-006).

`package.json` `build` script gains the staging step before `tsc`; `tsconfig.json` (typecheck,
`include: ["src"]`, recursive) is unchanged and stays nested-aware.

## Acceptance (invariants)

- `dist/` file-name set and import graph unchanged; every staged module's `.js` and `.d.ts`
  **byte-identical** to the base build (round-1 finding PLAN-FRESH-1-008: byte-identity is
  scoped to the staged dist set; probes P-2a (W2, unmigrated tree) / P-2b (pre-W4, migrated
  tree) run on CI (PLAN-FRESH-2-004); `test/build/build.test.ts` dist-graph
  assertions and `test/build/pack.test.ts` exports-map targets pass unchanged).
- `dist/*.map`: identical file-name set, `names`/`mappings`/`sourcesContent` identical to the
  base build; `sources` resolve to real nested source paths (no staging paths leak) — the one
  documented deviation from the flat baseline maps, whose `sources` name the old flat paths.
- The Vite browser bundle (`dist/browser/ocelle-elements.js` + map) is **excluded from
  byte-identity** and asserted against its observable contract per `test/build/build.test.ts`
  (self-contained, banner, Lit production build) — a bundler-emitted artifact whose exact
  bytes are not part of the shipped-file contract (PLAN-FRESH-1-008).
- `pnpm pack --dry-run` listing unchanged (names under `dist/`).
- `.staging/` never committed; gitignored.

## Failure behaviour

- Transform error (collision, unmapped specifier shape, missing file) → non-zero exit, no
  `dist/` write (build fails loudly; no silent fallback).
- P-2a red ⇒ W2 is not merged; P-2b red ⇒ waves W4+ are blocked (stop conditions;
  PLAN-FRESH-2-004); fallback option C (nested dist contract change) requires an operator
  decision gate — it is **not** auto-selected.
- The staging transform's rules — including the exact-reconstruction styles-inlining rule —
  were re-verified end-to-end by probe P-1's round-2 re-run on the real import shapes
  (combined lit imports, composed styles arrays, the module-level interactive-sheet side
  effect, the standalone `css` import; receipt `probe-evidence/p1-staging-flatten.md`): the
  exact-reconstruction staging tree reproduces the flat baseline build byte-for-byte.