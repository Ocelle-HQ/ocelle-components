# Data model — Component co-location, barrel APIs and Atomic Design boundaries (076)

Phase 1 output. Entities as the mission's artifacts model them; validation rules from the spec's FRs.

## ComponentDirectory

One directory per custom element under `packages/elements/src/components/<layer>/<tag>/`.

- **tag**: the custom-element tag name (directory name); exactly one element per directory (FR-001).
- **layer**: one of `atoms | molecules | organisms | templates` (FR-008); the directory's parent segment.
- **entry**: `index.ts` — the component's public surface (BarrelAPI); present in every component directory (FR-002).
- **implementation**: `<tag>.ts` — declares the element class with its `@tagname` tag and its single guarded `define("<tag>", …)` call (ARCH-8).
- **styles**: `<tag>.styles.ts` per the plan's FR-003 applicability rule — an element module with a Lit `css` template gets one; an element without one does not (SPEC-1-03); Lit `css` template, adopted-stylesheet mechanism.
- **styleApplicability**: the per-element outcome of that rule (`styled` | `unstyled`), recorded in the inventory and machine-checked (SPEC-1-03).
- **ownedFiles**: the component's owned tests (`.test.ts`, environment-suffixed), scenario bodies, helpers, fixtures and stories (`<tag>.stories.ts`, co-located per PD-3; story ids pinned per PD-2); every owned file's single owner is this directory (FR-004, FR-006).
- **invariants**: no file in the directory belongs to another tag; no empty placeholder files; no other element's tag is defined here (ARCH-1, ARCH-8).

## LayerClassification

The Atomic Design layer of an element: exactly one per element, by actual responsibility/composition/dependencies (FR-008, research R-03).

- **order**: `atoms=1 < molecules=2 < organisms=3 < templates=4` (the gate's direction function, ARCH-3).
- **rationale**: written justification; mandatory for ambiguous elements, compound-family members and same-layer edges (FR-013).
- **foundations**: `@ocelle/tokens` / `@ocelle/styles` remain separate packages; not a component layer (FR-007/FR-008).

## DependencyEdge

A directed relationship between source modules, typed by mechanism (FR-012).

- **from / to**: module paths (normalized repository-relative).
- **mechanism**: `import` (value) | `type-import` | `side-effect` | `re-export` | `template-tag` (an `<ocelle-*>` tag in the source's html template = composition) | `registration` (a `define` call naming a tag other than the file's own = violation).
- **legitimacy**: `downward` (layer(from) > layer(to), scoped to component→component edges; shared→component edges are layer-agnostic, ARCH-7) | `same-layer-documented` (registry entry exists, ARCH-4) | `violation` (upward, undocumented same-layer, cyclic, private, or shared-backdoor).
- **slot-exclusion**: consumer-provided slots are not edges; the gate models only package-internal source relationships (research R-04, R-07 limits).
- **cycle**: no directed cycle over component nodes, any layer (ARCH-5).

## BarrelAPI

A component's `index.ts` export surface (FR-002, research R-06).

- **exports**: the element class + the public types the root barrel exported for that element at the pinned base (e.g. `AppShellTier`, `BreadcrumbItem`, `FormInputType`, `IconName`, the nine `WorkflowCanvas*` types) — the root surface is 70 names (53 classes + 17 types) via 61 export statements.
- **exclusions**: no internal module (control, overlay, define, …), no other component's implementation (ARCH-6/ARCH-7); exception — the documented internal-export registry symbols (`setContextSidebarCompact`, `setNavItemPresentation`, `Row`) are legal cross-element imports excluded from root re-exports and these name sets (ARCH-6 registry); public types declared in shared modules (`IconName`, `WorkflowCanvas*`) are re-exported per the root barrel's pinned surface (the invariant-3 reference is the manifest's per-element export kinds).
- **stability**: the root `index.ts` re-exports each barrel's surface; the set of names reachable from the package root is invariant across the migration (FR-018/FR-019; compared before/after, SC-004).

## SharedModule

A module in `src/shared/` (research R-05).

- **importers**: elements/shared modules that import it; ≥ 2 importers or special status (`define`, `internals`, `icons`, `workflow-canvas-types`) keeps it shared; single-element ownership moves it into the component directory.
- **boundary**: imports no component's private implementation; imports elements only through their barrels, layer-agnostic (the pinned `overlay`→icon barrel edge is legal, ARCH-7); appears in no barrel's public surface except the pinned public-type re-exports the root barrel already carries.

## InventoryEntry

One row of the classification inventory (research R-03; `contracts/classification-inventory.md`): tag | layer | directory | owned files (the 13 single-owner modules of R-05 land in `owned`) | shared deps | public entry points | deps | rationale | style applicability. Complete in both directions against the manifest (53 declarations) and the source tree (53 element modules), reconciled by a repository test (FR-013, SC-001).

## ArchitectureFinding / DefectPlant

- **ArchitectureFinding**: `{rule: ARCH-1..8, file, detail}` produced by `gate:architecture` on a repo tree; the gate exits non-zero naming each finding (FR-015).
- **DefectPlant**: a `gates/plants/architecture/<name>/` repo-tree copy carrying one planted violation; the plant runner asserts the gate fails with exactly the planted rule (FR-016, non-vacuity proof).

## CompatibilityContract

A pre-migration observable surface the candidate must reproduce (spec Key Entities; `contracts/compatibility.md`): entry point specifier → resolved module + registration semantics; manifest declaration/member set; story ID/title/variant; baseline key → image bytes; test file → assertion semantics + environment. Before/after comparison artifacts are the mission's proof (SC-004..SC-007).