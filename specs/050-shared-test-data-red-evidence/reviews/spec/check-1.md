---
check: 1
verdict: issues
---

# Spec check 1

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-1-01 | blocking | spec.md, User Story 1 scenario 1, Edge Cases and FR-001 | The tests-only input can be read as allowing a fixture-only commit, or as requiring at least one changed runnable test. The mixed-commit edge case and release-like criterion leave the fixture-only outcome unspecified. These interpretations require different selection rules and would give opposite results on that commit. | State which red commit shapes are eligible. Add an acceptance scenario for a shared-data-only commit, including the intended verdict and whether a red commit is recorded. |
| SPEC-1-02 | blocking | spec.md, User Story 1 Independent Test, FR-002, FR-004 and SC-001 | A matched control is named, and the same assertion failing on both sides is listed as an edge case. The required proof does not explicitly say whether the comparison must preserve other test edits in a mixed commit or whether the exact case must complete and pass in the control. Comparing the candidate with its entire parent, or merely seeing no matching failure in an incomplete run, could credit a coincident test or environment difference to the shared input. | Define the observable boundary for a qualifying causal comparison. Preserve the same non-attributed inputs and runnable case identities across replays, vary only the identified shared change, and require the exact candidate assertion's case to complete and pass in the control. Include a mixed-change negative case where removing unrelated edits would mask the failure. |
