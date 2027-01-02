# Phase 1 — gate-plant and fixture ownership (T005; research R-05)

Every plant tree under `gates/plants/**` (335 plant directories) was enumerated and scanned for
references to element source paths (`packages/elements/src/**`, `packages/elements/test/**`, and
`ocelle-<short>.ts` mentions). 47 trees carry such a reference; each is classified below. This is a
per-tree analysis, not a blanket exemption (FR-022).

## Result: no plant tree holds a live dependency on a real element source file

Plant execution overlays `tree/` on a configuration set in a temporary root and runs the gate binary
with `--root` at that overlay (the repo's gate convention), so a plant's findings depend only on the
overlay's own files — never on where the real tree keeps its element sources. The 47 references fall
into four classes, none of them a live dependency:

- **Synthetic fixture paths (36 trees)** — `packages/elements/src/x.ts`, `src/y.ts`,
  `src/ocelle-plant.ts`, `src/x.css`, `src/x.test.ts`, `packages/elements/test/x.test.ts`: plant-local
  fixture files inside the overlay; no real-tree file is named.
- **Descriptive scope text (8 trees**, `gates/plants/plants/*`**)** — the gates.json `scope` strings
  mention the `packages/elements/src/ocelle-*.ts` pattern; that shipped-path shape is frozen for the
  whole mission (the manifest gate keeps emitting flat `dist/ocelle-*.js` over flat `src/ocelle-*.ts`
  sources via staging-flatten; FR-023), so the text stays true and names no file.
- **Fixture-manifest data (2 trees**, `style-lint/fail-element-property-misspelt`,
  `style-lint/pass-element-property`**)** — their embedded `custom-elements.json` fixtures list
  `src/ocelle-dialog.ts` and `src/ocelle-facts.ts` as module paths. The manifest format is frozen the
  same way (W3 regenerates it byte-identically), the fixtures are self-contained overlay data, and
  rewriting those strings to nested paths would make the fixtures diverge from the frozen format they
  mirror — so no update is correct, and none is scheduled.
- **Comment-only (1 tree**, `mutation/error-checker-failure`**)** — a comment in the synthetic
  `packages/tokens/src/x.ts` fixture recalls the 019 T025 gate-gap incident on `ocelle-data-table.ts`;
  a historical statement that stays true, not a path dependency.

**Same-wave update owners: none** — with zero live references, no plant tree needs a W4..W8 update
owner. The enumeration above is the record; the classification evidence is the plant run model
(overlay in a temporary root) plus the frozen manifest/bundle contracts.

## The 47 referencing trees

| plant tree (`gates/plants/` prefix omitted) | element-source-path references |
|---|---|
| manifest/fail-undescribed-attribute | `packages/elements/src/ocelle-plant.ts` |
| manifest/fail-undescribed-css-part | `packages/elements/src/ocelle-plant.ts` |
| manifest/fail-undescribed-css-property | `packages/elements/src/ocelle-plant.ts` |
| manifest/fail-undescribed-event | `packages/elements/src/ocelle-plant.ts` |
| manifest/fail-undescribed-property | `packages/elements/src/ocelle-plant.ts` |
| manifest/fail-undescribed-slot | `packages/elements/src/ocelle-plant.ts` |
| mutation/error-checker-failure | `ocelle-data-table.ts` |
| mutation/fail-element-source-no-coverage | `packages/elements/src/y.ts` |
| mutation/fail-element-source-survivor | `packages/elements/src/x.ts` |
| mutation/fail-mixed-survivors | `packages/elements/src/x.ts` |
| plants/fail-affected-in-plant-check | `packages/elements/src/ocelle-*.ts` |
| plants/fail-gate-without-entry | `packages/elements/src/ocelle-*.ts` |
| plants/fail-gate-without-job | `packages/elements/src/ocelle-*.ts` |
| plants/fail-shard-in-plant-check | `packages/elements/src/ocelle-*.ts` |
| plants/fail-skip-container-in-ci | `packages/elements/src/ocelle-*.ts` |
| plants/fail-skip-container-in-shard | `packages/elements/src/ocelle-*.ts` |
| plants/pass-matching | `packages/elements/src/ocelle-*.ts` |
| plants/pass-split-plant-jobs | `packages/elements/src/ocelle-*.ts` |
| prefix/error-invalid-utf8 | `packages/elements/src/x.ts` |
| prefix/fail-element-name | `packages/elements/src/x.ts` |
| prefix/fail-element-name-upper-case | `packages/elements/src/x.ts` |
| style-lint/fail-aspect-calc | `packages/elements/src/x.ts` |
| style-lint/fail-aspect-ratio-other | `packages/elements/src/x.ts` |
| style-lint/fail-element-property-misspelt | `ocelle-dialog.ts`, `ocelle-facts.ts`, `packages/elements/src/x.css` |
| style-lint/fail-element-stylesheet | `packages/elements/src/x.css` |
| style-lint/fail-element-template | `packages/elements/src/x.ts` |
| style-lint/fail-fit-content-length | `packages/elements/src/x.ts` |
| style-lint/fail-gradient-angle | `packages/elements/src/x.ts` |
| style-lint/fail-gradient-hex | `packages/elements/src/x.ts` |
| style-lint/fail-gradient-length | `packages/elements/src/x.ts` |
| style-lint/fail-iteration-count-fraction | `packages/elements/src/x.ts` |
| style-lint/fail-lh-calc-factor | `packages/elements/src/x.ts` |
| style-lint/fail-lh-calc-twice | `packages/elements/src/x.ts` |
| style-lint/fail-lh-multiple | `packages/elements/src/x.ts` |
| style-lint/fail-lh-multiple-calc | `packages/elements/src/x.ts` |
| style-lint/fail-lh-paren-factor | `packages/elements/src/x.ts` |
| style-lint/fail-minmax-auto | `packages/elements/src/x.ts` |
| style-lint/fail-radial-gradient | `packages/elements/src/x.ts` |
| style-lint/fail-scale-calc | `packages/elements/src/x.ts` |
| style-lint/fail-scale-factor | `packages/elements/src/x.ts` |
| style-lint/fail-scale-length | `packages/elements/src/x.ts` |
| style-lint/fail-translate-length | `packages/elements/src/x.ts` |
| style-lint/fail-unknown-token | `packages/elements/src/x.ts` |
| style-lint/pass-element-property | `ocelle-dialog.ts`, `ocelle-facts.ts` |
| test-lint/fail-colocated-element-test | `packages/elements/src/x.test.ts` |
| typecheck/fail-test-code | `packages/elements/test/x.test.ts` |
| unit-tests/fail-elements-chromium | `packages/elements/test/x.test.ts` |

## The R-05 `*-plants` fixture family (test/fixtures)

The element-owned test fixtures R-05 enumerates stay in place under the approved move set (the
contract's `moves` are authoritative; these fixtures appear in the W5/W6 task `writes` for in-place
updates, not as moves). Every consumer is itself a staying file, so no consumer specifier changes:

| fixture | consumers (all staying) |
|---|---|
| test/fixtures/form-input-plants.ts | test/plants.test.ts |
| test/fixtures/form-select-plants.ts | test/plants.test.ts |
| test/fixtures/notice-plants.ts | test/plants.test.ts, test/browser/plants-entry.ts |
| test/fixtures/reading-plants.ts | test/plants.test.ts, test/live-rules.ts |
| test/fixtures/overflow-host.ts | test/overflow-host.test.ts, test/overflow-region-block.test.ts, test/browser/overflow-region-block.test.ts, test/scenarios/overflow-block.ts, test/browser/global-setup.ts |
| test/fixtures/overflow-host-block.ts | test/overflow-region-block.test.ts, test/browser/overflow-region-block.test.ts, test/scenarios/overflow-block.ts, test/browser/global-setup.ts |
| test/fixtures/test-host.ts | test/slot.test.ts, test/browser/slot.test.ts, test/harness/{ax,axe,events,interaction}.test.ts, test/scenarios/{slot,harness-scenarios}.ts, test/browser/global-setup.ts |
| test/fixtures/live-loop.ts | test/live-capture.test.ts, test/plants.test.ts, test/browser/fixtures/capture-loop.js |
| test/fixtures/live-regions.ts | test/driver.test.ts, test/live-capture.test.ts, test/plants.test.ts |
| test/fixtures/shadow-controls.ts | test/button.test.ts, test/overflow-host.test.ts, test/scroller.test.ts, test/browser/scroller.test.ts, test/scenarios/button.ts, test/browser/global-setup.ts |

One related fixture does move: `test/browser/fixtures/live-regions.js` moves to the workflow-lane
component directory in W6 (T027). It is referenced **by file name** in the browser tests' served-script
lists (test/browser/{driver,form-input,form-select,form-select-initial-submission,live-capture}.test.ts
— all staying files); the W6 task's same-wave writes carry those references, and no W1 inventory row
records them (they are string literals in served-page scripts, not import specifiers).

The 11 staying test-local src importers that are not rows are listed in
`reviews/phase-1/edge-reconciliation.md` Appendix A (the 179-file owner split).