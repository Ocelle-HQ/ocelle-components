---
check: 1
verdict: issues
---

# Spec check 1

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-1-01 | blocking | spec.md FR-003, FR-008, SC-001 and SC-005 | The five examples are required to be distinguishable by labels, distinct icons and token-based tints in #117. FR-003 leaves the meaning of “distinct” open and SC-005 calls the five types “roles”, although accountable role is separate node metadata. A fixture with five text labels and a shared icon and tint could satisfy the written success criteria. | Require distinct icons and token-based tints across Trigger, Integration, Governance, Execution and State in the five-card Storybook specimen. Make the visible type text part of the observable criterion and call these types consistently. |
| SPEC-1-02 | note | spec.md Edge Cases, FR-002 and FR-003 | The effect of omitting the optional label is described as “can” use a supplied kind, and “safe neutral” covers several independent optional values. The empty-state path remains usable, but its precise fallback is difficult to assert consistently. | State the expected label, icon and tint behavior when each is absent or unsupported. Leave the choice of public input names and supported token values to planning. |
