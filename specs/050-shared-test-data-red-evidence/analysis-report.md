---
analyzed_at: 2026-12-04T01:25:37Z
head: 358ea53dae876a82878266c416924069bfddeb06
critical: 0
high: 1
medium: 2
low: 0
coverage: 100
---

## Specification Analysis Report

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage | HIGH | tasks.md:12–14, plan.md:34–36,49 | T003 and T004 introduce a restoration boundary for eligible modified blobs and check that the comparator differs only on the declared paths. T002 names malformed declarations, out-of-scope paths and setup changes, but leaves the Phase 1 red witnesses for a valid-looking unchanged or non-regular blob, incorrect old or new object identity, and an omitted or extra restored path implicit. Phase 2's later fixture-identity tests cannot prove these branches red before Phase 1 implements them. | In T002, assign these failure cases to the retained phase/replay adapter tests. Assert no red record and no test execution after the input or comparison is invalid. |
| C2 | Coverage | MEDIUM | tasks.md:24–26, plan.md:52 | T007 requires a real fold with changed SHAs and preserved trees. It leaves the named history-map and red-record assertions implicit, and T009 calls for verification without specifying the post-fold command result. A test that compares only Git trees and inferred mappings can miss broken persisted references or a replay that reuses prior evidence. | Require T007 to inspect both old-to-new entries in `history-map.txt`, the rewritten `red-commits` entry and the fresh passing replay on the remapped history. Keep the obsolete-reference negative and assert its failing verdict. |
| A1 | Ambiguity | MEDIUM | tasks.md:21,23–25, spec.md:44,81, plan.md:42 | The Phase 2 independent test says to reject changed historical scope. The accepted behavior reuses the scope in the historical red tree when the phase's current scope changes. The wording can lead to a test that rejects an otherwise valid later scope edit, leaving the distinction from a mismatched historical inventory untested. | Name both outcomes in T006 and T007. A later current-scope edit leaves the replay's original consumer selection intact, while changed historical evidence or missing proven cases blocks the result. |

## Coverage Summary

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T001–T004, T007, T008 | Data-only and mixed commits use the exact verified causal path. |
| FR-002 | Yes | T001–T005, T006, T008 | The matched-control boundary has an implementation owner and test owner. C1 identifies missing explicit witnesses. |
| FR-003 | Yes | T001–T004, T006, T009 | Existing direct evidence, exact tests-only recording and rejection of unrelated or invalid runs are covered. |
| FR-004 | Yes | T001–T004, T006, T008 | Tasks name exact consumer discovery, matching identities, and completed passing control cases. |
| FR-005 | Yes | T004, T006–T009 | Tasks bind red and green to historical scope and fixture identity, including the separately based change. |
| FR-006 | Yes | T006–T009 | Tasks name actual SHA changes, preserved trees and stale-ref rejection. C2 identifies the persisted map and replay assertions to make explicit. |
| FR-007 | Yes | T003, T006, T009 | The existing direct route and replay remain covered. |
| SC-001 | Yes | T001–T005, T007–T009 | Phase 1 proves recording and comparison. Phase 2 verifies the complete causal red/base/head path. |
| SC-002 | Yes | T001–T004, T006, T007 | Negative comparisons are allocated. C1 calls out the Phase 1 restoration negatives. |
| SC-003 | Yes | T006–T009 | Tests include the real fold, unchanged historical selection, same-head fixture replacement rejection and the independently proven follow-up. See C2 and A1 for assertion precision. |
| SC-004 | Yes | T001, T003, T006, T009 | Direct-red controls are assigned in both phases. |

## Constitution Alignment

No conflicts found. Tests are assigned before each phase's corresponding implementation. The retained `gates` witnesses exercise changed source under the mutation configuration. The integration suite supplies independent discovery, Git and fold behavior, and the plan retains affected Plants and required hosted CI. The enumerated test and source paths exist. The parallel red drafts use disjoint paths and shared implementation files have sequential dependencies.

## Unmapped Tasks

None.

## Metrics

- Total requirements and buildable criteria: 11
- Total tasks: 9
- Coverage: 100%
- Ambiguity count: 1
- Duplication count: 0
- Critical issues: 0

## Next Actions

Make C1's security-boundary red witnesses explicit before Phase 1. Carry C2 and A1 into the Phase 2 assignments before writing those tests. The analysis found no critical gate blocker.
