# Phase 0 research: ANDS M01 component architecture

Decisions below resolve every unknown the Technical Context could raise. Each names its alternatives and why they were rejected. Repo facts were inspected at `f99bd33fc` (53 element modules, 88 `src/` files, 198 `test/` entries, 55 story files importing `packages/elements/src`, 19 gate checks + plants job).

## R-01 — Migration is relocation plus reference rewrite, nothing else

**Decision**: every change to element code is a move (file path, import specifier) or a mechanical extraction (styles → `<tag>.styles.ts`). No behavioural edit, no API change, no "while we're here" fix. Existing violations of the new dependency rules are resolved by relocation-level changes only; a genuine design conflict escalates through governance (issue #151) instead of being silently fixed.

**Rationale**: the mission's contract is preservation (FR-012..FR-017); a reviewer must be able to attribute any behaviour difference to a mistake, not to scope creep. The issue forbids unrelated feature fixes and visual change.

**Alternatives rejected**: opportunistic refactors during the move (mixes unverifiable change into a verified move); fixing existing upward dependencies by redesign (out of scope; escalate).

## R-02 — `dist/` stays flat via a post-emit flatten step

**Decision**: `tsc` keeps emitting the nested structure under `dist/` (rootDir `src`); a new deterministic `scripts/flatten-dist.ts` runs after `tsc` in the package `build` script. It moves each element's `dist/components/<layer>/<tag>/<tag>.{js,d.ts,…}` to `dist/<tag>.js` (and `<tag>.d.ts`), shared modules to `dist/shared/`, and rewrites relative specifiers in the emitted `.js`/`.d.ts` deterministically (mapping table from the inventory's module graph). `dist/index.js` and `dist/browser/` keep their paths; the package `exports` map is untouched.

**Rationale**: FR-013 freezes `./ocelle-*.js` entry paths and the manifest's shipped-path contract (spec 045). Nested `src` with mirrored `dist` would break both; the exports map is public surface and cannot change. A single flatten step is testable in isolation (input tree → output tree + rewritten specifiers) and keeps `tsc` as the emitter.

**Alternatives rejected**: (a) Vite lib mode with 54 entry points — replaces the proven `tsc` emit, complicates declarations and the browser bundle split; (b) one `tsconfig` per element — 54 compilations, slow, and root-level barrels still need mirroring; (c) change `exports`/manifest paths — forbidden public change (FR-013/FR-014 would stop for an operator decision); (d) leave `dist` nested and alias — aliases do not exist in the published package.

## R-03 — `src/shared/` is the shared-infrastructure home, with a one-directional boundary

**Decision**: non-element modules currently at the `src/` root (`define.ts`, `control.ts`, `focusable.ts`, `form-control.ts`, `icon-svg.ts`, `icons.ts`, `internals.ts`, `live.ts`, `naming.ts`, `bubble.ts`, `card-context.ts`, `lane-count.ts`, `list-detail-measure.ts`, `anchored-popover-placement.ts`, …) move to `src/shared/`, inventoried by consumer. Boundary rules: a component may import `shared/`; `shared/` may never import a component; a component may never import another component's private module — inter-element dependencies only through the declared boundary of R-04.

**Rationale**: FR-005 requires a clear internal home and forbids private-implementation imports; the manifest's reachable-superclass chain (op 063) depends on these modules, so their identity is contractual and moves as a unit.

**Alternatives rejected**: keeping shared modules at the `src/` root (no single boundary for the gate to check); per-consumer duplication (violates token/DRY rules and the manifest base chain).

## R-04 — The "declared boundary" for inter-element dependencies is an inventory declaration the gate checks

**Decision**: a component that legitimately depends on another component (compound families, overlays and their triggers) declares the edge — target component, kind (`implementation` | `registration` | `composition`), and justification — in `architecture/inventory.json` (contract: `contracts/component-inventory.md`). The gate permits exactly declared edges and rejects undeclared ones; composition through consumer-provided slots is not an edge (documented per component). Resolves triage note SPEC-1-01.

**Rationale**: issue #151 requires same-layer and compound-family dependencies to be "justified and documented" and the gate to "document how the architecture gate models these cases and what it can prove". A declaration is the only mechanism that is both machine-checkable and honest about slot-based composition.

**Alternatives rejected**: layer rules alone (cannot express compound families); runtime introspection (not static, not provable); free-text docs only (not checkable).

## R-05 — Barrel content is derived from the public contract, not hand-curated

