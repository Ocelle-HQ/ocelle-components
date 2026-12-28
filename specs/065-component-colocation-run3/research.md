# Research: Component Co-location, Encapsulation and Atomic Design Boundaries

Phase 0 output of `/speckit-plan`. Every decision cites the pinned base `d59b3e4522d0992802f75085d20fd26534e5475f`.
Unknowns resolved here; feasibility proofs for high-risk empirical claims are recorded in
`design-assurance.json` (planner, mode=assurance-prepare) with receipts under `contracts/probe-evidence/`.

## Baseline facts (measured at the pinned base)

- 53 custom elements: 53 `packages/elements/src/ocelle-*.ts` modules = 53 manifest modules = 53 tagged
  declarations in `packages/elements/custom-elements.json` (verified by count).
- 18 element→element `from` import edges across 13 importer modules, plus one shared→component side-effect
  import (`src/overlay.ts` → `./ocelle-icon.ts`, the registration edge behind finding F2); the rest of the graph is element→shared-module
  (`src/define.ts`, `naming.ts`, `selection.ts`, `roving.ts`, `control.ts`, `icon-slot.ts`, `focusable.ts`, `icon-svg.ts`,
  `icons.ts`, `slot-state.ts`, `internals.ts`, `overflow-region.ts`, `form-control.ts`, `status.ts`,
  `overlay.ts`, `tooltip-button.ts`, `tooltip-description.ts`, `bubble.ts`, `button-description.ts`,
  `card-context.ts`, `shell-compact-sections.ts`, `lane-count.ts`, `link-target.ts`,
  `list-detail-measure.ts`, `timeline-time.ts`, `spinner.ts`, `tiers.ts`, `rosette.ts`, `live.ts`,
  `selection-icon-name.ts`, `workflow-canvas-{types,edit,graph,navigation,viewport}.ts`) and `lit`.
- Compound families with direct child imports: tabs→tab/tab-panel, facts→fact, event-timeline→timeline-event,
  evidence-chain→evidence-step, listbox→option, segmented-choice→segment, workflow-canvas→workflow-node;
  compositions: app-shell→context-sidebar/drawer/nav-item/top-bar, top-bar→brand-mark/icon,
  copy-field→icon, disclosure→icon, nav-item→tooltip, pill-tag→tooltip.
- Public surface contracts: `packages/elements/package.json` exports map — `.` plus 53 individual
  `./ocelle-*.js` entries plus `./browser.js` and `./custom-elements.json`, all mapping to `./dist/...`
  paths; spec 045 (`specs/045-manifest-dist-paths/spec.md`) requires every manifest module path to be
  `dist/<name>.js` and equal to the entry-point target; `src/browser.ts` bundles to
  `dist/browser/ocelle-elements.js` (public by file path); `src/index.ts` exports every element class (plus
  selected types) and defines every element through registration side effects.
- Test layout: `packages/elements/test/` holds 175 top-level `*.test.ts` (in-process `elements` project;
  `*.touch.test.ts` rows run in `elements-touch`), 63 `test/scenarios/*.ts` bodies, and `test/{node,build,browser,browser-file}/`
  (78 files) for the manifest/brand/readme/browser-build node tests, the real-tool build tests, the strict-CSP
  fixture suites and the file: suite. Shared harness: `test/commands.ts`, `test/in-process.ts`,
  `test/scenarios/driver.ts`, `test/browser/driver.ts`, `test/live.ts`, `test/animations.ts`, `test/announcer-rules.ts`.
- Vitest projects classify tests by path: `elements` includes `packages/elements/**/*.test.ts` excluding
  `test/{node,build,browser,browser-file}/**` and `test/*.touch.test.ts`; `elements-touch` includes exactly
  `packages/elements/test/*.touch.test.ts` (`vitest.config.ts:198-219`).
