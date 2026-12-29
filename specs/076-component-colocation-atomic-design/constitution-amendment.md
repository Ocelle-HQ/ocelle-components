# Constitution amendment proposal — IX. Component Co-location, Encapsulation and Atomic Design Boundaries

**Status**: design-phase draft and proposal (mission artifact, PLAN-FRESH-2-001). **Not
adopted.** This file proposes one new Core Principle for `.specify/memory/constitution.md`;
adoption happens only through the prescribed flow in that document's §Governance
(`.specify/memory/constitution.md`: `/speckit-constitution` → PR → operator approval). The
amendment is never adopted by agent action alone.

**Lifecycle** (round-2 remedy PLAN-FRESH-2-001; landing assigned by PLAN-FRESH-3-008):
design-phase draft (this file) → operator approval at the design gate (the approved record
SC-007 requires before the design gate closes) → the `constitution.md` change lands with the
mission's governance step, not in W1 (W1 carries the approved record only). The landing is
named explicitly: **tasks.md (Phase 2, /speckit-tasks) tracks the `constitution.md` update as
a governance item — the Principle IX append + 1.4.0 bump rides its own amendment PR through
/speckit-constitution with operator approval (constitution §Governance), not the mission PR.**

**Provenance**: in mission scope per the round-1 fork decision PLAN-FRESH-1-004 (a), recorded
in `reviews/plan/round-1/refute.md`; issue #174's Governance section requires the
constitution change to be part of the mission's own scope.

---

## Proposed principle (appended as `### IX.` after Principle VIII; version 1.3.1 → 1.4.0, MINOR — a principle is added)

### IX. Component Co-location, Encapsulation and Atomic Design Boundaries

Every `@ocelle/elements` component lives in `packages/elements/src/components/<layer>/<short>/`
(layer ∈ atoms, molecules, organisms, templates — Atomic-Design depth; `<short>` = the element
tag minus the `ocelle-` prefix, matching the data model) and exposes itself to other components
through exactly one declared boundary: the directory's `index.ts` barrel.

- A component's implementation file is `ocelle-<short>.ts`; its extracted styles live beside it
  in `ocelle-<short>.styles.ts`; its single-importer helpers are private to the directory; its
  tests and stories co-locate with the code they exercise.
- Cross-component imports resolve through the sibling barrel only — `../../<layer>/<short>/index.ts`
  — never into another component's non-barrel files.
- Component dependencies run downward (templates → organisms → molecules → atoms);
  same-layer and skip-layer edges must be documented in the committed registry
  `packages/elements/architecture.json` before they are merged.
- Multi-importer implementation modules live in `src/shared/`; a shared module may
  side-effect-import exactly one documented component element module (registration), and no
  other shared→component edge exists.
- The `architecture` gate (`gates/bin/architecture.ts`) proves placement, direction,
  documentation and freedom from cycles on every wave that has it; gates are not negotiation
  surfaces.
- The shipped artifact does not change: the build stages the nested tree back to the flat
  module set, and `dist/` stays byte-identical (Principle VII applies to the public surface,
  which this principle does not touch).

Rationale: colocation makes a component's tests, stories and styles travel with it; the
declared layer graph keeps the 53-element library comprehensible and stops dependency
direction from decaying; the gate turns the convention into a mechanical check instead of a
review request.

## Governance note

- Flow: `/speckit-constitution` → PR → operator approval → semver MINOR (new principle).
- The mission authors this proposal (fork decision PLAN-FRESH-1-004 (a), round-1
  `reviews/plan/round-1/refute.md`); drafting moved into the design phase so the SC-007
  approved record can exist at the design gate (PLAN-FRESH-2-001).
- On adoption, the governance step tracked in tasks.md (a Phase-2 item) updates
  `.specify/memory/constitution.md` (append Principle IX, bump version to 1.4.0, set Last
  Amended) on its **own amendment PR** through `/speckit-constitution` with operator approval
  — not the mission PR; W1..W9 consume the approved record only (PLAN-FRESH-3-008).
