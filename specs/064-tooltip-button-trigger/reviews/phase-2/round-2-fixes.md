# Phase 2 review round 2 fixes

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R2-01 | fixed | `keeps keyboard-open help painted when trusted hover reaches the same button's deadline` failed against each forced branch and passed with the guard restored | `packages/elements/src/ocelle-tooltip.ts` in `#show` and `packages/elements/test/tooltip.test.ts` |

This is a test-strength correction. The only production edit removes the obsolete ConditionalExpression suppression. Runtime behavior is unchanged, so no additional behavioral red checkpoint applies.

The source test opens the icon button's bubble with Tab and checks actual focus, paint and the opening event. It observes trusted hover on the same target for 450 ms against the 300 ms delay, then verifies one Escape closes the bubble and preserves focus. Physically forcing the already-shown guard true prevented the first opening. Forcing it false produced an extra close and lost paint at the hover checkpoint. The restored guard passed. Scoped TypeScript, code lint and test lint passed. The stock Mutation result is tracked separately.
