---
check: 1
verdict: clean
---

# Spec check 1

Checked `spec.md` on its own (branch `076-ands-m01-component-architecture`), against
`.specify/memory/constitution.md`, `checklists/requirements.md` and the approved triage
076. Repository facts spot-verified: 53 `ocelle-*.ts` element modules at `f99bd33fc`
(SC-001/Assumptions ✓), `packages/elements/scripts/manifest.ts` and `gates/bin/manifest.ts`
discover elements non-recursively over the src root (FR-014 ✓), the gate inventory in
`gates/bin/` and `package.json` matches FR-017's list ✓. No `[NEEDS CLARIFICATION]`
markers; no earlier checks to re-verify.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-1-01 | note | spec.md FR-005, FR-011 | "Legitimate inter-element dependencies use the declared boundary" — "declared boundary" is not defined anywhere in the spec, yet the gate (FR-011) must enforce it. The plant classes in SC-003 are enumerated, so the gate stays testable, but the mechanism the plan chooses defines what "unauthorised private import" means. | Plan defines the boundary (most plausibly each component's barrel `index.ts`, per FR-002) and the inventory (FR-009) records every legitimate edge; the gate's plant set covers the class. |
| SPEC-1-02 | note | spec.md FR-002 vs FR-011 | "…exposing only that component's intended public interface… internal implementation details MUST NOT be exposed" is not among the gate's checks (FR-011's list), and the package-level baseline comparison (US1 scenario 2) would not catch a component barrel newly leaking internals that the root barrel never exported. The clause is partly judgement ("intended") and not machine-checked as written. | Plan records each component's intended barrel content in the classification inventory (FR-009) so the clause is checkable against it, or adds a barrel-content check to the gate. |
| SPEC-1-03 | note | spec.md FR-004, Edge Cases | "Co-located… where they have a single clear owner" is a judgement criterion with no stated test; edge cases defer ambiguous-file ownership decisions to documentation. Placement is therefore only as testable as the inventory that records the decisions. | The inventory (FR-009) documents the ownership decision per ambiguous file; the plan states how "single clear owner" is decided, so a reviewer can challenge it. |
| SPEC-1-04 | note | spec.md FR-019, US5 | Coverage: FR-019 (PR deliverables: inventory, decisions, evidence, gate receipts, compatibility statement) appears in no user story's acceptance scenarios; conversely US5's independent test names an authoring guide that no functional requirement asks for. | Plan ties FR-019 to US3/US5 acceptance (or extends a scenario) and names the authoring-guide deliverable in an FR or records it as a PR artifact. |
| SPEC-1-05 | note | spec.md User Scenarios intro vs constitution Principle VI | The named consumer need is "maintainers of `@ocelle/elements` and the coding agents that build on it" — not the constitution's named consumers (Kitty Desktop/kitty-mission-ui, Ocelle console). The spec discloses this explicitly ("No spec-kitty/spec-kitty-design issue applies"), and the mission serves the named consumers indirectly (mission 02's graph feeds kitty-mission-ui), but the plan's Constitution Check should state this reading rather than pass silently. | Plan records the Principle VI reading (internal structural mission; consumer need disclosed) in the Constitution Check / Complexity Tracking if challenged. |
| SPEC-1-06 | note | spec.md FR-003 | "…using Lit's CSS/adopted-stylesheet mechanism wherever applicable" — "wherever applicable" is a mild hedge. | Read as "the mechanism the package uses today (adopted stylesheets, external base styles)"; the strict-CSP gate (FR-015/FR-017) proves compliance either way. |

No blocking and no operator findings: the two genuine operator forks the spec knows about
(Storybook identity change, constitutional amendment) are both routed through explicit
in-spec operator-decision steps (FR-010, FR-018, US4 scenario 2, US5 scenario 2,
Assumptions), and the unavoidable-public-change fork (FR-014) likewise. Every FR and SC
is shown true or false by a failing test except the fragments noted above (SPEC-1-02,
SPEC-1-03), which are documentation-checkable once the inventory records the decisions.
All five stories carry a priority, an independent test and Given/When/Then scenarios;
UI-state edge cases (loading, empty, error, …) are not applicable to a structure-only
migration, and forced-colours/both-themes are covered by FR-015 and US3 scenario 3.