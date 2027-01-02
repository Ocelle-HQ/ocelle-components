# Feature Specification: Component co-location, barrel APIs and Atomic Design boundaries

**Feature Branch**: `feat/component-colocation-run4`

**Created**: 2026-12-28

**Status**: Draft

**Input**: Issue Ocelle-HQ/ocelle-components#174 ("Independent architecture mission: component co-location, barrel APIs and Atomic Design boundaries"), approved triage record 076 (`triage/076-component-colocation-atomic-design.md`), pinned mission base `1010cd62405692cfd4e5db97916f7b49c0f34283` on `workflow/design-evidence-and-execution-review` (the base named in issue #174 is explicitly superseded by the operator's instruction). The mission's isolation contract: the issue's approved requirements, the pinned repository and ratified constitution material are the only inputs; no prior attempt, branch, review record or agent memory is reused.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A consumer upgrades and nothing changes (Priority: P1)

As a consumer of `@ocelle/elements` (Kitty Desktop, kitty-mission-ui, the Ocelle web console), I upgrade to the post-migration library and every import path, registration side effect, event payload, style contract and manifest entry behaves exactly as before the structural refactor.

**Why this priority**: The issue's contract is a structure-preserving refactor, not a component redesign. If the public surface moves, the mission has failed regardless of how clean the internal layout is. Every other story is bounded by this guarantee.

**Independent Test**: Capture the public surface of the pre-migration package (root barrel exports, all 53 individual `@ocelle/elements/ocelle-*.js` entry points, the browser bundle entry, the generated `custom-elements.json`, shipped file-path contracts) and of the post-migration package built from the candidate; compare them semantically, and verify every manifest module/declaration path resolves to a file the package actually ships.

**Acceptance Scenarios**:

1. **Given** the pre-migration package at the pinned base, **when** its public surface is captured and the same capture is made of the migrated package, **then** the two are semantically identical: same element tags, public classes/types, attributes, properties, events and event payloads, slots, parts, CSS custom properties, documented base-style hooks, and the same root and individual entry points with the same registration semantics.
2. **Given** a consumer page under strict CSP, **when** it imports any single element entry `@ocelle/elements/ocelle-<tag>.js`, **then** the element registers with the same side-effect semantics as before, with no inline script or style and no network request.
3. **Given** the built package, **when** the manifest check, prefix check, contrast/brand rules, token-only style lint and strict-CSP check run, **then** they pass exactly as they do for the pre-migration baseline.
4. **Given** an unavoidable public change discovered during migration, **when** any check or review surfaces it, **then** work stops for an operator decision instead of silently accepting it.

---

### User Story 2 - A maintainer finds and owns a component in one place (Priority: P1)

As a library maintainer, I open `packages/elements/src/components/<layer>/<ocelle-tag>/` and find the element's implementation, styles, element-owned tests, scenario bodies and stories together, with an explicit `index.ts` exposing only the component's intended public interface.

**Why this priority**: Co-location is the issue's core structural objective: component ownership, discovery, maintenance and parallel development are what the refactor is meant to improve.

**Independent Test**: Enumerate the component inventory from the migrated tree: every one of the 53 tags has exactly one component directory under a valid Atomic Design layer with an `index.ts` barrel; no component-specific file remains in a parallel legacy location; the packed production package contains no test, scenario, test-only-helper or story code.

**Acceptance Scenarios**:

1. **Given** the migrated tree, **when** the component inventory is enumerated against the pinned base, **then** all 53 existing custom elements (including child elements of compound families such as tabs/tab/tab-panel) each have exactly one component directory named after their tag, and no element keeps files in the old flat locations.
2. **Given** a component directory, **when** its `index.ts` is read, **then** it exposes only the intended component-level public interface, including existing public types where applicable, and internal implementation details are not re-exported.
3. **Given** element-owned tests, scenario bodies, helpers, fixtures and stories with a single clear owner, **when** the migration completes, **then** each is co-located with its element using explicit suffixes for distinct execution environments, and no empty files, collapsed suites or duplicated shared scenarios were created to fit the layout.
4. **Given** genuinely cross-component scenarios, shared test drivers, browser fixtures, package/build tests, composition stories, Storybook configuration and visual baselines, **when** ownership is assigned, **then** each stays in its appropriate shared location with a documented ownership decision for ambiguous files.
5. **Given** the production package and browser bundle, **when** the packed output is inspected, **then** no tests, scenarios, test-only helpers, stories or their dependencies ship, and the existing publishing and supply-chain policies are unchanged.

---

### User Story 3 - The architecture enforces Atomic Design boundaries (Priority: P1)

