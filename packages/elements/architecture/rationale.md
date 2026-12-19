# Architecture rationale

Authored beside the generated `inventory.json` (contracts/component-inventory.md): one short entry per judgement
call — the component(s), the decision and the reason. The gate does not parse this file; the review does.
Historical mission evidence is never rewritten to match (issue #151).

## Known rule conflicts and their governance escalations

Four architectural dependency conflicts were known at the mission base (research.md R-03; tasks T008). Each was
escalated to the operator on issue #151 before the architecture gate lands; the operator decided on 2026-12-14
(`specs/076-ands-m01-component-architecture/reviews/conflict-decisions.md`), and the resolutions land with the
shared-infrastructure move (T011). `pass-repository` stays zero-exemption: no R2/R6 exception list exists.

### overlay → ocelle-icon (shared → component, R6)

- Components: `overlay.ts` (the overlays' shared internal base), `ocelle-icon`.
- Conflict: `src/overlay.ts:14` — `import "./ocelle-icon.ts";`, a side-effect import registering `ocelle-icon` for
  the `<ocelle-icon name="close">` close button in overlay's template; a shared module importing a component.
- Decision: **remove the side-effect import**.
- Reason/consequence: direct consumers of `dist/overlay.js` no longer transitively register `ocelle-icon`;
  root-barrel consumers are unaffected. The operator accepted the behaviour risk over an R6 exception list
  (exception lists weaken the zero-exemption gate design; barrel promotion grows the public API inside the frozen
  window — both rejected, conflict-decisions.md).

### app-shell → `setContextSidebarCompact` (component → component, `@internal`, R2)

- Components: `ocelle-app-shell`, `ocelle-context-sidebar`.
- Conflict: `src/ocelle-context-sidebar.ts:36` — `setContextSidebarCompact(sidebar, compact)`:
  `WeakSet<OcelleContextSidebar>` membership plus `sidebar.requestUpdate()`; exported `@internal`, imported by
  app-shell — a private cross-component import the target barrel cannot host.
- Decision: **move the helper to `src/shared/`** with a structural parameter type (`{ requestUpdate(): void }`).
- Reason/consequence: the `@internal` export leaves the component module; the public surface and behaviour are
  unchanged; instance-keyed state plus `requestUpdate()` reproduces identically against a structural parameter.

### app-shell → `setNavItemPresentation` / `setNavItemCompact` (component → component, `@internal`, R2)

- Components: `ocelle-app-shell`, `ocelle-nav-item`.
- Conflict: `src/ocelle-nav-item.ts:15,20` — `setNavItemPresentation` / `setNavItemCompact`:
  `WeakMap<OcelleNavItem, NavItemPresentation>` plus `item.requestUpdate()`; both `@internal`, imported by
  app-shell.
- Decision: **move both helpers to `src/shared/`** with structural parameter types.
- Reason/consequence: as above — surface-neutral, behaviour unchanged, no R2 exception.

### segmented-choice → type `Row` (component → component, `@internal`, R2)

- Components: `ocelle-segmented-choice`, `ocelle-segment`.
- Conflict: `src/ocelle-segment.ts:42` — `export interface Row`, `@internal` (lines 39–41), imported as a type by
  `src/ocelle-segmented-choice.ts:33`.
- Decision: **move the interface to `src/shared/`**; segment and segmented-choice import it from there.
- Reason/consequence: surface-neutral; structural duplication of `Row` was rejected (drift risk). The same
  module's `OcelleSegment` class import (`ocelle-segmented-choice.ts:30`) is a public cross-component edge
  declared under R3/R5 — not escalated, and declared through the inventory's `declaredEdges` authoring mode.

Rejected alternatives for all four (conflict-decisions.md): R2/R6 exception lists (weaken the zero-exemption gate
design); barrel promotion (grows the public API inside the frozen window); structural duplication of `Row`
(drift risk).

## Classification calls

R-06: every element is assigned the lowest layer whose responsibilities it fully satisfies, by its actual
dependencies and composition semantics; the draft families are guidance and the final calls live in the inventory
generator's classification (`packages/elements/scripts/inventory.ts`), recorded here. The generator rejects an
element it cannot classify and a component whose directory's layer segment disagrees with its classification.

- **Atoms (27)**: button, icon, link, skip-link, status-indicator, progress, pill-tag, fact, metric, breadcrumbs,
  copy-field, form-input, form-select, form-textarea, disclosure, notice, empty-state, code-block, nav-item,
  nav-pill, segment, segmented-choice, step-indicator, timeline-event, evidence-step, option, tab — the leaf
  elements of R-06's atom list.
- **Molecules (10)**: card, action-row, facts, listbox, tabs, tab-panel, data-table, event-timeline,
  evidence-chain, list-detail — focused combinations (R-06's molecule list). The tabs family spans two layers by
  design: `tab` is an atom, `tabs`/`tab-panel` the molecule that composes it.
- **Organisms (15)**: top-bar, dialog, drawer, tooltip, anchored-popover, context-sidebar, personal-rail,
  page-header, section-header, workflow-board, workflow-lane, workflow-canvas, workflow-node, scroller,
  brand-mark — app regions and overlays (R-06's third family).
- **Templates (1)**: app-shell — the app-level composition root: the only element importing app regions
  (context-sidebar, drawer, nav-item, top-bar) and composing them into the application shell.

Ambiguous calls (flagged in the inventory's `ambiguous` field, pointing here):

- **ocelle-scroller**: organisms — its only dependencies are shared modules (`define.ts`, `overflow-region.ts`),
  an atom candidate by dependency (R-06 step 2), but its responsibility is a scrollable region used inside app
  regions, which the draft families read as an organism; responsibilities decide, dependencies only bound.
- **ocelle-brand-mark**: organisms — same shape (only shared: `define.ts`, `naming.ts`, `rosette.ts`); the brand
  mark is an app-region component, not a leaf building block.
- **ocelle-app-shell**: templates over organisms — it imports molecules and organisms and composes them into the
  app shell; app-level composition is the templates' responsibility (R-06 step 2).
- **ocelle-workflow-canvas**: organisms — a compound workflow region composing `ocelle-workflow-node` (a
  side-effect registration edge plus a type import); it is a region of the workflow app, not the app-level
  composition root, so organisms rather than templates.

Same-layer edges present at the mission base, recorded as import edges in the inventory and to be declared
through R-04's authoring mode when the gate's declaration surface lands: app-shell → top-bar (registration),
app-shell → context-sidebar, app-shell → nav-item, app-shell → drawer (all organisms), top-bar → brand-mark
(organisms), workflow-canvas → workflow-node (organisms), segmented-choice → segment (atoms; the class import and
the type `Row` above — the latter one of the conflicts).

## Storybook workspace composition

- **pane-action-footer** (076 T012): `storybook/stories/pane-action-footer.stories.ts` and its helper pair
  (`storybook/stories/pane-action-footer.ts` and `pane-action-footer.css`) stay in the Storybook workspace and
  did not move with the atoms wave. pane-action-footer is not an element — no `ocelle-pane-action-footer` tag,
  no CEM declaration — but a composition of elements authored for the story workspace, owned by its story and
  `storybook/test/unit/browser/pane-action-footer.test.ts`; there is no component directory for it to live in,
  and the inventory records no element that owns it (R8 counts element and shared files only).

## Molecules wave (076 T013)

- **tabs / tab-panel** (076 T013): `tabs.stories.ts` covers `ocelle-tabs` and `ocelle-tab-panel` (and slots the
  `ocelle-tab` atom); it moved with `ocelle-tabs`, the story's title element, and `tab-panel` has no story of its
  own. `test/tabs.test.ts` stayed under `test/`: it drives three elements (tab, tab-panel, tabs) on one page and
  is a cross-element test, not an element-owned one.
- **Upgrade tests** (076 T013): `data-table-upgrade.test.ts` and `list-detail-upgrade.test.ts` stayed under
  `test/`: they exercise the pre-migration upgrade path through the in-process driver and its own iframe, keyed on
  the tag staying undefined, not on an element source stem.
- **card-context.test.ts** (076 T013) stayed under `test/`: it tests `src/shared/card-context.ts`, the shared
  module, not the card element (which the same wave moved).

## Organisms wave (076 T014)

- **anchored-popover demo-helper + CSS pair** (076 T014): `storybook/stories/anchored-popover.ts` and its
  `anchored-popover.css` stay in the Storybook workspace; the moved `anchored-popover.stories.ts` rewrites their
  non-element sibling imports by relative path back to the workspace. The pair has two other consumers
  (`storybook/test/unit/browser/anchored-popover.test.ts`, and `test/browser/anchored-popover-stories.test.ts`,
  which reads the helper source by URL), and a plain `.ts` helper under `src/components/` matches no tsc emit
  exclusion (`**/*.stories.ts`, `**/*.test.ts`, `**/*.scenarios.ts` only), so moving it would emit a new flat
  `dist/anchored-popover.js` and break the frozen shipped surface (FR-016, R-02); the CSS emits nothing, and
  splitting the pair would leave the story importing one helper from two directions.
- **workflow-canvas-software-delivery trio** (076 T014): `storybook/stories/workflow-canvas-software-delivery.stories.ts`
  and its helper pair (`workflow-canvas-software-delivery.ts` and `.css`) stay in the Storybook workspace, as
  pane-action-footer did: a demo composition of `ocelle-workflow-canvas` owned by its story and
  `storybook/test/unit/browser/workflow-canvas-software-delivery.test.ts`, with no component directory of its own.
- **Upgrade and definition-order tests** (076 T014): `dialog-upgrade.test.ts`, `drawer-upgrade.test.ts`,
  `tooltip-upgrade.test.ts` and `tooltip-upgrade-button-first.test.ts` stayed under `test/`: like T013's
  `data-table-upgrade`/`list-detail-upgrade`, they exercise the pre-migration upgrade path (the tag staying
  undefined until the module is imported after the mount; the tooltip pair pins the button/tooltip definition
  order), keyed on upgrade semantics, not on an element source stem; their static and dynamic specifiers are
  rewritten in place.
- **workflow-canvas.test.ts** (076 T014) stayed under `test/`: it drives `ocelle-workflow-canvas` and
  `ocelle-workflow-node` together on one page — a cross-element test in the sense of T013's `tabs.test.ts` — while
  `workflow-canvas-grid.test.ts`, `workflow-canvas-fit-geometry.test.ts` and `workflow-canvas.touch.test.ts` moved
  with the canvas (single-element subjects). `workflow-canvas-graph.test.ts`, `workflow-canvas-navigation.test.ts`
  and `workflow-canvas-viewport.test.ts` stayed under `test/`: they test the `src/shared/workflow-canvas-*.ts`
  shared modules, in the sense of T013's `card-context.test.ts`.
- **workflow-board / workflow-lane tests** (076 T014) moved with their subjects: `workflow-board.test.ts` drives the
  board (its lane and scroller modules are registered as composition fixtures, in the sense of T012's
  `nav-item.test.ts`), and `workflow-lane.test.ts` drives the lane inside a mounted board.
- **dialog / tooltip / anchored-popover scenario tests** (076 T014) moved with their subjects: `dialog.test.ts`
  imports `ocelle-drawer` only because nested rows need an open outer overlay; `tooltip.test.ts`,
  `tooltip-no-popover.test.ts` and `tooltip.touch.test.ts` import `ocelle-dialog` and `ocelle-drawer` only as
  fixture context for rows inside an open overlay; `anchored-popover-placement.test.ts`'s subject is the element's
  placement behaviour on the element source, not the `src/shared/anchored-popover-placement.ts` module. Each file's
  subject is a single element.
- **app-shell tests and `app-shell-drawer-fixture.ts`** (076 T014) stayed under `test/`: `ocelle-app-shell` is a
  template (T015's wave); their organism specifiers are rewritten in this wave.

## Generated versus authored

- `inventory.json` is generated (`pnpm --filter @ocelle/elements run architecture:inventory`, i.e.
  `node packages/elements/scripts/inventory.ts`): elements, layers, dirs, owned files, public members, import
  edges and shared consumers are derived from the tree; every array and every object's keys is sorted by code
  point, so an unchanged tree regenerates byte-identically. A stale inventory is a gate finding (R8), never a
  silent pass.
- `publicMembers` are the committed `custom-elements.json`'s `js` exports of each element module merged with the
  committed declaration-surface baseline's class and public types (`architecture/public-api-baseline.json`, T005;
  the CEM alone until it is generated). The baseline is frozen mission-base evidence during the migration and is
  regenerated by `architecture:baseline` in reviewed PRs afterwards (IR-003); regenerate the inventory with the
  same command after it.
- `declaredEdges` and `composition` are authored through the inventory script's authoring mode (R-04) and are
  empty until then; `ambiguous` points at this file. Hand-editing generated facts is a review finding.
- Pre-migration layout notes: every non-element `src/` module — including the root barrel `index.ts` and the
  browser entry `browser.ts` — is recorded under `shared` with its derived consumers; `owned` is empty until the
  component directories exist; `unowned` is empty; `base` is the git sha the scan ran at.
