# Phase 1 data model: ANDS M01 component architecture

## Layer

An Atomic Design layer: `atoms` | `molecules` | `organisms` | `templates`. Foundations (tokens, base styles) are the existing packages and are not a layer directory. Dependency direction flows templates → organisms → molecules → atoms → foundations; skipping intermediate levels is allowed; upward edges are never allowed.

## Component

One custom element. Identity: its tag (`ocelle-<name>`), which is also its directory name and its `dist/<tag>.js` stem. Carries:

- **layer** — exactly one Layer (classification record, FR-007).
- **directory** — `src/components/<layer>/<tag>/`.
- **files** — implementation `<tag>.ts`, styles `<tag>.styles.ts` (where element-owned styles exist), element-owned tests/scenarios/stories with existing suffixes, barrel `index.ts`.
- **publicMembers** — the class and public types the CEM and package `exports` declare for it (R-05); the barrel must equal this set.
- **entryPoints** — the package export subpath `./<tag>.js` and the root barrel re-export (FR-013).
- **registration** — the guarded `define()` side effect at module end (unchanged semantics).

Validation: exactly one Component per exported element; exactly one layer; every file owned (R1/R8).

## SharedModule

A non-element module under `src/shared/` (R-03). Identity: its path. Consumed-by list is derived (implementation edges) and recorded in the inventory. Rule: never imports a Component (R6).

## InventoryEntry

One row per Component in `packages/elements/architecture/inventory.json` (generated; authored rationale lives beside it in `rationale.md`):

| Field | Content |
|---|---|
| `tag`, `layer`, `dir` | identity and placement |
| `owned` | files under the component directory, with owner disposition (component / shared-kept) |
| `publicMembers` | derived from CEM + exports (R-05) |
| `imports` | resolved module edges: kind `implementation` \| `registration`, target component tag or shared path |
| `declaredEdges` | permitted cross-component edges with kind and justification (R-04) |
| `composition` | consumer-provided slots / host-provided content notes where composition is not an import (R-04) |
| `ambiguous` | rationale pointer, or null |

Completeness is a gate rule (R8): every exported element appears exactly once; every tracked source file is owned by exactly one Component or SharedModule or a documented shared location.

## DependencyEdge

A directed relationship between two inventory identities. Kinds: `implementation` (import), `registration` (define side effect), `composition` (declared, slot/template based — never a CI/verification dependency in later missions). Layer rules apply to `implementation` and `registration` edges; `composition` edges are checked against declarations only.

## ArchitectureRule

One checkable rule (R1..R8, contracts/architecture-gate.md): id, description, finding shape, plant pair (violation plant that must fail it, pass control that must not).

## Gate (registry entry)

`gates.json` entry for `architecture`: id, CI check name "Architecture", command `pnpm run gate:architecture`, plantCommand, plantForm `repo-tree`, scope text. Must equal the `lib/registry.ts` fr020 list, the CI job set and the README row in one PR (the plants gate enforces).

## ConstitutionalAmendment

Principle IX text + version bump 1.3.1 → 1.4.0 + Last Amended date; approved by the operator at merge (R-11).