As a governance owner, I have a complete classification inventory and dependency graph for all 53 elements, and an automated `gate:architecture` that rejects missing boundaries, private cross-component imports, invalid placement, upward dependencies, undocumented same-layer dependencies, cycles and shared-infrastructure backdoors.

**Why this priority**: The issue requires enforcement, not just a layout: a gate that cannot catch a violation is vacuous, and directory names alone are not evidence of correct architecture.

**Independent Test**: Run the gate against the migrated repository (it must pass) and against representative defect plants — one per enforced rule — each of which must fail for its intended reason; verify the valid repository is accepted.

**Acceptance Scenarios**:

1. **Given** the classification inventory, **when** each of the 53 elements is reviewed, **then** it is assigned to exactly one Atomic Design layer (atoms, molecules, organisms, templates; foundations remain the existing `@ocelle/tokens` and `@ocelle/styles` packages) by its actual responsibility, composition semantics and dependencies, with recorded rationale for ambiguous components and compound families.
2. **Given** the dependency graph, **when** static imports, re-exports, side-effect imports and composition-through-template/registration dependencies are analyzed, **then** every inter-layer edge flows downward (templates → organisms → molecules → atoms → foundations), levels may be skipped, atoms depend on no higher layer, and no cycle exists.
3. **Given** a same-layer dependency (e.g. a compound family), **when** it is reviewed, **then** it is justified and documented, and no same-layer dependency is circular.
4. **Given** the architecture gate, **when** a representative plant violates each enforced rule, **then** the gate fails for the intended reason, and **when** the valid migrated repository is checked, **then** the gate passes.
5. **Given** shared infrastructure under `src/shared/`, **when** a component imports from it, **then** the import creates no upward dependency and no access to another component's private implementation; the gate's model of intentional consumer-provided slots versus implementation dependencies, and what it can and cannot prove, is documented.
6. **Given** an existing structural violation discovered during analysis, **when** it is resolved without changing observable component behavior, **then** the resolution is recorded; a genuine design conflict escalates through the existing governance workflow instead of a silent exemption.

---

### User Story 4 - The visual source of truth keeps its identities (Priority: P2)

As a Storybook maintainer, the navigation is organized by Atomic Design layer while every story keeps its existing ID, baseline key, title, variant, state and committed light/dark baseline image.

*Recorded operator decision (MOES-Media, 2026-12-28): **freeze** — the pinned Storybook version proved unable to preserve IDs under reorganization (probe P-4, negative), so navigation structure and story IDs stay unchanged for this mission; see research.md R-06.2 and contracts/storybook-identity.md §Navigation.*

**Why this priority**: Constitution Principle V makes committed visual baselines the proof of no visual change; the navigation reorganization is only acceptable if it cannot invalidate that evidence.

**Independent Test**: Build Storybook before and after the migration and compare the story ID sets, counts, titles and variants; run visual regression and axe against the existing committed baselines in the pinned environment.

**Acceptance Scenarios**:

1. **Given** the pinned Storybook version, **when** navigation is reorganized by layer, **then** all existing story IDs and baseline keys are preserved; if the version cannot preserve them, the trade-off is presented for operator approval before any identity contract changes, and baselines are never regenerated to conceal a difference.
2. **Given** the built Storybook, **when** visual regression runs against the committed baselines, **then** it passes with no intentional visual change and no baseline refresh.
3. **Given** Storybook compositions that are not actual custom elements, **when** they are organized, **then** they remain in the Storybook workspace with their navigation classified by role.

---

### User Story 5 - The test estate keeps its inventory and environments (Priority: P2)

As a quality owner, every pre-migration test, scenario, fixture, plant and mutation record still exists after relocation, runs in the same execution environment, and asserts the same behavior.

**Why this priority**: The issue forbids skipped, weakened, deleted or silently undiscovered tests; the repository classifies tests by directory (vitest projects, mutation sharding, touch exclusions), so a relocation that changes classification silently would violate the contract.

**Independent Test**: Compare the pre- and post-migration test inventories: per-environment file sets (unit/interaction, touch-browser, entry, browser, node, build), test case name sets, and vitest project assignment; then run the suites.

**Acceptance Scenarios**:

