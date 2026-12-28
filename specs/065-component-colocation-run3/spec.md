# Feature Specification: Component Co-location, Encapsulation and Atomic Design Boundaries

**Feature Branch**: `feat/component-colocation-run3` (feature directory `specs/065-component-colocation-run3`)

**Created**: 2026-12-28

**Status**: Draft

**Input**: Issue Ocelle-HQ/ocelle-components#174 (body is the requirements source), triage record
`triage/076-component-colocation-run3.md` (approved), and its spec prompt. Mission baseline: commit
`d59b3e4522d0992802f75085d20fd26534e5475f` on `workflow/design-evidence-and-execution-review`
(Spec Kit workflow `ocelle-sdd` 1.6.0), pinned by the operator for Run 3, superseding the older
starting commit `14bf265d54c1afe588ea3f30de6c8adb130f0120` named in the issue body for this run
only. This is an independently scoped evaluation mission (Run 3): no prior implementation attempt,
design, review finding or archived evidence is an input.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consumers see zero change (Priority: P1)

A consumer of `@ocelle/elements` (Kitty Desktop, Kitty Dashboard/kitty-mission-ui, the Ocelle web
console) upgrades to the migrated library and nothing they rely on moves: every element tag, public
class/type, attribute, property, event and payload, slot, part, CSS custom property, accessibility
behavior, documented contract, root package import, individual `@ocelle/elements/ocelle-*.js`
import, browser bundle entry point and shipped file-path contract behaves exactly as before, with
the same registration and side-effect semantics.

**Why this priority**: the refactor is structural only; a broken consumer contract is the failure
mode that invalidates everything else.

**Independent Test**: compare the packed package, declarations, browser bundle and manifest against
the pre-migration baseline at the pinned commit, and run every required quality gate on the final
candidate.

**Acceptance Scenarios**:

1. **Given** the pre-migration baseline, **When** the migrated candidate is packed, **Then** the
   Custom Elements Manifest is complete and semantically equivalent, every module/declaration path
   resolves to an actual shipped file, and there are no duplicate or missing element definitions.
2. **Given** a consumer importing the root package or any individual `@ocelle/elements/ocelle-*.js`
   entry, **When** the module loads, **Then** registration and side-effect semantics are unchanged.
3. **Given** the baseline's test, story and visual inventories, **When** the candidate is checked,
   **Then** every test assertion, case, execution environment, story title/ID/variant/state and
   baseline key is preserved, and visual regression passes against the committed baselines without
   refresh.

---

### User Story 2 - Maintainers find every component (Priority: P2)

A maintainer opening `packages/elements/src/components/<layer>/<tag>/` sees one directory per custom
element, named after its tag, with an explicit `index.ts` exposing only that component's intended
public interface, component-owned styling separated into `<tag>.styles.ts`, and component-owned tests,
scenario bodies, helpers, fixtures and stories co-located where they have a single clear owner.
Genuinely shared modules live in `src/shared/` with a defined boundary. No parallel legacy
implementations and no unowned component-specific files remain.

**Why this priority**: ownership, discovery, maintenance and parallel development are the stated
objective of the mission.

**Independent Test**: an inventory audit accounts for every element and every component-owned file
from the actual mission base: one directory per element (including child elements in compound
families), a barrel per component, and documented ownership for every ambiguous file.

**Acceptance Scenarios**:

1. **Given** the baseline element list (53 `ocelle-*.ts` entry sources = 53 manifest modules),
   **When** the migration completes, **Then** every element has its own directory and every exported
   element is accounted for in the classification inventory.
2. **Given** a component directory, **When** its `index.ts` is read, **Then** it exposes the intended
   component-level public interface including existing public types, and no internal implementation
   detail.
3. **Given** a file whose ownership is ambiguous, **When** the inventory is reviewed, **Then** an
   ownership decision is documented.

---

### User Story 3 - Dependencies respect Atomic Design layers (Priority: P2)

