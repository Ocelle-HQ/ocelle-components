---
triage: 076
issues: 174
decision: mission
target: "packages/elements/src/components/<layer>/<ocelle-tag>/ (co-located per element), with src/shared/, root barrels (index.ts, browser.ts), test ownership map, and a new gate:architecture"
in_scope: "Inventory and classification of all 53 ocelle-* elements into Atomic Design layers; migration of every element into its own directory (source, styles, owned tests/scenarios/stories); per-component index.ts barrels; downward-only layer dependency rules plus documented same-layer exceptions; Storybook navigation reorganised by layer with story IDs and baseline keys preserved; non-recursive manifest discovery (packages/elements/scripts/manifest.ts, gates/bin/manifest.ts) made recursive; vitest/mutation/browser classification configs updated; architecture enforcement gate with defect plants; documentation of authoring convention"
out_of_scope: "New UI components, public API changes, visual redesign, package splits (no new npm packages per layer), dependency upgrades, test framework replacement, weakening of any gate, bulk path rewrites in historical specs/ops/triage/review records, baseline regeneration to conceal differences"
semver: "PATCH — no change to the public surface: element tags, manifest contract, import paths (@ocelle/elements/ocelle-*.js, root, browser), events/payloads, slots, parts, CSS custom properties, and documented base-style hooks must all be preserved per the issue's compatibility constraints and Principle VII; a surface-preserving structural refactor is a fix-class change"
spec_prompt: "Migrate the @ocelle/elements library to component co-location with Atomic Design layers and explicit barrel APIs per issue #174 and triage record 076, preserving every public surface contract"
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-28T19:14:50Z
---

# Triage 076: Component co-location, barrel APIs and Atomic Design boundaries

## Issues read

- Ocelle-HQ/ocelle-components#174 — "Independent architecture mission: component co-location, barrel APIs and Atomic Design boundaries" (open; labels: enhancement, ANDS). Full body read. The issue declares itself an independently scoped evaluation whose pinned baseline and requirements supersede any earlier solution, and mandates fresh derivation of inventory, classifications, contract proofs and test plan.

Note on baselines: the issue names its parent branch `workflow/design-evidence-and-execution-review` at commit `14bf265d…`; this mission is pinned instead to `1010cd62405692cfd4e5db97916f7b49c0f34283` on `feat/component-colocation-run4` per the operator's instruction. The discrepancy is recorded here for the operator/planner; the pinned tree is authoritative for this run.

## Related work found

Prior-work search was excluded by the mission's isolation contract (OVERRIDE): no other issues, PRs, run summaries, earlier triage records (for content) or archived mission evidence were read. The decision is derived solely from the issue #174 text, the constitution, and the pinned tree at 1010cd62, which was inspected directly:

| Evidence in pinned tree | Relevance |
| --- | --- |
| 53 `packages/elements/src/ocelle-*.ts` element sources, flat alongside shared modules (`control.ts`, `roving.ts`, `overlay.ts`, …) | Confirms the flat-layout problem and gives the migration inventory size |
| No `src/components/` directory exists | Target layout is entirely new |
| `packages/elements/scripts/manifest.ts:297` uses non-recursive `readdirSync` | Element discovery must become recursive; `gates/bin/manifest.ts` has the same coupling |
| `specs/045-manifest-dist-paths/` exists | Manifest shipped-path mapping is a known, specified integration point |
| `packages/elements/test/` mixes ~180 test files (unit, `.touch.`, `entry-*.`, browser) with shared infrastructure | Test classification and relocation accounting is the largest risk surface |
| `gates/bin/` has 21 gates, no architecture gate | New `gate:architecture` is genuinely additive, not a rename |
| Constitution v1.3.1 Governance: amendments go through PR + operator approval + `/speckit-constitution`; workflow section already requires triage records and mission-scale design work | Confirms issue #174 is constitutionally a mission, and its proposed principle needs the amendment process |

## Decision

