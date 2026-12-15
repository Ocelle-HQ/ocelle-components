# Squad round 2 fixes 1

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-FRESH-2-001 | fixed | Plan Phase 2 step 2, Verification, spec FR-005 and US2 scenarios 5–6, and the contract require the common final PR head to retain every phase's proven fixture version. The integration design verifies that an independently proven later phase cannot satisfy the earlier phase's proof on the same head, and that a separate PR based on the landed version can establish fresh red and green proof. The data model, research and quickstart describe the same boundary. |