1. **Given** the pre-migration test inventory at the pinned base, **when** the migration completes, **then** every test file maps to a post-migration location with its execution environment unchanged, the comparison accounts for every rename or relocation, and no test is skipped, weakened, deleted or silently undiscovered.
2. **Given** the vitest, mutation-specific and test-lint configurations and the browser harnesses, **when** test discovery and classification run, **then** directory-based classification and touch exclusions remain correct for the new layout.
3. **Given** defect plants and equivalent-mutant records, **when** the gates run on the candidate, **then** each still detects what it claims, and it is demonstrated that meaningful changes are still detected after file relocation (no blanket exemption of moved files, no lowered thresholds).
4. **Given** the shared test Driver, browser command registrations and owned scenarios, **when** the migration touches them, **then** ownership is explicit in the design, cross-component scenarios stay shared, and the suites keep their environments.

---

### User Story 6 - Governance records the new architecture (Priority: P3)

As the project's governance owner, the proposed constitutional principle and the authoring convention are recorded through the prescribed process, with operator approval, and the design phase stops at the approved design gate.

**Why this priority**: It ships with the mission and is required by the issue, but it is a record and an approval flow, not runtime behavior.

**Independent Test**: The constitutional amendment exists as a versioned, operator-approved record produced through `/speckit-constitution`; the authoring convention is documented; the plan's Complexity Tracking records any exception with scope, rationale and sunset.

**Acceptance Scenarios**:

1. **Given** constitution v1.3.1's Governance section, **when** the new principle "Component Co-location, Encapsulation and Atomic Design Boundaries" is proposed, **then** it goes through the prescribed amendment process (pull request, operator approval, semantic-versioned constitution) and is not adopted by agent action alone.
2. **Given** the migrated repository, **when** a new component is authored, **then** a documented convention covers the component directory, barrel API, styles file, owned tests, stories and layer classification, and the architecture gate enforces it.

---

### Edge Cases

- An element with no component-owned styling: no `<tag>.styles.ts` is invented; the barrel simply exposes what exists.
- Compound families where children and parent reference each other through composition: same-layer dependencies are documented per family; circular references are still rejected.
- A Storybook composition that is not a custom element: it stays in the Storybook workspace; navigation is classified by role, not forced into a component layer.
- Historical records (`specs/`, `ops/`, `triage/`, `reviews/`) that name old source paths: they are immutable project records and are never bulk-rewritten to match the new layout.
- Generated artifacts (custom-elements manifest, visual baselines, run summaries): regenerated only through their documented generation step, never to conceal a difference.
- An existing element that imports another element's private implementation: resolved to the declared boundary without behavior change; a genuine design conflict escalates to the operator.
- Tests whose discovery depends on directory shape (touch exclusions, entry tests, mutation shards, affected-selection): classification configs are updated in the same wave as the relocation that invalidates them.
- `@ocelle/tokens` and `@ocelle/styles`: their package architecture is untouched by this mission.

## Requirements *(mandatory)*

### Functional Requirements

**Inventory and layout**

- **FR-001**: The migration MUST inventory every custom element and its owned files, shared dependencies and public entry points from the pinned mission base, deriving the exact exported element count from that tree (53 individual `@ocelle/elements/ocelle-*.js` entry points at `1010cd62`) and accounting for every entry.
- **FR-002**: Every custom element MUST have exactly one directory under `packages/elements/src/components/<layer>/` named after its existing custom-element tag, including child elements of compound families.
- **FR-003**: Every component MUST have an explicit `index.ts` exposing only its intended component-level public interface, including existing public types where applicable; internal implementation details MUST NOT be public.
- **FR-004**: Component-owned styling MUST be separated into `<tag>.styles.ts` using Lit's CSS/adopted-stylesheet mechanism wherever applicable, preserving style composition, ordering, specificity, token references and shadow/light DOM semantics; no external CSS runtime loader and no CSP exception.
- **FR-005**: Element-owned tests, scenario bodies, helpers, fixtures and stories with a single clear owner MUST be co-located, using explicit suffixes for distinct execution environments (including touch and strict-CSP browser suites); genuinely cross-component scenarios, shared test drivers, browser fixtures, package/build tests, composition stories, Storybook configuration and visual baselines MUST remain in their appropriate shared locations, with ownership decisions documented for ambiguous files.
- **FR-006**: The migration MUST NOT invent empty files, collapse distinct suites, or duplicate shared scenarios to fit the layout.

**Classification and dependency boundaries**