Every existing element is classified into exactly one Atomic Design layer (atoms, molecules,
organisms, templates) by its actual responsibility, composition semantics and dependencies, with a
complete inventory and dependency graph documenting rationale for ambiguous components, compound
families and same-layer dependencies. Dependencies between layers flow downward (templates →
organisms → molecules → atoms → foundations), layers may skip levels, same-layer dependencies are
allowed only when justified and documented, and there are no circular dependencies. A component must
not import another component's private implementation; legitimate inter-element dependencies use the
declared boundary.

**Why this priority**: the layer hierarchy and dependency direction are the architectural contract
the mission introduces; without them the co-location is only cosmetic.

**Independent Test**: the classification inventory and dependency graph are complete in both
directions (every element classified; every dependency edge explained), and existing violations are
resolved without changing observable component behavior.

**Acceptance Scenarios**:

1. **Given** the baseline import graph (static imports, re-exports, side-effect imports, template
   composition and registration), **When** it is analyzed, **Then** intentional consumer-provided
   slots are distinguished from implementation dependencies and the modeling limits are documented.
2. **Given** a proposed upward dependency or an intra-layer cycle, **When** the architecture rules
   are checked, **Then** it is rejected (see User Story 4).
3. **Given** a genuine design conflict discovered during classification, **When** it cannot be
   resolved within the contract, **Then** it is escalated through the existing governance workflow
   rather than resolved silently.

---

### User Story 4 - CI catches architecture regressions (Priority: P2)

The repository enforces the new architecture automatically: a `gate:architecture` integrated into the
existing quality-gate and plant infrastructure rejects missing component boundaries, unauthorized
private imports, invalid placement of component-owned files, forbidden upward dependencies,
undocumented same-layer dependencies, circular dependencies and shared-infrastructure boundary
violations, while allowing documented shared infrastructure and legitimate compatibility entry
points. Representative defect plants make the gate fail for the intended reasons in CI, and a valid
repository passes. Directory names alone are not evidence of correct architecture.

**Why this priority**: an unenforced boundary drifts; the issue requires proof the gate detects
violations and is not vacuous.

**Independent Test**: planted violations fail the gate for their intended reasons, and the valid
migrated repository passes the same gate and all pre-existing required gates.

**Acceptance Scenarios**:

1. **Given** a planted upward dependency, private import, misplaced file or cycle, **When** the gate
   runs, **Then** it fails naming the violation.
2. **Given** the migrated repository with documented same-layer dependencies and shared
   infrastructure, **When** the gate runs, **Then** it passes.
3. **Given** moved files, **When** mutation testing and the other quality gates run, **Then** no
   moved file is blanket-exempt, no threshold is lowered, and meaningful changes are still detected.

---

### User Story 5 - Governance records the new principle (Priority: P3)

The project proposes the constitutional principle **Component Co-location, Encapsulation and Atomic
Design Boundaries** through the prescribed constitution amendment process, subject to operator
approval, and records any constitutional exceptions explicitly. Storybook navigation is organized by
Atomic Design layer while retaining existing story IDs and baseline keys; if the Storybook version
cannot preserve IDs under the navigation change, the trade-off goes to the operator before any
identity contract changes.

**Why this priority**: governance and navigation identity are outcomes of the migration, but they
depend on the architecture existing first.

**Independent Test**: the amendment proposal exists and is routed to the operator; the built
Storybook shows the same story IDs, counts and variants as the baseline.

**Acceptance Scenarios**:

1. **Given** the approved architecture, **When** the constitution amendment is drafted, **Then** it
   follows the amendment process and waits for operator approval.
2. **Given** the migrated stories, **When** Storybook is built, **Then** story IDs, baseline keys,
   counts and variants match the baseline and no baseline is regenerated to conceal a difference.

---

### Edge Cases

- **Compound families** (e.g. tabs, tab, tab-panel): each child element gets its own directory; a
  same-layer dependency within the family is permitted only with documented justification.
- **Storybook compositions that are not custom elements**: may remain in the Storybook workspace,
  classified and organized by role in navigation.
- **Shared test drivers, browser fixtures, package/build tests, composition stories, Storybook
  configuration and visual baselines**: stay in their appropriate shared locations; ownership
  decisions are documented for ambiguous files.
- **Distinct execution environments** (touch, strict-CSP browser suites): explicit suffixes are
  preserved; suites are not collapsed and shared scenarios are not duplicated.
