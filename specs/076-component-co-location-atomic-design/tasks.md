# Tasks: Component co-location, barrel APIs and Atomic Design boundaries

**Input**: design documents in `specs/076-component-co-location-atomic-design/`, approved at the plan gate on
2026-12-25 (operator-decisions.md entry 7): spec.md (FR-001..FR-029, SC-001..SC-009, US1..US6), plan.md (PD-1,
PD-2, PD-3 decided 2026-12-23, entries 4–6 of operator-decisions.md), research.md (R-01..R-13), data-model.md,
contracts/ (`barrel-api.md`, `architecture-gate.md`, `classification-inventory.md`, `compatibility.md`),
quickstart.md (V-1..V-6). Phase spine = R-08: inventory + gate red-first → shared + barrels → component
migration → contract proofs → constitution + docs last.

**Tests**: required (Principle VIII). Every phase is red-first where a check is added; the architecture gate lands
red against the flat tree (ARCH-1 fails for all 53 elements) with the red proof recorded before any migration
commit. Each phase ends with the affected plants run `node gates/bin/plants.ts -- --affected <phase-base-sha>`
kept in `specs/076-component-co-location-atomic-design/reviews/phase-<N>/plants.md`; a phase never lists plant
shards by number. The phase base SHA is the full SHA recorded by the orchestrator when the phase's first lane is
merged.

**Model routing** (ground rules, standing): Sonnet = well-specified mechanical work; Opus = gate implementation,
contract proofs, re-pins, mutation re-pinning, CI wrappers, bulk-rename verification, every WP review. Routing is
recorded per task (`model:` on each task line) and honoured by the orchestrator.

**Binding consequences** (do not re-decide): PD-1 nested shipped paths (the path-literal re-pins ride with the
tasks that break them, each recorded with the decision id — Errata E-1; the `manifest.test.ts` scenario-4
equality is shape-agnostic and needs no re-pin); PD-2 re-title to `<Layer>/<Component>` + `parameters.__id` pinning
(baseline keys and the axe-exception chain byte-identical; no re-capture); PD-3 stories co-locate
(`@storybook/html-vite` elements devDependency, types only; tsconfig build excludes; ARCH-8 story scoping;
storybook/vitest glob re-pointing). Historical records (`specs/` past missions, `ops/`, `triage/`, review evidence)
keep their historical paths verbatim (FR-026, R-12); the only historical-file edit any task makes is the additive
`architecture` row in `specs/001-repository-foundation/contracts/ci-checks.md` required by the registry check
(T013), never a path rewrite.

---

## Errata

**E-1 (2026-12-27 — operator decision 8; supersedes three approved sentences).** The approved statement
"pack.test.ts is the only test whose assertions change" under the migration — contracts/compatibility.md:13 (C-2),
research.md:7 (R-01) and this file's T014 — is false against the pinned tree. The tests whose assertions change
are `pack.test.ts:49-53` (flat `dist/status.js` + entry literals) + `:70-74` (dialog test — the `dist/overlay.js`
packed literal flips at T004, the `./dist/ocelle-dialog.js` entry literal at T009), `manifest.test.ts:563`
(module-path literal), `:936`/`:976`/`:1036`/`:1061` (form-control superclass references) + `:1310`/`:1343`
(overlay superclass references) + `:2307-2309` (icon exports literals) + `:2326` (workflow-canvas-types
re-export) — the shared-module reference literals that flip at T004 — `build.test.ts:61-101` + the per-element
it() blocks `:103-587` + the tail `:683-730` (import-graph pins; the `./overlay.js`/`./ocelle-icon.js`
references that flip at T004 are at `:146`/`:161`/`:174`; the five `own:` literals at
`:690`/`:705`/`:709`/`:724`/`:728` flip at T004), `tooltip.test.ts:747-748` + `:1093-1094` (the
`import.meta.glob("../src/tooltip-button.ts")` handoff probes flip at T004), `records-pairs.test.ts:15` (the
`../../src/overflow-region.ts` read flips at T004), `build-output.test.ts:27`
(`dist/list-detail-measure.js`), `readme.test.ts:823-825`
+ `:1088` (entry table), plus the PD-1 README entry-table update. The scenario-4 equality
(`manifest.test.ts:2297-2305`) is shape-agnostic (derived from `package.json`) — needs no re-pin. Basis:
reviews/execution/architecture-1.json (ARCH-002) + check-1.json (EXEC-002) + architecture-2.json (ARCH-004)
+ check-2.json (EXEC-004) + orchestrator verification; the operator chose option (a) of operator-decisions.md
entry 8: the plan
bundle stays byte-identical, and this erratum plus the task-local realignment below (every breaking task owns
the re-pin/regeneration for what it breaks — T004 and T009–T012, each re-pin recorded with the PD-1 decision id;
T014 keeps the packed-tarball proof, non-exclusive) is the correction record.

## Phase 1: Inventory and the architecture gate, red-first on the flat tree (R-08 step 1)

**Purpose**: the machine-readable classification inventory and `gate:architecture` land before any move; the gate
is proven non-vacuous by failing ARCH-1 for all 53 elements on the unmigrated tree. The architecture plants do
**not** join `gates/gates.json` here (R-08 step 1 / finding ARCH-1-010: their violations live in the post-migration
layout; registering them early turns the intermediate plants gate red as unintended collateral) — they join in
Phase 3 (T013).