- **FR-007**: Every element MUST be classified into exactly one Atomic Design layer — atoms, molecules, organisms, templates — by its actual responsibility, composition semantics and dependencies; foundations remain the separate existing `@ocelle/tokens` and `@ocelle/styles` packages; application-specific pages remain in consumers.
- **FR-008**: Dependencies between component layers MUST flow downward only (templates → organisms → molecules → atoms → foundations); layers MAY skip intermediate levels; atoms MUST NOT depend on higher-layer components.
- **FR-009**: Same-layer dependencies are permitted only when justified and documented (e.g. compound component families); circular dependencies MUST be rejected even within a layer; no artificial classification or split of working components solely to fit the taxonomy.
- **FR-010**: A component MUST NOT import another component's private implementation; legitimate inter-element dependencies MUST use the element's declared boundary. Shared infrastructure (`src/shared/`) MAY be used across layers but MUST NOT become a backdoor for upward dependencies or private-implementation imports; the shared-layer boundary is defined and enforced.
- **FR-011**: A complete classification inventory and dependency graph MUST be produced with rationale for ambiguous components, compound families and same-layer dependencies; existing violations MUST be resolved without changing observable component behavior; genuine design conflicts escalate through the existing governance workflow.
- **FR-012**: The dependency analysis MUST cover static imports, re-exports, side-effect imports and other relevant mechanisms, including composition through templates or registration; intentional consumer-provided slots MUST be distinguished from implementation dependencies; the architecture gate's model of these cases and what it can prove MUST be documented.
- **FR-013**: Atomic Design is an internal architectural hierarchy: no separate npm packages for the layers and no new release boundary are created.

**Public surface and compatibility**

- **FR-014**: The refactor MUST NOT change existing element behavior or introduce new component features. All existing element tags, public classes/types, attributes, properties, events and event payloads, slots, parts, CSS custom properties, accessibility behavior and documented contracts MUST be preserved.
- **FR-015**: The root package import, every existing individual `@ocelle/elements/ocelle-*.js` import, the browser bundle entry point and every documented shipped file-path contract MUST be preserved; individual imports MUST retain their existing registration/side-effect semantics.
- **FR-016**: The Custom Elements Manifest MUST remain complete and semantically equivalent, with valid shipped module/declaration paths and no duplicate or missing element definitions (building on the shipped-path contract of `specs/045-manifest-dist-paths`); element discovery (`packages/elements/scripts/manifest.ts`, `gates/bin/manifest.ts`) MUST become correct for the new recursive layout. If an unavoidable public change is discovered, work stops for an operator decision.
- **FR-017**: Strict CSP, offline support, token-only styling, keyboard behavior, forced-colors/reduced-motion support and the constitution's accessibility requirements MUST continue to hold for every element.
- **FR-018**: No tests, scenarios, test-only helpers, Storybook stories or their dependencies MAY ship in the production package or browser bundle; existing package publishing and supply-chain policies are unchanged.
- **FR-019**: The `@ocelle/tokens` and `@ocelle/styles` package architecture MUST remain unchanged.

**Storybook**

- **FR-020**: Storybook navigation MUST be organized by Atomic Design layer while retaining existing story IDs, baseline keys, titles, variants, states and light/dark baseline images, with no intentional visual change; if the pinned Storybook version cannot preserve IDs under reorganization, the trade-off goes to the operator before any identity contract changes, and baselines are never regenerated to conceal a change.
  - *Recorded operator decision (MOES-Media, 2026-12-28): the trade-off was presented and the freeze option chosen — navigation structure and story IDs stay unchanged for this mission; see research.md R-06.2 and contracts/storybook-identity.md §Navigation.*

**Tests and gates**

- **FR-021**: Existing test assertions, test cases, execution environments, isolation, shared scenario coverage and defect plants MUST be preserved; no test may be skipped, weakened, deleted or silently undiscovered; the before/after test inventory and execution classification MUST be demonstrated equivalent, accounting for every renamed or relocated test, scenario and fixture, with original assertion semantics and all required environments retained.
- **FR-022**: All existing required quality gates MUST pass on the candidate (typecheck, ESLint, Stylelint token-only, test-quality lint, unit/interaction tests, manifest, prefix, contrast, brand rules, strict CSP, Storybook build, visual regression, axe, mutation testing, gate plants, pins, config copies, sandbox paths, signoff/DCO and any additional gate active at the mission base); moved files are never blanket-exempted, thresholds are never lowered, and gate thresholds, run policies and coverage are never changed to reduce load.
- **FR-023**: A new architecture gate (`gate:architecture`) integrated into the existing quality-gate and plant infrastructure MUST validate layer placement, forbidden upward dependencies, undocumented same-layer dependencies, circular dependencies and shared-infrastructure boundary violations, while allowing documented shared infrastructure and legitimate compatibility entry points; it MUST include representative defect plants and valid examples, and directory names alone MUST NOT count as evidence of correct architecture.
- **FR-024**: It MUST be demonstrated that meaningful changes are still detected after file relocation (mutation and plant evidence on the relocated files).