- Storybook 10.6.5 (`storybook/package.json`), HTML-vite framework; `stories: ["../stories/*.stories.ts"]`
  (`storybook/.storybook/main.ts:16`); 54 story files: 45 titled `Elements/<tag>` (compound families share one
  file), 9 not element stories (`base`, `tokens`, `change-list-plan`, `change-list-upgrade`,
  `pane-action-footer`, `workflow-canvas-software-delivery`, `workflow-studio-{authoring,catalog-upgrades,run-inspection}`);
  904 baseline PNGs in `storybook/baselines/` named `<story-id>.<theme>.png`.
- Story ids derive from the CSF `title` (Storybook 10 docs: id = slug(title)+slug(name); an explicit meta `id`
  is prioritized over the title for id generation — the documented mechanism for renaming without breaking
  permalinks).
- Gates: 18 gates registered in `gates/gates.json` (19 once `architecture` is added), with id/check/command/plantCommand/plantForm/scope per entry; runners in
  `gates/bin/*.ts` sharing `gates/lib/{cli,findings,registry,plant-runner,plant-repo}.ts`, plants under
  `gates/plants/<gate>/`, CI jobs in `.github/workflows/ci.yml` mirroring the registry (plus plants-plan and
  unit-tests-plan/shard/full helper jobs).
- Mutation: `gates/bin/mutation.ts` selects changed files from `git diff --base`, mutates only changed lines,
  shards by file; equivalent mutants are Stryker `Ignored` records with a reason
  (`gates/lib/mutation/records.ts`), identities are path+location+mutator+replacement.
