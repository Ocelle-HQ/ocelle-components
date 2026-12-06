---
check: 1
verdict: issues
---

# Spec check 1

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-1-01 | blocking | spec.md FR-001, FR-003, FR-007, SC-001–SC-002 | FR-001 requires reducing work in the required gate, while FR-007 says to keep the faster path advisory if parity and failure checks cannot be demonstrated. The success criteria read as unconditional. If the experiment loses parity or takes longer, the spec gives no consistent verdict on whether diagnostics and advisory findings can ship, and it gives no explicit adoption rule for a slower candidate. | Define the conditions for promoting the faster path, including the performance criterion, and what an advisory-only result delivers and leaves open. Make the success criteria conditional where appropriate. |
| SPEC-1-02 | blocking | spec.md User Story 1 scenario 4, FR-006, SC-005 | Any published elapsed time satisfies the test, even when the remaining margin is too small to resolve #55. The phrase “establish headroom” gives no testable closure condition, so the same results could be used to close or retain the issue. | Define the evidence and margin needed to resolve #55, including how to handle ordinary timing variation, or keep it open and define this mission’s obligation as reporting the measurement. |
| SPEC-1-03 | note | spec.md User Story 1 scenario 1, Edge Cases, FR-002 | The mixed-source and no-elements cases appear only in the edge-case list. An explicit acceptance scenario would help verify that the optimization activates only where intended and that other mutation work retains its full verdict. | State the expected outcome for a mixed-source shard and a non-elements shard. |
