---
check: 1
verdict: clean
input_digest: b3517d9dce13080408b76af8a2bcb9c8c7ddbdcbed30d0903809329a9dfaa54b
---

# Spec check 1

Checked `specs/065-component-colocation-run3/spec.md` on its own (check 1; no earlier checks or fix
notes exist). Context applied as contract, not relitigated: the spec is written from the body of
issue Ocelle-HQ/ocelle-components#174, which explicitly contracts the target architecture
(component directories, barrel `index.ts`, `<tag>.styles.ts`, `src/shared/`, `gate:architecture`,
manifest and entry-point preservation); the architectural surface names in the spec are requirement
content, and mechanism choices (classification of specific elements, tooling, ordering, Storybook
navigation mechanism) are deliberately open for the plan phase. Verified against the pinned tree:
no `[NEEDS CLARIFICATION]` markers in the spec; 53 `ocelle-*.ts` entry sources at
`packages/elements/src` (matching SC-001/US2-1 and the triage record's manifest-module count);
every path FR-025 names exists (`packages/elements/scripts/manifest.ts`, `gates/bin/manifest.ts`,
`vitest.config.ts`, `storybook/.storybook/main.ts`); `specs/045-manifest-dist-paths` exists;
triage record `triage/076-component-colocation-run3.md` exists and is approved.

Constitution pass: no conflict found. FR-003's adopted-stylesheet requirement matches Principle IV;
FR-020/FR-021 preserve Principles II/III/V obligations (token-only styling, accessibility,
light/dark baselines, no baseline regeneration to conceal changes); FR-022/FR-023 align with
Principle VIII (no skipped/weakened tests, no lowered thresholds, plants prove gates); FR-026
routes the new principle through the prescribed amendment process with operator approval per the
Governance section; US1 names the consumers Principle VI requires. Stories: all five carry a
priority (P1/P2/P2/P2/P3), an independent test and observable Given/When/Then scenarios. Coverage:
migration-relevant edge cases are enumerated (compound families, non-element Storybook compositions,
shared infrastructure, distinct execution environments, story identity vs navigation, unavoidable
public change, historical records, design conflicts); element-state edge cases (loading, empty,
error, forced colours, both themes) are preserved-by-refactor via FR-017/FR-020/FR-021 and the
existing test/story/visual inventories rather than re-enumerated, which is the correct shape for a
structural mission.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-1-01 | note | spec.md FR-003 (lines 194-196) | "wherever applicable" leaves undefined when the `<tag>.styles.ts` separation does and does not apply (e.g. an element with no component-owned styling, styling injected by the host). The intended reading is "where component-owned styling exists", and the plan can resolve it, but the qualifier is the kind of vague scope word the check flags. | State the qualifier explicitly: every element with component-owned styling gets `<tag>.styles.ts`; elements with none have no styles file and gain none. |
| SPEC-1-02 | note | spec.md US2 narrative (line 54), FR-004 (lines 198-199), FR-006 | "co-located where they have a single clear owner" names no ownership test; "clear" is judgment. The escalation is operationalized (FR-006/SC-007 require a documented ownership decision for every ambiguous file), so planning cannot build the wrong thing, but the ambiguity call itself is left to per-file judgment. | Define the ownership test in the plan (e.g. a file is component-owned when only that component imports it) so "ambiguous" has a consistent meaning across the inventory. |
| SPEC-1-03 | note | spec.md FR-015 (line 244), SC-003 (line 329) | "representative defect plants" does not state the plant set's coverage rule. Constitution Principle VIII requires every CI gate to have a planted defect that makes it fail; read strictly, each rejection rule FR-014/FR-015 enumerates (upward dependency, private import, misplaced file, cycle, undocumented same-layer dependency, shared-boundary violation, missing boundary) needs at least one plant, not one plant per gate. | Make the coverage rule explicit: at least one plant per rejection rule, each failing for its intended reason, so SC-003's "100%" is per-rule rather than per-gate. |
| SPEC-1-04 | note | spec.md FR-007 (line 210), FR-025 (line 278), FR-027 (line 293), FR-028 (line 295) | Four requirements are constraints or process obligations with no corresponding user story: FR-007 (tokens/styles packages unchanged), FR-025 (impact-analysis duty), FR-027 (historical records not bulk-rewritten), FR-028 (workflow compliance). For a structural refactor mission whose stories are outcome-shaped this is acceptable, and FR-027/FR-028 also appear as edge cases and workflow duties; the coverage gap is only in the story mapping. | No spec change required; the plan should map each constraint-only FR to the artifact or check that verifies it (inventory entry, gate receipt, review record) so none is silently dropped. |
