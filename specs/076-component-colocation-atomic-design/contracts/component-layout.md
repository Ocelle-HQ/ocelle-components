# Contract: component layout, naming, and barrels

## Directory layout

```text
packages/elements/src/
├── index.ts                  # root barrel — unchanged public surface (53 classes + 17 types)
├── browser.ts                # vite entry — unchanged
├── shared/<name>.ts          # multi-importer implementation modules (R-07)
└── components/<layer>/<short>/ # layer ∈ atoms|molecules|organisms|templates; short = tag minus the ocelle- prefix (PLAN-FRESH-3-002)
    ├── index.ts              # declared boundary
    ├── ocelle-<short>.ts     # implementation + guarded define() (unchanged content)
    ├── ocelle-<short>.styles.ts # extracted component styles (FR-004); staged-flatten reconstructs the element module exactly from the @ocelle-styles-record (R-13; PLAN-ARCHITECTURE-2-001)
    ├── <helper>.ts           # private modules (single-importer, R-07)
    ├── <short>.test.ts       # co-located tests (suffix = environment, test-classification.md)
    ├── ocelle-<short>.entry.test.ts # entry tests (full-tag prefix; variant suffixes kept — card owns three, PLAN-FRESH-3-001)
    ├── <body>.scenarios.ts   # scenario bodies (test-only; single-owner bodies co-locate, body-qualified names — PLAN-FRESH-3-004, PLAN-ARCHITECTURE-7-001)
    └── fixtures/             # element-owned fixture pages/entries
```

## Naming

- Element file basename == tag (`ocelle-<short>.ts`); directory name == `<short>`; one
  component per directory.
- Directory-name interpretation (PLAN-ARCHITECTURE-1-005, recorded for design-gate
  ratification): FR-002's "named after its existing custom-element tag" is satisfied by the
  bijective prefix-stripped derivation `<short>` = tag minus `ocelle-`; the `ocelle-` prefix
  is redundant inside the package, and the tag stays authoritative (element basename, root
  barrel exports, registry keys). The gate enforces this directory form from its registration
  wave (W8).
- Basenames are unique across the **staged/shipped module set** (element files, private
  helpers, shared modules, root `index.ts`, `browser.ts`) — shipped-name uniqueness for the
  flat dist contract; gate rule `duplicate-basename` covers the same set. Component barrels,
  tests, scenarios, fixtures and stories are excluded: they are never staged (PLAN-
  ARCHITECTURE-1-004).
- Test suffixes are explicit per environment: `.test.ts` (default browser), `.entry.test.ts`,
  `.touch.test.ts`, `.csp.test.ts`, `.node.test.ts`, `.build.test.ts`, `.file.test.ts`;
  scenario bodies use `.scenarios.ts`. No test-like file may sit outside these suffixes in
  `src/components/`. Co-located tests keep their base basenames (`<short>.test.ts`, …); the
  entry tests are the exception — `ocelle-<short>.entry.test.ts` with the full-tag prefix
  (`ocelle-button.entry.test.ts`), per the issue's example tree (PLAN-TESTABILITY-1-002),
  **variant suffixes kept**: the card tag owns three distinct definition-order suites →
  `ocelle-card.entry.test.ts`, `ocelle-card-order.entry.test.ts`,
  `ocelle-card-order-reverse.entry.test.ts` (never collapsed — FR-006/FR-021;
  PLAN-FRESH-3-001). Single-owner `test/scenarios/` bodies co-locate as body-qualified
  `<body>.scenarios.ts` (30 at the pin — corrected census 2026-12-29, round 7: +tooltip,
  PLAN-FRESH-7-001; full enumeration at research R-05/R-08; card→card.scenarios.ts and
  busy→busy.scenarios.ts in button's directory are two of them; dual-owner bodies keep
  distinct qualified targets — workflow-node-inspection/-navigation, row-states,
  pill-tag-interactive/-truncation, PLAN-ARCHITECTURE-7-001); the other 33 bodies stay —
  19 cross-component/multi-consumer element bodies (button, link, board, section-header,
  status-indicator, pill-tag, data-table, drawer, dialog, form-input, form-select,
  form-twins, icon, lane, notice, notice-matrix, overflow-block, scroller, workflow-node) +
  14 non-element scenario infrastructure files (driver, driver-additions, driver-commands,
  driver-recorders, harness, harness-scenarios, harness-status, layout, probe, frames,
  consumers, slot, selection-icon-names, overlay-entry-toggle-witness) (PLAN-FRESH-3-004).
- Styles files: every styled element (52 of 53 — `ocelle-form-input.ts` carries no `css`
  literal and gets no styles file) has `ocelle-<short>.styles.ts` beside it (FR-004),
  exporting exactly the declarations that move (pill-tag: additionally `interactiveStyles` +
  the constructed-sheet side effect) and carrying the byte-exact `@ocelle-styles-record`
  header; the staging transform reconstructs the baseline module exactly (combined lit imports
  restored at their original binding position — never a separate import line; anchored
  fragments re-inserted), so no styles file is ever staged and the dist file set is unchanged
  (build-mechanism.md §Pipeline; R-13; PLAN-ARCHITECTURE-2-001).

## Barrel contract (`index.ts` per component)

- Re-exports exactly the placement's `publicExports` — committed in
  `architecture.json` `placements[<tag>]` (the single source for this rule and for the
  gate's `barrel-missing` rule; PLAN-TESTABILITY-1-006); `publicExports` = the root barrel's
  names for the tag ∪ the names other components import through the barrel (`setContextSidebarCompact`,
  `setNavItemPresentation`, `Row` at base — `@internal` in the element modules, absent from
  the root barrel; PLAN-ARCHITECTURE-2-002); no implementation, no side effects beyond the
  element module graph.
- The element module keeps its guarded `define("<tag>", Class)` call; importing the barrel
  registers exactly that element (same semantics as importing the element file today).
- Cross-component imports go through the sibling's barrel only; direct imports of another
  component's files are gate findings (`private-import`).
- Shared-module imports from a component directory are `../../../shared/<n>.ts` (three levels
  up from `src/components/<layer>/<short>/`).

## Root barrel (`src/index.ts`)

- Re-export lines change from `./ocelle-<short>.ts` to `./components/<layer>/<short>/index.ts`;
  the exported name set is set-equal to today's (53 classes + 17 type names) — verified by
  `test/build/build.test.ts` root-index assertions and the packed-surface checks, unchanged.

## Private vs shared (R-07)

- `shared/` hosts modules with >1 importer across components or cross-component channels
  (card-context, tooltip-button, bubble) and internal bases (overlay, form-control). The
  modules physically relocate from `src/` to `src/shared/` in wave W7S (R-08); before that
  wave, moved components import them as `../../../<n>.ts` and afterwards as
  `../../../shared/<n>.ts` — both staging forms resolve (build-mechanism.md §Pipeline).
- Single-importer element-specific helpers move into the component directory.
- `shared/` must not import component files except documented `sharedBoundaries`
  (overlay→ocelle-icon — an **element-module** side-effect edge, not a barrel edge; no barrel
  exists at base; the gate's `private-import` rule exempts it; PLAN-FRESH-2-003).

## Storybook stories

Element-owned stories co-locate as `<name>.stories.ts` inside the component directory;
titles/names/exports verbatim (storybook-identity.md). Non-element compositions remain in
`storybook/stories/`.