- [ ] T001 model: sonnet — Transcribe the classification inventory as the machine-readable owned-files list the gate consumes: `gates/lib/architecture/inventory.json` (53 entries from research R-03: tag, layer (atoms 24 / molecules 14 / organisms 14 / templates 1), target directory `packages/elements/src/components/<layer>/<tag>/`, owned files incl. R-05's 13 single-owner shared modules with their owning component, shared-deps, element-deps with mechanism + legitimacy (R-04's 18 unique pairs; pill-tag→tooltip the only documented same-layer edge), entry-points, rationale for every ambiguous row, `style-applicability` per the FR-003 rule), plus `packages/elements/src/components/architecture-registry.json` (the ARCH-4 same-layer registry `{ "sameLayer": [ { "from": "ocelle-pill-tag", "to": "ocelle-tooltip", "rationale": ... } ] }` and the ARCH-6 internal-export registry: `setContextSidebarCompact`, `setNavItemPresentation`, `Row`). Depends on: none. Verify counts against the pinned base (53 = 53 manifest modules = 53 tags = 53 sources); any drift is a blocking finding, not a recount (contracts/classification-inventory.md rule 5).
- [ ] T002 model: opus — Red: write the in-process gate-decision tests `gates/test/architecture.test.ts` (and further `gates/test/architecture-*.test.ts` files as needed), the repository's convention for gate decisions (`gates/test/plant-repo.test.ts`): layer ordering function, edge typing (static value/type/side-effect/re-export, template-tag, registration), cycle detection, ARCH-4 registry lookup, ARCH-6 internal-export registry exception (keyed `internalExports`, entries `{ "symbol", "from", "to", "rationale" }` covering exactly `setContextSidebarCompact`, `setNavItemPresentation`, `Row`), ARCH-7 shared boundary (overlay→icon barrel edge legal), ARCH-8 story scoping (story-only defines like `story-row-focus` out of scope), modeled-mechanism limits. Tests fail red against the not-yet-existing gate. Depends on: T001.
- [ ] T003 model: opus — Green: implement `gates/bin/architecture.ts` + `gates/lib/architecture/` (graph builder + rules ARCH-1..ARCH-8 exactly per contracts/architecture-gate.md; parse with the repository's existing TypeScript, no new dependency), add the `gate:architecture` script to `package.json`, and record the red-first proof: run the gate on the unmigrated flat tree, capture the ARCH-1 findings for all 53 elements (exit 1), and keep the transcript in `specs/076-component-co-location-atomic-design/reviews/phase-1/red-gate.md`; the in-process tests of T002 pass against the implementation. Also assert the documented limits are stated in the gate's output/README (FR-012). The ARCH-6 internal-export registry is keyed `internalExports` — entries `{ "symbol", "from", "to", "rationale" }`, the ARCH-4 entry pattern extended with `symbol`, covering exactly `setContextSidebarCompact` (app-shell→context-sidebar), `setNavItemPresentation` (app-shell→nav-item) and `Row` (segmented-choice→segment). Depends on: T002. Phase ends with: `node gates/bin/plants.ts -- --affected <phase-base-sha>` → `reviews/phase-1/plants.md`.

## Phase 2: Shared modules, component barrels and the pinned root surface (R-08 step 2)

**Purpose**: `src/shared/` gets its 23 modules, every component directory gets its `index.ts` barrel re-pointed
from the pinned root barrel, and the root surface is proven identical name-for-name before any element moves.

- [ ] T004 model: sonnet — Move the 23 genuinely shared modules (research R-05) with `git mv` from `packages/elements/src/` to `packages/elements/src/shared/` (bubble, card-context, control, define, focusable, form-control, icon-slot, icon-svg, icons, internals, live, naming, overlay, overflow-region, roving, selection, selection-icon-name, slot-state, status, timeline-time, tiers, tooltip-button, workflow-canvas-types) and re-point every importer (`packages/elements/src/*.ts`, `packages/elements/test/**` where a test imports a shared module directly). The 13 component-owned modules (anchored-popover-placement, button-description, spinner, link-target, list-detail-measure, lane-count, rosette, shell-compact-sections, tooltip-description, workflow-canvas-edit, workflow-canvas-graph, workflow-canvas-navigation, workflow-canvas-viewport) stay put for now — they move with their component in Phase 3. The move breaks pinned literals that T004 owns the re-pins for (Errata E-1; PD-1 decision id recorded on each): `pack.test.ts:49-53` + `:70-74` (flat `dist/status.js` and `dist/overlay.js` packed literals + entry literals; the `./dist/ocelle-dialog.js` entry literal re-pins with T009), `manifest.test.ts:936`/`:976`/`:1036`/`:1061` (form-control superclass references), `:1310`/`:1343` (overlay superclass references), `:2307-2309` (icon-exports) + `:2326` (workflow-canvas-types re-export), `build.test.ts:61-101` + the per-element it() blocks `:103-587` + the tail `:683-730` (import-graph pins; `./overlay.js` references at `:146`/`:161`/`:174`; `own:` literals at `:690`/`:705`/`:709`/`:724`/`:728`), `tooltip.test.ts:747-748` + `:1093-1094` (the `import.meta.glob("../src/tooltip-button.ts")` handoff probes) and `records-pairs.test.ts:15` (the `../../src/overflow-region.ts` read), and T004 regenerates `packages/elements/custom-elements.json` so the committed manifest is not stale under `gates/bin/manifest.ts`'s staleness rule — the re-pin rides in the same task as the break, keeping every suite green at the commit. Depends on: T003 (phase order per R-08).
- [ ] T005 [P] model: sonnet — Red-then-green surface test: add `packages/elements/test/root-surface.test.ts` + fixture `packages/elements/test/fixtures/root-barrel-baseline.json` pinning the 70 root export names (53 classes + 17 types) with their kind (value vs type) from the pinned `packages/elements/src/index.ts` (61 export statements; verify the list against the pinned file before slicing — any drift is a blocking finding, contracts/barrel-api.md invariant 1). The test compares the root barrel's exported names and kinds against the baseline; `packages/elements/test/exports.test.ts` stays unchanged as the runtime (53 class names) guard. Depends on: none (disjoint files; runs in parallel with T004).
- [ ] T006 model: sonnet — Create the 53 component directories `packages/elements/src/components/<layer>/<tag>/` (layers from `gates/lib/architecture/inventory.json`) each with its `index.ts` barrel per contracts/barrel-api.md (element class export + only the public types the pinned root barrel exported for that element — `AppShellTier`, `BreadcrumbItem`, `FormInputType`, `IconName`, `NavPillItem`, `NoticeSize`/`NoticeTone`, `StepIndicatorStep`, the nine `WorkflowCanvas*` — 17 type names in total per contracts/barrel-api.md; no `export *`, no internal module re-export; relative `.ts` specifiers per `rewriteRelativeImportExtensions`), and re-point `packages/elements/src/index.ts` at the barrels (position and content shape unchanged). T005's surface test and `exports.test.ts` pass; the root barrel is still the compatibility entry point (ARCH-6 exemption). Depends on: T004, T005. Phase ends with: `node gates/bin/plants.ts -- --affected <phase-base-sha>` → `reviews/phase-2/plants.md`.

## Phase 3: Component co-location in per-layer batches, then plants and CI (R-08 step 3)

**Purpose**: the 53 moves in disjoint per-layer batches (atoms → molecules → organisms → templates, so dependency
direction makes each batch's import re-pointing locally provable), each keeping every suite green at its commit;
then the architecture plants and the CI/registry join, which R-08 defers to the batch that creates the layout.

- [ ] T007 [P] model: sonnet — Build/test re-pointing that must land BEFORE the first co-location batch: (1) `packages/elements/tsconfig.json` gains `exclude` entries for test/scenario/story/fixture patterns (`**/*.test.ts`, `**/*.scenarios.ts`, `**/*.stories.ts`, `**/fixtures/**` under `src/components/`) — build emit only; the root noEmit typecheck keeps covering those files (PD-3 type-coverage plan); (2) `packages/elements/package.json` gains the `@storybook/html-vite` devDependency (already-pinned workspace version; types only, never shipped) and `pnpm-lock.yaml` records only that added edge (no version changes anywhere); (3) `vitest.config.ts` project includes/excludes re-expressed over the new paths with the same partition — every test file in exactly one project, the touch exclusion list correct for both `packages/elements/test/*.touch.test.ts` and `packages/elements/src/components/**/*.touch.test.ts` (R-09); (4) `eslint.test.config.ts` (and the test-lint gate's path scope, if it names paths) follow the same paths; (5) `storybook/.storybook/main.ts` stories glob extended to also cover `packages/elements/src/components/**/*.stories.ts` (composition stories stay in `storybook/stories/`). Shared test drivers (`packages/elements/test/scenarios/driver*.ts`, `test/commands.ts`, `test/in-process.ts`, `test/live.ts`) stay shared and unchanged (R-09/R-13); a batch needing a new Driver member stops for a plan change, it does not edit the driver. Depends on: T006.
- [ ] T008 [P] model: opus — Manifest recursion + PD-1 re-pins: make `packages/elements/scripts/manifest.ts` and `gates/bin/manifest.ts` discovery recursive over `src/components/<layer>/<tag>/` (and the legacy flat `src/ocelle-*.ts` until the last batch), keeping the `src/<p>.ts → dist/<p>.js` mapping, definition-export rule, code-point ordering and determinism (R-11; the `no-description` finding location follows the new source paths); re-pin `packages/elements/test/build/manifest-paths.test.ts` only where it names the old shape (the `manifest.test.ts` scenario-4 entry-mapping equality is shape-agnostic — derived from `package.json` — and needs no re-pin, Errata E-1; `manifest.test.ts`'s path literals are re-pinned by T004 and T009–T012 with the PD-1 decision id); regenerate `packages/elements/custom-elements.json` (`pnpm --filter @ocelle/elements run manifest`, twice, byte-identical after the second run; never hand-edit it). Depends on: T006 (disjoint files; runs in parallel with T007).
- [ ] T009 model: opus — Atoms batch (24 elements per the inventory): move each atom's implementation, `<tag>.styles.ts` where the inventory says `styled` (FR-003: Lit `css` template moves verbatim, composition/ordering/specificity/token references and the `@media (forced-colors: active)` blocks preserved), owned tests with explicit environment suffixes (`.test.ts` / `.touch.test.ts` / `.browser.test.ts`), scenario bodies, helpers, fixtures and stories into `packages/elements/src/components/atoms/<tag>/`; move the atom-owned single-owner shared modules (anchored-popover-placement, button-description, spinner, link-target, rosette, tooltip-description, shell-compact-sections is app-shell/templates — only atoms land here: anchored-popover-placement, button-description, spinner, link-target, rosette, tooltip-description); re-point cross-element imports through the declared barrels; re-title the moved stories to `Atoms/<Component>` with `parameters.__id` pinned to the current generated id (PD-2); update `packages/elements/package.json` export VALUES for the 24 atom entries to `./dist/components/atoms/<tag>/<tag>.js` (keys unchanged, PD-1); update the `gates/plants/**` trees that copy moved element sources (manifest, style-lint, storybook-build plants) in the same batch; re-pin in the same batch (PD-1 decision id, Errata E-1): the `pack.test.ts` entry/published/packed-list literals for the 24 atoms, the `manifest.test.ts:563` element-path literal, the `build.test.ts` import-graph specifier literals for the moved atoms, the `entry-dialog.test.ts` icon-import re-point (icon moves here; assertions unchanged) and the `readme.test.ts:823-825`/`:1088` entry-table rows with the README entry table; regenerate the manifest; every suite green at the commit, including C-6's packed-set assertion (T014 adds it; until then run `pnpm pack --dry-run` and confirm no test/story path ships). Depends on: T007, T008.
- [ ] T010 model: sonnet — Molecules batch (14 elements), same shape as T009 for `components/molecules/`, re-titles `Molecules/<Component>` + `__id` pinning, export values `./dist/components/molecules/<tag>/<tag>.js`, plants trees for moved sources, the batch's E-1 re-pins (pack.test.ts + manifest.test.ts + build.test.ts literals, readme entry-table rows; PD-1 id), manifest regenerated, every suite green. Depends on: T009 (layer order per R-08).
- [ ] T011 model: sonnet — Organisms batch (14 elements), same shape for `components/organisms/`, including workflow-canvas's four owned shared modules (workflow-canvas-edit/graph/navigation/viewport), list-detail-measure and lane-count; re-titles `Organisms/<Component>` + pinning; export values `./dist/components/organisms/<tag>/<tag>.js`; plants trees; the batch's E-1 re-pins (pack.test.ts + manifest.test.ts + build.test.ts literals, the `build-output.test.ts:27` `dist/list-detail-measure.js` literal, readme entry-table rows; PD-1 id); manifest regenerated; suites green. Depends on: T010.
- [ ] T012 model: sonnet — Templates batch (the single element ocelle-app-shell), same shape for `components/templates/`, including shell-compact-sections; re-title `Templates/<Component>` + pinning; export value `./dist/components/templates/ocelle-app-shell/ocelle-app-shell.js`; the batch's E-1 re-pins (pack.test.ts + manifest.test.ts + build.test.ts literals, readme entry-table rows; PD-1 id); delete the last legacy flat `packages/elements/src/ocelle-*.ts` so ARCH-1's leftover-module condition is empty; manifest regenerated; suites green. Depends on: T011.
- [ ] T013 model: opus — Architecture plants + registry/CI join (R-08 step 1's deferred batch): create `gates/plants/architecture/` with the 13 plants of contracts/architecture-gate.md (`pass-repository`, `pass-documented-same-layer`, `pass-shared-to-element-barrel`, `pass-internal-export-registry`, `fail-upward`, `fail-cycle`, `fail-undocumented-same-layer`, `fail-private-import`, `fail-placement`, `fail-shared-backdoor`, `fail-missing-barrel`, `fail-foreign-registration`, `fail-leftover-owned-test`; each `fail-*` copy carries exactly one planted violation and its `plant.json` pins the rule id); add the `architecture` entry to `gates/gates.json` (`plantForm: "repo-tree"`, plant command `node gates/bin/architecture.ts --root {root}`), to the FR-020 list in `gates/lib/registry.ts`, to `.github/workflows/ci.yml` as a gate job + the plants shard plan, the additive `architecture` row of `specs/001-repository-foundation/contracts/ci-checks.md` (row addition only — no historical path rewrite, FR-026), `gates/lib/plant-repo.ts` fixtures naming element paths, the plant-count pin in `gates/test/plant-runner.test.ts`, and the `gates/README.md` gate/plant rows. The gate must now exit 0 on the migrated tree (SC-002) and every plant must judge as expected. Depends on: T012, T008. Phase ends with: `node gates/bin/plants.ts -- --affected <phase-base-sha>` → `reviews/phase-3/plants.md`.

## Phase 4: Contract proofs C-1..C-6 (R-08 step 4)

**Purpose**: prove the consumer-invisible contract on the migrated candidate: entry points and registration,
manifest equivalence, test/story inventory equivalence, quality gates, supply chain.

- [ ] T014 model: opus — C-1 + C-6: extend `packages/elements/test/build/pack.test.ts` (non-exclusive: the PD-1 literal re-pins rode with T004 and the T009–T012 batches per Errata E-1, each recorded with the PD-1 decision id) — resolve every export specifier from the packed tarball; assert the pinned per-entry registered-tag set (composite entries register exactly what the pinned base registers — `entry-dialog.test.ts` pins dialog+icon "and no other", its icon-import re-pointed by T009 when icon moves); add the second-copy proof (pack the candidate, install the tarball into a temp directory, import each element module from the tarball copy AND from the source tree, assert `customElements.get` resolves for both with no throw — a real second copy, never an ESM cache hit); add C-6's shipped-set assertion (the packed listing contains no test/scenario/story/test-only-helper path; `files` unchanged; devDependencies absent from the listing). `define.test.ts` stays as the unit-level guard. Depends on: T013.
- [ ] T015 model: opus — C-2 completion + inventory reconciliation: add `packages/elements/test/node/inventory.test.ts` reconciling `gates/lib/architecture/inventory.json` against the tree and the manifest in all five completeness directions (contracts/classification-inventory.md: inventory→tree, tree→inventory, manifest reconciliation 53=53, graph reconciliation against R-04's 18-unique-pair set with registry entries for same-layer edges, count invariant); confirm `test/build/manifest-paths.test.ts` resolves every nested manifest path against the packed list and `gate:manifest` passes with the new source locations. Depends on: T014 (shares the packed-build fixture helper; run in order).
- [ ] T016 [P] model: opus — C-3: add `packages/elements/test/node/test-mapping.test.ts` + fixture `packages/elements/test/fixtures/pre-migration-test-inventory.json` (every pre-migration test file, case name and execution environment, captured from the pinned base): reconcile name-for-name against the post-migration tree, asserting nothing is skipped, weakened, deleted or silently undiscovered and every file lands in exactly one vitest project (SC-006). Depends on: T013.
- [ ] T017 [P] model: opus — C-4: story identity and visuals — add the story-index comparison test (ids/counts/variants byte-identical; titles changed only per PD-2), the baseline hash comparison for all 904 committed baselines (keys `<storyId>.<theme>.png` unchanged; no re-capture), the axe-exception-chain resolution proof (122 of 132 `elements-ocelle-*` entries resolve; no stale/unrecorded-exception findings), and the before/after css-template equivalence check keyed by tag covering the forced-colours media blocks and the `@cssprop` sets (FR-003/C-4); run `gate:storybook-build`, `gate:visual` (both engines, unchanged committed baselines) and `gate:axe`. Depends on: T013.
- [ ] T018 [P] model: opus — R-10 mutation re-pinning: re-point `vitest.mutation.config.ts` / `vitest.mutation.elements.config.ts` / `stryker.config.json` mutate globs over the new paths; re-pin every equivalent-mutant record naming a moved file with evidence (reason kept, line correct at the new location — records are never blanket-exempted, FR-024); prove meaningful changes are still detected after relocation with a scoped `pnpm run gate:mutation -- --base <phase-base-sha> --files <a moved element source>` run on the candidate (mutant identities, outcomes, exit verdict attached to `reviews/phase-4/`); confirm the mutation diff selection resolves changed lines to the right shards over moved paths. Depends on: T013.
- [ ] T019 model: opus — C-5: full quality-gate sweep on the final candidate: run every gate of SC-008 (typecheck, lint, style-lint, test-lint, unit/interaction tests, manifest, prefix, contrast, brand-rules, CSP, Storybook build, visual, axe, mutation, plants full run, pins, config-copies, sandbox-paths, signoff, architecture) plus quickstart V-1..V-6; confirm the diff touches nothing under `packages/tokens/` or `packages/styles/` (FR-007 — a no-change constraint proven by diff scope); confirm no threshold, run-policy or coverage change anywhere (FR-024) and `pnpm-lock.yaml` carries only the T007 devDependency edge; keep receipts in `reviews/phase-4/`. Depends on: T014, T015, T016, T017, T018. Phase ends with: full `pnpm run gate:plants` (not `--affected`) → `reviews/phase-4/plants.md`.

## Phase 5: Constitution amendment, documentation and the PR package (R-08 step 5)

**Purpose**: the governance record and documentation ride on the proven architecture; the PR package compiles the evidence.

- [ ] T020 model: sonnet — Propose the constitutional amendment: add the principle "Component Co-location, Encapsulation and Atomic Design Boundaries" to `.specify/memory/constitution.md` as a MINOR amendment (one principle + rationale; no existing principle or gate threshold changed; FR-017), recorded as a Decision Moment pending explicit operator approval. HAND-BACK: the orchestrator stops here for the operator's approval before Phase 5 continues to merge. Depends on: T019.
- [ ] T021 model: sonnet — Documentation: the new-component authoring convention (one directory per element under `src/components/<layer>/<tag>/`, barrel = public interface, `<tag>.styles.ts` per the FR-003 rule, co-located owned tests/stories with PD-2 `__id` pinning, shared modules in `src/shared/`) in the repository's docs; the gate's README section stating modeled mechanisms and limits (FR-012); CHANGELOG entries per the repository's convention. Depends on: T020.

**T021 watch (2026-12-28 re-pin sweep)**: `packages/elements/test/node/readme.test.ts:62` (define fragment) + `:282` (overflow-region fragment) assert README fragments naming `src/define.ts` / `src/overflow-region.ts`; they do NOT flip at T004 — they flip AT T021 if T021 rewrites the README body's internal-module mentions (the shared-file protocol assigns `packages/elements/README.md` to T021); T021 owns those two re-pins (PD-1 id).
- [ ] T022 model: opus — PR package (FR-028/FR-029): compile the mission PR body materials — migration inventory, architecture decisions (PD-1/2/3 + decision moments), before/after API/test/story evidence, gate receipts (C-1..C-5), unresolved findings, and the explicit compatibility statement; the draft PR targets `workflow/design-evidence-and-execution-review`, contains only this mission's changes, is never merged by an agent, and carries reviewable signed-off commits. HAND-BACK: opening the PR, pushing and any squash merge are orchestrator/operator actions. Depends on: T021. Phase ends with: `node gates/bin/plants.ts -- --affected <phase-base-sha>` → `reviews/phase-5/plants.md`.

---

## Dependencies and execution order

- **Phase order** (R-08): 1 → 2 → 3 → 4 → 5; no phase starts before its predecessor's plants receipt exists.
- **Within Phase 1**: T001 → T002 → T003 strictly (red-first: the T002 tests fail before T003's implementation exists).
- **Within Phase 2**: T004 ∥ T005 ([P], disjoint files); T006 after both.
- **Within Phase 3**: T007 ∥ T008 ([P], disjoint files) before the batches; T009 → T010 → T011 → T012 strictly (layer order makes import re-pointing locally provable; each batch green at its commit); T013 after T012.
- **Within Phase 4**: T014 → T015 in order (shared packed-build fixture); T016, T017, T018 are [P] with T014 (disjoint files); T019 last.
- **Within Phase 5**: T020 → T021 → T022.
- The execution contract (`execution-contract.json`) mirrors these as `dependsOn`/`requires`/`establishes`/`writes` per task; write paths are declared literally (both sides of every move), generated results (`custom-elements.json`, regenerated manifest plants' copies) are owned by the regenerating task.

## Lane mapping (task → lane; lanes are disjoint by owned files)

Lanes materialise as worktrees `.worktrees/076-component-co-lane-<x>` (one lane per task; the tasks phase finalises `lanes.json` from this table).

| Lane | Task | Owned files (exclusive unless listed in the shared-file protocol) |
|---|---|---|
| a | T001 | `gates/lib/architecture/inventory.json`, `packages/elements/src/components/architecture-registry.json` |
| b | T002 | `gates/test/architecture*.test.ts` |
| c | T003 | `gates/bin/architecture.ts`, `gates/lib/architecture/` (except inventory.json), `package.json` (script key only), `specs/076-component-co-location-atomic-design/reviews/phase-1/` |
| d | T004 | `packages/elements/src/shared/**` (the 23 moved modules), importer re-points in `packages/elements/src/*.ts`, `packages/elements/test/**` (import lines + the E-1 literal re-pins: `test/build/pack.test.ts:49-53` + `:70-74`, `test/node/manifest.test.ts:936`/`:976`/`:1036`/`:1061`/`:1310`/`:1343`/`:2307-2309`/`:2326`, `test/build/build.test.ts:61-101` + `:103-587` + `:683-730`, `test/tooltip.test.ts:747-748` + `:1093-1094`, `test/node/records-pairs.test.ts:15`), `packages/elements/custom-elements.json` (regenerated) |
| e | T005 | `packages/elements/test/root-surface.test.ts`, `packages/elements/test/fixtures/root-barrel-baseline.json` |
| f | T006 | `packages/elements/src/components/<layer>/<tag>/index.ts` (53 barrels), `packages/elements/src/index.ts` |
| g | T007 | `packages/elements/tsconfig.json`, `packages/elements/package.json` (devDependencies key), `pnpm-lock.yaml`, `vitest.config.ts`, `eslint.test.config.ts`, `storybook/.storybook/main.ts` |
| h | T008 | `packages/elements/scripts/manifest.ts`, `gates/bin/manifest.ts`, `packages/elements/test/node/manifest.test.ts`, `packages/elements/test/build/manifest-paths.test.ts`, `packages/elements/custom-elements.json` (regenerated) |
| i | T009 | `packages/elements/src/components/atoms/**`, deleted `packages/elements/src/ocelle-<atom>.ts` + atom-owned shared modules, `storybook/stories/<atom>.stories.ts` (deleted/moved), `packages/elements/test/**` atom-owned tests (moved), `packages/elements/package.json` (24 atom export VALUES), the batch's E-1 re-pins — `packages/elements/test/build/pack.test.ts` (entry/published/packed-list literals), `packages/elements/test/node/manifest.test.ts` (`:563` element-path literal), `packages/elements/test/build/build.test.ts` (import-graph specifier literals), `packages/elements/test/entry-dialog.test.ts` (icon-import re-point), `packages/elements/test/node/readme.test.ts` + `packages/elements/README.md` (entry-table rows), PD-1 id — `gates/plants/{manifest,style-lint,storybook-build}/**` atom trees, `packages/elements/custom-elements.json` (regenerated), `specs/076-component-co-location-atomic-design/reviews/phase-3/` |
| j | T010 | same shape as lane i for `components/molecules/**` (14) |
| k | T011 | same shape as lane i for `components/organisms/**` (14, incl. workflow-canvas-*, list-detail-measure and lane-count owned modules) + `packages/elements/test/build/build-output.test.ts:27` re-pin |
| l | T012 | same shape as lane i for `components/templates/**` (1, incl. shell-compact-sections) + deletion of the last legacy flat modules |
| m | T013 | `gates/plants/architecture/**`, `gates/gates.json`, `gates/lib/registry.ts`, `.github/workflows/ci.yml`, `specs/001-repository-foundation/contracts/ci-checks.md` (additive row), `gates/lib/plant-repo.ts`, `gates/test/plant-runner.test.ts`, `gates/README.md` |
| n | T014 | `packages/elements/test/build/pack.test.ts` (second-copy + shipped-set proofs; non-exclusive), `specs/076-component-co-location-atomic-design/reviews/phase-4/` |
| o | T015 | `packages/elements/test/node/inventory.test.ts` |
| p | T016 | `packages/elements/test/node/test-mapping.test.ts`, `packages/elements/test/fixtures/pre-migration-test-inventory.json` |
| q | T017 | `packages/elements/test/node/story-identity.test.ts`, `packages/elements/test/node/style-equivalence.test.ts` (new C-4 tests), `specs/076-component-co-location-atomic-design/reviews/phase-4/` (C-4 receipts) |
| r | T018 | `vitest.mutation.config.ts`, `vitest.mutation.elements.config.ts`, `stryker.config.json`, equivalent-mutant records in moved sources (Stryker disable lines), `specs/076-component-co-location-atomic-design/reviews/phase-4/` (mutation receipts) |
| s | T019 | read-only sweep + `specs/076-component-co-location-atomic-design/reviews/phase-4/` receipts (empty writes elsewhere) |
| t | T020 | `.specify/memory/constitution.md` |
| u | T021 | repository docs (authoring convention), `gates/README.md` (gate limits section), `packages/elements/CHANGELOG.md` |
| v | T022 | `specs/076-component-co-location-atomic-design/reviews/` (PR package materials) |

Lanes i–l never run concurrently (sequential dependencies); where lanes touch a shared file, the protocol table
below assigns the edit window.

## Shared-file protocol (owner → editor → allowed edit)

Files more than one task touches. Each entry names ONE owner; every other task's edits to that file are an
allowance recorded by the orchestrator at merge time (`OC_ALLOW`), never an unowned write.

| File | Owner (allowed edit) | Other editors and allowed edit |
|---|---|---|
| `package.json` (repository root) | T003 (`gate:architecture` script key only) | none |
| `packages/elements/package.json` | T007 (`devDependencies` key only) | T009/T010/T011/T012: only the export VALUES of their own layer's entries, in their sequential window (keys never change) |
| `packages/elements/tsconfig.json` | T007 (exclude patterns) | none |
| `pnpm-lock.yaml` | T007 (the `@storybook/html-vite` devDependency edge only) | none |
| `vitest.config.ts` | T007 (project includes/excludes over old+new paths) | none (batches must not need edits — globs already cover `src/components/**`; if a batch finds otherwise, it stops for a plan change) |
| `eslint.test.config.ts` | T007 | none |
| `storybook/.storybook/main.ts` | T007 (stories glob) | none |
| `storybook/stories/**` | T009–T012 (move/re-title their layer's stories; composition stories are never touched) | none |
| `packages/elements/src/index.ts` | T006 (re-point at barrels) | none after T006 |
| `packages/elements/src/browser.ts` | none expected (imports `./index.ts`; position unchanged) | if a batch finds an edit necessary, it stops for a plan change |
| `packages/elements/scripts/manifest.ts` | T008 (recursive discovery) | none |
| `gates/bin/manifest.ts` | T008 (recursive discovery + finding locations) | none |
| `packages/elements/custom-elements.json` | generated — regenerate-not-merge | T004, T008, T009, T010, T011, T012 each regenerate after their moves; the file is never hand-edited or merge-conflict-resolved |
| `gates/gates.json` | T013 (`architecture` entry) | none |
| `gates/lib/registry.ts` | T013 (FR-020 list) | none |
| `.github/workflows/ci.yml` | T013 (architecture job + plants shard) | none |
| `gates/plants/**` | T013 (new `architecture/` trees) | T009–T012: only the trees that copy their layer's moved element sources (manifest, style-lint, storybook-build plants), updated in the same batch that moves those files |
| `gates/bin/plants.ts` (registry) | none | — |
| `vitest.mutation.config.ts`, `vitest.mutation.elements.config.ts`, `stryker.config.json` | T018 (globs + record re-pins) | none |
| `packages/elements/test/build/pack.test.ts` | T004 (E-1 re-pins `:49-53` + the `:70-74` overlay literal), T009–T012 (their batch's entry/published/packed-list literals, PD-1 id), T014 (second-copy + shipped-set proofs; non-exclusive) | none |
| `packages/elements/test/node/manifest.test.ts` | T004 (E-1 re-pins `:936`/`:976`/`:1036`/`:1061`/`:1310`/`:1343`/`:2307-2309`/`:2326`), T008 (only where they name the old shape), T009–T012 (element-path literals, PD-1 id) | none |
| `packages/elements/test/build/build.test.ts` | T004 (import-graph pins `:61-101` + `:103-587` + `:683-730`), T009–T012 (their layer's specifier literals, PD-1 id) | none |
| `packages/elements/test/tooltip.test.ts` | T004 (the `:747-748` + `:1093-1094` tooltip-button glob probes, PD-1 id) | none |
| `packages/elements/test/node/records-pairs.test.ts` | T004 (the `:15` overflow-region read re-point, PD-1 id) | none |
| `packages/elements/test/node/readme.test.ts` | T009–T012 (their layer's entry-table rows, PD-1 id) | none |
| `packages/elements/README.md` | T021 (documentation) | T009–T012: only their layer's entry-table rows (PD-1), in their sequential window |
| `packages/elements/test/exports.test.ts` | none (unchanged; runtime guard) | none |
| `packages/elements/test/entry-dialog.test.ts` | T009 (icon-import re-point when icon moves; assertions unchanged) | none |
| `packages/elements/test/commands.ts`, `test/scenarios/driver*.ts`, `test/in-process.ts`, `test/live.ts` | none (shared drivers stay shared, R-09/R-13) | a batch needing a new Driver member stops for a plan change |
| `specs/001-repository-foundation/contracts/ci-checks.md` | T013 (additive `architecture` row only) | no task may rewrite historical paths here (FR-026) |

## Hand-back points (agent stops; orchestrator or operator acts)

1. **T020 → operator**: constitutional amendment approval (MINOR; explicit operator approval is the gate, FR-017).
2. **T022 → orchestrator/operator**: push the mission branch, open the draft PR targeting `workflow/design-evidence-and-execution-review`, project-board update, and the squash merge after green. Agents never `gh`-write, never merge, never push.
3. **Any phase → operator (stop-and-ask)**: pin drift off `14bf265d` (FR-028); an unavoidable public or shipped-path change not covered by PD-1/2/3 (spec US3-3); a classification the inventory cannot justify (design change — reopens the plan gate, not a task-local fix); a Storybook identity conflict `parameters.__id` cannot resolve (FR-014); a shared Driver member change (R-13); a gate threshold or run-policy change would be needed (forbidden, FR-024).
4. **Design-stage folds**: pre-authorized (operator-decisions.md entry 3); implementation-phase folds keep their own per-fold gate question.

## Implement-phase orchestration rules

- **Merge order** = the lane order above with dependencies honoured: `claim.sh` merges every transitive dependency lane into the claiming lane; the orchestrator merges, agents never do.
- **Lane materialisation**: one worktree per lane under `.worktrees/076-component-co-location-atomic-design-lane-<x>`; sequential lanes (i→j→k→l, T014→T015) materialise only when their predecessor's lane is merged.
- **Key check at merge**: `ocelle-implement/scripts/keycheck.sh` over the staged diff — no `/home/<user>` paths, no personal emails, no `PRIVATE KEY`; scope check against the lane's `owned_files` plus recorded allowances.
- **Regenerate-not-merge**: `custom-elements.json` and every regenerated plants copy is produced by its owning task's generation step (`pnpm --filter @ocelle/elements run manifest`), never merged or hand-resolved.
- **Red/green per phase**: the story extension's scripts (`.specify/extensions/story/scripts/`: `base.sh`, `scaffold.sh`, `red.sh`, `tdd-check.sh`) record each phase's red commit before its green; T002's failing gate tests are Phase 1's red proof, recorded with T003's red-gate transcript.
- **Reviews**: every WP gets an independent Opus reviewer (reviewer-renata) that re-runs the proofs itself; rejected WPs go back to the same implementer; three rejections escalate to the arbiter on Opus.
- **History fold**: one planning commit, then one commit per WP; keep a local backup ref of the pre-fold head; the rebuilt tree must be byte-identical (`git diff <old> <new>` empty).

## Operator steps (not tasks)

- Approve the constitutional amendment (T020 hand-back).
- Approve the draft PR and authorize the squash merge; update the `main` ruleset check list if the new `architecture` check name must be required there (GitHub settings — orchestrator/operator only).
- Answer any stop-and-ask above (pin drift, unavoidable public change, classification conflict, Storybook identity conflict).

## Post-merge follow-ups (documented; not tasks — only possible after the squash merge)

- Issue #165 (native Storybook grouping) stays open per PD-2.
- PR #164's `076-*` prefix collision is #164's to resolve (triage record, operator-decisions.md entry 1).
- Any non-blocking review findings routed to a deferred planning batch.

## Regression-coverage notes (re-pinned / changed assertions)

- **E-1 re-pin surface (T004, T009–T012)** — `pack.test.ts:49-53` + `:70-74` (overlay literal at T004; dialog entry literal at T009), `manifest.test.ts:563` + `:936`/`:976`/`:1036`/`:1061`/`:1310`/`:1343`/`:2307-2309`/`:2326`, `build.test.ts:61-101` + `:103-587` + `:683-730` (overlay/icon refs `:146`/`:161`/`:174`; `own:` literals `:690`/`:705`/`:709`/`:724`/`:728`), `tooltip.test.ts:747-748`/`:1093-1094` (tooltip-button glob probes), `records-pairs.test.ts:15` (overflow-region read), `build-output.test.ts:27`, `readme.test.ts:823-825`/`:1088` + the README entry table: each re-pin rides with the task that breaks it, PD-1 decision id recorded (Errata E-1); the scenario-4 equality needs no re-pin.
- **`pack.test.ts` (PD-1)** — varies: the `entry` literal (`./dist/ocelle-<tag>.js` → `./dist/components/<layer>/<tag>/<tag>.js`) and the `published` manifest-path comparison; fixed: the 53 export keys, `published: true`, registration semantics. New assertions (second-copy resolution, per-entry registered-tag set, C-6 shipped-set) catch: an export value pointing at a non-shipped path, a lost side-effect registration (e.g. dialog's transitive icon registration), and any test/story path leaking into `files`.
- **`manifest.test.ts` scenario-4 (PD-1)** — shape-agnostic (derived from `package.json`; Errata E-1): no re-pin needed; fixed: the equality itself, 53 declarations, determinism. Catches: a divergence between `package.json` export values and the regenerated manifest paths.
- **`exports.test.ts`** — unchanged; the fixed runtime guard (53 class names, code-point order) that catches any name lost or added at the root barrel while T005's new baseline test catches value/type-kind drift the runtime guard cannot see.
- **`entry-dialog.test.ts`** — varies: only its import path; fixed: dialog+icon "and no other". Catches: an unintended registration path introduced by the move (ARCH-8's runtime counterpart).
- **vitest project include/exclude (T007)** — varies: path globs; fixed: the partition (every test file in exactly one project, touch exclusions correct). Catches: a relocated test silently running in the wrong environment or not at all — T016's mapping test is the independent guard.
- **storybook glob + `parameters.__id` (PD-2/PD-3)** — varies: story titles (`<Layer>/<Component>`), import paths; fixed: story ids, variants, states, the 904 baseline keys and the axe-exception chain. T017's index/baseline/hash comparisons catch: an id that drifts (which would orphan baselines and axe exceptions).
- **Mutation re-pins (R-10)** — varies: record line numbers and config globs; fixed: every record's mutator + reason and the 100% thresholds. T018's scoped mutation run catches: a moved line losing its detection (the exact FR-024 regression).
- **Gate red-first proof (T002/T003)** — the ARCH-1 ×53 red run on the flat tree is the non-vacuity proof for placement; T013's 13 plants are the non-vacuity proof for the remaining rules; directory names are never evidence (every rule reads content).

## Red/green discipline (Principle VIII)

1. Phase 1 lands the gate RED on the unmigrated tree: T002's in-process tests fail first; T003 records the ARCH-1 ×53 red transcript (`reviews/phase-1/red-gate.md`) before any migration commit.
2. Phase 3's tsconfig excludes and config re-points (T007/T008) land BEFORE the first co-location batch; every batch keeps all suites green at its commit — no window where a gate is blind.
3. Every new check has its red evidence recorded with the phase's `reviews/phase-<N>/` materials; the affected plants run closes every phase (`node gates/bin/plants.ts -- --affected <phase-base-sha>`; Phase 4 closes with the full run).

## Traceability (FR/SC → tasks)

| Requirement | Tasks |
|---|---|
| FR-001, FR-004 | T006, T009–T012, T015 |
| FR-002 | T006, T002/T003 (ARCH-2) |
| FR-003 | T009–T012 (verbatim style move), T017 (css equivalence) |
| FR-005 | T004 (shared home), T003 (ARCH-6/ARCH-7) |
| FR-006 | T004, T009–T012 (ownership per inventory), T001 |
| FR-007 | no task changes tokens/styles — proven by T019's diff-scope check |
| FR-008, FR-013 | T001, T015 |
| FR-009, FR-010, FR-011, FR-012 | T002/T003 (ARCH-3/4/5/7 + documented limits), T001 |
| FR-014 | T007 (glob), T009–T012 (re-title + pin), T017 |
| FR-015, FR-016 | T002/T003, T013 |
| FR-017 | T020 |
| FR-018, FR-019 | T005/T006 (surface), T014 |
| FR-020 | T008, T014 |
| FR-021 | T017 (axe/visual), T019 (CSP gate) |
| FR-022 | T009–T012 (pinning), T017 |
| FR-023 | T016, T009–T012 |
| FR-024 | T018, T013 (plants), T019 |
| FR-025 | T007 (excludes/devDep), T014 (shipped-set) |
| FR-026 | T013 (additive ci-checks row only); R-12 — no bulk rewrite task exists |
| FR-027 | T007, T008, T013, T018 |
| FR-028, FR-029 | orchestration rules + hand-back points; T022 |
| SC-001 | T015 |
| SC-002 | T003, T013 (green on migrated tree) |
| SC-003 | T013 |
| SC-004 | T014 |
| SC-005 | T008, T014/T015 |
| SC-006 | T016 |
| SC-007 | T017 |
| SC-008 | T019 |
| SC-009 | T020, T021 |
