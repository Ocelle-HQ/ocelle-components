# Feature Specification — Component co-location, barrel APIs and Atomic Design boundaries

**Feature branch** `076-component-co-location-atomic-design`

**Created** 2026-12-23

**Status** Draft

**Input** [Issue #174](https://github.com/Ocelle-HQ/ocelle-components/issues/174), [approved triage 076](../../triage/076-component-co-location-atomic-design.md), the [Ocelle Components Constitution](../../.specify/memory/constitution.md) v1.3.1 and [Spec 045 — Manifest Dist Paths](../045-manifest-dist-paths/spec.md).

## Execution baseline and isolation

- **Base branch:** `workflow/design-evidence-and-execution-review`; **starting commit:** `14bf265d54c1afe588ea3f30de6c8adb130f0120`, verified on the remote before work started. If the branch moves, the workflow demands a different integration base, or a required pin cannot be established without widening the input set, stop and request an operator decision.
- **Mission branch:** `076-component-co-location-atomic-design`, created from that commit. The deliverable is a **draft PR targeting the base branch**, containing only this mission's changes. No merge; no writes to the parent branch or unrelated branches.
- **Independent input boundary:** this is an independently scoped evaluation exercise. Inputs are issue #174, the pinned repository at the starting commit, and applicable ratified architecture/constitution material. No other implementation attempt, feature branch, archived mission evidence, review report, PR diff or prior agent session is consulted, fetched, compared against or reused. Open PR #164 ("076 ANDS M01: component architecture", base `main`) exists and shares the `076-*` prefix; its content was not inspected.
- **Governance:** full Spec Kit mission workflow from the pinned tree (triage → specify → spec check → plan → plan squad → tasks → execution contract → analyze → independent execution reviews → gates → test-first implementation with review rounds), with Architect Andy, Reviewer Renata, Implementer Ivan and Verifier Vera in their designated roles. No approval gate is bypassed and no evidence is reconstructed retrospectively.

## Consumer Need

The library team and the agent ecosystem that builds on `@ocelle/elements` need one discoverable home per component: implementation, styles, owned tests, scenarios, fixtures and stories together, with an explicit public API per component and machine-enforced boundaries between Atomic Design layers. As the library grows (53 elements at the pinned base), flat source layout makes ownership, discovery, maintenance and parallel development unnecessarily difficult. The refactor must be invisible to every consumer: all published contracts are preserved exactly (Constitution I, VII; triage 076 records semver `none`).

## User Scenarios & Testing

### User Story 1 — Inventory and classify every element (Priority P1)

A maintainer or agent can list every custom element in the library, see which Atomic Design layer it belongs to, what its public API is, and how components depend on each other — with rationale for every ambiguous case.

**Why this priority**: classification and the dependency graph are the precondition for migration ordering, the gate's rules and every later proof; nothing downstream can be verified without them.

**Independent Test**: derive the inventory from the pinned base (53 element modules confirmed 1:1 between `packages/elements/custom-elements.json` and `packages/elements/src/ocelle-*.ts`), classify each element by actual responsibility, composition semantics and dependencies, and check the inventory against the manifest, the source tree and the package entry points.

**Acceptance Scenarios**:

1. **Given** the pinned base, **when** the inventory is produced, **then** it accounts for all 53 elements and every element-owned file, with each element classified into exactly one layer (atoms, molecules, organisms, templates) and foundations remaining the separate `@ocelle/tokens` and `@ocelle/styles` packages.
2. **Given** the inventory, **when** the dependency graph is built, **then** every static import, re-export, side-effect import and template/registration composition is an edge, consumer-provided slots are distinguished from implementation dependencies, and the graph records what the architecture gate models and what it cannot prove.
3. **Given** ambiguous components, compound families (for example tabs/tab/tab-panel) and same-layer dependencies, **when** the inventory is reviewed, **then** each carries written rationale; existing boundary violations are identified with a resolution that changes no observable behavior; genuine design conflicts are escalated through the governance workflow.

### User Story 2 — Every component co-located with an explicit barrel API (Priority P1)

A maintainer opens `packages/elements/src/components/<layer>/<tag>/` and finds the element implementation, its styles, its owned tests, scenario bodies, helpers, fixtures and stories — and an `index.ts` that is exactly the component's public interface.

**Why this priority**: this is the structural change the issue demands; it cannot ship partially (a partial migration leaves parallel legacy layouts and unowned files).

**Independent Test**: after migration, assert that no element-owned file remains outside a component directory or a documented shared location, that every component directory exposes its intended public interface through `index.ts`, and that the packed package still resolves every pre-migration entry point.

**Acceptance Scenarios**:

1. **Given** the migrated tree, **when** files are inspected, **then** every custom element — including child elements of compound families — has its own directory named after its tag, with component-owned styling in `<tag>.styles.ts` using Lit's CSS/adopted-stylesheet mechanism, preserving style composition, ordering, specificity, token references and shadow/light DOM semantics, with no external CSS runtime loader and no CSP exception.
2. **Given** a component directory, **when** its `index.ts` is read, **then** it exposes only the intended component-level public interface, including existing public types where applicable, and no internal implementation detail.
3. **Given** shared implementation modules, **when** imports are traced, **then** they live in a clear internal home (`src/shared/`) with a defined boundary; no component imports another component's private implementation; legitimate inter-element dependencies use the declared boundary; there are no circular dependencies and no unintended custom-element registration.
4. **Given** genuinely cross-component scenarios, shared test drivers, browser fixtures, package/build tests, composition stories, Storybook configuration and visual baselines, **when** ownership is assigned, **then** they stay in their appropriate shared locations, and ownership decisions for ambiguous files are documented. No empty files are invented, distinct suites are not collapsed, and shared scenarios are not duplicated to fit the layout.
5. **Given** the `@ocelle/tokens` and `@ocelle/styles` packages, **when** the diff is reviewed, **then** their architecture is unchanged.

### User Story 3 — Public contracts are preserved exactly (Priority P1)

A consumer of the published package sees no difference: same tags, same entry points, same manifest, same registration semantics, same accessibility and CSP behavior.

**Why this priority**: the issue's contract is a structural refactor, not a component redesign; any observable change is a failure of the mission.

**Independent Test**: compare the pre-migration baseline against the migrated candidate — packed package contents, every entry point's resolution and registration side effects, the manifest's declarations/members/events/slots/parts/CSS custom properties, and the browser bundle — and run the repository's own contract tests against both.

**Acceptance Scenarios**:

1. **Given** the packed candidate package, **when** every pre-migration import (`@ocelle/elements` root, each individual `@ocelle/elements/ocelle-*.js`, the browser bundle entry) is resolved, **then** it resolves to an equivalent module with identical registration/side-effect semantics and the documented shipped file-path contracts hold.
2. **Given** the regenerated Custom Elements Manifest, **when** it is compared semantically with the pre-migration manifest, **then** all 53 element definitions are present with unchanged public contracts, no definition is duplicated or missing, and every module/reference path resolves to an actual shipped file.
3. **Given** any discovered unavoidable public or shipped-path change, **when** it is found, **then** work stops for an operator decision rather than silently accepting it.

### User Story 4 — The architecture gate enforces the boundaries and proves it (Priority P1)

The repository rejects code that violates the new architecture — wrong layer placement, upward dependencies, undocumented same-layer edges, cycles, private cross-component imports, shared-layer backdoors — and passes the migrated tree. Representative planted violations fail for the intended reasons.

**Why this priority**: an unenforced architecture is a document, not an architecture; the issue demands a non-vacuous gate.

**Independent Test**: run `gate:architecture` on the migrated tree (green) and on defective copies carrying each representative plant (red, for the planted reason), through the repository's existing plant infrastructure and CI.

**Acceptance Scenarios**:

1. **Given** the gate integrated into the existing quality-gate and plant infrastructure, **when** the migrated repository is checked, **then** it passes with no violation.
2. **Given** each representative defect plant (missing component boundary, unauthorized private import, invalid placement of a component-owned file, forbidden upward dependency, undocumented same-layer dependency, circular dependency, shared-infrastructure boundary violation), **when** the gate runs on the planted copy, **then** it fails naming the planted violation; directory names alone are never accepted as evidence of correct architecture.
3. **Given** documented shared infrastructure and legitimate compatibility entry points, **when** the gate runs, **then** they are allowed, and the gate's documentation states what it models and what it proves.

### User Story 5 — Test and Storybook inventory equivalence (Priority P1)

Every test, scenario, fixture, story and baseline is accounted for across the relocation: same assertion semantics, same execution environments and classification, same story IDs and baseline keys, same visuals.

**Why this priority**: the constitution's proof obligations (Principle VIII, Principle V) apply to the migrated tree exactly as before; silently undiscovered or weakened tests would invalidate every later gate.

**Independent Test**: produce a before/after mapping of every test file, scenario, fixture and story; run the unit/interaction, browser, Storybook build, visual regression and axe suites on the candidate; compare story IDs, counts, variants and baselines against the committed pre-migration ones.

**Acceptance Scenarios**:

1. **Given** the pre-migration test inventory, **when** the mapping is produced, **then** every test file, test case, execution environment (unit, interaction, touch, strict-CSP browser), shared scenario, driver, fixture and defect plant maps to its post-migration counterpart with unchanged assertion semantics; nothing is skipped, weakened, deleted or silently undiscovered; the vitest, mutation and test-lint classification accounts for every file after relocation.
2. **Given** the Storybook workspace, **when** it is rebuilt on the candidate, **then** story titles, IDs, variants, states and light/dark baseline keys are unchanged, navigation reflects the Atomic Design layers, and visual regression passes against the existing committed baselines with no baseline refresh.
3. **Given** Storybook compositions that are not custom elements, **when** they are organized, **then** they may remain in the Storybook workspace, classified and navigated by their role; if the current Storybook version cannot reorganize navigation without changing story IDs, the trade-off goes to the operator before any identity contract changes.

### User Story 6 — The architecture is constitutional and documented (Priority P2)

The new principle exists in the constitution through the amendment process, and the authoring convention for a new component is documented so the next component lands in the right place by construction.

**Why this priority**: the governance record matters, but it rides on the completed architecture; it does not block the structural proof.

**Independent Test**: the constitution amendment is proposed through the prescribed process and approved by the operator; the authoring convention and architecture decisions are documented in the repository; the mission PR carries the inventory, decisions, evidence and compatibility statement.

**Acceptance Scenarios**:

1. **Given** the constitution amendment process, **when** the new principle "Component Co-location, Encapsulation and Atomic Design Boundaries" is proposed, **then** it is recorded as a MINOR amendment and requires explicit operator approval.
2. **Given** the mission PR, **when** it is reviewed, **then** it carries the migration inventory, architecture decisions, before/after API/test/story evidence, gate receipts, unresolved findings and an explicit compatibility statement; historical specs, ops, triage and review records keep their historical paths untouched.

### Edge Cases

- **Compound families** (tabs/tab/tab-panel, evidence-chain/evidence-step, facts/fact, workflow-board/lane/node/canvas, nav-item/nav-pill): each child element gets its own directory; the family's same-layer dependencies are justified and documented, and cycles within the layer remain forbidden.
- **Internal bases** (`form-control`, `overlay`, `control`, `overlay`-style shared modules used as superclasses): these are shared infrastructure, not elements; their `inheritedFrom` manifest references keep resolving to shipped paths per Spec 045's subdirectory rules.
- **Type-only public re-exports** (for example `IconName`, the workflow-canvas types): they stay in the barrel and the manifest, mapped to shipped paths under Spec 045's rules.
- **Elements without owned tests or stories**: no empty placeholder files are invented; the inventory records the absence as fact.
- **Story-only compositions** (stories that are not custom elements): they stay in the Storybook workspace; they are not forced into component directories.
- **Mutation sharding and diff selection**: moved source paths change mutant targeting; the mutation gate's diff selection and sharding must still resolve changed lines to the right shards, and equivalent-mutant records that name moved files must remain valid or be re-pinned with evidence — never blanket-exempted.
- **Historical records**: `specs/`, `ops/`, `triage/` and review evidence that name old flat paths are immutable project records; they are not bulk-rewritten to match the new layout.
- **Pin drift**: if the base branch moves off `14bf265d` at any point, stop and request an operator decision.

## Requirements

### Functional Requirements

**Layout and ownership**

- **FR-001**: The element library MUST place every custom element in its own directory under `packages/elements/src/components/<layer>/`, named after the existing custom-element tag, with all 53 elements at the pinned base accounted for; no parallel legacy implementation and no unowned component-specific file may remain, and intentional compatibility entry points must be documented.
- **FR-002**: Every component directory MUST contain an explicit `index.ts` exposing only its intended component-level public interface, including existing public types where applicable; internal implementation details MUST NOT be part of that interface.
- **FR-003**: Component-owned styling MUST be separated into `<tag>.styles.ts` using Lit's CSS/adopted-stylesheet mechanism wherever applicable, preserving style composition, ordering, specificity, token references and shadow/light DOM semantics, with no external CSS runtime loader and no CSP exception.
- **FR-004**: All existing element-owned tests, scenario bodies, helpers, fixtures and stories with a single clear owner MUST be co-located with the component; distinct execution environments (unit, interaction, touch, strict-CSP browser) keep explicit suffixes; no empty files may be invented, distinct suites collapsed, or shared scenarios duplicated to fit the layout. The existing `.test.ts` convention is preserved.
- **FR-005**: Shared implementation modules MUST have a clear internal home (`src/shared/`); a component MUST NOT import another component's private implementation; legitimate inter-element dependencies MUST use the declared boundary; circular dependencies and unintended custom-element registration MUST NOT occur.
- **FR-006**: Genuinely cross-component scenarios, shared test drivers, browser fixtures, package/build tests, composition stories, Storybook configuration and visual baselines MUST remain in their appropriate shared locations, with documented ownership decisions for ambiguous files.
- **FR-007**: The `@ocelle/tokens` and `@ocelle/styles` package architecture MUST remain unchanged.

**Classification and dependency boundaries**

- **FR-008**: Every existing custom element MUST be classified into exactly one Atomic Design layer (atoms, molecules, organisms, templates) by its actual responsibility, composition semantics and dependencies; foundations remain the separate tokens/styles packages; no separate npm package and no new release boundary may be introduced for the layers.
- **FR-009**: Dependencies between component layers MUST flow downward (templates → organisms → molecules → atoms → foundations); layers may skip intermediate levels; atoms MUST NOT depend on higher-layer components.
- **FR-010**: Same-layer dependencies MUST be permitted only when justified and documented (for example compound component families); circular dependencies MUST be rejected even within a layer; working components MUST NOT be force-classified or split solely to fit the taxonomy.
- **FR-011**: Shared infrastructure MUST be usable across layers but MUST NOT become a backdoor for upward dependencies or private implementation imports; the shared-layer boundary MUST be defined and enforced.
- **FR-012**: The dependency analysis MUST cover static imports, re-exports, side-effect imports and element composition through templates or registration where applicable; it MUST distinguish intentional consumer-provided slots from implementation dependencies; the architecture documentation MUST state how the gate models these cases and what it can prove.
- **FR-013**: A complete classification inventory and dependency graph MUST be produced with rationale for ambiguous components, compound families and same-layer dependencies; existing violations MUST be identified and resolved without changing observable component behavior; genuine design conflicts MUST be escalated through the existing governance workflow.
- **FR-014**: Storybook navigation MUST be organized by Atomic Design layer while retaining existing story IDs and baseline keys; the current Storybook version's support for this MUST be investigated; if navigation changes cannot preserve IDs, the trade-off MUST be presented for operator approval before altering any identity contract, and baselines MUST NOT be regenerated to conceal changes.

**Architecture enforcement**

- **FR-015**: A `gate:architecture` MUST validate layer placement, forbidden upward dependencies, undocumented same-layer dependencies, circular dependencies and shared-infrastructure boundary violations, and MUST reject missing component boundaries, unauthorized private imports and invalid placement of component-owned files, while allowing documented shared infrastructure and legitimate compatibility entry points.
- **FR-016**: The gate MUST be integrated into the existing quality-gate and plant infrastructure (`gates/gates.json`, the plant runner, CI) and MUST carry representative defect plants and valid examples that prove it is non-vacuous; directory names alone MUST NOT be accepted as evidence of correct architecture.
- **FR-017**: A new constitutional principle, **Component Co-location, Encapsulation and Atomic Design Boundaries**, MUST be proposed through the prescribed constitution amendment process (MINOR amendment) and is subject to explicit operator approval.

**Functional and compatibility constraints**

- **FR-018**: All existing element tags, public classes/types, attributes, properties, events and event payloads, slots, parts, CSS custom properties, accessibility behavior and documented contracts MUST be preserved; no new component features and no runtime behavior change.
- **FR-019**: The root package import, every existing individual `@ocelle/elements/ocelle-*.js` import, the browser bundle entry point and any documented shipped file-path contracts MUST be preserved; individual imports MUST retain their existing registration/side-effect semantics.
- **FR-020**: The Custom Elements Manifest MUST remain complete and semantically equivalent, with valid shipped module/declaration paths and no duplicate or missing element definitions; existing published path contracts are preserved, and an unavoidable public change stops work for an operator decision.
- **FR-021**: Strict CSP, offline support, token-only styling, keyboard behavior, forced-colors/reduced-motion support and the constitution's accessibility requirements MUST be preserved.
- **FR-022**: Existing Storybook story titles, IDs, variants, states and light/dark baseline images MUST be preserved; no intentional visual change.
- **FR-023**: Existing test assertions, test cases, execution environments, isolation, shared scenario coverage and defect plants MUST be preserved; no test may be skipped, weakened, deleted or silently undiscovered.
- **FR-024**: All existing quality-gate guarantees, including mutation testing and red/green review evidence, MUST be preserved; moved files MUST NOT be blanket-exempted, thresholds MUST NOT be lowered, and meaningful changes MUST still be detected after file relocation.
- **FR-025**: Tests, scenarios, test-only helpers, Storybook stories and their dependencies MUST NOT ship in the production package or browser bundle; existing package publishing and supply-chain policies are preserved.
- **FR-026**: Historical specs, ops, triage and review evidence are immutable project records; historical paths in them MUST NOT be bulk-rewritten to match the new architecture.
- **FR-027**: Every integration point that resolves element files by path (manifest discovery in `packages/elements/scripts/manifest.ts` and `gates/bin/manifest.ts`, `vitest.config.ts`, mutation configurations, test lint, browser harnesses, `storybook/.storybook/main.ts` and story dependencies, mutation diff selection/sharding, equivalent-mutant records, CSP/token/style/prefix checks, planted defects, fixture repositories, configuration copies, CI workflows, hooks, Spec Kit review/red-check tooling, and documentation/scaffolding that assume flat source paths) MUST continue to function correctly after the migration; the issue's list is known-affected, not exhaustive — additional references MUST be discovered independently.
- **FR-028**: The mission MUST record the starting SHA, the independent input boundary and the new mission branch; the resulting draft PR MUST target `workflow/design-evidence-and-execution-review`, contain only this mission's changes, and MUST NOT be merged or touch the parent branch.
- **FR-029**: The PR MUST carry reviewable signed-off commits and the migration inventory, architecture decisions, before/after API/test/story evidence, gate receipts, unresolved findings and an explicit compatibility statement.

### Key Entities

- **Component directory** — one directory per custom element under `src/components/<layer>/`, named after the tag; owns the element implementation, styles, owned tests/scenarios/fixtures/stories and its `index.ts` barrel.
- **Layer classification** — the single Atomic Design layer (atoms, molecules, organisms, templates) an element belongs to, with written rationale; foundations stay outside the component tree.
- **Dependency edge** — a directed relationship between components or shared modules, typed by mechanism (static import, re-export, side-effect import, template/registration composition) and by legitimacy (downward, documented same-layer, violation).
- **Barrel API** — a component's `index.ts` public surface: element class plus existing public types; the only intended import path for consumers of that component.
- **Inventory entry** — one row per element (or owned-file group) tying tag, layer, directory, owned files, shared dependencies and public entry points together; complete in both directions against the manifest and the source tree.
- **Architecture gate finding / defect plant** — a gate violation with a rule id and location, and a planted copy of the repository that must produce exactly that violation.
- **Compatibility contract** — a pre-migration observable surface (entry point, registration side effect, manifest member, story ID, baseline key, test assertion) that the candidate must reproduce identically.

## Success Criteria

### Measurable Outcomes

- **SC-001**: 53 of 53 elements (derived from the pinned base: 53 manifest modules, 53 tags, 53 `src/ocelle-*.ts` files, 1:1 verified) live in component directories under exactly one layer each; the inventory accounts for every element and every element-owned file, with zero unowned component-specific files outside component directories or documented shared locations.
- **SC-002**: The post-migration dependency graph contains zero forbidden edges — no upward dependency, no cycle, no undocumented same-layer dependency, no shared-layer backdoor — proven by `gate:architecture` on the migrated tree.
- **SC-003**: Every representative architecture-gate defect plant fails the gate for the planted reason on its defective copy, the valid migrated repository passes, and the gate is registered in `gates/gates.json`, run by the plant infrastructure and executed in CI.
- **SC-004**: 100% of pre-migration public entry points (root import, all 53 individual element imports, browser bundle) resolve on the packed candidate with identical registration/side-effect semantics; the packed-package contract tests pass against the candidate.
- **SC-005**: The regenerated manifest declares all 53 elements with semantically unchanged public contracts (members, events, slots, parts, CSS custom properties, superclass/`inheritedFrom` targets), and every module/reference path resolves to a file the packed package ships.
- **SC-006**: The before/after test mapping accounts for every pre-migration test file, case, environment, scenario, fixture and defect plant with unchanged assertion semantics; zero skipped, weakened, deleted or undiscovered tests; the vitest, mutation and test-lint classification covers every relocated file.
- **SC-007**: The Storybook build on the candidate produces the same story IDs, counts and variants as the pre-migration build; visual regression passes against the existing committed baselines with no baseline refresh; axe reports no serious or critical finding.
- **SC-008**: Every quality gate active at the mission base passes on the final candidate: typecheck, lint, style-lint, test-lint, unit/interaction tests, manifest, prefix, contrast, brand-rules, CSP, Storybook build, visual regression, axe, mutation, plants, pins, config-copies, sandbox-paths and signoff/DCO.
- **SC-009**: The constitutional amendment (new principle, MINOR) carries explicit operator approval through the amendment process, and the repository documents the approved architecture and the new-component authoring convention.

## Assumptions

- **Element count (derived, 2026-12-23):** the pinned base declares 53 custom elements — 53 manifest modules, 53 unique tags, 53 `packages/elements/src/ocelle-*.ts` sources, verified 1:1. Every later inventory must reconcile against this count.
- **Pin integrity:** the base branch stays at `14bf265d54c1afe588ea3f30de6c8adb130f0120` for the life of the mission; drift triggers the stop-and-ask rule (FR-028).
- **Operator decisions recorded:** triage 076 approved as a mission with semver `none` on 2026-12-23 (operator: MOES-Media), including keeping record/branch number 076 despite the unrelated open PR #164 prefix. Later decisions (constitution amendment, any Storybook identity trade-off, any unavoidable public change) are recorded as Decision Moments when they arise.
- **Independence:** no prior attempt at this migration is used as input; the classification, dependency analysis, migration strategy and test plan are derived here.
- **Storybook:** the current Storybook version is assumed able to organize navigation by layer through story metadata without changing story IDs; the plan verifies this against the pinned version, and a conflict goes to the operator (FR-014).
- **Spec 045 extension:** the manifest's shipped-path scheme (`dist/<name>.js`, subdirectories kept) extends to nested component directories without changing `packages/elements/package.json`'s published entry-point contract; if that proves impossible, it is an unavoidable public change and stops for an operator decision (FR-020).
- **Constitution amendment scope:** the amendment adds one principle and its rationale; it changes no existing principle and no gate threshold.