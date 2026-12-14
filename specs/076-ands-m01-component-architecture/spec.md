# Feature Specification — Component co-location, barrel APIs and Atomic Design boundaries

**Git branch** `076-ands-m01-component-architecture`
**Feature directory** `specs/076-ands-m01-component-architecture`
**Created** 2026-12-14
**Status** Draft
**Input** Issue #151 and epic #157 (ANDS programme), approved triage 076 (`triage/076-ands-m01-component-architecture.md`), and proposed ADR-0093 (merged as Proposed in Ocelle-HQ/docs).

## User Scenarios & Testing *(mandatory)*

Consumer need (Principle VI): the maintainers of `@ocelle/elements` and the coding agents that build on it must be able to find everything belonging to one component in one place, and the structure that keeps component ownership and dependencies honest must be checked, not remembered. This mission answers ANDS mission 01 (issue #151, epic #157) and is the prerequisite for the canonical component graph (mission 02, issue #152). No spec-kitty/spec-kitty-design issue applies.

### User Story 1 — One directory per component, with everything it owns inside (Priority: P1)

A maintainer (or agent) picking up any element opens one directory under `packages/elements/src/components/<layer>/`, named after the element's tag, and finds its implementation, component-owned stylesheet, element-owned tests, scenario bodies, fixtures and Storybook story, plus an `index.ts` exposing exactly the component's public interface. Truly shared infrastructure stays in its shared home; no component-specific file lives outside its directory, and no component imports another component's private implementation.

**Why this priority**: ownership and discovery are the mission's core; classification, the dependency graph and the architecture gate all read this structure.

**Independent test**: after the migration, enumerate every exported element and its owned files from the repository itself: each has a directory holding the required files, its barrel exposes the pre-migration public interface, and no orphan component-specific file or parallel legacy implementation remains.

**Acceptance Scenarios**:

1. **Given** the migrated repository, **when** any element's directory is listed, **then** it contains that element's implementation, styling, element-owned tests, scenarios and story where they exist, plus its `index.ts`; and no other component directory references its private implementation.
2. **Given** the package's public barrels, **when** they are compared against the pre-migration baseline, **then** every public export, type and entry point is present with the same name and registration semantics.
3. **Given** a compound family (tabs, tab and tab-panel), **when** the layout is inspected, **then** each custom element has its own directory.

---

### User Story 2 — Layers are explicit, dependencies flow downward, and a gate proves it (Priority: P1)

Every element is classified into exactly one Atomic Design layer by its actual responsibility, composition semantics and dependencies. A complete classification inventory and dependency graph record the decisions, the rationale for ambiguous components, compound families and justified same-layer dependencies. An architecture gate (`gate:architecture`) mechanically checks layer placement, forbidden upward dependencies, cycles, undocumented same-layer dependencies and shared-infrastructure backdoors; representative defect plants prove each check can fail, and the valid repository proves it passes. Directory names are not evidence of correct architecture.

**Why this priority**: without machine-checked boundaries the new layout decays; the issue forbids relying on names and requires proven, non-vacuous enforcement.

**Independent test**: run the gate against the migrated repository (must pass with no exemptions) and against planted violations of each rule class (each must fail for its intended reason).

**Acceptance Scenarios**:

1. **Given** the classification inventory, **when** it is checked against the exported elements at the mission base, **then** every element appears exactly once with one layer and, where ambiguous, documented rationale.
2. **Given** a planted upward import (atom → molecule), a dependency cycle, an undocumented same-layer dependency, a shared-layer backdoor or a misplaced component-owned file, **when** the gate runs, **then** it fails for that reason.
3. **Given** the valid migrated repository, **when** the gate runs, **then** it passes.

---

### User Story 3 — Consumers and gates see zero change (Priority: P1)

The migration changes no observable behaviour: tags, public classes/types, attributes, properties, events and payloads, slots, parts, CSS custom properties, accessibility behaviour, the root import, every individual `@ocelle/elements/ocelle-*.js` import with its registration/side-effect semantics, the browser bundle entry point, shipped file-path contracts, Custom Elements Manifest semantics, story titles/IDs/variants/states and baselines, and the full test inventory across all execution environments survive the relocation. Existing quality-gate guarantees, including mutation testing and red/green evidence, hold after the move.

**Why this priority**: this is the mission's hard constraint; a broken contract fails the mission regardless of how good the new structure is.

**Independent test**: compare the packed package, declarations, browser bundle, manifest and test/story inventory against the pre-migration baseline, then run the full required gate suite.

**Acceptance Scenarios**:

1. **Given** the pre-migration baseline and the migrated build, **when** public exports, entry points and manifest module paths are compared, **then** they are semantically identical and every manifest path resolves to a shipped file.
2. **Given** the migrated repository, **when** the test inventory is enumerated per execution environment, **then** it matches the baseline with no skipped, weakened, deleted or silently undiscovered tests.
3. **Given** the existing committed visual baselines, **when** visual regression runs in the pinned environment, **then** it passes without any baseline refresh.

---

### User Story 4 — Storybook navigation reflects the layers without touching story identity (Priority: P2)

Storybook navigation is organised by Atomic Design layer while story IDs, variants, states and light/dark baseline keys are preserved. Storybook compositions that are not custom elements may remain in the Storybook workspace, organised by role. Where the pinned Storybook version cannot group navigation without changing IDs, the trade-off goes to the operator before any identity contract changes; baselines are never regenerated to conceal a difference.

**Why this priority**: navigation is discoverability value subordinate to identity preservation; the issue makes an ID change an explicit operator decision.

**Independent test**: build Storybook before and after: story IDs, counts and variants are identical and the navigation shows the layers.

**Acceptance Scenarios**:

1. **Given** the migrated repository, **when** Storybook builds, **then** the story ID set, counts and variants match the baseline and navigation is grouped by layer.
2. **Given** a Storybook version that cannot preserve IDs under grouping, **when** the trade-off is investigated, **then** it is presented for an operator decision before any identity change.

---

### User Story 5 — The architecture outlives the migration (Priority: P2)

The new-component authoring convention is documented; `gate:architecture` is integrated into the existing quality-gate and plant infrastructure; and the constitutional principle "Component Co-location, Encapsulation and Atomic Design Boundaries" is proposed through the prescribed amendment process, subject to operator approval. Architectural decisions and any constitution exceptions are recorded explicitly.

**Why this priority**: durability of the structure; the amendment is operator-gated and must not block the mission's verifiable outcomes.

**Independent test**: the amendment is carried as a change to the constitution for operator approval; the gate appears in the gate inventory with its plants; the authoring guide documents the convention with examples.

**Acceptance Scenarios**:

1. **Given** the finished mission, **when** a new component is authored following the documented convention, **then** the gate accepts it without exemptions.
2. **Given** the proposed constitutional amendment, **when** it is reviewed, **then** it states the principle, its rationale and its relation to existing principles, and waits for operator approval.

---

### Edge Cases

- Elements exported since issue #151 was filed (the anchored popover, #108): the mission-base inventory governs — 53 elements at `f99bd33fc`, not the 52 the issue names.
- Compound families: every child element gets its own directory; family relationships are documented in the inventory.
- Storybook-only compositions that are not custom elements: they stay in the Storybook workspace and are organised by role.
- Shared test drivers, browser fixtures, composition stories, Storybook configuration and visual baselines: they stay in their shared locations; ownership decisions for ambiguous files are documented.
- Renames versus relocations: mutation diff selection and equivalent-mutant records must still account for moved files; meaningful changes stay detected.
- Ambiguous same-layer dependencies: permitted only when justified and documented; circular dependencies are never permitted, within or across layers.
- Consumer-provided slots versus implementation dependencies: the architecture gate's model of these cases and what it can prove is documented.
- Historical specs, ops, triage and review evidence: never bulk-rewritten to match the new paths.
- A genuine design conflict discovered during classification: escalated through the existing governance workflow, not silently resolved.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The elements package MUST organise every custom element into its own directory under `packages/elements/src/components/<layer>/`, named after the element's tag, including child elements of compound families.
- **FR-002**: Every component directory MUST contain an `index.ts` exposing only that component's intended public interface, including existing public types where applicable; internal implementation details MUST NOT be exposed.
- **FR-003**: Component-owned styling MUST live in `<tag>.styles.ts` inside the component directory, using Lit's CSS/adopted-stylesheet mechanism wherever applicable; no external CSS runtime loader and no CSP exception; style composition, ordering, specificity, token references and shadow/light DOM semantics are preserved.
- **FR-004**: Element-owned tests, scenario bodies, helpers, fixtures and stories MUST be co-located in the component directory where they have a single clear owner; the existing `.test.ts` convention and explicit execution-environment suffixes (including touch and strict-CSP browser suites) are preserved; no empty files, collapsed suites or duplicated shared scenarios are invented to fit the layout.
- **FR-005**: Genuinely shared implementation modules MUST have a clear internal home (e.g. `src/shared/`); a component MUST NOT import another component's private implementation; legitimate inter-element dependencies use the declared boundary; unintended custom-element registration is avoided.
- **FR-006**: The `@ocelle/tokens` and `@ocelle/styles` package architecture MUST remain unchanged.
- **FR-007**: Every element MUST be classified into exactly one Atomic Design layer (Foundations = the existing tokens and base styles; Atoms; Molecules; Organisms; Templates) by its actual responsibility, composition semantics and dependencies; Atomic Design is an internal hierarchy, not a packaging or release strategy; application-specific pages stay in consumers.
- **FR-008**: Layer dependencies MUST flow downward (templates → organisms → molecules → atoms → foundations), skipping intermediate levels where justified; atoms MUST NOT depend on higher layers; same-layer dependencies require documented justification; circular dependencies are forbidden even within a layer; shared infrastructure MUST NOT become a backdoor for upward dependencies or private imports, and its boundary is defined and enforced.
- **FR-009**: The mission MUST produce a complete classification inventory and dependency graph with rationale for ambiguous components, compound families and same-layer dependencies, analysing static imports, re-exports, side-effect imports and registration/template composition where applicable, and MUST resolve existing violations without changing observable component behaviour.
- **FR-010**: Storybook navigation MUST be organised by Atomic Design layer while retaining existing story titles, IDs, variants, states and light/dark baseline keys; any identity change requires explicit operator approval; baselines are never regenerated to conceal a difference. If layer-grouped navigation would require a story identity change, navigation stays flat this mission and the trade-off goes to the operator (R-07 fallback, US4).
- **FR-011**: A `gate:architecture` gate MUST validate layer placement, forbidden upward dependencies, undocumented same-layer dependencies, circular dependencies and shared-infrastructure boundary violations, reject missing component boundaries and unauthorised private imports, allow documented shared infrastructure and legitimate compatibility entry points, and carry representative defect plants plus valid examples proving it is non-vacuous.
- **FR-012**: The migration MUST preserve all existing element tags, public classes/types, attributes, properties, events and event payloads, slots, parts, CSS custom properties, accessibility behaviour and documented contracts.
- **FR-013**: The migration MUST preserve the root package import, every existing individual `@ocelle/elements/ocelle-*.js` import with its existing registration/side-effect semantics, the browser bundle entry point and any documented shipped file-path contracts.
- **FR-014**: The Custom Elements Manifest MUST remain complete and semantically equivalent, with valid shipped module/declaration paths and no duplicate or missing element definitions; `packages/elements/scripts/manifest.ts` and `gates/bin/manifest.ts` (currently non-recursive discovery, spec 045 shipped-path contract) MUST account for the new layout; an unavoidable public change stops for an operator decision.
- **FR-015**: Strict CSP, offline support, token-only styling, keyboard behaviour, forced-colors/reduced-motion support and the constitution's accessibility requirements MUST be preserved.
- **FR-016**: The existing test inventory, assertions, execution environments, isolation, shared scenario coverage and defect plants MUST be preserved; no test is skipped, weakened, deleted or silently undiscovered; meaningful changes to relocated files stay detected; test-only content never ships in the production package or browser bundle.
- **FR-017**: All existing quality-gate guarantees MUST pass on the landing candidate, including typecheck, lint, style lint, test lint, unit/interaction tests, manifest, prefix, contrast, brand rules, CSP, Storybook build, visual regression, axe, mutation, plants, pins, config copies, sandbox paths and signoff/DCO; moved files are not blanket-exempt and no threshold is lowered.
- **FR-018**: The new constitutional principle "Component Co-location, Encapsulation and Atomic Design Boundaries" MUST be proposed through the prescribed constitution amendment process, subject to operator approval; architectural decisions and any constitution exceptions are recorded explicitly.
- **FR-019**: The PR MUST deliver the migration inventory, architecture decisions, before/after API/test/story evidence, gate receipts, any unresolved findings and an explicit compatibility statement, with reviewable signed-off commits; the operator merges, and the PR says so.
- **FR-020**: The mission MUST NOT change runtime component behaviour, design tokens, consumer APIs or dependency versions unless separately approved, and MUST NOT add components, split packages, migrate frameworks, redesign visuals or weaken governance.

### Key Entities

- **Component directory**: one directory per custom element under `packages/elements/src/components/<layer>/`, owning implementation, styling, element-owned tests/scenarios/fixtures/stories and the barrel API.
- **Layer classification**: exactly one Atomic Design layer per element, with downward dependency-direction rules and documented same-layer exceptions.
- **Classification inventory and dependency graph**: the complete record of elements, owned files, shared dependencies, public entry points, layers, dependency edges and rationale at the mission base.
- **Architecture gate (`gate:architecture`)**: the mechanical check of placement and dependency rules, integrated with the existing quality-gate and plant infrastructure.
- **Constitutional amendment**: the proposed "Component Co-location, Encapsulation and Atomic Design Boundaries" principle, versioned per the constitution's governance rules.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of elements exported at the mission base (`f99bd33fc`: 53 `ocelle-*.ts` modules and 53 manifest modules) have a co-located directory, and zero orphan component-specific files remain.
- **SC-002**: 100% of exported elements carry exactly one layer classification; the inventory documents the rationale for every ambiguous component, compound family and same-layer dependency.
- **SC-003**: The architecture gate fails each representative planted violation class (upward import, cycle, undocumented same-layer dependency, shared-layer backdoor, misplaced component-owned file, missing boundary, unauthorised private import) for its intended reason, and passes the valid repository with no exemptions.
- **SC-004**: Zero public-contract differences: packed package exports, individual entry points, registration semantics, browser bundle and manifest module paths are semantically identical to the pre-migration baseline, and every manifest path resolves to a shipped file.
- **SC-005**: Storybook builds with identical story IDs, counts and variants; visual regression passes against the existing committed baselines with no refresh.
- **SC-006**: The per-environment test inventory matches the baseline with no skipped, weakened, deleted or undiscovered tests, and all required gates pass on the exact landing candidate.
- **SC-007**: Mutation still detects meaningful changes to relocated files: representative plants on moved files fail for the right reason, and equivalent-mutant records remain intact.

## Assumptions

- The mission base is `f99bd33fc` (current `main` at triage time): 53 exported elements, not the 52 issue #151 names — the anchored popover (#108) merged after the issue was filed. The issue itself requires inventorying the actual mission base. Reconciled before implementation (review ANDS-M01-IR-005): the branch merged `origin/main` (`b843a430f`, #145 — three new shared modules, button/tooltip behaviour and tests, description-only CEM change); the element count stays 53; the implementation baseline is the reconciled tree (`587e2c3b9`), every inventory fact re-probes there during Phase 1, and the historical evidence at `f99bd33fc` is never rewritten.
- The overlay→icon side-effect import is removed per operator decision (2026-12-14, issue #151 escalation, `reviews/conflict-decisions.md`): direct `dist/overlay.js` consumers no longer get `ocelle-icon` registration transitively; the root barrel and every migrated wave keep registering every element, so no tag, class or behaviour of any element changes. The three `@internal` helpers and `Row` move to `src/shared/` (surface-neutral).
- The issue's illustrative directory tree is not a binding file inventory; the assignee owns the migration strategy, ordering, tooling and test plan within the stated contract (issue #151, "Implementation autonomy").
- The pinned Storybook version is assumed to support navigation grouping without changing story IDs; if it cannot, the trade-off goes to the operator before any identity change (the issue requires this).
- The constitutional amendment is proposed by this mission and ratified by the operator through the amendment process; ratification is not a precondition for the migration's verifiable outcomes.
- User stories are prioritised, not strictly sequential; `tasks.md` sequences prerequisites (inventory and classification before gate and migration completion).
- Downstream ANDS missions (02–06, issues #152–#156) and the CI-policy issues (#33, #34, #40, #48, #55) are out of scope; this mission preserves their contracts only. #88 (split-pane recipe) is mission 05's concern.
- No dependency upgrades, test-framework changes, new components, visual changes or package splits; the public portfolio and release order are unchanged.