- **Story navigation vs story identity**: if layer navigation cannot preserve story IDs under the
  current Storybook version, the trade-off is presented for operator approval before any identity
  contract changes.
- **Unavoidable public change**: if a public contract cannot be preserved, the mission stops for an
  operator decision instead of silently accepting the change.
- **Historical records**: past specs, ops, triage and review evidence are immutable project records;
  their paths are not bulk-rewritten to match the new architecture.
- **Genuine design conflicts** found during classification or migration: escalated through the
  existing governance workflow, not resolved by forcing artificial classifications or splitting
  working components to fit a taxonomy.

## Requirements *(mandatory)*

### Functional Requirements

**Co-located component architecture**

- **FR-001**: The element library MUST place every custom element in its own directory under
  `packages/elements/src/components/<layer>/`, named after the existing custom-element tag,
  including child elements in compound families.
- **FR-002**: Every component directory MUST contain an explicit `index.ts` exposing only the
  component's intended public interface, including existing public types where applicable; internal
  implementation details MUST NOT be public.
- **FR-003**: Component-owned styling MUST be separated into `<tag>.styles.ts` using Lit's
  CSS/adopted-stylesheet mechanism wherever applicable, preserving style composition, ordering,
  specificity, token references and shadow/light DOM semantics, with no external CSS runtime loader
  or CSP exception.
- **FR-004**: Element-owned tests, scenario bodies, helpers, fixtures and stories MUST be
  co-located where they have a single clear owner, preserving the existing `.test.ts` convention and
  explicit suffixes for distinct execution environments (including touch and strict-CSP browser
  suites); no empty files may be invented, distinct suites collapsed, or shared scenarios duplicated
  to fit the layout.
- **FR-005**: Shared implementation modules MUST have a clear internal home (e.g. `src/shared/`); a
  component MUST NOT import another component's private implementation, and legitimate
  inter-element dependencies MUST use the declared boundary; circular dependencies and unintended
  custom-element registration MUST be avoided.
- **FR-006**: Genuinely cross-component scenarios, shared test drivers, browser fixtures,
  package/build tests, composition stories, Storybook configuration and visual baselines MUST stay
  in their appropriate shared locations, with ownership decisions documented for ambiguous files.
- **FR-007**: The `@ocelle/tokens` and `@ocelle/styles` package architecture MUST remain unchanged;
  no separate npm packages or new release boundaries for the atomic layers.

**Atomic Design classification and dependency boundaries**

- **FR-008**: Every existing custom element MUST be classified into exactly one Atomic Design layer
  (atoms, molecules, organisms, templates) by its actual responsibility, composition semantics and
  dependencies; foundations remain the existing tokens/base-style packages.
- **FR-009**: Dependencies between component layers MUST flow downward (templates → organisms →
  molecules → atoms → foundations); layers MAY skip intermediate levels; atoms MUST NOT depend on
  higher-layer components.
- **FR-010**: Same-layer dependencies MUST be permitted only when justified and documented (e.g.
  compound component families); circular dependencies MUST be rejected even within a layer.
- **FR-011**: The dependency analysis MUST cover static imports, re-exports, side-effect imports and
  element composition through templates or registration; intentional consumer-provided slots MUST be
  distinguished from implementation dependencies, and the architecture gate's modeling of these
  cases and its proof limits MUST be documented.
- **FR-012**: A complete classification inventory and dependency graph MUST be produced with
  rationale for ambiguous components, compound families and same-layer dependencies; existing
  violations MUST be resolved without changing observable component behavior; genuine design
  conflicts MUST be escalated through the existing governance workflow.
- **FR-013**: Storybook navigation MUST be organized by Atomic Design layer while retaining existing
  story IDs and baseline keys; support in the current Storybook version MUST be investigated, and if
  navigation changes cannot preserve IDs, the trade-off MUST be presented for operator approval
  before altering any identity contract; baselines MUST NOT be regenerated to conceal changes.

**Architecture enforcement**

- **FR-014**: The proposed `gate:architecture` MUST validate layer placement, forbidden upward
  dependencies, undocumented same-layer dependencies, circular dependencies and shared-infrastructure
  boundary violations; directory names alone MUST NOT serve as evidence of correct architecture.