**Decision**: each component's `index.ts` exports exactly the public members the Custom Elements Manifest and the package `exports` map already declare for it (class + public types). The root `src/index.ts` keeps its code-point order and registration side-effect semantics. The gate checks each barrel against the CEM-declared member set: an undeclared export or a missing declared one is a finding. Resolves triage note SPEC-1-02 (the inventory records intended barrel content per component).

**Rationale**: FR-002 says "only its intended component-level public interface"; the CEM/package contract is the existing authority for what that interface is, so deriving avoids a second hand-maintained list (the issue forbids one for the API).

**Alternatives rejected**: hand-written barrel allow-lists (drift, duplicates the CEM); exporting everything (leaks internals, violates FR-002).

## R-06 — Layer classification: rules first, inventory second, draft families only as guidance

**Decision**: the classification algorithm is: (1) foundations = `@ocelle/tokens` + `@ocelle/styles` (unchanged packages); (2) every element is assigned the lowest layer whose responsibilities it fully satisfies, by its actual dependencies and composition semantics — an element importing only atoms/shared is an atom candidate; importing molecules is molecule-or-higher; compound regions and app-level composition are organisms/templates; (3) dependencies must flow downward, skipping allowed; (4) same-layer edges need an R-04 declaration with justification; (5) ambiguous elements get the rationale recorded in `architecture/rationale.md`; genuine conflicts escalate. The plan deliberately does not hard-code a 53-row classification: the inventory produced in implementation is the record, with the gate enforcing the rules afterwards. Draft guidance for the squad: primitive controls and marks (button, icon, link, skip-link, status-indicator, progress, pill-tag, fact, metric, breadcrumbs, copy-field, form trio, disclosure, notice, empty-state, code-block, nav-item, nav-pill, segment, segmented-choice, step-indicator, timeline-event, evidence-step, option, tab) read as atoms; focused combinations (card, action-row, facts, listbox, tabs family, data-table, event-timeline, evidence-chain, list-detail) as molecules; app regions and overlays (app-shell, top-bar, dialog, drawer, tooltip, anchored-popover, context-sidebar, personal-rail, page-header, section-header, workflow board/lane/canvas/node, scroller, brand-mark) as organisms or templates — final calls belong to the inventory.

**Rationale**: issue #151 makes classification, ordering and mechanism the assignee's justified decision and forbids forcing artificial classifications; a pre-bound table in the plan would freeze a premature taxonomy. The rules + gate make the taxonomy checkable regardless of individual calls.

**Alternatives rejected**: binding classification in the plan (premature); no classification rules (the gate could not enforce placement).

## R-07 — Storybook: co-located stories keep IDs; sidebar layer grouping is impossible without an identity change and goes to the operator

**Decision**: stories move into the component directory; `storybook/.storybook/main.ts` changes its glob from `../stories/*.stories.ts` to the recursive component story pattern; each story's relative source imports are rewritten. Story titles are untouched, so Storybook 10.6.5 derives identical story IDs and the built index, baselines and axe exceptions are unchanged. Sidebar navigation stays flat: SB 10.6.5 groups the sidebar by title hierarchy only, and there is no title-preserving grouping API; a manager-side reordering would fight the CSP-clean configuration the 006 spike established. Per FR-010/US4-2 the trade-off (flat navigation now vs operator-approved title/ID change later) is presented for an operator decision — not taken by this mission.

**Rationale**: identity contracts (IDs, baselines) outrank navigation cosmetics; the issue itself routes an ID change to the operator.

