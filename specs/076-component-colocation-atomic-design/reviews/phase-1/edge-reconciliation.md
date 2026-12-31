# Phase 1 — observed-edge reconciliation (T004; research R-02)

The module graph of the pinned tree (base `243a0ed9ef1339e591d16276d0d19d3fcf87f3cb`) is reconciled
against the W1 registry (`packages/elements/architecture.json`, T001). Method: every one of the 91
`packages/elements/src/*.ts` modules is parsed for its outgoing relative specifiers — static imports
(including type-only imports and `export … from` re-exports), side-effect imports, and type-level
`import(…)` references — giving 235 edges; each edge is classified by the kinds of its endpoints
(element module / shared module / component-private helper / root barrel / browser entry) and, for
placed↔placed edges, by `layerDelta` over the R-01 placements (positive = downward). The result is
compared edge-for-edge with the registry's `sameLayer`, `skipLayer` and `sharedBoundaries` lists.

## Result: the tree and the registry agree; no discrepancy required resolution

- **Component→component edges: 18.** Ten are downward-adjacent (layerDelta = 1) and need no registry
  entry: app-shell→drawer (named), copy-field→icon, disclosure→icon, event-timeline→timeline-event,
  evidence-chain→evidence-step, facts→fact (side-effect), listbox→option, segmented-choice→segment,
  tabs→tab, tabs→tab-panel (named). Four are same-layer and match `sameLayer` exactly:
  app-shell→context-sidebar, app-shell→top-bar, nav-item→tooltip, pill-tag→tooltip. Four are
  skip-layer and match `skipLayer` exactly: app-shell→nav-item, workflow-canvas→workflow-node (type
  import), top-bar→brand-mark, top-bar→icon (side-effect). **Zero upward edges** (FR-008 absolute).
- **Side-effect imports: 12 element-module registrations**, matching R-01's enumeration exactly:
  app-shell→top-bar, copy-field→icon, disclosure→icon, event-timeline→timeline-event,
  evidence-chain→evidence-step, facts→fact, nav-item→tooltip, overlay→icon, pill-tag→tooltip,
  top-bar→brand-mark, top-bar→icon, workflow-canvas→workflow-node. (A thirteenth side-effect edge,
  browser.ts→index.ts, is the browser-entry kind and carries no rule.) DOM slot composition is never
  an edge (the contract's documented proof limit).
- **Shared→component: exactly one**, overlay→ocelle-icon — the registry's `sharedBoundaries` seed
  (PLAN-FRESH-2-003), kept as-is.
- **Shared→shared: six** — form-control→define, form-control→live, icon-svg→icons, overlay→bubble,
  overlay→focusable, overlay→naming. These are classified by kind only (no layer rule, no registry
  requirement; PLAN-ARCHITECTURE-2-003); form-control→live is the placed edge the task text names.
- **Component-private helpers: 14**, each imported only by its owning component (13 component→helper
  edges) plus sibling helpers where the component composes them (workflow-canvas-edit/-graph/-viewport
  → workflow-canvas-types, 3 edges) and one helper→shared edge (lane-count→overflow-region,
  classified by kind). No helper has importers across two components, so none needs promotion to
  `src/shared/` beyond the W7S wave already scheduled for the 22 shared modules.
- **Root barrel and browser entry**: 53 root-barrel edges (index.ts → each element module) and 1
  browser-entry edge (browser.ts → index.ts); both kinds carry no layer rule.
- **Cycles: none** — the static-import graph over all 235 edges has singleton SCCs only.

## Reclassifications and documented exceptions

- nav-item→tooltip and pill-tag→tooltip pointed **upward** under the draft classification (atom→
  molecule); R-01 reclassified both elements into molecules, which makes the two edges same-layer and
  registry-documented. No code changed and no observable behavior changed (FR-011): the side-effect
  registrations run exactly as before.
- The overlay→icon shared→component side-effect is the single documented exception, carried in the
  registry's `sharedBoundaries` (PLAN-FRESH-2-003).
- Everything else observed is downward-adjacent, root-barrel, browser-entry, or shared-kind. The
  reconciliation found **no undocumented edge, no upward edge and no cycle**; nothing needed to be
  resolved beyond the registry data committed in T001.

## Appendix A — src importers outside the classified rows (the 179 owner split)

The 179 files under `packages/elements/test/` whose text references `../src/` or `../../src/` split
into the 168 classified inventory rows (whose `srcImports` fields record the resolved targets and
whose `owner` fields record the element/shared/package-artifact split) and these 11 staying
test-local files, none of them a test or scenario row, all owned by shared-infra test infrastructure
and all staying (no rewrite obligation; their imports keep resolving):

- packages/elements/test/announcer-rules.ts
- packages/elements/test/app-shell-drawer-fixture.ts
- packages/elements/test/browser/plants-entry.ts
- packages/elements/test/fixtures/form-input-plants.ts
- packages/elements/test/fixtures/form-select-plants.ts
- packages/elements/test/fixtures/notice-plants.ts
- packages/elements/test/fixtures/overflow-host-block.ts
- packages/elements/test/fixtures/overflow-host.ts
- packages/elements/test/fixtures/test-host.ts
- packages/elements/test/in-process.ts
- packages/elements/test/live-timing-check.ts

(The five `test/node/*-pairs.test.ts` gate checks and the `import.meta.glob` users among the 168 rows
reference src paths as read/glob dependencies, not import statements; their resolved targets are
recorded in the rows' `srcImports` and their rewrite obligations follow the move set in later waves.)

## Appendix B — derivation

Enumerated from the pinned tree with `git ls-tree`/`git grep` plus a throwaway parser over
`packages/elements/src/*.ts` (static/side-effect/type-level specifiers, resolved and classified as
above); counts: 235 edges = 139 component→shared + 53 root-barrel + 18 component→component + 13
component→private-helper + 6 shared→shared + 3 private-helper→helper + 1 shared→component + 1
private-helper→shared + 1 browser-entry. The four unresolved specifiers are synthetic string literals
in `test/node/manifest.test.ts` fixture data, not imports.