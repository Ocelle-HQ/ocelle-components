# Phase 0 Research: Component Co-location and Atomic Design Boundaries

Decisions recorded per unknown: **Decision / Rationale / Alternatives**. Evidence anchors are
`path:line` in the pinned tree at `1010cd62`. Probe references (P-1..P-5) are defined in
R-03/R-04/R-06 and registered in `design-assurance.json`.

## R-01 Layer classification scheme (53 elements)

**Decision**: Four layers — `atoms`, `molecules`, `organisms`, `templates` — assigned by
responsibility and composition/dependency shape, using these heuristics:

- **atom**: standalone primitive with no element→element dependency (leaf unit; may be a
  declared child part of a parent molecule, e.g. `option` of `listbox`).
- **molecule**: simple composition of atoms plus shared mechanisms (selection/roving,
  overlay-based, form-control-based).
- **organism**: complex self-contained section with internal state machinery (overlay + focus
  management, measurement, graph projection, master-detail).
- **template**: application-agnostic layout/structural composition (page scaffolding, named
  regions, scroll regions).

Draft assignment (the inventory task finalises it with per-element rationale; the gate
enforces the committed registry):

| Layer | Elements (19 atoms / 21 molecules / 7 organisms / 6 templates = 53) |
|---|---|
| atoms (19) | brand-mark, button, empty-state, fact, icon, link, metric, nav-pill, notice, option, progress, skip-link, status-indicator, segment, tab, tab-panel, timeline-event, evidence-step, workflow-node |
| molecules (21) | action-row, anchored-popover, breadcrumbs, card, code-block, copy-field, disclosure, facts, event-timeline, evidence-chain, form-input, form-select, form-textarea, listbox, nav-item, pill-tag, section-header, segmented-choice, step-indicator, tabs, tooltip |
| organisms (7) | data-table, dialog, drawer, list-detail, workflow-board, workflow-canvas, workflow-lane |
| templates (6) | app-shell, context-sidebar, personal-rail, page-header, scroller, top-bar |

**Ambiguities flagged for the inventory task** (classification is a design decision with
evidence, not a gate input): segment (atom child vs molecule), workflow-node (atom vs
molecule), code-block (molecule vs atom), scroller (template vs molecule), breadcrumbs
(molecule vs atom), disclosure (molecule vs atom), step-indicator (molecule), list-detail
(organism vs template). `nav-item` and `pill-tag` were **resolved here** rather than
escalated (round-1 finding PLAN-ARCHITECTURE-1-001): each side-effect-imports `ocelle-tooltip`,
which violates the atom heuristic "no element→element dependency", so both are molecules with
documented same-layer edges to tooltip (registration protected by
`test/entry-nav-item.test.ts:4-6` and `test/entry-pill-tag.test.ts:7-22`).

**Rationale**: Heuristics derive from the fully re-derived observed import graph (round-1
finding PLAN-ARCHITECTURE-1-001: the earlier derivation omitted side-effect imports) and from
the shared-module importer counts (ScoutBuild §4). The complete observed edge set is 12
side-effect imports (app-shell→top-bar; copy-field→icon; disclosure→icon;
event-timeline→timeline-event; evidence-chain→evidence-step; facts→fact; nav-item→tooltip;
pill-tag→tooltip; top-bar→brand-mark; top-bar→icon; workflow-canvas→workflow-node;
overlay→icon — `overlay.ts` sits at `src/overlay.ts`, not `src/shared/`) plus the named
imports (app-shell→{context-sidebar,drawer,nav-item}; listbox→option; segmented-choice→
segment; tabs→{tab-panel,tab}; workflow-canvas→workflow-node, type import). Child parts
(option, tab, tab-panel, segment) are atoms because they are leaves composed by their parent
molecule. With `nav-item` and `pill-tag` reclassified as molecules (above), every observed
edge is downward or documented same-layer: app-shell→{context-sidebar,top-bar} same-layer
(template→template), app-shell→nav-item template→molecule (skip), top-bar→{brand-mark,icon}
template→atom (skip), workflow-canvas→workflow-node organism→atom (skip), nav-item/pill-tag→
tooltip same-layer (molecule→molecule), and the leaf imports downward. No upward edge remains,
so FR-008's absolute no-upward rule needs no exception list.

**Alternatives**: (a) three layers (atoms/molecules/organisms) — rejected: the issue names
templates and the structural set (app-shell, top-bar, sidebars, page-header, scroller) does
not fit organisms; (b) five layers incl. pages — rejected: no page-level compositions exist in
this library; (c) classify by directory size/LOC — rejected: not responsibility-based.

## R-02 Dependency rules, registry, and proof limits

**Decision**: Allowed static import edges, in order of precedence:

1. intra-component: element file → own private modules (`./<helper>.ts`);
2. component → shared module (`../../../shared/<n>.ts` — three levels up from
   `src/components/<layer>/<short>/`);
3. component → sibling component **barrel** (`../../<layer>/<short>/index.ts`) — the declared
   boundary; direct imports of another component's non-barrel files are findings;
4. root barrel → component barrels; `browser.ts` → root barrel (side-effect);
5. shared → component **element module**, side-effect registration import, **only when
   documented** in the registry `sharedBoundaries` (existing case: `overlay.ts`
   side-effect-imports `ocelle-icon.ts` for registration — the seed is an element-module
   side-effect edge, not a barrel edge; no barrel exists at base, and the post-migration
   specifier rewrite keeps the same kind, PLAN-FRESH-2-003);
6. layer direction: templates > organisms > molecules > atoms (downward, adjacent or skipping);
   **same-layer** and **skip-layer** edges must be listed in the in-repo registry
   `packages/elements/architecture.json` (`sameLayer`, `skipLayer`, `sharedBoundaries`
   exception lists). Layer-direction rules apply only to edges whose endpoints are both
   placed component files; edges incident to shared modules, the root barrel or the browser
   entry carry no layerDelta and are classified by kind only — shared→shared edges (e.g.
   `form-control`→`live`) get the explicit kind `shared-to-shared` with no layer rule and no
   registry requirement (PLAN-ARCHITECTURE-2-003);

From the fully re-derived observed graph the registry seeds with (round-1 finding
PLAN-ARCHITECTURE-1-001): sameLayer `app-shell → context-sidebar` and `app-shell → top-bar`
(template→template), `nav-item → tooltip` and `pill-tag → tooltip` (molecule→molecule, after
the R-01 reclassification); skipLayer `app-shell → nav-item` (template→molecule),
`workflow-canvas → workflow-node` (organism→atom), `top-bar → brand-mark` and
`top-bar → icon` (template→atom); sharedBoundaries `overlay → ocelle-icon` (shared→component
side-effect registration). **W1 obligation**: the inventory reconciles every observed edge
(the 12 side-effect imports + the named imports of R-01) against the committed classification
before the gate goes green — the graph in this document is the seed, not the proof.

**Upward edges**: FR-008 is absolute — the registry carries no upward-exception list and no
documented entry clears an upward edge (`layerDelta < 0`, positive = downward, is always a
finding). The two edges that pointed upward under the draft classification
(nav-item→tooltip, pill-tag→tooltip as atom→molecule) are resolved by the R-01
reclassification, not by an exception.

**Cycles**: any import cycle is a finding (static SCC over the resolved edge set).
**Slots**: DOM slot content is consumer-provided at runtime and is **not** a dependency edge;
the gate proves the static import graph only — this proof limit is documented in the gate
contract and in `contracts/architecture-gate.md`.

**Rationale**: The issue mandates downward direction, documented same/skip-layer edges, no
private-implementation imports, documented shared boundary, and cycle freedom. The registry
makes exceptions explicit and reviewable instead of implicit in code.

**Alternatives**: (a) forbid all same/skip-layer edges — rejected: the existing graph has
both, and the issue prescribes documentation, not prohibition; (b) enforce via ESLint
`no-restricted-imports` — rejected: ESLint rules cannot express graph-level properties
(cycles, layer deltas, registry cross-checks) and would not produce gate-format findings with
plants; (c) treat shared→component as always allowed — rejected: that is exactly the
"backdoor" the issue forbids; it must be documented (one existing case).

## R-03 Build mechanism: keep flat `dist/` with nested sources

**Problem**: `tsc` mirrors `src`→`dist` (`packages/elements/tsconfig.json:4-5`
`rootDir: "src"`, `outDir: "dist"`). Nesting sources emits `dist/components/<layer>/<short>/…`,
breaking the hand-written exports map (`package.json:8-60` → `./dist/ocelle-<short>.js`), the
manifest module paths, `test/build/*` graph assertions, and `pnpm pack` content.

**Decision (recommended, probe P-1 gates it)**: **staging-flatten**. A pre-tsc step
(`scripts/flatten-for-build.ts`) generates a flat build tree reproducing today's layout:

- `src/components/<l>/<t>/ocelle-<t>.ts` → `<staging>/src/ocelle-<t>.ts`;
- component-private helpers → `<staging>/src/<helper>.ts` (basename unchanged);
- barrels (`index.ts` inside component dirs) are **not** staged; importers of a barrel are
  rewritten to the sibling element file;
- shared→component element-module imports (the sharedBoundaries seed overlay→icon) are
  rewritten to the sibling element file in both post-migration forms:
  `./components/<l>/<t>/ocelle-<t>.ts` (W4–W7S, importer still flat in `src/`) and
  `../components/<l>/<t>/ocelle-<t>.ts` (W7S+, importer in `src/shared/`) →
  `./ocelle-<t>.ts` (PLAN-FRESH-3-003);
- extracted styles files (`ocelle-<t>.styles.ts`, FR-004 — R-13) are **not** staged: the
  staged element module is reconstructed **exactly** to the baseline bytes from the styles
  file's `@ocelle-styles-record` header (byte-exact JSON record: the original lit import
  statement verbatim + its restore anchor, the identifier→fragment map, the anchored
  fragments) — styles import removed, each recorded identifier replaced by its verbatim
  fragment, each anchored fragment re-inserted before its anchor line, and the original lit
  import restored verbatim (`css` back at its original binding position for the 50
  combined-import elements — never a separate import line; the standalone
  `import { css } from "lit";` line re-inserted at its anchor for dialog/drawer); any record
  mismatch fails the transform loudly (round-2 finding PLAN-ARCHITECTURE-2-001); no styles
  file ever reaches `dist/`;
- `src/shared/<n>.ts` → `<staging>/src/<n>.ts`; `src/index.ts` and `src/browser.ts` staged
  with specifier rewrites (`./components/<l>/<t>/index.ts` → `./ocelle-<t>.ts`);
- basename-collision check: two staged files with one basename is a build error;
- `tsconfig.build.json` compiles the staging tree (`rootDir: <staging>/src`, `outDir: dist`)
  with the same compiler options; a post-step rewrites every emitted `*.map` `sources`
  entries from staging paths to the real nested source paths (inverse of the mapping).

The Vite browser bundle is built from the **real** nested `src/browser.ts` (self-contained
bundle; nesting is irrelevant to bundling). `dist/` file names and import graph are unchanged;
every staged module's `.js`/`.d.ts` content is required to be **byte-identical** to the base
build, and each `.map` keeps the base `names`/`mappings`/`sourcesContent` with `sources`
resolving to real nested source paths — the one documented deviation from the flat baseline
maps (round-1 finding PLAN-FRESH-1-008). The browser bundle is **excluded from byte-identity**
(a bundler-emitted artifact) and asserted against its observable contract per
`test/build/build.test.ts` (self-contained, banner, Lit production build). Acceptance proof:
P-1 (mechanics incl. exact-reconstruction styles inlining — round-2 re-run on the real import
shapes) / P-2a+P-2b (full build over the staged dist set, unmigrated then migrated tree).

**Rationale**: Single mechanism; no public-surface change; `dist/` contract (names, graph,
maps, `.d.ts`) preserved exactly; the transform is deterministic and mechanically checkable;
the manifest generator consumes the same mapping (R-04).

**Alternatives**:
- (A) post-build flatten + rewrite `dist` specifiers and maps — rejected: rewrites emitted
  `.js`/`.d.ts`/`.map` triples and re-derives paths that the source transform already knows;
  strictly more fragile than staging.
- (C) nested `dist/` + exports-map target changes + manifest path changes — rejected as
  default: changes the shipped path contract (spec 045) and public module paths; the issue
  says stop for operator decision if public changes are unavoidable. Retained as the fallback
  **only if** P-1 shows staging infeasible; then an operator decision gate is mandatory.
- (D) per-element tsconfig projects (53) — rejected: build-time and configuration explosion.
- (E) Vite multi-entry lib build — rejected: changes the unbundled per-module `dist/` graph
  that `test/build/build.test.ts:12-13` asserts.

**Probe P-1 (bounded, local, cheap)**: synthetic fixture in a temp dir (nested components +
shared + private helpers + root barrel + an extracted styles file, repo compiler options:
TS 6.0.3 standalone): run the staging transform, `tsc` both trees, diff outputs; verify
mirror/rewrite behaviour (`rewriteRelativeImportExtensions`, `stripInternal`, declaration
emit), styles-inlining byte-equality of the staged element module with the flat baseline
source, map-source fixup (name set identical, `sources` naming staging paths with a total
injective basename inverse), and the sibling-barrel rewrite. **Round-1 re-run (2026-12-29)**
added the styles-inlining rules and the byte-identity assertions; the receipt
(`probe-evidence/p1-staging-flatten.md`) records both runs. **Round-2 re-run (2026-12-29)**
re-executed P-1 under the exact-reconstruction rule on the real import shapes the round-2
finding cited (combined lit imports, composed styles arrays, the module-level
`interactiveStyles` + `CSSStyleSheet.replaceSync` sheet, the standalone
`import { css } from "lit";`), asserting staged-source byte-equality. **Round-3 re-run
(2026-12-29)** added the shared→component rewrite forms (PLAN-FRESH-3-003): a shared
`registration.ts` side-effect-importing an element module in both post-migration variants
(`./components/<l>/<t>/ocelle-<t>.ts`, W4–W7S, and `../components/<l>/<t>/ocelle-<t>.ts`,
W7S+), both staging to `./ocelle-<t>.ts`; the receipt records four runs (original + the
three re-runs).

**Probes P-2a / P-2b (implementation-phase, CI)** — the round-2 split (PLAN-FRESH-2-004):
**P-2a** (wave W2, unmigrated tree): staging of today's flat tree must reproduce today's
`dist/` exactly — the transform proof before any move; P-2a red blocks the W2 merge.
**P-2b** (pre-W4, migrated tree): full `pnpm run build` vs base; byte-compare the staged
`dist/` set (`.js`/`.d.ts` byte-equal; maps identical except `sources`, which resolve to the
real nested source paths); the browser bundle is asserted against its observable contract per
`test/build/build.test.ts`, not byte-compared (PLAN-FRESH-1-008); `pnpm pack --dry-run`
listing compared. P-2b red blocks the W4+ moves.

## R-04 Manifest generator: recursive discovery, flat mapping, byte-identical output

**Decision**: `packages/elements/scripts/manifest.ts` changes:

- `selectSources` (`:238-306`, non-recursive `readdirSync` at `:297`) walks `src/`
  **recursively**; element-module test becomes "basename matches `/^ocelle-[\w-]+\.ts$/` at
  any depth" (replaces `isElementModule`'s `dirname === "src"` requirement, `:314-316`).
  Extracted styles files never enter the generator's inputs — the element regex excludes
  dotted basenames and styles modules are never superclass sources (verified against the
  generator's filters; recorded in the P-3 receipt);
- `sourcePath` (`:124-128`) inverse must resolve to the **real nested source path** (a
  basename→nested-path index built by the recursive walk), because `gates/bin/manifest.ts:109`
  reports no-description findings at the source path and the flat `src/<basename>.ts` it would
  otherwise return does not exist after migration (finding F-3); gate rules stay unchanged;
- `shippedPath` (`:114-122`) maps every staged source to `dist/<basename>.js` (flat by
  basename) — identical results to today for today's flat tree, and identical for the migrated
  tree because element/private/shared basenames are unique (enforced by R-03's collision
  check and the architecture gate);
- superclass-chain walking (`visit`, `:268-296`), `inheritedOriginPlugin` (`:353-392`),
  one-definition rule (`shippedModule`, `:162-179`), `normalise` sorting, serialisation — all
  unchanged;
- the "no element module under `packages/elements/src/`" error (`:398`) is preserved
  (recursive search still throws when none exist).

**Invariant (acceptance)**: regenerating the manifest on the migrated tree yields a
**byte-identical** `custom-elements.json` to the committed one (mapping preserves every path;
`test/build/manifest-paths.test.ts:63-73` counts pass unchanged; `test/node/manifest.test.ts:2270-2338`
assertion semantics hold unchanged, but its `sourceFile` helper (`:2271`, flat `src/<basename>.ts`
counterparts via existsSync `:2278` / readFileSync `:2289`) is updated to the ShippedMapping
inverse in the same wave as the first moves — W4, alongside R-08's "manifest mapping coverage"
item (manifest-mapping.md §Acceptance; PLAN-ARCHITECTURE-3-004). Plants
(`gates/plants/manifest/`, 15 cases) keep
working because discovery still finds `src/ocelle-plant.ts` (any-depth rule) and the
`break-outside-reference` error message path stays valid; **probe P-3** ran the generator
mechanics + byte-identical unmigrated-tree regeneration on a nested fixture before wave W3 —
the manifest plants were **not** run by the probe; plant behaviour on the nested tree is a W3
check (receipt Limitations; PLAN-FRESH-3-005).

**Alternatives**: (a) mapping table keyed by tag (`dist/<tag>.js` for element modules only,
`dist/<path>.js` otherwise) — rejected: two mapping rules where one basename rule suffices
and matches today's behaviour exactly; (b) keep `dirname === "src"` and special-case plants —
rejected: nested real elements would be dropped from the manifest (`:314-316`), silently
breaking the public manifest.

## R-05 Test classification and vitest routing

**Decision**: Environment-explicit suffixes classify co-located tests; the routing map below
is added to `vitest.config.ts` in the **same wave** as the moves it governs:

| Suffix (component dir) | Vitest project | Environment preserved from |
|---|---|---|
| `<short>.test.ts` | `elements` (include already recursive `packages/elements/**/*.test.ts`, `vitest.config.ts:199`) | today's top-level `test/*.test.ts` (browser/chromium) |
| `ocelle-<short>.entry.test.ts` | `elements` (include already recursive; `elementExcluded` (`:132-134`) excludes `test/node/**`, `test/build/**`, `test/browser/**`, `test/browser-file/**` and the top-level touch exclusion is the elements project's own extra exclude entry (`:200`) — the co-located suffix is in neither list, so it is not excluded; PLAN-FRESH-2-006) | today's top-level `test/entry-*.test.ts` (browser/chromium) — 52 element-owned files, two families (9 `entry-ocelle-*`, 43 `entry-<short>`); variant suffixes kept (card owns three — PLAN-FRESH-3-001); `entry-root.test.ts` stays (PLAN-TESTABILITY-1-002) |
| `<short>.touch.test.ts` | `elements-touch` (include extended to `packages/elements/src/components/**/*.touch.test.ts`; `elements` exclude extended the same way) | today's top-level `*.touch.test.ts` |
| `<short>.touch.csp.test.ts` | `elements-browser` (the elements-touch include does not match the compound name while `**/*.csp.test.ts` does — routing silently preserves today's environment; the row makes that normative, PLAN-FRESH-9-001) | today's `test/browser/*.touch.test.ts` — 2 scheduled moves (`tooltip.touch.csp.test.ts` W5/T024, `data-table.touch.csp.test.ts` W6/T027); `harness.touch.test.ts` stays |
| `<short>.csp.test.ts` | `elements-browser` (include extended to component dirs) | today's `test/browser/*.test.ts` |
| `<short>.node.test.ts` | `elements-node` (include extended) | today's `test/node/*.test.ts` |
| `<short>.build.test.ts` | `elements-build` (include extended) | today's `test/build/*.test.ts` |
| `<short>.file.test.ts` | `elements-browser-file` (include extended) | today's `test/browser-file/*.test.ts` |

**Touch routing preserved (verified against the tree, finding F-2; corrected round 1,
PLAN-TESTABILITY-1-001)**: today the 7 top-level `test/*.touch.test.ts` run in `elements-touch`
and the 3 `test/browser/*.touch.test.ts` run in `elements-browser` (directory-shaped includes;
`vitest.config.ts:200,218,258`). Both `harness.touch.test.ts` copies exist —
`test/harness.touch.test.ts` and `test/browser/harness.touch.test.ts` (as do `data-table` and
`tooltip`): three dual-basename pairs route the same basename to two projects each, so the
inventory and every reconciliation key on **full paths**, never basenames (the earlier "There
is no `harness.touch.test.ts`" claim was false). The extended globs add component-dir patterns
to the **includes** only; the excludes stay as they are — `elementExcluded` does match `test/`
subdirectories, and the routing preservation rides on the directory-shaped includes, not on
the excludes (PLAN-FRESH-2-006) — so both routings stay exactly as they are. The two
`test/browser/*.touch.test.ts` moves (tooltip W5, data-table W6) carry the compound
`.touch.csp.test.ts` suffix: the elements-touch include does not match the compound name while
`**/*.csp.test.ts` does, so routing silently preserves elements-browser — the suffix-map row
makes that normative, and a map-faithful `.touch.test.ts` name would route to elements-touch ≠
today (FR-021) (PLAN-FRESH-9-001). This is an
inventory-verified invariant (R-09), not an assumption.

**Shared-infrastructure tests stay** under `test/` (harness/, shared browser suites: plants,
frames, driver, scrollbar, live-capture, link-subpixel; commands; exports; consumers;
chromium; entry-root; in-process; live*). Package-artifact tests (`test/node/`, `test/build/`)
stay. Element-owned ones move; the inventory task (R-09) assigns every one of the 261 files
plus every `test/scenarios/` body (63, verified at the pin): single-owner bodies co-locate as
body-qualified `<body>.scenarios.ts` in the owner's directory (PLAN-ARCHITECTURE-7-001; the
FR-005 single-clear-owner test — **30 at the pin**, corrected census 2026-12-29, round 7:
tooltip is a mover — all 7 of its importers are tooltip-element tests, PLAN-FRESH-7-001;
repo-wide scan of both `scenarios/<b>.ts` and same-dir `./<b>.ts` import patterns;
W4 — brand-mark, busy→button, empty-state, icon-set→icon, metric, ocelle-link→link,
progress, workflow-node-inspection→workflow-node, workflow-node-navigation→workflow-node;
W5 — action-row, card, code-block, copy-field, disclosure, event-timeline, evidence-chain,
facts, form-select-initial-submission→form-select, form-textarea, listbox,
pill-tag-interactive→pill-tag, pill-tag-truncation→pill-tag, row-states→action-row,
segmented-choice, tabs, tooltip; W6 — list-detail; W7 — context-sidebar, page-header,
personal-rail), and the other 33 bodies stay: 19 cross-component/multi-consumer element
bodies (`scenarios/button.ts` — button+metric+pill-tag×3+status-indicator; `scenarios/link.ts`
— action-row+button+pill-tag; plus board, section-header, status-indicator, pill-tag,
data-table, drawer, dialog, form-input, form-select, form-twins, icon, lane, notice,
notice-matrix, overflow-block, scroller, workflow-node) + 14 non-element scenario
infrastructure files (driver, driver-additions, driver-commands, driver-recorders, harness,
harness-scenarios, harness-status, layout — 8 same-dir importers, probe, frames, consumers,
slot, selection-icon-names, overlay-entry-toggle-witness); PLAN-FRESH-3-004.
Entry tests are element-owned and move as `ocelle-<short>.entry.test.ts` with **variant
suffixes kept** (52 files: 9 `entry-ocelle-*` + 43 `entry-<short>`; the `card` tag owns three
distinct definition-order suites — `entry-card`, `entry-card-order`, `entry-card-order-reverse`
→ `ocelle-card.entry.test.ts`, `ocelle-card-order.entry.test.ts`,
`ocelle-card-order-reverse.entry.test.ts` in card's directory; basenames stay unique and the
suites are never collapsed — FR-006/FR-021, PLAN-FRESH-3-001; `entry-root.test.ts` is
package-artifact and stays; `step-indicator`, `workflow-canvas`, `workflow-node` own none).

**Same-wave collateral**:
- `gates/lib/test-evidence.ts:141-154` `measuredSeconds` keys (exact project+file strings)
  updated for every relocated key — else shard weights silently degrade (no gate fails; this
  is a performance-honesty fix, recorded as an invariant);
- `test/browser/global-setup.ts` hardcoded fixture/source paths (7) and `test/browser/serve.ts`
  (`./fixtures`, token-serve reuse, `page-helpers.ts`) updated for moved element-owned
  fixtures; shared fixture paths untouched;
- `eslint.test.config.ts:20` files extended with `**/*.scenarios.ts` and
  `packages/elements/src/components/**/fixtures/**/*.ts` so co-located test-only helpers keep
  test-lint coverage (strengthening, not weakening — today they would escape via neither
  `**/test/**` nor `*.test.ts`);
- `src`-import rewrites of **surviving** files: 179 files under `packages/elements/test/`
  match `../src/` or `../../src/` (verified count; the round-1 finding cited 109 — the
  recorded number is 179). The W1 inventory splits them by owner; each wave rewrites the
  specifiers of surviving files that import targets moved in that wave (co-located tests
  import `./ocelle-<short>.ts` after their own move);
- cross-package **tokens-source** class (PLAN-FRESH-3-007; census corrected at round-3
  verify-1): 13 files under `packages/elements/test/` actually import tokens sources — 6 with
  the exact two-level `../../tokens/src/` specifier and 7 with the three-level
  `../../../tokens/src/` (a bare `grep -l tokens/src` returns 16; the extra 3 —
  `scenarios/dialog.ts`, `scenarios/drawer.ts`, `scenarios/tooltip.ts` — mention
  `packages/tokens/src/source.ts` in comments only). 7 of the 13 importers sit inside the
  179-file `../src/` set — including the four named movers `entry-card-order`,
  `entry-card-order-reverse`, `section-header-connect`, `step-indicator` (all exact two-level)
  — and 6 sit outside it (`browser/serve.ts`, `browser-file/link-file.test.ts`,
  `scenarios/code-block.ts`, `scenarios/empty-state.ts`, `scenarios/facts.ts`,
  `scenarios/progress.ts`). Moving files change depth by their **directory-depth delta** —
  test/-level importers shift **+3** levels (2→5), the scenario-body importers
  (`scenarios/code-block.ts`, `scenarios/empty-state.ts`, `scenarios/facts.ts`,
  `scenarios/progress.ts` — all movers, W5/W4/W5/W4) **and**
  `test/browser-file/link-file.test.ts` (T020 mover) shift **+2** (3→5) — so every
  specifier in the class lands at the same five-level `../../../../../tokens/src/` form; the
  rule is the depth delta, never a flat "+3" (PLAN-FRESH-8-003, PLAN-FRESH-9-002); the W1
  inventory splits this class by owner and each moving wave rewrites its movers' specifiers
  (and surviving importers') in the same wave;
- moved files' **own outgoing specifiers** break on the move — same-wave rewrite
  obligation (PLAN-FRESH-7-004), covering the 30 scenario bodies **and the 189 moved
  `.test.ts` rows** (140 top-level + 48 browser + 1 browser-file; own-import edges to staying
  test-local infrastructure: serve 95, in-process 69, driver 55, commands 3, layout-wait 3 —
  PLAN-FRESH-9-003/ARCHITECTURE-9-001): test-local infrastructure imports — `busy.ts:41-45`
  (`./icon.ts`, `./button.ts`, `./link.ts`, `./driver.ts`, all stay) and `icon-set.ts:12-16`
  (`../icons-expected.ts`, `../pixels.ts`, `./driver.ts`, `./icon.ts`) — become
  `../../../../test/...` forms from `src/components/<layer>/<short>/`; and the **tokens/test
  class**: 8 bodies actually import `../../../tokens/test/expected.ts` (a bare `grep -l
  tokens/test` returns 28 — the extras mention the table in comments only; verified
  importers: `consumers`, `form-input`, `icon`, `metric`, `notice`, `pill-tag-interactive`,
  `pill-tag-truncation`, `pill-tag`), of which **3 move** (`metric.ts:29`,
  `pill-tag-interactive.ts`, `pill-tag-truncation.ts` — the round-7 lens figure of 17 counted
  comment mentions; its own example `scenarios/icon.ts:20` is a staying body). The depth
  shift for scenario files is +2 levels (3-level specifier → 5-level from
  `src/components/<layer>/<short>/`), so `../../../tokens/test/expected.ts` becomes
  `../../../../../tokens/test/expected.ts` — not the +3 stated for test/-level files;
  R-09's `[project, file]` join is blind to specifier breakage — the wave gate catches it:
  `pnpm run gate:typecheck` runs the **root** tsconfig (`gates/bin/typecheck.ts:15-16` →
  `tsc -p tsconfig.json`, `include **/*.ts`) which already contains all 63 bodies at the pin
  (`--listFiles`=63, exit 0), and the mechanism is root-project **TS2307** on the broken
  relative specifier — the elements project (`rootDir=src`, `include=["src"]`) is run by no
  gate after W2 (the build uses `tsconfig.build.json`) and a depth-exact replica errors
  TS6059 on the documented `../../../../test/...` form (PLAN-FRESH-8-001); the W1 inventory
  records each moving body's outgoing rewrites in its scenario-body row and each moved test
  row's own infrastructure imports in its row; moved test rows' own imports break the same
  way and the same root-project TS2307 catches a missed rewrite (the root `include **/*.ts`
  covers `src/components/`) — detected at the wave gate, not silent (PLAN-FRESH-9-003) —
  **except** the two moved-test rows carrying wildcard-declared asset imports:
  `test/link.test.ts:6` (`../../tokens/fonts/SchibstedGrotesk-wght.woff2?url`, W4/T020) and
  `test/personal-rail.test.ts:7` (`./browser/fixtures/rail-items.css?raw`, W7/T030) —
  vite/client.d.ts:249/254's `*?raw`/`*?url` wildcards match any path, so a broken asset
  specifier typechecks **green** (probe: root `tsc -p tsconfig.json --noEmit` exit 0 with the
  `?url` specifier broken) and detection for those two edges is the wave's vitest run only
  (PLAN-ARCHITECTURE-10-002);
- `?raw` **asset** imports (PLAN-FRESH-8-002): `brand-mark.ts:19-20` (W4 — the specs/005 SVG
  via `?raw`) and `personal-rail.ts:35-37` (W7 — `../../README.md?raw`) carry
  `/// <reference types="vite/client" />`; vite/client.d.ts:249's `declare module '*?raw'`
  matches any path, so a broken `?raw` specifier typechecks **green** (probe: exit 0,
  "was not resolved" in traceResolution) — invisible to the TS2307 backstop; detection = the
  wave's vitest run (module resolution fails at test time). Same +2-level shift as the rest
  of the class. personal-rail's dependency is content-bearing: its US4-10 scenario
  (personal-rail.ts:822-825) runs the README's `matchMedia("(width < Npx)")` orientation
  example — the same fragment `readme.test.ts:476-477` pins — so T044's README rewrite must
  preserve that example (R-12);
- `test/browser/global-setup.ts:57-67` moduleBuild: W2 switches it to the staging tree
  (flatten + `tsc` over staging with `--outDir host/module --declaration false --sourceMap
  false`), so the flat `host/module` layout and its consumers (`:87` `./module/ocelle-card.js`,
  `:100-108` anchored-popover entryPoint guard, `:107` fixture path) are unchanged; detection
  = `elements-browser` at the wave gate; the alternative (nested refs inside global-setup) is
  recorded and rejected — it would re-point the fixture consumers wave by wave;
- moved components' own imports are rewritten **in the wave they move** (per-wave importer
  list in R-08); shared-module imports use the intermediate `../../../<n>.ts` form until W7S
  (R-07);
- `*-plants` fixture ownership is enumerated in W1: `form-input-plants`, `form-select-plants`,
  `notice-plants`, `reading-plants`, `overflow-host*`, `test-host`, `live-loop`,
  `live-regions`, `shadow-controls` (element-owned → move; consumers noted in the inventory
  rows);
- mutation scope (`gates/lib/mutation/ranges.ts:27-41`): co-located scenarios under
  `src/components/` are **in** scope (`**/*.test.ts` excluded; `**/test/**` does not match
  `src/components/…`) — mutants in scenario bodies are judged by the tests that consume them;
  survivors need equivalent-mutant records with evidence, per the existing mutation workflow.
  Relocated element-owned **fixtures** are the one targeted exclusion (round-1 finding
  PLAN-TESTABILITY-1-005): a fixture whose only consumers are mutation-excluded projects
  (`elements-browser`/`elements-browser-file` — both excluded by `vitest.mutation.config.ts`)
  yields a structural NoCoverage (a located finding, `gates/lib/mutation/report.ts:170`), so
  `ranges.ts` `scopePathspecs` gains `packages/elements/src/components/**/fixtures/**` in
  **W5** — the first wave relocating a fixture whose sole consumers are mutation-excluded
  projects (anchored-popover, W5; W4 already relocated fixtures whose mutants stay covered
  via their mutation-covered consumers). Verified case:
  `test/browser/fixtures/anchored-popover.ts` (sole consumer `test/browser/global-setup.ts:107`,
  which bundles it for the elements-browser pages). `test/fixtures/list-detail-controls.ts`
  stays **in** scope: `test/list-detail.test.ts:3` imports it and that test runs in the
  `elements` project under the elements mutation configuration, so coverage is preserved via
  the path rewrite. This is not a blanket exclusion — fixtures never ship (FR-018) and mirror
  the existing `**/test/**` treatment; no mutant of shipped code is excluded, so the issue's
  no-weakening rule holds.

**Alternatives**: (a) one new `elements-colocated` project for all co-located tests —
rejected: merges environments, violating "preserve execution environments"; (b) keep tests in
`test/` and only move sources — rejected: the issue explicitly requires co-locating
element-owned tests; (c) classify by content heuristics — rejected: suffix+directory routing
is the repo's existing mechanism (`vitest.config.ts` projects are path-shaped).

## R-06 Storybook: identity preservation and navigation

**Provable facts (pinned tree)**: story ID = `slug(title)--slug(name)`; baselines are
`storybook/baselines/<story-id>.<theme>.png` (`gates/lib/visual-verdict.ts:66-72`); a11y
exceptions are keyed by story ID (`storybook/a11y-exceptions.json`, plan-row matched);
integration tests hard-code IDs (`toContain(storyId)`); stray-baseline detection fails any ID
change (`visual-verdict.ts:157-163`). Therefore **"preserve IDs" ⇔ "preserve every title and
story name verbatim"** — repo-provable. The `stories` glob is flat
(`storybook/.storybook/main.ts:15`, asserted verbatim by `storybook/test/unit/main.test.ts:11`
and the README test); navigation grouping is driven solely by title strings; no tags/manager
annotations exist today.

**Decision**: Two sub-decisions.

1. **Story file location**: element-owned `Elements/ocelle-*` stories co-locate in component
   directories; the `stories` glob extends to
   `../../packages/elements/src/components/**/*.stories.ts` (config-copies `test_pathspec`
   already matches any depth — `gates/bin/config-copies.ts:12` — and stays byte-identical);
   `main.ts` + `main.test.ts:11` + README line are updated **in the same wave** (intentional
   config change, not a weakened test: the assertion is re-pinned to the new intended glob).
   Non-element compositions (6 Workflow Studio, Tokens, Base styles, Recipes) remain in
   `storybook/stories/`. Titles/names/exports stay verbatim ⇒ IDs, baselines, exceptions,
   hard-coded ID tests all unchanged.
   Recorded exception (round-1 finding PLAN-FRESH-1-003): `storybook/stories/anchored-popover.ts`
   + `.css` — the only element-story helper (the pane-action-footer/workflow-*/base/tokens
   helpers belong to non-element compositions that stay; `render.ts` is the precedent) — are
   classified **story-shared** and stay in `storybook/stories/`. Rationale: co-locating them
   would place their lines in the elements mutation group, whose only exercising test
   (`storybook/test/unit/browser/anchored-popover.test.ts`, `storybook-browser` project) does
   not run there — a structural NoCoverage; the moved story imports the helper cross-boundary
   (`../../../../../../storybook/stories/anchored-popover.ts` — six levels up from
   `src/components/<layer>/<short>/` to the repo root, per component-layout.md's layout), so no
   W8 glob change is needed and the test's `mount()` assertion stays satisfied. P-5 proves the
   moved story's `../../../ocelle-*.ts` element imports resolve from the component location
   (build exit 0, story IDs identical, no fs.allow change); the six-level helper import itself
   was not exercised by any probe — its build resolution is a W8 implementation-phase
   verification item (gate:storybook-build on the moved-story fixture).
   The W1 inventory records this exception; if a future wave co-locates the helper, the
   mutation exclusion must move with it.
   `gates/bin/story-evidence.ts`'s story path model (`implementationStoryPath` `:302` matches
   `storybook/stories/**` only; `:329` throws otherwise; `changedImplementationStory` `:1051`)
   is extended to the component directories in W8, with its tests
   (`gates/test/story-legacy-inputs.test.ts`, `gates/test/story-phase.test.ts`,
   `gates/test/integration/test-workflow-evidence.test.ts`) updated in the same wave
   (PLAN-FRESH-1-009).
2. **Navigation reorganisation**: the issue requires investigating how Storybook 10.6.5
   supports layer-based navigation without ID changes. Documented Storybook capability
   (tags, manager annotations) is **unevidenced in the pinned tree** (no `node_modules`);
   whether 10.6.5 supports manager-side grouping that leaves IDs intact is **probe P-4**.
   **If** P-4 shows an ID-preserving mechanism: adopt it (mechanism chosen in the task phase
   from probe evidence). **If not**: navigation cannot change without changing titles ⇒ IDs ⇒
   baselines/exceptions/tests — an identity-contract change that the issue reserves to the
   **operator**; the plan then presents the trade-off (nav reorganisation vs frozen IDs) and
   stops for an operator decision before any identity change. No title change is assumed or
   scheduled in this mission by default.
    **Probe P-4 result and operator decision (2026-12-28)**: the probe proved the negative —
    10.6.5 derives IDs as `sanitize(title)--sanitize(name)` and `tags` are only a manager
    filter facet; no ID-preserving sidebar-grouping mechanism exists (receipt:
    `contracts/probe-evidence/`). The trade-off was presented to the operator, who chose
    **freeze**: story IDs and the navigation structure stay unchanged for this mission; story
    files still co-locate (P-5: IDs identical). Any future navigation reorganisation is a
    separate mission with its own identity-contract approval.
3. **Type-only imports of `@storybook/html-vite`** in co-located stories (round-1 finding
   PLAN-A11Y-SECURITY-1-001, verified by the refutation's standalone-tsc 6.0.3 re-run: TS2307
   — the package is a storybook-workspace-only devDependency, `packages/elements` declares no
   devDependencies, and the root tsconfig includes `**/*.ts` with no story exclusion):
   **operator fork decision (a)** — add `@storybook/html-vite` at exact pin `10.6.5` as a
   `packages/elements` devDependency (recorded in `reviews/plan/round-1/refute.md`,
   2026-12-28). The version is already locked for the storybook importer, so the pins gate
   (exact pins, offline-frozen install, `minimumReleaseAge` 10080 — satisfied: the version
   predates the policy window) stays green; the plan's "no new dependencies" claim is revised
   accordingly (plan.md Technical Context; design-assurance IMP-025/IMP-031). W8 carries the
   red/green verification task: `gate:typecheck` + `gate:lint` red before the dependency
   lands, green after, on the moved-story fixture. Fallbacks if red: (b) exclude `*.stories.ts`
   from the root/elements tsconfig projects — narrows typecheck/type-aware-lint coverage of
   the stories (FR-022-adjacent scope note); (c) drop the type-only import and type the meta
   locally — weakens story type-checking fidelity. Both are operator-decision alternatives,
   **not** auto-selected.

**Rationale**: IDs are the join key of the visual/a11y gate chain (index → captures →
baselines/exceptions); any ID change is a gate failure by construction. Co-locating story
files does not touch IDs (ID derives from title/name, not path).

**Alternatives**: (a) change titles to `Atoms/…` etc. — rejected without operator decision:
breaks 904 story-theme baseline keys, 1190-line exception file, hard-coded ID tests; (b) keep
stories in `storybook/stories/` — rejected: the issue requires co-locating owner-clear stories;
(c) symlinks into `storybook/stories/` — rejected: fragile, opaque to the gate chain.

## R-07 Shared-module home

**Decision**: `src/shared/` hosts modules with **more than one importer across components**
(or shared-internal use); the physical relocation from `src/` to `src/shared/` is wave
**W7S** (R-08) — before it, moved components import shared modules as `../../../<n>.ts`;
after it, `../../../shared/<n>.ts` (both staging forms resolve — build-mechanism.md
§Pipeline). anchored-popover-placement? — no: single-importer modules are component-private.
Applying the observed importer counts (ScoutBuild §4):

- **shared (multi-importer or cross-component)**: bubble (tooltip+overlay), card-context
  (card+section-header), control (9), define (all 53), focusable (app-shell+overlay),
  form-control (form trio), icon-slot (8), icon-svg (3), icons (3), internals (7), live
  (notice+form-control), naming (12), overlay (app-shell+dialog+drawer — three component
  importers at base, PLAN-ARCHITECTURE-2-004; itself imports ocelle-icon — documented shared
  boundary), overflow-region (7+lane-count), roving (3), selection (6),
  selection-icon-name (3), slot-state (6), status (2), tiers (2), timeline-time (2),
  tooltip-button (2), index.ts, browser.ts (entries).
- **component-private (single importer, element-specific)**: anchored-popover-placement
  (anchored-popover), button-description (button), lane-count (workflow-lane; imports
  overflow-region — component→shared edge, legal), link-target (link), list-detail-measure
  (list-detail), rosette (brand-mark), shell-compact-sections (app-shell), spinner (button),
  tooltip-description (tooltip),
  workflow-canvas-edit/graph/navigation/types/viewport
  (workflow-canvas ×5).

Counting basis (PLAN-ARCHITECTURE-2-004): the importer counts are **component-only** —
`define`, `naming` and `icons` are additionally imported by the shared modules
`form-control`/`overlay`/`icon-svg`, which these counts correctly exclude; overlay's component
importers are app-shell+dialog+drawer (three, not two).

Cross-component channels (card-context, tooltip-button, bubble) are **shared**, not
same-layer component imports — they are the declared mechanism for component-to-component
data flow; the architecture registry's `sharedBoundaries` documents the overlay→icon
side-effect case only (shared→component).

**Rationale**: The issue requires a clear internal home for shared implementation and forbids
private-implementation imports across components; importer count is the objective boundary
test, and single-importer modules are that component's private implementation.

**Alternatives**: (a) keep single-importer helpers in `shared/` — rejected: hides component
internals and weakens the private-import rule; (b) per-component `shared/` — rejected: no
multi-component reuse exists for them.

## R-08 Migration ordering and same-wave update contract

**Decision**: Waves, each self-contained and gate-green on merge:

- **W1 foundation**: inventory artefacts with red/green reconciliation (R-09) — the committed
  `architecture.json` **registry data** (layer assignments + `placements` + exception lists;
  the gate binary is *not* wired yet — PLAN-ARCHITECTURE-1-003), the test-classification
  inventory JSON at `specs/076-component-colocation-atomic-design/inventory/test-classification.json`,
  the shipped-mapping table, the observed-edge reconciliation (R-02), and the `*-plants`
  fixture ownership enumeration; baseline evidence capture (dist byte-list, manifest, story
  index IDs, vitest inventory) recorded as comparison fixtures; the **approved** amendment
  record only — drafting/proposal moved to the design phase (PLAN-FRESH-2-001; the design-phase
  draft is the mission artifact `constitution-amendment.md`, operator approval at the design
  gate satisfies SC-007; the `constitution.md` change lands with the mission's governance
  step, not in W1).
- **W2 build mechanism**: `flatten-for-build.ts` (incl. styles-inlining, R-13) +
  `tsconfig.build.json` + map fixup + red-first unit test
  `packages/elements/test/node/flatten.test.ts` (Principle VIII: written before the transform;
  staging-transform checks on staged output) + moduleBuild switch to the staging tree
  (`test/browser/global-setup.ts:57-67`, R-05) + probe **P-2a** green (staged dist set
  byte-identical on the **unmigrated** tree — staging of today's flat tree must reproduce
  today's dist exactly; this proves the transform before any move; PLAN-FRESH-2-004).
- **W3 manifest**: recursive discovery + basename mapping + `sourcePath` inverse resolution
  (W3 obligation — finding F-3 / PLAN-ARCHITECTURE-1-007) + P-3 green (generator mechanics +
  byte-identical unmigrated-tree regeneration — what P-3 actually ran, receipt) + manifest
  plants pass (W3 check; not run by P-3 — PLAN-FRESH-3-005) — landed **before** any source
  moves so discovery is already depth-agnostic.
- **W4..W7 component moves**: atoms → molecules → organisms → templates (dependency order:
  leaves first); **P-2b green (migrated-tree build, PLAN-FRESH-2-004) is the precondition for
  the first move wave W4**. Each wave: move sources + co-located tests + fixtures +
  single-owner scenario bodies (corrected census 2026-12-29 — W4: brand-mark, busy→button,
  empty-state, icon-set→icon, metric, ocelle-link→link, progress, workflow-node-inspection→
  workflow-node, workflow-node-navigation→workflow-node; W5: action-row, card, code-block,
  copy-field, disclosure, event-timeline, evidence-chain, facts,
  form-select-initial-submission→form-select, form-textarea, listbox,
  pill-tag-interactive→pill-tag, pill-tag-truncation→pill-tag, row-states→action-row,
  segmented-choice, tabs, tooltip; W6: list-detail; W7: context-sidebar, page-header,
  personal-rail — importer rewrites same wave, and the moved bodies' own outgoing specifiers
  (R-05 collateral: test-local infrastructure + the tokens/test expected table + `?raw` asset
  imports) rewritten same wave, PLAN-FRESH-3-004, PLAN-FRESH-7-004/8-002); update
  vitest globs,
  measuredSeconds keys, global-setup/serve paths, root barrel re-export paths, manifest
  mapping coverage — **same wave**; **rewrite every importer's specifiers of the wave's moved
  targets in the same wave** (this replaces the earlier "cross-component imports always
  resolve" claim — PLAN-CORRECTNESS-1-004): W4 atoms (listbox→option, segmented-choice→
  segment, tabs→tab-panel/tab, copy-field→icon, disclosure→icon, event-timeline→
  timeline-event, evidence-chain→evidence-step, facts→fact, top-bar→brand-mark, top-bar→icon,
  overlay→icon (shared→component side-effect registration, documented `sharedBoundaries`;
  specifier rewritten in place — PLAN-FRESH-2-003 — producing the
  `./components/<l>/<t>/ocelle-<t>.ts` staging form, build-mechanism step 1,
  PLAN-FRESH-3-003), workflow-canvas→workflow-node); W5
  molecules (app-shell→nav-item; same-wave mutual nav-item→tooltip and pill-tag→tooltip via
  `../../molecules/tooltip/index.ts` — the general sibling-barrel form, R-02 precedence 3,
  PLAN-FRESH-2-005); W6 organisms (app-shell→drawer); W7 templates (app-shell→
  context-sidebar/top-bar, same-wave sibling form); moved components' shared imports use the
  intermediate `../../../<n>.ts` form until W7S; surviving files' `../src/` specifiers
  rewritten per the W1 owner split (R-05); moving files' `../../tokens/src/` specifiers
  rewritten to their new depth (`../../../../../tokens/src/`) in the same wave
  (PLAN-FRESH-3-007; the +3-level shift applies to test/-level files — the four scenario-body
  movers' three-level `../../../tokens/src/` specifiers shift +2 to the same five-level form,
  PLAN-FRESH-8-003). **W5 additionally** lands the `ranges.ts`
  mutation exclusion for relocated element-owned fixtures (PLAN-TESTABILITY-1-005). Run the
  R-09 reconciliation check + focused gates locally, full CI on the PR.
- **W7S shared relocation**: `src/<n>.ts` → `src/shared/<n>.ts`; every component→shared
  specifier moves to the final `../../../shared/<n>.ts` form (same-wave rewrite of every
  importer; the staging transform handles both forms throughout W4–W7S).
- **W8 storybook + gate**: story co-location + glob extension + P-4 evidence; nav frozen per
  R-06.2; `gates/bin/story-evidence.ts` path-model extension + its tests (PLAN-FRESH-1-009);
  `@storybook/html-vite` devDependency lands with the red/green `gate:typecheck` +
  `gate:lint` verification (PLAN-A11Y-SECURITY-1-001); **the architecture gate lands here** —
  binary + plants + six-place registration (gates.json, ci.yml job, fr020 list, ci-checks.md
  row, `plants-robustness.test.ts:186` count pin, root-package.json `gate:architecture` script
  — PLAN-FRESH-1-007 + PLAN-FRESH-3-006) + red-first `gates/test/architecture.test.ts` (Principle VIII; in-process
  `../bin/architecture.ts` import per the `gates/test/` pattern, which also keeps the new
  tooling out of mutation NoCoverage — a located finding per `gates/bin/mutation.ts:369`);
  `gates/lib/affected-manifests.ts` elements `manifestShape` gains `devDependencies` (with
  `gates/test/affected-manifests.test.ts`) so plants `--affected` selection keeps narrowing
  once the package.json carries the devDependency (PLAN-FRESH-2-007 — the shape's declared
  fields are `affected-manifests.ts:24-25`; an undeclared field makes `manifest()` return
  undefined (`:83-88`) → impact "full" (`:123-133`) → every plant runs (`plants.ts:508-511`);
  the chosen remedy is the shape update, not accepting the degradation).
- **W9 verification**: full CI green; compatibility statement (exported paths, manifest,
  story IDs, test environments all preserved — evidence-backed); documentation (R-12); the
  constitution.md amendment landing is tracked as a Phase-2/governance item in tasks.md
  (R-12(c), PLAN-FRESH-3-008).

**Rationale**: Bottom-up layer order keeps every intermediate tree importable and gate-green;
config updates ride in the same wave as the moves they govern (the issue's contract); the
build/manifest mechanisms land before moves so moves are pure placement changes.

**Alternatives**: (a) per-component waves (53) — rejected: 53× config churn; the globs are
recursive and land once; (b) top-down (templates first) — rejected: intermediate trees would
have imports pointing at not-yet-moved children via old paths (works) but barrel-boundary
semantics would reference unmoved files (also works) — still, bottom-up is the order the
dependency rule implies and is easier to review; (c) big-bang single wave — rejected: violates
same-wave reviewability and the ≤-review-size norm of the repo.

## R-09 Test inventory reconciliation (red/green)

**Decision**: Before any move, produce `test-inventory` evidence: for each of the 261
`.test.ts` files — owner (element tag / shared infra / package artifact), current project and
environment (derived from `vitest.config.ts` globs, per ScoutTests §1), target location,
suffix and scheduled move wave — **plus every `test/scenarios/` body (63, verified at the
pin): owner (element tag via the single-clear-owner test / cross-component shared) and target
(co-located as body-qualified `<body>.scenarios.ts` for the 30 single-owner bodies —
corrected census 2026-12-29 (round 7), full enumeration at R-05/R-08; `stay` for the other
33 — 19 cross-component/multi-consumer element bodies incl. button and link, plus 14
non-element scenario infrastructure files incl. layout; scenario-body rows record each
moving body's own outgoing-specifier rewrites)**; the join extends to these non-`.test.ts`
relocations (PLAN-FRESH-3-004), **reconciled outside the vitest plan join**: plan includes are
`*.test.ts`-shaped so a body can never match a plan `file`/`target` (identity `[project,
file]`; project n/a) — scenario rows are satisfied by tree existence of `file` (move not yet
scheduled) or `target` (move scheduled ≤ wave), and every scheduled body carries a move-set
entry (PLAN-ARCHITECTURE-8-001) — committed as JSON at
`specs/076-component-colocation-atomic-design/inventory/test-classification.json`, rows keyed
on **full paths** (the three dual-basename touch pairs make basename keys ambiguous; R-05),
plus a committed mission-added allowlist (e.g. W2's `flatten.test.ts`).
The reconciliation is **red** when any file is unclassified, mapped to a changed environment,
or would be undiscovered after the glob changes; **green** when every test row maps 1:1 to a
project+environment identical to today and the post-move vitest inventory (`globTestSpecifications`)
diff is empty, and every scenario-body row reconciles against the move set with its target
present (project n/a — PLAN-ARCHITECTURE-8-001). The diff is computed with the repo's own mechanism (`node gates/bin/test-shards.ts
plan <plan> <count>`; identity = `[project, file]`, `gates/bin/test-shards.ts:30-31` — the
earlier citation to `gates/lib/test-evidence.ts:30-33` named the `TestRun` interface, not the
identity) and joined against the committed inventory by
`node packages/elements/scripts/check-test-inventory.ts <inventory> <plan> <wave>` — exact
exit-1 semantics (PLAN-FRESH-2-002): **scope** = the six elements projects (`elements`,
`elements-touch`, `elements-node`, `elements-build`, `elements-browser`,
`elements-browser-file`); plan entries from the other nine projects are out of scope and
never fail the check; **join key** = inventory `file` ∪ `target` (full paths); a row is
satisfied by a plan entry matching its `file` (move not yet scheduled) or its `target` (move
scheduled for ≤ the current wave); **undiscovered**: a row whose `file` and `target` are both
absent from the scoped plan exits 1; **extra plan entries** inside scope exit 1 unless on the
committed mission-added allowlist; **per-wave strictness**: target-absence applies only to
rows scheduled for the current wave, later-wave rows are judged on `file`. Run at **every wave
gate** — so "no skipped, weakened, deleted, or silently undiscovered tests" is a mechanical
proof, not an assertion. The semantics are pinned by the red-first unit test
`packages/elements/test/node/check-test-inventory.test.ts` (lost file, re-environmented file,
extra plan entry, mission-added file, intermediate wave, plus a scenario-body row whose
scheduled target is absent from the move set; test-classification.md). The primitive
alone is not sufficient (PLAN-TESTABILITY-1-003); the join against the W1 inventory is the
executable check. Entry tests: all 52 element-owned `entry-*.test.ts` (9 `entry-ocelle-*` +
43 `entry-<short>`; `entry-root.test.ts` stays) receive rows in both naming families, with the
variant-suffixed targets (`ocelle-card-order.entry.test.ts`,
`ocelle-card-order-reverse.entry.test.ts`) carried in the target column so the card collision
cannot resurface at move time (PLAN-FRESH-3-001).

**Rationale**: Principle VIII (non-vacuous) + the issue's inventory requirement; the repo's
inventory primitive supplies the exact identity, and the committed inventory + join check make
the reconciliation executable and per-wave repeatable without a bespoke inventory system.

**Alternatives**: (a) count-only reconciliation (261 before/after) — rejected: counts hide
environment changes and re-routing; (b) per-suite test-name diff — rejected: names are
stable under moves; project+path identity is the repo's own contract; (c) bare plan-diff
without the inventory join — rejected: it cannot detect a re-environmented target or a file
that vanishes from the plan entirely (PLAN-TESTABILITY-1-003).

## R-10 Architecture gate implementation

**Decision**: New gate `architecture` (`gates/bin/architecture.ts`), **registered and wired in
W8** — the first placement-conforming wave (PLAN-ARCHITECTURE-1-003: on any earlier wave the
gate is red by construction while each wave must merge gate-green; W1 commits the registry
data only). Registration = six places — `gates/gates.json` (+`command`, `plantCommand`,
`plantForm: repo-tree`, `scope`), a ci.yml job named exactly as the `check` string, the `fr020`
list (`gates/lib/registry.ts:22-46`), and `specs/001-repository-foundation/contracts/ci-checks.md`
(the registry check `gates/lib/registry.ts:170-186` + `ci-checks-contract.ts:281` enforce these
four) — **plus two more**: the `gates/test/integration/plants-robustness.test.ts:186`
count pin `{ others: 16, plants: 39 }`, updated in the same wave (PLAN-FRESH-1-007), and the
root `package.json` `gate:architecture` script — the gates.json `command` convention
(`pnpm run gate:<id>` on all 18 gates), the ci.yml invocation style and quickstart.md all run
`pnpm run gate:<id>`, and 18 `gate:*` scripts match the 18 gates.json ids at base (plus
`gate:plants`). **No gate mechanically enforces places 5–6** (checkRegistry compares gates.json
ids, ci.yml jobs and the fr020 list only; plants-robustness counts plant directories; the
round-1 sweep "found no other count pins" and missed this non-pin place), so the W8
same-wave checklist carries both explicitly (PLAN-FRESH-3-006). Implementation: TypeScript 6.0.3 **compiler API** (already a
pinned devDependency — no new deps, pins gate clean): parse each `src/**/*.ts` of the
**staged/shipped module set plus the component barrels** (element files, private helpers,
component barrels — graph nodes whose re-exports count as edges, so sibling-barrel edges
never end at unparsed sinks and barrel-mediated cycles are SCC-visible,
PLAN-ARCHITECTURE-4-001 — shared modules, root `index.ts`,
`browser.ts` — co-located `*.test.ts`, `*.scenarios.ts`, `*.styles.ts`, `fixtures/`,
`*.stories.ts` are excluded from the graph, PLAN-FRESH-1-006 + PLAN-ARCHITECTURE-3-001 (the
element→own-styles edge is intra-component and rule-free), extract import specifiers, resolve to repo paths,
classify edges per R-02, compute layer deltas from directory placement, SCC for cycles,
cross-check `packages/elements/architecture.json` — which carries `placements` (per-tag
`layer` + `publicExports`, the committed home of ComponentPlacement.publicExports and the
decidable source for the placement/barrel rules, PLAN-TESTABILITY-1-006; `publicExports` =
the root barrel's export names for the tag ∪ the names other components import through the
barrel — `setContextSidebarCompact`, `setNavItemPresentation`, `Row` at base, exported
`@internal` in the element modules and absent from the root barrel;
PLAN-ARCHITECTURE-2-002). Findings via
`gates/lib/findings.ts` `emit` (`<location>: architecture: <rule>: <message>`, exit 0/1/2).
Rules (one finding per violation): `placement` (element file not at
`components/<layer>/<short>/ocelle-<short>.ts`, or the short name ≠ directory name, or
layer ≠ `placements[<tag>].layer` — the registry is keyed by the full tag),
`barrel-missing` (component dir without `index.ts`, or barrel re-exports beyond
`placements[<tag>].publicExports`), `private-import` (cross-component non-barrel import,
exempting documented `sharedBoundaries` shared→component side-effect edges —
PLAN-FRESH-2-003), `upward-dependency` (placed↔placed edge with `layerDelta < 0` — layer
rules apply only where both endpoints are placed component files,
PLAN-ARCHITECTURE-2-003; FR-008 absolute — no registry escape),
`undocumented-edge` (placed↔placed same/skip-layer edge, or shared→component side-effect
edge, absent from the registry; shared→shared edges are classified by kind only), `cycle`
(SCC > 1; barrels are graph nodes, so barrel-mediated cycles are detected —
PLAN-ARCHITECTURE-4-001), `duplicate-basename` (two files of the staged/shipped set share a basename — barrels/tests/
scenarios/fixtures/stories excluded; shared with R-03's build check, PLAN-ARCHITECTURE-1-004),
`registry-missing` (architecture.json absent or unparseable). Plants: `gates/plants/architecture/`
with fail cases per rule, pass cases (conforming fixture; a co-located test file with a
finding-shaped import that the gate must ignore; the documented `sharedBoundaries` seed case —
a shared module side-effect-importing a component element module → no finding,
PLAN-FRESH-2-003), and an error case (exit 2, e.g. malformed registry). Red-first unit test `gates/test/architecture.test.ts` (Principle VIII; in-process
`../bin/architecture.ts` import per the `gates/test/` pattern — which also keeps the new
tooling out of mutation NoCoverage, a located finding per `gates/bin/mutation.ts:369`).

**Rationale**: Compiler API gives resolved, syntax-aware edges (no regex false positives on
comments/strings); the repo's gate CLI/findings/plant conventions are followed exactly; the
four-place registration is mechanically enforced by the plants registry check, so omission
fails CI rather than shipping silently.

**Alternatives**: (a) regex over import lines — rejected: unsound (multi-line imports,
re-exports, `export * from`); (b) ESLint custom rule — rejected: no graph properties, no gate
format, no plants; (c) new dependency (e.g. madge) — rejected: pins gate forbids unpinned/new
deps without operator decision.

## R-11 Verification budget and evidence chain

**Decision**: Local (cheap, focused): `tsc --noEmit` typecheck, focused vitest projects,
`node scripts/manifest.ts` + regenerate-compare, staging-transform unit checks, gate runs on
fixtures. CI (expensive, on PR #178 and probe evidence as needed): full 19-gate suite (the 18
base gates + the W8 `architecture` registration), visual
(904 story-themes, dual engine), axe, mutation (changed-line shards), plants, storybook-build.
Probe evidence (P-1..P-5) is recorded in `contracts/probe-evidence/` with method, result, and
limitations; any probe needing CI runs on an operator-authorized isolated probe branch/PR with
receipts (run ID, SHA, results) — no probe is fabricated and no gate is weakened.

**Rationale**: ci.yml splits expensive jobs deliberately (visual container capture, axe over
904 story-themes, 75-min mutation shards); the repo's own CI is the sanctioned place for them.

**Alternatives**: local full-suite runs — rejected: multi-hour, chromium/container heavy;
deferring all verification to post-merge CI — rejected: design gate requires probe evidence
before approval.

## R-12 Documentation home

**Decision**: (a) authoring conventions + architecture rules: extend
`packages/elements/README.md` (consumer-facing: layout, barrels, how to add a component) — the
README is also **content-bearing**: `test/scenarios/personal-rail.ts` imports it via `?raw` and
its US4-10 scenario runs the `matchMedia("(width < Npx)")` orientation example
(`readme.test.ts:476-477` pins the same fragment), so the rewrite must preserve that example
(PLAN-FRESH-8-002);
(b) gate contract: `gates/README.md` (repo already documents gates there — `gates-readme.test.ts`
pins parts of it; update in the same wave); (c) the constitution amendment (new Atomic-Design
principle) is **in mission scope** (round-1 fork decision PLAN-FRESH-1-004 (a), recorded in
`reviews/plan/round-1/refute.md`), and its drafting/proposal moves **into the design phase**
(round-2 finding PLAN-FRESH-2-001 — W1 runs after the design gate, so W1-owned drafting could
not precede the gate the approval is supposed to precondition): the design-phase draft is the
mission artifact `constitution-amendment.md`; the prescribed flow is unchanged
(`.specify/memory/constitution.md` §Governance: `/speckit-constitution` → PR → operator
approval); the amendment is never adopted by agent action alone; **lifecycle**: design-phase
draft → operator approval at the design gate (the approved record SC-007 requires) → the
`constitution.md` change lands with the mission's governance step, not in W1; W1 carries the
approved record only — the landing is tracked as a Phase-2/governance item in tasks.md: its
own amendment PR through /speckit-constitution with operator approval, not the mission PR
(PLAN-FRESH-3-008); (d) story authoring rules: `storybook/README.md` lines updated with the
glob wave (R-06).

**Rationale**: Follows the repo's existing documentation seams; avoids a new docs tree; the
amendment stays auditable on its own governance flow (prescribed PR + operator approval) even
though the mission authors it; drafting it in the design phase (PLAN-FRESH-2-001) is what makes
the SC-007 precondition satisfiable at this gate at all.

**Alternatives**: new `docs/architecture.md` — rejected: no docs/ tree exists; the package
README is the consumer-facing seam; a standalone gate doc — rejected: gates/README.md is the
established home.

## R-13 Component styles extraction (FR-004)

**Decision**: Every styled element (52 of 53 — `ocelle-form-input.ts` carries no `css` literal
and gets no styles file, per the spec's unstyled-element edge case) gains a sibling
`ocelle-<short>.styles.ts` beside its element module, exporting **exactly the declarations that
move** (the `css` literal(s); for `ocelle-pill-tag` additionally the module-level
`interactiveStyles` declaration and the constructed-sheet side effect). The real import shapes
(verified against the tree): 50 of the 52 import `css` as one binding of a **combined** lit
import ({LitElement,css,html,nothing} ×23, {LitElement,css,html} ×20, {css,html,nothing} ×2,
{LitElement,css} ×2, {LitElement,css,nothing} ×1, {LitElement,css,html,nothing,svg,type
PropertyValues} ×1, {LitElement,adoptStyles,css,html} ×1); only `ocelle-dialog.ts` and
`ocelle-drawer.ts` carry a standalone `import { css } from "lit";`; `ocelle-button.ts:151`
composes a multi-member styles array ([css literal, controlStyles, iconSlotStyles,
spinnerStyles]; 14 elements have array-form styles declarations, all multi-member — verified
at the pin). Extraction removes the moved
declarations and the `css` binding (or the standalone line); the element imports the styles
module; the styles file carries a byte-exact `@ocelle-styles-record` header (the original lit
import statement verbatim + its restore anchor, the identifier→fragment map, the anchored
fragments). The staging transform **reconstructs the baseline module exactly**
(build-mechanism.md §Pipeline; contracts/component-layout.md; round-2 finding
PLAN-ARCHITECTURE-2-001 — a naive "re-add the css import in its place" rule yields a second
lit import line for the 50 combined-import elements and breaks byte-identity): styles import
removed; each recorded identifier replaced by its verbatim fragment; each anchored fragment
re-inserted before its recorded anchor line; the recorded original lit import statement
restored verbatim — `css` back at its original binding position for combined-import elements
(never a separate import line), the standalone line re-inserted at its anchor for dialog/drawer.
Any record mismatch fails the transform loudly (non-zero exit); the staged module is
byte-equal to the flat baseline module and no new file ever reaches `dist/`. The manifest
generator is unaffected (styles files never match the element regex and are never superclass
sources — R-04; verified against the generator's filters, recorded in the P-3 receipt).

**Operator fork (PLAN-ARCHITECTURE-1-002 (a), 2026-12-28, MOES-Media)**: extract
`<tag>.styles.ts` and have staging-flatten inline it, keeping `dist/` byte-identical.

**Rationale**: FR-004 requires co-located styles; the dist byte-identity contract (INV-011)
requires the shipped module set to be unchanged; exact reconstruction satisfies both with one
deterministic transform rule, proven end-to-end by probe P-1's round-2 re-run on the real
import shapes (staged element sources byte-equal to the flat baseline; emitted `.js`/`.d.ts`
byte-identical; maps inverse total+injective).

**Alternatives**: (b) declare FR-004 inapplicable to this mission — rejected by the operator
fork decision; (c) let styles files stage as real `dist/<basename>.js` modules — rejected:
adds 52 new shipped files, breaking the pack listing, the exports map and the manifest
contract — an INV-001 change that would need its own operator decision gate.

## Probe register (summary; details in design-assurance.json)

| Probe | Question | Method | Cost |
|---|---|---|---|
| P-1 | staging transform + tsc mirror/rewrite mechanics + exact-reconstruction styles-inlining byte-equality | synthetic nested fixture, TS 6.0.3 standalone, diff outputs (round-3 re-run: shared→component rewrite forms — both post-migration variants; round-2 re-run: real import shapes — combined lit imports, composed arrays, anchored sheets, standalone css import) | local, minutes |
| P-2a | unmigrated-tree staging reproduces today's dist exactly | full build + byte-compare on CI (implementation-phase W2 stop condition; PLAN-FRESH-2-004) | CI |
| P-2b | migrated-tree staged dist byte-identical to base | full build + byte-compare on CI (implementation-phase pre-W4 stop condition; PLAN-FRESH-2-004) | CI |
| P-3 | manifest generator recursive discovery byte-identical (mechanics; plants deferred to the W3 check) | run generator + discovery on nested fixture; byte-compare unmigrated-tree regeneration | local, needs deps |
| P-4 | Storybook 10.6.5 ID-preserving navigation mechanism (tags/manager annotations) | inspect installed package docs/types; build storybook, read index.json IDs | local w/ deps (pnpm install) — decision point for R-06.2 |
| P-5 | co-located stories resolve through extended glob + fs.allow | storybook build with one co-located story fixture, ID unchanged | local w/ deps |