**Governance and delivery**

- **FR-025**: The constitutional principle "Component Co-location, Encapsulation and Atomic Design Boundaries" MUST be proposed through the prescribed amendment process (pull request, operator approval, `/speckit-constitution`, semantic-versioned constitution); architectural decisions and any constitution exceptions are recorded explicitly, exceptions in the plan's Complexity Tracking with scope, rationale and sunset.
- **FR-026**: Historical specs, ops, triage and review evidence are immutable project records; their paths are never bulk-rewritten to match the new architecture.
- **FR-027**: The mission MUST deliver reviewable signed-off commits and a draft pull request against `workflow/design-evidence-and-execution-review` containing only this mission's changes, with the migration inventory, architecture decisions, before/after API/test/story evidence, gate receipts, unresolved findings and an explicit compatibility statement; agents never merge, and the design phase stops at the approved design gate.
- **FR-028**: The work MUST follow the repository's Spec Kit workflow at the pinned revision (approved triage record, specify, spec check, plan, plan squad, tasks, execution review, operator gates); approvals are never fabricated, backfilled or inferred from silence, a green check or another agent's verdict.

### Key Entities *(include if feature involves data)*

- **Component**: one custom-element tag with its directory under `src/components/<layer>/`, its barrel `index.ts`, its optional `<tag>.styles.ts`, its co-located owned tests/scenarios/stories, its layer classification and its declared public interface.
- **Layer**: atoms, molecules, organisms, templates (internal hierarchy); foundations = the existing `@ocelle/tokens` and `@ocelle/styles` packages, unchanged.
- **Dependency graph**: nodes are components and shared modules; edges are static imports, re-exports, side-effect imports and composition/registration dependencies, each kinded and directional.
- **Public surface**: root barrel exports, the 53 individual entry points, the browser bundle entry, the manifest, and the documented contracts (attributes, properties, events, slots, parts, CSS custom properties, base-style hooks).
- **Evidence**: the migration inventory, before/after surface comparisons, test/story inventory comparisons, gate receipts (exact candidate SHA, run ID, scope, result) and probe receipts.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 53 of 53 elements at the pinned base are inventoried, classified into exactly one layer and migrated into component directories; zero elements remain in the flat legacy layout and zero unowned component-specific files remain.
- **SC-002**: The packed-package comparison reports zero public-surface differences: identical root and 53 individual entry points, identical browser bundle entry, semantically identical manifest with every module/declaration path resolving to a shipped file, and identical registration side effects.
- **SC-003**: The dependency graph reports zero upward edges, zero cycles, and every same-layer edge documented; the architecture gate passes on the valid migrated tree and each representative plant category fails for its intended reason.
- **SC-004**: The Storybook build reports the same story ID set and count as the pinned base; visual regression passes against the existing committed baselines with zero baseline refreshes; axe reports no new serious or critical finding.
- **SC-005**: The before/after test comparison reports identical per-environment test case sets (unit/interaction, touch, entry, browser, node, build) with zero skipped, deleted or undiscovered tests, and all suites pass on the candidate.
- **SC-006**: Every required CI gate is green on the exact candidate SHA with recorded run receipts; no gate threshold, exclusion or policy was altered to obtain the result.
- **SC-007**: The constitutional amendment and the authoring-convention documentation exist as approved, versioned records; the design-phase artifacts (spec, plan, tasks, reviews, execution contract) are complete at the approved design gate with no unresolved operator decision.

## Assumptions

- The pinned base `1010cd62405692cfd4e5db97916f7b49c0f34283` on `workflow/design-evidence-and-execution-review` is authoritative; the issue's older SHA `14bf265d…` is explicitly superseded by the operator's instruction, and the parent branch must not move during the mission without an operator decision.
- The issue's isolation contract holds for the whole mission: no prior attempt, related branch, review record, PR diff or agent memory is used as input; all inventories, classifications and proofs are derived independently from the pinned tree.
- This run is design-only: it stops at the approved design gate. Implementation follows later under the same workflow, with the operator merging.
- The operator pre-authorized the draft mission PR stacked on the parent branch and advance approval for design-stage history folds (archive refs plus lease pushes); probe branches/PRs and any identity-contract or public-surface conflict require separate operator authorization at their gates.
- Expensive full gates run in GitHub Actions on the authorized PR/probe refs; local runs stay focused, and CI evidence is recorded with exact candidate SHAs, run IDs and scope.
- The illustrative directory tree in the issue defines file responsibilities, not a mandatory file count per component or a binding classification of existing elements.