**Alternatives rejected**: title-based grouping (changes every story ID — forbidden without approval); manager addon reordering (CSP/fragility, against the 006 spike's zero-violation config); leaving stories in `storybook/stories/` (FR-004 co-location where a single owner exists).

## R-08 — Manifest discovery becomes recursive with an explicit dist mapping

**Decision**: `packages/elements/scripts/manifest.ts` and `gates/bin/manifest.ts` discover element modules recursively under `src/components/**/<tag>.ts` (plus the reachable internal superclass modules from `src/shared/`, op 063 chain unchanged); the source→shipped mapping becomes `src/components/<layer>/<tag>/<tag>.ts` → `dist/<tag>.js` (R-02's flatten mapping), and shared modules keep `dist/shared/`. `custom-elements-manifest.config.mjs` stays in step. Output normalisation (member sets, dropped standard attributes, `IconName` expansion, key sorting, `inheritedFrom`) is untouched; the committed `custom-elements.json` must regenerate byte-identical modulo module paths.

**Rationale**: FR-014 requires completeness and semantic equivalence with valid shipped paths; the non-recursive `/^ocelle-[\w-]+\.ts$/` scan over the `src` root is the only discovery point both gates share.

**Alternatives rejected**: keeping a flat `src/ocelle-*.ts` shim per element (a parallel legacy implementation — forbidden by US1); generating the manifest from `dist/` (analyzer reads TypeScript sources).

## R-09 — Test and config surfaces follow the new layout; shared test infrastructure stays

**Decision**: element-owned tests, scenarios and fixtures co-locate (single clear owner; ownership recorded in the inventory — resolves SPEC-1-03). Package-level suites (`test/node/**`, `test/build/**`, `test/browser/**`, `test/browser-file/**`), shared drivers (`test/commands.ts`, live capture, shared scenario bodies with multiple owners) and fixtures stay under `test/`. `vitest.config.ts`: the `elements` project's include `packages/elements/**/*.test.ts` already matches nested files; its exclude and the `elements-touch` include move from `test/*.touch.test.ts` to the nested touch pattern (`**/*.touch.test.ts` under the package, still excluding `test/` package-level dirs); `test-lint`/ESLint file patterns and the `config-copies` pair (`vitest.mutation.elements.config.ts` inherits the two projects, so parity holds by construction) are re-checked against the new tree. Stryker configs key on `tsconfig.json`/project names, not paths — unchanged.

**Rationale**: FR-016 preserves inventory, environments and isolation; the mutation gate's changed-line selection is path-based and git-native, so relocations keep detection (proven by plants, R-10).

**Alternatives rejected**: moving package-level suites into components (they have no single component owner); renaming test files (identity churn without value).

## R-10 — `gate:architecture` joins the gate contract set like every gate, with plants per rule

**Decision**: `gates/bin/architecture.ts` follows the exit contract (0 clean / 1 findings `<location>: architecture: <rule>: <message>` / 2 could-not-run) and `--root`. Rules: R1 placement (component-owned files inside their component directory; shared modules inside `shared/`; no orphan component-specific files), R2 no private cross-component imports, R3 downward layer direction (skip-levels allowed), R4 no cycles, R5 same-layer edges declared with justification (R-04), R6 shared-layer boundary (shared never imports components; no backdoor upward edge), R7 barrel content equals the CEM-declared public member set (R-05), R8 inventory completeness (every exported element present exactly once, every file owned). `gates/plants/architecture/` carries one violation plant per rule plus pass controls; `gates.json`, `lib/registry.ts` (fr020 + helper list), `ci.yml` (new "Architecture" job) and `gates/README.md` gain the entry in the same PR — the plants job itself checks those stay one set. Adding the 20th required check to the branch-protection ruleset is an operator action at landing, flagged in the PR; this mission does not weaken any existing check.

**Rationale**: FR-011/FR-017 and the constitution's "gates are proven too"; the registry/CI/README set must stay coordinated or the plants gate itself fails.

**Alternatives rejected**: an ESLint rule only (no gate contract, no plants, no CI check identity); a dependency-cruiser dependency (new unpinned tooling, supply-chain policy); no gate (issue forbids relying on directory names).

## R-11 — The constitutional amendment rides this mission's PR, MINOR bump, operator ratifies at merge

**Decision**: add Principle IX "Component Co-location, Encapsulation and Atomic Design Boundaries" to `.specify/memory/constitution.md` in the mission PR; version 1.3.1 → 1.4.0 (MINOR: a principle is added); "Last Amended" updated. The amendment text states the principle, its rationale and its relation to Principles I–VIII. Ratification is the operator's at merge; the migration's verifiable outcomes do not depend on it landing first.

**Rationale**: FR-018 and the constitution's Governance section (amendments by PR, operator-approved, MINOR for adding a principle).

**Alternatives rejected**: amending in a separate earlier PR (blocks the mission on an unrelated merge); waiting for ratification before implementation (the issue gates implementation on triage approval, not on the amendment).

## R-12 — Sequencing: inventory first, then waves by layer, contracts proven at every commit

**Decision**: implementation order inside the phases tasks.md derives: (1) gate scaffold + inventory generator against the current tree (red: plants fail; the inventory records today's flat layout), (2) shared-infrastructure move + config surfaces, (3) component waves bottom-up (atoms → molecules → organisms → templates), each wave ending with the full gate suite green and contract comparisons passing, (4) flatten-dist + manifest regeneration + visual/axe against existing baselines, (5) amendment + docs + PR evidence. Every commit keeps the branch releasable: no commit leaves a required check red except the deliberate red-first proof commits of Principle VIII.

**Rationale**: bottom-up waves keep dependency direction provable mid-migration (an atom moves before anything that imports it); the inventory-first step gives the gate and the flatten mapping their data before any file moves.

**Alternatives rejected**: big-bang move (unreviewable, red for the whole migration); top-down waves (upward imports broken mid-flight); gate last (no enforcement while moving).