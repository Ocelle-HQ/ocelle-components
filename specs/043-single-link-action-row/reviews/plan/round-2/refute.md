# Squad round 2: refute

| ID | Verdict | Kind | Decision | Reason |
|----|---------|------|----------|--------|
| PLAN-FRESH-2-001 | confirmed | fix | - | FR-004 and US2 scenario 2 assign trailing text to inline end, and FR-005 places the current rule at inline start. Phase 2 steps 4–5 and the quickstart verify geometry and hit delivery without changing direction. The existing bar already uses `inset-inline-start` (`ocelle-action-row.ts:300–308`), but the directional scenarios in `row-states.ts:215–229,397–404,488–489` mount legacy rows or cards. They neither exercise record end text nor guard against direction-sensitive record-specific styling. Keep logical positioning and add an LTR and RTL record pair to the existing strict-CSP fixture checks. Assert the rule and trailing text at their logical edges, preserving narrow wrap, visible focus and hit delivery to the same native anchor in each direction. |