- **FR-015**: The gate MUST be integrated into the existing quality-gate and plant infrastructure,
  reject missing component boundaries, unauthorized private imports and invalid placement of
  component-owned files, allow documented shared infrastructure and legitimate compatibility entry
  points, and be proven with representative defect plants and valid examples (not vacuous).
- **FR-016**: Shared infrastructure MUST be usable across layers but MUST NOT become a backdoor for
  upward dependencies or private implementation imports; the shared-layer boundary MUST be defined
  and enforced.

**Functional and compatibility preservation**

- **FR-017**: The refactor MUST NOT change existing element behavior or introduce new component
  features. All existing element tags, public classes/types, attributes, properties, events and event
  payloads, slots, parts, CSS custom properties, accessibility behavior and documented contracts MUST
  be preserved.
- **FR-018**: The root package import, every existing individual `@ocelle/elements/ocelle-*.js`
  import, the browser bundle entry point and any documented shipped file-path contracts MUST be
  preserved, with existing registration/side-effect semantics for individual imports.
- **FR-019**: The Custom Elements Manifest MUST remain complete and semantically equivalent with valid
  shipped module/declaration paths and no duplicate or missing element definitions; existing
  published path contracts MUST be preserved; an unavoidable public change requires stopping for an
  operator decision.
- **FR-020**: Strict CSP, offline support, token-only styling, keyboard behavior, forced-colors and
  reduced-motion support, and the constitution's accessibility requirements MUST be preserved.
- **FR-021**: Existing Storybook story titles, IDs, variants, states and light/dark baseline images
  MUST be preserved with no intentional visual change.
- **FR-022**: Existing test assertions, test cases, execution environments, isolation, shared scenario
  coverage and defect plants MUST be preserved; no test may be skipped, weakened, deleted or silently
  undiscovered.
- **FR-023**: All existing quality-gate guarantees, including mutation testing and red/green review
  evidence, MUST be preserved; moved files MUST NOT be blanket-exempt, thresholds MUST NOT be lowered,
  and meaningful changes MUST still be detected after file relocation.
- **FR-024**: Tests, scenarios, test-only helpers, Storybook stories and their dependencies MUST NOT
  ship in the production package or browser bundle; existing package publishing and supply-chain
  policies MUST be preserved.

**Impact analysis and governance**

- **FR-025**: The design MUST analyze the known affected integration points — element source and
  package barrels, import graph, TypeScript build and declarations, package exports and browser
  bundle; `packages/elements/scripts/manifest.ts` and `gates/bin/manifest.ts` (non-recursive element
  discovery; see Spec 045 — Manifest Dist Paths); `vitest.config.ts`, mutation-specific
  configurations, test lint and browser harnesses (directory-based test classification and touch
  exclusions); `storybook/.storybook/main.ts`, story dependencies, shared render helpers, story
  inventory and visual/axe baselines; mutation diff selection/sharding, equivalent-mutant records,
  strict-CSP checks, token/style/prefix checks, planted defects, fixture repositories, configuration
  copies, CI workflows, hooks and Spec Kit review/red-check tooling; and current documentation,
  scaffolding and developer/agent guidance that assume flat source paths — and MUST independently
  discover additional affected references.
- **FR-026**: A new constitutional principle, **Component Co-location, Encapsulation and Atomic
  Design Boundaries**, MUST be proposed through the prescribed constitution amendment process,
  subject to operator approval; architectural decisions and any constitution exceptions MUST be
  recorded explicitly.
- **FR-027**: Historical specs, ops, triage and review evidence MUST NOT be bulk-rewritten to match
  the new architecture.
- **FR-028**: The work MUST follow the repository's triage workflow and Spec Kit specification,
  planning, adversarial review, task and implementation workflow with all approval/evidence gates;
  no gate may be bypassed, no evidence fabricated or backfilled, and no approval given on the
  operator's behalf.

### Key Entities

- **Element directory**: one directory per custom element under `src/components/<layer>/`, named
  after the tag; owns the implementation, barrel, styles, tests, scenarios, fixtures and stories it
  single-handedly owns.
