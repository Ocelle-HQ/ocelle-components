# Research — Component co-location, barrel APIs and Atomic Design boundaries (076)

Phase 0 output. Every decision names its rationale and the alternatives considered. Repository facts were derived from the pinned base `14bf265d54c1afe588ea3f30de6c8adb130f0120` (verified ancestor of the mission branch); the independent input boundary is the spec's "Execution baseline and isolation".

## R-01 — Shipped module paths follow the source layout; the flat `dist/<name>.js` contract cannot survive nested sources (OPERATOR DECISION REQUIRED)

**Decision**: recommend accepting nested shipped paths — `dist/components/<layer>/<tag>/<tag>.js` — with the package's export *keys* (`./ocelle-<tag>.js`) unchanged, the manifest's module paths regenerated under Spec 045's existing subdirectory rule (`dist/<sub>/<name>.js`), and the repository's path-contract tests (`packages/elements/test/build/pack.test.ts`, `manifest-paths.test.ts`, the manifest gate's entry mapping) updated with recorded reasons and stricter assertions. **This is an unavoidable public change: the issue requires an operator decision before it is accepted** (spec FR-020, edge case "Pin drift" companion).

**Facts** (pinned base):

- `packages/elements/package.json` exports map 53 element specifiers `./ocelle-<tag>.js` to `./dist/ocelle-<tag>.js`, plus `.` → `./dist/index.js`, `./browser.js` → `./dist/browser/ocelle-elements.js`, `./custom-elements.json`.
- `packages/elements/tsconfig.json`: `rootDir: "src"`, `outDir: "dist"`, `include: ["src"]` — tsc preserves the source layout under `rootDir`, so `src/components/<layer>/<tag>/<tag>.ts` emits `dist/components/<layer>/<tag>/<tag>.js`. There is no per-file `outDir` in TypeScript.
- `vite.browser.config.ts` pins the browser bundle's output name (`fileName: () => "browser/ocelle-elements.js"`) — the browser path contract survives nesting unchanged.
- Spec 045's generator already maps references inside source subdirectories to `dist/<sub>/<name>.js` (its Edge Cases), and `manifest-paths.test.ts` only requires paths to start with `dist/` — nested paths satisfy both.
- `pack.test.ts` pins `entry: "./dist/ocelle-<tag>.js"` (the exports *value*) and `published: true` (manifest module path === flat dist path) per element — these assertions change with R-01.
- The package is `private: true`, version `0.0.0`, never published; Constitution VII: "Before it, the surface may change without a major bump." No consumer outside this repository imports the package today (kitty-mission-ui and the Ocelle console are the named consumers; both pin the workspace package).

**Alternatives considered**:

1. *Flat compatibility shims*: keep 53 flat `src/<tag>.ts` re-exporting the nested implementation; exports map unchanged. **Rejected**: the manifest attributes a declaration to the module that declares the class, so the manifest's element module paths still become nested; Spec 045's scenario-4 equality (entry target === element module path) then fails between the flat shim and the nested declaring module; and 53 shim files are component-specific files outside component directories — the exact "parallel legacy" shape FR-001 forbids unless every one is documented as a compatibility entry point, which buys nothing over option 2.
2. *Per-element bundles* (vite/rollup per entry, flat `dist/<tag>.js`): **Rejected** — bundling copies shared base modules (`overlay`, `form-control`) into each bundle, so `OcelleDialog extends OcelleOverlay` would extend a private copy while the manifest's `inheritedFrom`/superclass names `dist/overlay.js`: a semantic break of the manifest contract, plus duplicated Lit registration side effects. Not "preserving" anything.
3. *Post-build flatten copy*: copy emitted nested files to flat `dist/<tag>.js` with rewritten imports. **Rejected** — ships two copies of every element (double registration risk under the guarded `define`), rewrites emitted module graphs by hand, and the manifest (generated from source) still names nested paths.

**What the consumer keeps under R-01**: every import *specifier* (`@ocelle/elements`, `@ocelle/elements/ocelle-<tag>.js`, `@ocelle/elements/browser.js`) resolves as before with identical registration/side-effect semantics; the manifest keeps all 53 definitions with unchanged members/events/slots/parts/CSS custom properties. What changes: the *values* behind element export keys and the manifest's module-path strings (nested, still `dist/`-prefixed, still resolving to shipped files — Spec 045 SC-001 holds).

## R-02 — Storybook layer navigation cannot preserve story IDs in Storybook 10.6.5 (OPERATOR DECISION REQUIRED)

**Facts**: the workspace pins Storybook `10.6.5` (`@storybook/html-vite`); `storybook/.storybook/main.ts` globs `../stories/*.stories.ts`; stories title like `Elements/ocelle-action-row`; the sidebar is built from the story index and grouped by the title path; story IDs are generated from title+name with no supported override; 904 committed baselines in `storybook/baselines/` are keyed `<storyId>--<theme>.png`; tags exist (Storybook ≥ 8.5) and appear as sidebar *filters*, not hierarchy. Storybook's own documentation and community sources confirm hierarchical grouping beyond the title is "not possible out of the box" in 9.x/10.x, and no plugin exists.

**Options**:

- (a) **Tags only**: add a `layer:<atom|molecule|organism|template>` tag to every story; story IDs, titles and baseline keys untouched; the sidebar gains layer *filters* but no layer *hierarchy*. Faithful to "preserve IDs", partial to "navigation reflects the atomic layers".
- (b) **Re-title by layer** (`Atoms/ocelle-button`, ...): real layer navigation; story IDs change; the 904 baseline files are renamed mechanically (keys change, image bytes identical — provable by hash comparison, no re-capture); axe inventory and visual gate keys follow. Changes identity contracts → needs explicit operator approval (the issue's designed path: "present the trade-off for operator approval before altering any identity contract").
- (c) **Defer navigation** to follow-up issue #165 (exists: "title-aware Storybook sidebar (Atomic Design layer grouping) after a Storybook upgrade"): this mission keeps titles and adds nothing; weakest fulfillment of the issue's acceptance criterion.

**Recommendation**: (b) — the mission's stated goal is layer-organized navigation, and the rename is mechanical with a byte-identity proof; (a) is the conservative fallback. The operator chooses; either choice is recorded as a Decision Moment before implementation touches Storybook.

## R-03 — Classification rule and the 53-element inventory

**Rule** (applied to actual responsibility, composition semantics and dependencies; no artificial classification, no splitting):

- **atom** — a small, independently reusable primitive whose composition is native HTML and shared modules only. Attachment (a tooltip rendered beside it) and guarded registration do not promote an element; they are documented.
- **molecule** — a focused functional combination of primitives (including the parents of child-entry compound families and collection wrappers).
- **organism** — a larger coherent functional UI region or component composition (chrome, panels, master–detail, board, canvas, table, bands, overlays' regions).
- **template** — an application-agnostic layout/structural skeleton. The library has exactly one: `ocelle-app-shell`. `ocelle-workflow-board` is a functional region (organism), not an app skeleton; the templates layer is not padded to fill the taxonomy.
- Foundations remain the separate `@ocelle/tokens` and `@ocelle/styles` packages (FR-007/FR-008).

**Inventory** (53 elements; layer = classification; "deps" = element→element edges from the pinned source, § R-04; ambiguous rationales inline):

| Tag | Layer | Deps / rationale |
|---|---|---|
| ocelle-action-row | atom | hosts consumer-provided actions via slots; composes no element (native + shared only) — a primitive row, not a composition |
| ocelle-anchored-popover | atom | floating primitive; placement via shared `anchored-popover-placement` (component-owned, R-05) |
| ocelle-app-shell | template | the application-agnostic skeleton: slots top-bar, context-sidebar, drawer, nav-item into regions |
| ocelle-brand-mark | atom | single mark; shared `rosette` (component-owned) |
| ocelle-breadcrumbs | molecule | focused trail: link primitives + separator, composition native |
| ocelle-button | atom | the canonical primitive; shared `button-description`, `spinner` (component-owned) |
| ocelle-card | atom | slotted header/body region primitive — **ambiguous**: a slotted region could read as organism; kept atom because its composition is consumer-provided slots only (no element composition), and it is independently reusable |
| ocelle-code-block | atom | preformatted primitive in the shared overflow scroll box |
| ocelle-context-sidebar | organism | a screen region: head + nav sections + foot |
| ocelle-copy-field | molecule | field + copy control; composes icon |
| ocelle-data-table | organism | table region: slotted native table + overflow + selection |
| ocelle-dialog | organism | modal region on the shared overlay base |
| ocelle-disclosure | molecule | summary + panel + icon — a focused combination |
| ocelle-drawer | organism | modal side-drawer region on the overlay base |
| ocelle-empty-state | organism | composed region: icon + heading + body slots |
| ocelle-event-timeline | molecule | ordered list of timeline-event children |
| ocelle-evidence-chain | molecule | ordered list of evidence-step children |
| ocelle-evidence-step | atom | child-entry primitive of the chain family |
| ocelle-fact | atom | one label/value display; the library has no label or value primitives to compose — indivisible here |
| ocelle-facts | molecule | collection wrapper of fact children |
| ocelle-form-input | molecule | label + control + message via the shared form-control base |
| ocelle-form-select | molecule | as form-input, native select + icon-svg |
| ocelle-form-textarea | molecule | as form-input |
| ocelle-icon | atom | the icon primitive; public `IconName` type re-exported (shared `icons`, `icon-svg`) |
| ocelle-link | atom | link primitive; shared `link-target` (component-owned) |
| ocelle-list-detail | organism | master–detail region with optional inspector |
| ocelle-listbox | molecule | listbox of option children |
| ocelle-metric | atom | label/value display, as fact |
| ocelle-nav-item | molecule | icon + label + link; attaches tooltip |
| ocelle-nav-pill | atom | single pill link primitive (native + shared composition only) |
| ocelle-notice | organism | feedback region on the shared live announcer |
| ocelle-option | atom | child-entry primitive of the listbox family |
| ocelle-page-header | organism | screen title band region |
| ocelle-personal-rail | organism | dark navigation column region |
| ocelle-pill-tag | atom | state pill; **ambiguous**: attaches ocelle-tooltip (same-layer edge, documented, R-04) — attachment does not promote |
| ocelle-progress | atom | single progress bar |
| ocelle-scroller | atom | horizontal scroll primitive (shared overflow-region) |
| ocelle-section-header | organism | heading band region; shares `card-context` with card |
| ocelle-segment | atom | child-entry primitive of the segmented-choice family |
| ocelle-segmented-choice | molecule | toolbar of segment children |
| ocelle-skip-link | atom | single link primitive |
| ocelle-status-indicator | atom | single dot primitive; shares `status` with pill-tag |
| ocelle-step-indicator | molecule | focused step sequence |
| ocelle-tab | atom | child-entry primitive of the tabs family |
| ocelle-tab-panel | atom | child-entry primitive of the tabs family |
| ocelle-tabs | molecule | tablist of tab + tab-panel children |
| ocelle-timeline-event | atom | child-entry primitive of the event-timeline family; shares `timeline-time` |
| ocelle-tooltip | atom | floating primitive; shares `tooltip-button`/`tooltip-description` (R-05) |
| ocelle-top-bar | organism | chrome region; composes brand-mark + icon |
| ocelle-workflow-board | organism | board region: row of lanes in one scroll box — functional region, not an app skeleton (R-03) |
| ocelle-workflow-canvas | organism | canvas region: nodes + viewport + edit/navigation (shared workflow-canvas-* modules) |
| ocelle-workflow-lane | organism | board family member: a titled column; same-layer with the board by family (documented) |
| ocelle-workflow-node | atom | child-entry primitive of the canvas family |

Counts: atoms 23, molecules 14, organisms 15, templates 1 = 53 ✓.

## R-04 — Dependency graph from the pinned source (static imports, side-effect imports, template composition)

Derived by scanning all 91 `src/*.ts` files for `from "./x.ts"`, `import "./x.ts"` and `<ocelle-*>` template tags:

- **Element→element edges (13, all compound families or attachment)**: app-shell→{context-sidebar, drawer, nav-item, top-bar}; top-bar→{brand-mark, icon}; copy-field→icon; disclosure→icon; event-timeline→timeline-event; evidence-chain→evidence-step; facts→fact; listbox→option; nav-item→tooltip; pill-tag→tooltip; segmented-choice→segment; tabs→{tab, tab-panel}; workflow-canvas→workflow-node.
- **Shared→element edges (1)**: `overlay`→`ocelle-icon` (the overlay base renders the icon's close affordance) — shared→atom, downward; the gate models it through the icon barrel (R-07 ARCH-7).
- **Shared→shared edges (10)**: form-control→{define, live}; icon-svg→icons; lane-count→overflow-region; overlay→{bubble, focusable, naming}; workflow-canvas-{edit,graph,viewport}→workflow-canvas-types. No cycle.
- **Under the R-03 classification every element→element edge is downward or a documented same-layer attachment** (pill-tag→tooltip; workflow-lane↔workflow-board is composition-by-consumer, not an import edge). No upward dependency and no cycle exists at the pinned base — the migration must not introduce any, and the gate proves it.
- **Consumer-provided slots are not edges**: every slotted composition (action-row's actions, card's body, table's rows) is consumer markup; the gate distinguishes this by modeling only source-level imports and template tags inside the package (R-07).
- **`index.ts` imports all 53 elements** — the package root barrel is a compatibility entry point, not a shared-infrastructure edge (R-07 ARCH-6 exempts it explicitly).

## R-05 — Shared-module ownership (38 modules)

**Rule**: a shared module with exactly one element importer and no shared importer becomes component-owned (moved into that component's directory, out of the public surface); everything else stays in `src/shared/` (internal, not exported — the current `index.ts` already exports none of them). `define`/`internals` are registration internals by design; `icons`/`icon-svg` carry the public `IconName` surface; `workflow-canvas-types` is a public type re-export and multi-imported.

- **Component-owned (15)**: anchored-popover-placement→ocelle-anchored-popover; button-description→ocelle-button; spinner→ocelle-button; link-target→ocelle-link; list-detail-measure→ocelle-list-detail; lane-count→ocelle-workflow-lane; rosette→ocelle-brand-mark; shell-compact-sections→ocelle-app-shell; tooltip-description→ocelle-tooltip; workflow-canvas-{edit,graph,navigation,viewport}→ocelle-workflow-canvas.
- **Shared (23)**: bubble, card-context, control, define, focusable, form-control, icon-slot, icon-svg, icons, internals, live, naming, overlay, overflow-region, roving, selection, selection-icon-name, slot-state, status, timeline-time, tiers, tooltip-button, workflow-canvas-types.
- Ambiguities recorded: `timeline-time` (event-timeline + timeline-event, a family) and `tooltip-button` (button + tooltip, a family) are multi-imported → shared, not family-private; `card-context` (card + section-header) → shared.

## R-06 — Barrel API contract

Each component's `index.ts` exports exactly what the root `index.ts` exports for that element today: the element class, plus its public types where the root exports one (`AppShellTier`, `BreadcrumbItem`, `FormInputType`, `IconName` for icon, the workflow-canvas types for workflow-canvas, etc. — the tasks phase enumerates per component from the root barrel and the manifest's export kinds). No internal module (control, overlay, define, …) is re-exported by a component barrel. The root `index.ts` and `browser.ts` keep their positions and content shape (re-pointed at the new module paths), preserving the root-import and browser-bundle contracts.

## R-07 — `gate:architecture` design

**Implementation**: `gates/bin/architecture.ts` (+ `gates/lib/architecture/`), registered in `gates/gates.json` (`id: "architecture"`, `command: "pnpm run gate:architecture"`, repo-tree plant form) and added to `package.json` scripts, the CI gate list and the plant runner. It parses every `packages/elements/src/**/*.ts` with the repository's TypeScript (no new dependency), building: node = file, edge = typed import (value/type/side-effect/re-export) or template tag composition; component = directory under `components/<layer>/<tag>/`.

**Rules** (each with a stable id the findings and plants name):

- ARCH-1 *placement*: a file that is component-owned (element implementation, `<tag>.styles.ts`, component-owned test/scenario/fixture/story) must sit in `components/<layer>/<tag>/`; no component-owned file may sit at a legacy flat path.
- ARCH-2 *barrel*: every component directory has an `index.ts`; the component's public surface is exactly its barrel's exports (+ root barrel re-exports).
- ARCH-3 *downward*: `layer(source) ≥ layer(target)` is forbidden (atoms 1 < molecules 2 < organisms 3 < templates 4); skips allowed.
- ARCH-4 *same-layer*: a same-layer edge requires a documented entry (rationale + family) in the gate's registry file; undocumented → fail.
- ARCH-5 *acyclic*: no cycle in the component graph (any layer).
- ARCH-6 *private imports*: an element module imports another element only through that element's `index.ts` (or the exempt root barrel); a component-owned module is private to its directory.
- ARCH-7 *shared boundary*: `src/shared/` imports no component's private implementation (barrel-only for elements) and no upward-layer component; shared stays out of every barrel's public surface.
- ARCH-8 *registration*: an element module defines exactly its own tag through the shared `define`; a component directory never defines another element's tag; no unintended registration path (side-effect imports of non-barrel element modules).

**Modeling limits (documented in the gate's README + the inventory)**: static TS imports, re-exports, side-effect imports and template-literal tags are modeled; dynamic `customElements.define` outside `define`, runtime reflection, consumer markup/slots and Storybook compositions are outside the package and unmodeled — the gate cannot prove what it does not see, and says so.

**Plants** (representative, each a defective repo-tree copy that must fail with the named rule): `fail-upward` (atom imports molecule), `fail-cycle` (two elements import each other), `fail-undocumented-same-layer` (same-layer edge without registry entry), `fail-private-import` (element imports another's non-barrel file), `fail-placement` (component-owned file at a legacy path), `fail-shared-backdoor` (shared imports a component private), `fail-missing-barrel` (component directory without index.ts), `fail-foreign-registration` (component defines another tag), plus `pass-repository` and `pass-documented-same-layer`. Directory names alone are never evidence: every rule reads content.

## R-08 — Migration ordering

1. **Inventory + gate first, red against the flat tree**: the inventory (R-03/R-04/R-05 tables, machine-checked by a repository test that reconciles inventory ↔ manifest ↔ source) and the gate land first; the gate run on the unmigrated tree fails ARCH-1 for all 53 elements — a red-first proof that the gate is not vacuous, recorded per Principle VIII.
2. **Shared + barrels**: `src/shared/` move and component barrels land (root barrel re-pointed; every public export proven identical by a before/after comparison test).
3. **Component migration**: the 53 moves (sources, styles, owned tests/scenarios/fixtures/stories) in disjoint per-layer batches, each keeping every suite green at its commit; manifest generator recursion, vitest/mutation/test-lint classification, browser harnesses, Storybook imports and gate path patterns updated in the same batch that moves their files (no window where a gate is blind).
4. **Contract proofs**: packed-package tests, manifest equivalence, browser bundle, registration semantics, visual/axe against existing baselines (or renamed keys under R-02(b), byte-identical).
5. **Constitution + docs**: amendment + authoring convention + gate documentation last (rides on the proven architecture).

Within step 3, batches are per Atomic Design layer (atoms → molecules → organisms → templates) so dependency direction makes each batch's import re-pointing locally provable; the tasks phase slices the batches into `[P]`-parallel tasks with disjoint write scopes (op-065 Driver handoff rows for every shared test surface touched).

## R-09 — Test classification after co-location

`vitest.config.ts` projects are path-based: `elements` (`packages/elements/**/*.test.ts` minus node/build/browser/browser-file/touch), `elements-touch` (`test/*.touch.test.ts`), `elements-node`, `elements-build`, `elements-browser`, `elements-browser-file`. Co-located tests move to `packages/elements/src/components/<layer>/<tag>/<tag>.test.ts` (+ `.touch.test.ts`, `.browser.test.ts` per the issue's explicit-suffix requirement for distinct environments); the project includes/excludes are re-expressed over the new paths with the same partition (every test file in exactly one project; the touch exclusion list stays correct). `eslint.test.config.ts` and the test-lint gate's scope follow the same paths. The shared drivers (`test/scenarios/driver*.ts`, `test/commands.ts`, `test/in-process.ts`, `test/live.ts`) stay shared — op-065 ownership rows in the plan's handoff table name every touched member.

## R-10 — Mutation, plants and CI re-pinning

The mutation gate selects changed files by `git diff` against `--base` and shards per file — paths flow through, no code change expected, but: equivalent-mutant records and any record naming `packages/elements/src/<file>` must be re-pinned with evidence (issue FR-024: "meaningful changes are still detected after relocation" — proven by a plant that mutates a moved line and is detected); `gates/plants/**` trees that copy element sources (manifest plants, style-lint plants, storybook plants) move with the new layout; `gates/lib/plant-repo.ts` fixtures that name element paths update. CI (`ci.yml`) gains the architecture gate step + plants shard; no threshold, run policy or coverage changes (FR-024).

## R-11 — Manifest discovery recursion

`packages/elements/scripts/manifest.ts` discovers `readdirSync(src)` + `/^ocelle-[\w-]+\.ts$/` (non-recursive, flat); `gates/bin/manifest.ts` regenerates in-process and maps entries (Spec 045 scenario 4). Both become recursive over `src/components/<layer>/<tag>/`, keeping the generator's `src/<p>.ts → dist/<p>.js` mapping (subdirectories kept — Spec 045 Edge Cases), the definition-export rule, ordering (code point by path) and determinism. The `no-description` finding location (Spec 045 FR-008a) follows the new source paths. `custom-elements.json` regenerates byte-deterministically; `test/node/manifest.test.ts` + `test/build/manifest-paths.test.ts` + `test/build/pack.test.ts` assert the new layout's contracts.

## R-12 — Historical records are immutable

`specs/`, `ops/`, `triage/`, `knowledge/` and every `reviews/` record keep their historical paths and SHAs verbatim (FR-026); the mission's records cite historical paths as history. No bulk rewrite, no re-pin of historical evidence.

## R-13 — Shared test Driver handoff flag (triage record)

The triage record flags shared-harness writes; the op-065/issue-#62 procedure applies: the plan's task handoff names each proposed shared Driver member, browser command registration and owned scenario with its owner, declaration path and companion writes (R-09 rows), compared against peer revisions. This mission runs alone on its branch (no peer mission in flight on this surface), so the comparison is against the pinned base only; the rows are recorded in tasks.md when the tasks phase runs.