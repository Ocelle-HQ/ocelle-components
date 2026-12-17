---
phase: 1
round: 1
verdict: approved
base: 16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b
head: 29feccfc5f924ecefddcbcb822fdf5911c2d60ed
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

No blocking findings or notes.

## Correctness

- The custom path proof rejects uncertain geometry before the browser corner witness. It independently checks every effective contour against the full outline and then establishes filled winding. A hole wholly inside the outline and a same-winding filled contour exercise different results. Input and work bounds make an uncertain proof unavailable to native actions. The composed geometry retains rectangular and polygon checks and uses each candidate's own screen coordinates. [Custom path proof](../../../../packages/elements/src/workflow-canvas-custom-clip.ts#L463) · [Composed clipping](../../../../packages/elements/src/workflow-canvas-viewport.ts#L171)
- The SVG resolver uses the clipped element's actual tree, records relevant ancestors and recomputes support when effective CSS geometry, clip rule or either secondary source changes. An absent local secondary remains observed through later insertion and removal. The refresh ignores temporary probes, disconnects stale observers and coalesces supported declarative updates. The tests verify both attachment sites and the same native action before input. [SVG resolution](../../../../packages/elements/src/workflow-canvas-custom-clip.ts#L740) · [Refresh and observation](../../../../packages/elements/src/ocelle-workflow-canvas.ts#L1873)
- The existing inert wrappers keep focus, accessibility and activation aligned while leaving names discoverable. Input capture rechecks current clipping and a Move rechecks the capture-frame source action and handle before it can dispatch. The Fit and named editor recovery use the prospective outline and retain no-scroll focus and the verified host-focus controls. This phase retains the inherited named placement path. The implementation uses its existing native policy and local DOM geometry. [Eligibility and paint witness](../../../../packages/elements/src/ocelle-workflow-canvas.ts#L1664) · [Capture recheck](../../../../packages/elements/src/ocelle-workflow-canvas.ts#L1492) · [Named recovery](../../../../packages/elements/src/ocelle-workflow-canvas.ts#L1983)

## Test quality

The signed `3f03ff3973f163f7bf1648b1acb0e4c84fe553ed` checkpoint changes only the three retained or built test files. I compared exact assertion identities and source statements. All 40 initial failures were reproduced with the final tests on the original base, including nine geometry, 16 retained canvas and 15 built browser failures. The independent built checks use actual painted corners and interior observations, trusted request and capture behavior, strict-CSP diagnostics, and raw accessibility-tree transitions. The base exits 1 and the executable head `06841900c8eff6e09d5c545caaeae9eae0ad1771` exits 0 on all three selected suites, without a deferred suite. The candidate adds only the canonical receipts to that tested head. [Canonical replay](tdd-check.json)

The revised Fit fixture still fails its original focus assertion against the phase base, while the new precondition establishes that the expected fallback outline truly fits. The Reveal-removal controls use nonzero scroll and independently verify the expected picker's full prospective outline. Their focus, scroll preservation and request assertions retain their intent. [Fixture adjustments](checks.md#fit-fixture-and-normal-dock-layout)

## Checks run

- Independently verified the replay records, scoped diff and signed checkpoint. The phase record reports 46 final focused Chromium cases, Typecheck, scoped Code and Test lint and Manifest passing. The canonical replay separately covers the complete three selected suites. [Phase checks](checks.md)
- Repeated the normal changed-source Mutation plan against the exact phase base. It selects all three changed source files in 33 shards with 32 cuts. This records scope only. The required hosted Mutation result remains due under the standing CI-first decision. [CI-first decision](../../../022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf)
- Repeated the affected Plants listing on the exact base. Exit 0, with all 21 attribution lines matching the signed record, out of 326 registered cases. The command judged zero cases. Full hosted Plants and the other required checks remain due. T009's review evidence is supplied here for the task owner. [Plants inventory](plants.md) · [Phase task](../../tasks.md#phase-1-user-story-1--navigate-and-activate-visibly-available-actions)

## Earlier findings

First review of this phase.