- **Layer classification**: the Atomic Design layer (atom, molecule, organism, template) assigned to
  exactly one element, with documented rationale where ambiguous.
- **Barrel public API**: the component's `index.ts` — its intended component-level public interface,
  including existing public types.
- **Shared module**: an implementation module in `src/shared/` (or an equivalent shared location),
  usable across layers within the enforced boundary, never a backdoor for upward or private
  dependencies.
- **Architecture gate** (`gate:architecture`) **and plants**: the automated enforcement and its
  planted defects proving non-vacuity.
- **Classification inventory and dependency graph**: the complete accounting of elements, layers,
  dependency edges and ownership decisions.
- **Identity contracts**: story IDs, baseline keys, story titles/variants/states, manifest paths and
  entry-point declarations that must survive the migration unchanged.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 53 baseline elements (53 `ocelle-*.ts` entry sources; 53 manifest modules at the
  pinned base) are accounted for in the classification inventory — none missing, duplicated or
  unclassified.
- **SC-002**: Zero public-surface delta: a before/after comparison of tags, public exports, entry
  points, manifest, story inventory and test inventory shows every pre-migration contract preserved,
  verified on the packed package, declarations and browser bundle.
- **SC-003**: The architecture gate rejects 100% of representative planted violations for their
  intended reasons and passes the valid migrated repository; the same holds for the pre-existing gate
  plants.
- **SC-004**: Every required quality gate active at the mission base passes on the final candidate
  (typecheck, ESLint, Stylelint token-only, unit/interaction tests, Storybook build, visual
  regression, axe, contrast, strict-CSP, manifest, prefix, test-quality lint, mutation, plants, pins,
  config copies, sandbox paths, sign-off/DCO and any additional gates active at the base), with no
  threshold, run policy or coverage change made to reduce load.
- **SC-005**: Storybook builds with the same story IDs, counts and variants as the baseline; visual
  regression passes against the committed baselines in the pinned environment with no baseline
  refresh.
- **SC-006**: Test inventory equivalence: every pre-migration test is present after migration with
  renamed/relocated tests accounted for, none skipped, weakened, deleted or undiscovered, and all
  required execution environments retained.
- **SC-007**: Every ambiguous file has a documented ownership decision, and no unowned or parallel
  component-specific files remain.
- **SC-008**: The draft PR targeting `workflow/design-evidence-and-execution-review` contains only
  this mission's changes, with reviewable signed-off commits, the migration inventory, architecture
  decisions, before/after evidence, gate receipts, unresolved findings and an explicit compatibility
  statement; it is not merged by the mission.

## Assumptions

- The mission baseline is `d59b3e4522d0992802f75085d20fd26534e5475f` on
  `workflow/design-evidence-and-execution-review` (ocelle-sdd 1.6.0), pinned by the operator for Run
  3; the issue's original starting commit `14bf265d...` is superseded for this run only. The parent
  branch stays pinned; if it moves, or the workflow insists on a different integration base, the run
  stops for an operator decision.
- The element count (53) is derived from the pinned base and re-derived by the plan, not assumed
  forward.
- Operator decisions already recorded for this run (binding, not re-asked): the Run 3 isolation
  rules (no prior-run inputs); the `run3` suffix on the mission branch and feature directory;
  authorization to create an early draft PR stacked on `workflow/design-evidence-and-execution-review`;
  authorization for design-stage history folds with archive branches (triage, spec, plan, tasks);
  the operator id `MOES-Media` for approval records.
- This is a structural refactor, not a component redesign: no new UI components, framework
  migration, visual redesign, package split, public API cleanup, dependency upgrade, test framework
  replacement or governance weakening (issue non-goals).
- GitHub Actions carries expensive full gates (mutation, plants, complete unit/browser/visual/axe
  suites) where the existing workflow allows; focused local checks are for diagnosis; exact-candidate
  CI receipts are preserved and no pending or failed check is claimed as a pass.
- The stopping point for this run is the final design gate: the operator reviews independently before
  implementation begins; the mission does not approve its own gate, merge a PR, or write to the
  parent workflow branch.