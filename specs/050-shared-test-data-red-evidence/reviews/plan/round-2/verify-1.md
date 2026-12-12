# Squad round 2: verify 1

| ID | Status | Reason |
|----|--------|--------|
| PLAN-FRESH-2-001 | resolved | The existing replay uses the current branch head for the final test overlay and green run in `gates/bin/story-evidence.ts:530–550`. The landing skill repeats that check for every phase after folding. Plan Phase 2 step 2, spec FR-005, and the evidence contract now require each replayed phase's proven fixture blobs on that common head. The integration design records a valid later red from B to C and requires the earlier A-to-B phase to reject C at that head while the later phase passes independently. The separate feature-branch test starts from landed B and verifies fresh red and green records for C, consistent with replay being scoped to the requested feature and phase. |
