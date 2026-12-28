# Phase 1 Data Model: Component Co-location and Atomic Design Boundaries

Design entities and the first-pass classification inventory. The tasks phase finalizes the inventory as the
migration record (SC-001); the squad reviews this first pass.

## Entities

### Layer

An Atomic Design layer with a total order used by the architecture gate:

`templates > organisms > molecules > atoms > foundations`

(foundations = `src/shared/` implementation modules; they sit below every layer and may be imported by any
component, but they never import component internals.)

| Layer | Definition (issue #174) | Members (count) |
|-------|------------------------|-----------------|
| atoms | smallest independently reusable UI primitives | 24 |
| molecules | focused functional combinations of primitives | 16 |
| organisms | coherent regions that interact with multiple systems | 11 |
| templates | application-agnostic layout and structural compositions | 2 |

### ElementRecord

One custom element: `tag`, `class` (PascalCase), `srcPath` (nested component directory), `stylesPath`
(`<tag>.styles.ts` where the element owns styling), `testFiles` (co-located `*.test.ts` / `*.touch.test.ts`),
`scenarioFiles` (owned co-located scenario bodies `<tag>.scenarios.ts`; restructured per R-14 and operator
decision FRESH-1-005(a)), `storyFiles` (owned stories), `layer`, `classificationRationale`,
`exportsEntry` (`./ocelle-<tag>.js`, unchanged), `manifestPath` (`dist/<tag>.js`, unchanged),
`ownedHelpers` (shared modules with a single owner, R-9).

### DependencyEdge

A directed static edge `importer → imported` with `kind ∈ {import, re-export, side-effect-import, registration}`
and `moduleKind ∈ {component, shared, lit, story, test, entry}`. Only edges between `component` modules
(element implementation modules and their barrels) carry layer semantics (contracts/architecture.md §
Participation); `story` and `test` modules are placed by A1 but excluded from layer edges; `entry` marks the
root/package-entry modules (`src/index.ts`, `src/browser.ts`), whose re-export/entry edges are exempt from
layer rules and documented; component→shared and component→lit edges are boundary edges (allowed downward
only); the one shared→component edge in the baseline (`overlay.ts` → `ocelle-icon.ts`, a registration
side-effect import) is handled by rule A6's documented-exception clause (contracts/architecture.md). Slots filled by consumer
light DOM are NOT edges (they are composition points, not dependencies) — the gate documents this limit.

### LayerRule

`importerLayer ≥ importedLayer` in the total order; same-layer edges require a documented justification entry
(the `sameLayerJustifications` file the gate reads — committed under `gates/lib/architecture/inputs/`,
entries `{importer, imported, family, justification}`; compound families only; contracts/architecture.md §
Rule inputs); cycles rejected; `src/shared/` → component-internal imports rejected; component → another
component's non-barrel module rejected.

### BarrelContract

`src/components/<layer>/<tag>/index.ts` exports exactly the component's public interface: the element class,
its public types, and the owned public helpers — nothing internal. "Public" is the element module's own export
surface (R-1(b)'s barrel equality), which includes single-owner cross-component helpers that A2 forces the
barrel to re-export (e.g. the `setContextSidebarCompact`/`setNavItemPresentation` pattern): they are
barrel-public, neither manifest-public nor root-barrel-public (contracts/architecture.md A7; squad round-1
CORRECTNESS-1-004). The root `src/index.ts` re-exports from the
barrels; its export surface is contract (FR-017/FR-018: unchanged names, order preserved where observable).

### ClassificationInventory

The migration record: one row per element and per moved file (component files, owned helpers, owned tests,
owned scenario bodies, owned stories, shared files) with old path, new path, rule applied, and rationale.
Produced by the tasks phase from this first pass; reviewed against the dependency graph. The gate's
machine-readable inputs (the A1 owned-set mapping, the A4 justifications file, the A7 barrel-public surface)
are committed under `gates/lib/architecture/inputs/` and derived per contracts/architecture.md § Rule inputs
and decision procedures (squad round-1 TESTABILITY-1-001).

### IdentityContract

The surfaces that must not change (verified by probes and gates): tag names; exports map keys and values;
manifest module paths (`dist/<name>.js`) and module/export content; browser bundle path
(`dist/browser/ocelle-elements.js`); story ids and baseline keys; `(project, file)` test inventory with each
test keeping its execution environment; dependency pins.

## Classification inventory (first pass, R-6)

Rule application: responsibility first (what the element does), composition second (standalone vs compound
child), dependencies as constraints (an importer never sits below its imported). Ambiguous rows are flagged
⚠ for squad scrutiny; genuine conflicts escalate (FR-012).

### atoms (24)

| tag | rationale |
|-----|-----------|
| ocelle-anchored-popover | positioning overlay primitive; leaf (overlay.ts), composes nothing |
| ocelle-brand-mark | brand mark primitive; leaf (rosette.ts) |
| ocelle-button | action primitive; leaf |
| ocelle-code-block | monospace content display primitive; leaf |
| ocelle-fact | label/value data primitive |
| ocelle-form-input | text input primitive (form-control.ts) |
| ocelle-form-select | select primitive (form-control.ts) |
| ocelle-form-textarea | textarea primitive (form-control.ts) |
| ocelle-icon | icon primitive (icons.ts/icon-svg.ts); leaf |
| ocelle-link | link primitive; leaf |
| ocelle-metric | single-metric display primitive |
| ocelle-nav-pill | standalone pill nav toggle; leaf |
| ocelle-notice | status message primitive (status.ts) |
| ocelle-option | listbox child option (listbox-ownership.ts) |
| ocelle-progress | progress primitive |
| ocelle-scroller | scroll container primitive |
| ocelle-segment | segmented-choice child |
| ocelle-skip-link | skip-link primitive |
| ocelle-status-indicator | status primitive (status.ts) |
| ocelle-tab | tabs child tab |
| ocelle-tab-panel | tabs child panel |
| ocelle-timeline-event | event-timeline child event |
| ocelle-tooltip | hover/focus label primitive; leaf |
| ocelle-workflow-node | workflow-canvas child node |

### molecules (16)

| tag | rationale |
|-----|-----------|
| ocelle-action-row | arranges action primitives into one toolbar row |
| ocelle-breadcrumbs | composes link entries with separators into one trail |
| ocelle-card | combines header/body/actions slots into one content container |
| ocelle-copy-field | input + copy-button + icon combination |
| ocelle-disclosure | toggle + content combination (icon) |
| ocelle-empty-state | icon/title/description/action combination for empty regions ⚠ (small display block; atom reading possible) |
| ocelle-evidence-step | evidence-chain child step ⚠ (child primitive; atom reading possible — chain is a region) |
| ocelle-facts | facts list combining fact children |
| ocelle-listbox | compound listbox control combining option children |
| ocelle-nav-item | link + icon + tooltip entry combination |
| ocelle-page-header | title/actions header combination |
| ocelle-pill-tag | tag + tooltip combination |
| ocelle-section-header | heading + actions combination ⚠ (atom reading possible) |
| ocelle-segmented-choice | segmented control combining segment children |
| ocelle-step-indicator | numbered step display ⚠ (atom reading possible; renders steps internally without importing them) |
| ocelle-tabs | compound tabs control combining tab/tab-panel children |

(16 rows — evidence-step, step-indicator and the ⚠ rows are exactly the ambiguous ones the squad must resolve;
the count is the inventory, not a target.)

### organisms (11)

| tag | rationale |
|-----|-----------|
| ocelle-context-sidebar | sidebar region of the app shell |
| ocelle-data-table | data table region (header/body/paging behavior) |
| ocelle-dialog | modal dialog region (overlay, focus, escape) |
| ocelle-drawer | slide-in panel region (overlay, focus) |
| ocelle-event-timeline | ordered event region combining timeline-event children |
| ocelle-evidence-chain | evidence chain region combining evidence-step children |
| ocelle-list-detail | master/detail two-pane region |
| ocelle-personal-rail | rail region of the app shell |
| ocelle-top-bar | app bar region combining brand-mark/icon; composed by app-shell |
| ocelle-workflow-canvas | interactive editing region (edit/graph/navigation/viewport) ⚠ the most system-interactive element; the squad should pressure-test this classification hardest (a template reading would need the interaction argument answered) |
| ocelle-workflow-lane | lane region composed by workflow-board |

### templates (2)

| tag | rationale |
|-----|-----------|
| ocelle-app-shell | application-agnostic frame: top-bar + navigation + sidebar + rail + content regions |
| ocelle-workflow-board | board layout composing workflow-lane regions ⚠ (organism reading possible: lanes interact with canvas state) |

## Dependency constraints satisfied by this pass

- app-shell (template) → context-sidebar/drawer (organisms), nav-item (molecule), top-bar (organism): downward ✓
- top-bar (organism) → brand-mark, icon (atoms) ✓
- tabs/listbox/segmented-choice/facts (molecules) → children (atoms) ✓
- event-timeline (organism) → timeline-event (atom); evidence-chain (organism) → evidence-step (⚠ molecule
  row above — if the squad moves evidence-step to atom, the edge stays downward; if it stays molecule, the
  chain must be organism importing molecule ✓ either way)
- workflow-canvas (organism) → workflow-node (atom) ✓
- copy-field/disclosure (molecules) → icon (atom) ✓; nav-item/pill-tag (molecules) → tooltip (atom) ✓

No upward edge exists in this pass; no cycle exists (the graph is a forest of families plus app-shell);
no same-layer edge exists (compound parents are one layer above their children). The gate's same-layer
justification list is therefore empty at the first pass — a plant still proves the rule fires.