**Mission.** This is an architectural refactor with real design decisions: Atomic Design classification of 53 elements, a dependency-boundary policy (downward-only, documented same-layer exceptions), a new architecture enforcement gate, and a proposed constitutional amendment. Architectural impact and boundary introduction are design decisions per the triage rules and are never an op. It also spans more than one user story and touches test infrastructure across the whole package. The issue itself declares it a mission; the pinned tree independently supports that.

## Scope

1. **Inventory & classification.** Enumerate all 53 elements and every element-owned file; assign each element to exactly one Atomic Design layer with rationale for compounds (`ocelle-tabs`/`ocelle-tab`/`ocelle-tab-panel`, workflow families, `ocelle-form-*`) and ambiguous cases; produce a dependency graph from static imports, re-exports, side-effect imports and template composition.
2. **Co-location.** One directory per element under `src/components/<layer>/<tag>/` with `index.ts` barrel, `<tag>.styles.ts` where applicable, and all single-owner tests/scenarios/stories moved; shared drivers, fixtures, cross-component scenarios and build tests stay shared with documented ownership.
3. **Dependency boundaries.** Enforce templates → organisms → molecules → atoms → foundations; skip-levels allowed; same-layer only when documented; no cycles; no private cross-component imports.
4. **Contracts preserved.** All import paths, registration side effects, manifest completeness and shipped paths, story IDs and visual baselines, test inventory and environments, CSP/token/brand/accessibility guarantees.
5. **Tooling & gates.** Recursive manifest discovery, vitest/mutation/browser config classification, architecture gate with representative plants, and an explicit compatibility statement in the PR.
6. **Governance.** Constitution amendment proposal (new principle: Component Co-location, Encapsulation and Atomic Design Boundaries) via the prescribed process, operator approval, recorded as a complexity-tracking/ADR-style decision.

Out of scope: everything listed in the issue's Non-goals, plus historical-record path rewrites.

## Risks and open questions

- **Shared test Driver and browser command registrations.** The migration will likely touch `packages/elements/test/scenarios/driver.ts`, `packages/elements/test/commands.ts` (+ `commands.touch.test.ts`, `driver*.test.ts`) and owned scenario bodies. The planner must treat these as shared infrastructure: decide ownership explicitly, keep cross-component scenarios shared, and prove the moved suites still run in the same environments. Flagged per assignment.
- **Test classification fragility.** ~180 test files across unit, touch-browser and entry environments rely on directory-based vitest classification; a relocation that silently changes which environment a file runs in would violate "no skipped, weakened or silently undiscovered tests".
- **Storybook identity contract.** Whether the pinned Storybook version can reorder navigation without changing story IDs is unverified; the issue requires an operator decision if IDs cannot be preserved. Baselines must never be regenerated to hide diffs.
- **Manifest shipped-path equivalence.** Recursive discovery changes how `custom-elements.json` module/declaration paths are derived; semantic equivalence and packed-package checks are the proof, per spec 045.
- **Constitutional amendment is in scope.** Issue #174 explicitly proposes a new constitutional principle (Component Co-location, Encapsulation and Atomic Design Boundaries). The constitution's Governance section (v1.3.1) requires amendments by PR, approved by the operator, run through `/speckit-constitution`, with semver-versioned constitution. This needs the prescribed amendment process with operator approval; it is not an agent-side decision.
- **Open question:** same-layer dependency policy for compound families (`tabs`, `workflow-*`) must be justified in the inventory; if genuine conflicts surface (e.g. an upward import with no clean boundary), they escalate through governance rather than silent exemption.

## What would change this decision

- If the operator decides the constitutional amendment is not wanted, the co-location refactor still stands as a mission (boundary enforcement + design decisions remain); the amendment bullet drops.
- If the pinned Storybook version cannot preserve story IDs, that specific sub-goal (navigation reorder) may be deferred pending operator approval — it does not change the mission decision.
- If the operator narrows this to a subset (e.g. inventory and gate only, no migration), it would be re-triaged as ops; nothing in the issue suggests that.