- Toolchain pins: node 26.13.0, pnpm 12.16.1 (`package.json` engines/packageManager), typescript 6.0.3,
  lit 3.3.3, vitest 5.0.5, vite 8.3.5, @vitest/browser-playwright 5.0.5, playwright 1.64.1, axe-core 4.14.0,
  @stryker-mutator/* 10.1.1, @custom-elements-manifest/analyzer 0.11.0, storybook 10.6.5.

## Decisions

### R-1 — Keep every published dist path; relayout the build output after tsc

**Decision**: sources move to `src/components/<layer>/<tag>/` and `src/shared/`, but the build keeps emitting
the current flat `dist/` layout: `tsc` (rootDir `src`, outDir `dist`, `packages/elements/tsconfig.json`) mirrors
the nested tree, then a relayout step in the package `build` script (a) moves each emitted element module back to
its flat `dist/<name>.js` / `dist/<name>.d.ts` / `.js.map` path, (b) rewrites the relative import/export
specifiers inside every moved `.js`/`.d.ts` (shared-module specifiers → `./x.js`; component-barrel specifiers →
`./ocelle-<tag>.js`, the barrel's surface equaling the element module's) and inside the unmoved root barrel
`dist/index.js`, (c) rewrites the moved `.js.map` `sources` entries, and (d) deletes the `dist/components/` tree
(component barrels are source-only APIs; the exports map never names them). Element tags `ocelle-*` and shared
module names are disjoint, so no collision exists; `dist/browser/` is untouched. A relative specifier the
rewrite cannot classify fails the build loudly — never guessed. *(Probe P1 on the isolated probe branch first
showed the naive move+delete leaves dangling relative specifiers in the flat output; the rewrite clauses are the
correction, recorded 2026-12-28.)*

**Rationale**: the exports map keys (`./ocelle-*.js` → `./dist/ocelle-*.js`), spec 045's `dist/<name>.js`
manifest contract, the manifest's re-export targets (`dist/icons.js`, `dist/workflow-canvas-types.js`) and the
browser bundle path are published contracts (FR-018/FR-019). A relayout step preserves all of them while the
source tree satisfies the mission; the change stays internal to the build.

**Alternatives considered**: (a) repoint the exports map and regenerate manifest paths — a published path
change the issue reserves for an operator decision; (b) one vite library build per entry — 54 builds, slow,
changes the tsc declaration pipeline; (c) keep sources flat — violates the mission.

**Risk**: high (build/packaging identity). Probe P1 (CI, isolated probe branch): nested-scratch build + relayout
→ packed file list and manifest byte-compare against the base build; receipts in `design-assurance.json`.
Probe P1 is running on branch `probe/component-colocation-run3` (authorized 2026-12-28, MOES-Media); its
receipts land under `contracts/probe-evidence/` when CI completes.

### R-2 — Recursive element discovery in the manifest generator, with nested-source → flat-dist mapping

**Decision**: `packages/elements/scripts/manifest.ts` discovers element modules by scanning
`src/components/<layer>/<tag>/<tag>.ts` recursively (replacing the `^ocelle-[\w-]+\.ts$` root scan) plus their
reachable internal superclass modules from `src/shared/`; every published path stays the flat `dist/<name>.js`
(R-1); `gates/bin/manifest.ts`'s `no-description` finding location (`sourcePath`) maps the nested source back;
the generator's reference validation (045 FR-003) resolves references under the new tree; normalization
(internal-base removal, `inheritedFrom`, description gate, key sorting) is unchanged.

**Rationale**: the issue names both manifest scripts as impact points (FR-025); spec 045 fixes the path
contract the generator must keep honoring.

**Alternatives considered**: keeping a hand-maintained element list — a second source of truth that drifts;
rejected.

**Risk**: high (manifest semantic equivalence). Probe: regenerate at the probe head and require the manifest to
be byte-identical to the committed one (strongest available identity check; local run, cheap).

### R-3 — Update vitest project patterns so classification follows the files, not the old directories

**Decision**: `elements` keeps `packages/elements/**/*.test.ts` (co-located tests match); `elements-touch`
include and the `elements` exclude gain the co-located touch pattern (`packages/elements/src/components/**/*.touch.test.ts`);
`test/{node,build,browser,browser-file}/` and `test/scenarios/` stay where they are (package-level suites and
shared bodies — FR-006); `fileParallelism: false` and the timing comments stay. eslint (`**/*.ts`),
test-lint (`**/*.test.ts`, `**/test/**/*.ts`, `**/*.stories.ts`), stylelint (`packages/elements/**/*.ts`
postcss-lit) and the story-config `test_pathspec` (suffix globs) already match co-located files unchanged.

**Rationale**: directory-based classification is exactly what the issue warns must "remain correct" (FR-025);
a touch test silently running in the mouse-device project would be an environment change, not a move.

**Alternatives considered**: moving all tests to the new tree including node/build/browser — the issue keeps
package/build tests in shared locations; rejected.

**Risk**: medium. Proof: before/after `(project, file)` inventory comparison — every relocated test keeps its
project, shared tests keep both; plus a focused `elements-touch` run at the probe head.

### R-4 — Storybook: co-locate element stories, layer the titles, pin the current ids

**Decision**: element-owned stories move into their component directory (compound-family story files go to the
family's parent directory and keep their exports); `main.ts` gains the recursive glob for the new location;
titles become `<Layer>/<tag>` (e.g. `Atoms/ocelle-button`) for layer navigation, and each meta pins an explicit
`id` equal to the id Storybook auto-generates from today's `Elements/<tag>` title (Storybook 10 prioritizes
meta `id` for id generation), so story ids, URLs and baseline keys are unchanged. The 9 non-element story files
(base styles, tokens, workflow-studio/canvas compositions, pane-action-footer, change-list-*) stay in the
Storybook workspace, titled by role; shared story support (`.generated` swatches, stories-layout.css,
story-only helpers with multiple owners) stays in the Storybook workspace with documented ownership.

**Rationale**: FR-013/FR-021 and the issue's identity contract; the explicit-id mechanism is the documented
SB 10 way to regroup without breaking permalinks, and baseline files are keyed by story id
(`storybook/baselines/<story-id>.<theme>.png`), so ids must not move.

**Alternatives considered**: (a) keep titles untouched — no layer navigation, fails FR-013; (b) retitle without
pinning ids — ids and baseline keys change, an identity contract change reserved for the operator; (c) the
`makeTitle` indexer — transforms the sidebar entry title but does not pin ids, strictly weaker than explicit
meta ids. If the probe shows explicit ids cannot reproduce the exact auto ids, the trade-off goes to the
operator before any identity change (the issue's escalation rule).

**Risk**: high (identity). Probe P2 (CI, isolated probe branch): build the Storybook at the probe head;
`dist/index.json` story-id set must equal the baseline key set exactly, and the build must succeed under the
existing CSP constraints.

### R-5 — `gate:architecture` as a registry gate over a TypeScript-AST dependency scan, no new dependency

**Decision**: a new gate `architecture` (`gates/bin/architecture.ts`, lib in `gates/lib/architecture/`,
registry entry in `gates/gates.json`, CI job in `ci.yml`, plants in `gates/plants/architecture/`) that:
scans `packages/elements/src` with the TypeScript compiler API (typescript 6.0.3 is a root devDependency — no
new dependency, supply chain unchanged); builds the import graph (static imports, re-exports, side-effect
imports and `customElements.define` registration through `src/define.ts`); and rejects: a component-owned file
outside its component directory or the shared locations; an import of another component's non-barrel module; an
upward layer edge (templates→organisms→molecules→atoms→foundations order; layers may skip); a same-layer edge
without a documented justification entry; any cycle; a `src/shared/` module importing component internals; and
a barrel that exports a non-public symbol. Findings name the rule, the file and the edge. Consumer-provided
slots (light-DOM children) are not dependency edges; the gate documents this and its other proof limits.
Plants: at least one per rejection rule plus a valid control (spec-check note SPEC-1-03), proving each rule
fires for its intended reason.

**Rationale**: FR-014/FR-015/FR-016; the registry/plants pattern is the repository's established gate shape
(`gates/gates.json`, `gates/plants/`); a vacuous gate is explicitly out (issue).

**Alternatives considered**: eslint import restrictions — weaker cycle/placement modeling and no registry
plant integration; dependency-cruiser — a new pinned dependency for rules this repo can express directly;
directory-name checks — the issue forbids name-only evidence.

**Risk**: medium (design is reviewable; enforcement proven by plants). Local proof: gate unit tests
(`gates/test/`) + plants run locally; full plants in CI.

### R-6 — Classification method: responsibility first, composition second, dependencies as constraints

**Decision**: classify each element by its actual responsibility (what it does for a consumer), its composition
semantics (standalone vs compound child), and its dependency edges (edges constrain the layer order: an element
imported by another sits at or below it; an importer never sits below its imported). Same-layer edges are
allowed only inside compound families with a written justification. Ambiguous elements get a written rationale;
genuine conflicts escalate through governance (FR-012). The first-pass classification with rationale lives in
`data-model.md` § Classification inventory; the squad reviews it; the tasks phase finalizes it as the migration
inventory (SC-001).

**Rationale**: the issue leaves classification to the assignee "by its actual responsibility, composition
semantics and dependencies" and forbids forcing artificial classifications.

**Alternatives considered**: automated clustering — taxonomy is a judgment call; automation would invent
structure the issue warns against.

### R-7 — Migration order: baseline capture, scaffold, bottom-up waves, stories, gate finalization

**Decision**: phases in implementation order —
(1) baseline capture and classification inventory (read-only evidence: exports, manifest, story index, test
inventory, packed package);
(2) scaffold: `src/components/`, `src/shared/`, barrel convention, relayout build step, gate skeleton with red
plants (the gate fails before the migration proves non-vacuity), vitest pattern updates;
(3) element waves bottom-up (atoms → molecules → organisms → templates; compound families move together), each
element's move updating its importers and owned tests/stories in the same phase so no phase leaves a broken
import; gates stay green per phase;
(4) Storybook glob/title/id work and the 9 composition stories' nav roles;
(5) architecture gate finalization + plants, docs/scaffolding path updates, constitution amendment proposal,
compatibility statement.
Shared-Driver writes (Tara's flags: `test/scenarios/driver.ts`, `test/commands.ts`, `test/in-process.ts`,
`test/browser/driver.ts`, `vitest.config.ts`) follow the shared test Driver handoff (tooling/speckit/README.md)
with one owner per file and ops/065's ownership procedure.

**Rationale**: bottom-up keeps every intermediate tree importable and testable; red-first gate plants satisfy
Principle VIII; phases stay reviewable (tasks rule).

### R-8 — Probes: CI for expensive identity proofs, local for cheap regeneration checks

**Decision**: high-risk empirical claims get bounded executable proofs before plan approval (design-assurance
rules): P1 dist-relayout identity and P2 Storybook id pinning run as CI probes on an isolated probe branch
(operator authorization requested; exact same baseline d59b3e45; receipts: run URL, tested SHA, assertion,
exit, versions); the manifest byte-compare (R-2), vitest classification dry-run (R-3) and gate unit tests run
locally (cheap, focused). Probe commits stay reachable on the probe branch and are never cherry-picked into the
mission. If CI is unavailable for a probe, the run stops at the design gate rather than inventing proof.

### R-9 — Shared-module placement rule: one owner → component directory; many owners or infrastructure → src/shared/

**Decision**: a helper module used by exactly one element moves into that element's directory (e.g.
`anchored-popover-placement.ts`, `tooltip-button.ts`, `tooltip-description.ts`, `button-description.ts`,
`card-context.ts`, `lane-count.ts`, `link-target.ts`, `list-detail-measure.ts`, `timeline-time.ts`,
`workflow-canvas-*.ts` to their owner elements); modules used by two or more elements or by build/test
 infrastructure stay in `src/shared/` (`define`, `naming`, `selection`, `roving`, `control`, `icon-slot`,
 `focusable`, `icon-svg`, `icons`, `slot-state`, `internals`, `overflow-region`, `form-control`, `status`,
 `overlay`, `bubble`,
`shell-compact-sections`, `spinner`, `tiers`, `rosette`, `live`, `selection-icon-name`). Test-only helpers stay
in `test/`. Every file's placement is recorded in the inventory with the rule applied (FR-005/FR-006,
spec-check note SPEC-1-02).

### R-10 — Documentation and scaffolding path updates are in scope; historical records are immutable

**Decision**: update living guidance that assumes flat source paths — `gates/README.md`, `gates/gates.json`
scope texts, `gates/plants/manifest/*` plant descriptors and trees, `gates/plants/plants/*/gates.json`
registry fixtures, the mutation shadow workflows' path references, `packages/elements/README.md` and the
authoring guidance the tasks phase locates — while every historical `specs/`, `ops/`, `triage/` and
`reviews/` record keeps its original paths (FR-027). The tasks phase inventories the exact reference set
(the base grep list above is the starting point, not the whole set).

### R-11 — No new runtime or dev dependency; pins unchanged

**Decision**: the gate, relayout step and inventory tooling are written against node:fs/node:path/typescript
(all already pinned). `gate:pins` and the supply-chain policy are untouched; no dependency version changes
(FR-024 non-goals).

### R-13 — Co-located stories lose type-aware checking; recorded as a squad item

Probe finding (2026-12-28): stories co-located in `packages/elements/src/components/` cannot resolve
`@storybook/html-vite` under the package tsconfig (pnpm no-hoist; the dependency belongs to the Storybook
workspace), so the package tsconfig excludes `src/components/**/*.stories.ts` (and `**/*.test.ts`) and the
stories leave typecheck/type-aware lint coverage while test-lint still lints them. Alternatives: add
`@storybook/html-vite` as an `@ocelle/elements` devDependency (a pins/supply-chain surface change, FR-024
non-goal territory) or keep stories in the Storybook workspace (weakens co-location). The squad dispositions
this tradeoff; the probe applies the minimal exclusion to keep CI interpretable.

### R-14 — Owned scenario bodies cannot move while they import test-only modules

Probe finding: single-owner scenario bodies (`test/scenarios/copy-field.ts`, `icon-set.ts`) import test-only
modules (`./driver.ts`, `../icons-expected.ts`, even `packages/tokens/test/expected.ts`) that escape `rootDir:
src`; moving them into component directories breaks tsc (TS6059). The probe keeps all scenario bodies in
`test/scenarios/`. The mission must resolve this (restructure the imports, or record scenario bodies as
package-level test infrastructure with ownership documented) before the tasks phase finalizes the inventory.

### R-15 — Gate tests and shadow scripts that name element paths are migration impact

Probe finding: five files name old flat element paths and go red when elements move
(`gates/bin/mutation-compact-shadow.ts`, `gates/test/manifest.test.ts` iconSource, `gates/test/plant-repo.test.ts`,
`gates/test/test-evidence.test.ts`, `gates/test/mutation-compact-cli.test.ts`). Path-reference updates in such
files are part of the migration's living-guidance scope (R-10); the probe applies the minimal updates so its CI
is interpretable.

### R-17 — Co-located tests change three toolchain contexts; the migration must handle all three

Probe finding (corrected by evidence after CI on `probe/component-colocation-run3`, heads 0bebdd6/34ce99c):
the red jobs had three distinct causes, none of them a resolution failure in the real repo (Typecheck and the
vitest shards' moved tests pass):

1. **Plant trees copy `src/` but not `test/`** (`gates/lib/plant-repo.ts`): a moved in-process test's imports
   of shared harness (`test/fixtures/*`, `test/in-process.ts`, `test/scenarios/*`) dangle inside plant trees;
   TS 6.0.3's default `noUncheckedSideEffectImports` surfaces the side-effect import as TS2882 in Stryker's
   typescript-checker dry run, and vitest fails to load the file in the plant tree. The probe's fix excludes
   `src/components/**/*.test.ts` from the plant copy (stories stay); the mission's architecture-gate plants
   (repo-tree form) inherit the same rule.
2. **Tests pin the old layout**: gate/unit tests asserting flat source paths, flat host/module entries, `.ts`
   declaration specifiers, the stories glob and the touch-glob filter must be migrated to the shipped reality
   in the same wave as the moves (R-10/R-15 family).
3. **Historical selectors stay pinned**: the mutation shadow/CLI sample selectors are validated against pinned
   historical commits whose diffs carry pre-move paths — they must keep the old paths (a probe-side
   "modernization" of them broke 79 tests and was reverted with comments).

The mission inventory records, per moved test: its plant-tree treatment (excluded from plant copies), its
layout pins to migrate, and — for shared fixtures — that they stay in `test/` (co-locating a shared fixture
fails the ownership condition and the dangling-harness problem regardless).

### R-16 — RISK-005 splits: expressibility is a design probe; plant firing is implementation evidence

The assurance record's RISK-005 ("A TypeScript-AST scan with rules A1-A8 is expressible with the pinned
toolchain and every rejection rule fires for its intended reason in plants") conflates two claims with
different proof horizons. Revised: (1) **expressibility** — the scan runs clean on the pinned toolchain and
produces the dependency graph — is a design-phase assumption, proven by running
`packages/elements/scripts/architecture-scan-probe.mjs` in the probe branch CI (a probe-only step in the
typecheck job; exit 0 + the graph JSON is the receipt). (2) **plant firing** — every rejection rule fires for
its intended reason — is the implementation phase's own red-first TDD evidence (Principle VIII, constitution
check), owned by the architecture gate's invariant lifecycle and the plants job; it is not a design assumption
and cannot be proven before the gate exists. The design-assurance record is updated accordingly (narrowed
RISK-005 claim + probe; plant firing stays an INV enforcement obligation).

### R-12 — Carried spec-check notes are plan obligations

**Decision**: SPEC-1-01 (styles-file scope rule: every element with component-owned styling gets
`<tag>.styles.ts`; an element without none gains none — no empty files), SPEC-1-02 (ownership test = R-9),
SPEC-1-03 (plant coverage: ≥1 plant per rejection rule), SPEC-1-04 (constraint FRs map to verifying
artifacts: FR-007 → untouched `packages/{tokens,styles}` + pins proof; FR-025 → design-assurance impact
inventory; FR-027 → diff-scope check in the compatibility statement; FR-028 → the phase gates and receipts of
this run). Recorded here so the plan squad can check them.