# Phase 2 review round 1 fixes

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | Four interrupted opening cases in each Chromium harness, recorded in [fix-1](red-fix-1.log) | `packages/elements/src/ocelle-tooltip.ts` in `#show`, the bubble's `beforetoggle` listener and `#release` |

The signed tests-only commit `a04541f5787affd5fca9522d2ab1b21b7d43948c` reproduced eight failures in the ten-file canonical scope. Cancelling an enabled button's opening displaced a painted, keyboard-focused peer. With no owner, the document lost trusted Escape after cancellation, after a toggle listener closed the bubble and when an earlier capture listener closed it during that same key dispatch.

The browser must accept the opening before ownership changes. A closing bubble releases the frame and Escape listener synchronously. Explicit dismissal uses the same cleanup before hiding the owned popover. Each new case also verifies a fresh keyboard opening and ordinary Escape dismissal.

All 35 targeted cases passed across both harnesses, including the existing overlay, refusal, detachment and two-tooltip controls. Scoped strict TypeScript and lint passed. Full replay, Plants and Mutation are tracked separately.
