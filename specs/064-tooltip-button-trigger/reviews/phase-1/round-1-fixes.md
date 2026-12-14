# Phase 1 review round 1 fixes

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | `restores the same first button before slot delivery without hiding painted help` in the source and strict-CSP built suites | `packages/elements/src/ocelle-tooltip.ts` in `#onSlotchange`, with the shared `returnBeforeSlot` fixture and both tooltip suites |

The [tests-only checkpoint](red-fix-2.log) at `b2fa5f493fc05161efb1d7e9a79713282da60b26` used the next free label `fix-2` to preserve the existing `phase` and `fix-1` entries. The canonical run selected nine files. Both new cases observed a trusted, unblocked slot event with the same first trigger, a painted bubble with updated text and the same native control. The source case then found no managed span. The built case found no managed span or matching native reference.

A text refresh can release the description and its readiness subscription while a temporary sibling is first. When the original button is first again at delivery and has no subscription, the tooltip retries its usual description checks without changing hover, focus or bubble visibility. Changing a later assignment leaves native and already-watched description text nodes in place.

After the fix, 13 targeted Chromium tests passed across both suites. The two new return cases verify a fresh managed node, the original ordered author references, the exact accessible description and continued readiness across a link-mode round trip. Scoped TypeScript, code lint and test lint passed. The full phase replay, Mutation and Plants results are tracked separately.
