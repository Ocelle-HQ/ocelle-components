# Phase 1 implementation checks

The phase is pinned at `16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b`. The signed test-only checkpoint `3f03ff3973f163f7bf1648b1acb0e4c84fe553ed` recorded 40 located assertion failures in the normal retained viewport, retained canvas, and built canvas suites. [Canonical red](red-phase.log)

## Focus and capture

- Map eligibility requires complete geometry before it asks the browser for corner paint witnesses. A clip that removes eligibility leaves the original node discoverable through the named controls. A moving node's original action and handle outlines are captured once in screen coordinates and checked against live clipping. Invalidating either outline clears preview and capture without sending a request. The later handle area remains an overlap exclusion when a custom clip removes its source action and still admits the handle area.
- Clip inputs are observed in their own ancestor chains. Pending fragments are watched in their real trees across insertion, removal, replacement and ID changes, including a target outside the primary definition. Relevant mutations refresh before the next input. The canvas excludes transient paint probes from observation. The idle scope covers these declarative mutations and SVG definition insertion. Arbitrary CSSOM-only replacements and unobserved animation rely on a later geometry signal or synchronous input recheck.
- Recovered HTML controls use candidate-specific scales and effective clipping. The prospective outline can extend outside the control's border box or its probe's surface. Cancellation, completion and Fit recovery preserve current focus ownership and use `preventScroll`. The existing Reveal and Follow placement and handoff paths are retained for the next phase.

## Fit fixture and normal dock layout

The built test's original pane edge at screen y=407 cut the expected Zoom In outline at y=406 by one pixel. The test now clips two pixels less of the map while leaving Fit disabled, proves all four prospective fallback corners with independent native pane hits, and keeps the original focus, pixel and request assertion. Overlaying the updated test on the exact unmodified phase base still failed that original assertion because Zoom Out received focus. The added outline precondition passed.

The existing synchronous resize fixture exposed the equivalent product spacing problem on the other edge. After a resize, the pane bottom was y=641, both zoom button borders ended at y=637, and the configured 3 px width plus 2 px offset placed their outline bottom at y=642. The dock now reserves the configured outline outset in its block-end padding, adding one pixel at the default tokens. The check preserves normal layout sizing, request handling and verified focus recovery without changing the existing resize assertions.

The older pending Reveal removal fixtures scrolled the pane by 4 px and clipped the Step picker outline by one pixel. In the retained fixture, the outline top was y=20 and the pane started at y=21. In the built fixture, the outline top was y=28 and the pane started at y=29. Both fixtures now keep a nonzero 3 px scroll, prove the expected picker outline independently, and keep their existing focus and request assertions. The Fit and named-editor cases still exercise a clipped prospective outline with a visible control border.

## Gate scope

The final focused command below passed 46 cases across the retained canvas, retained viewport and built aggregate suites. It covers all new phase-one canvas scenarios, the built strict-CSP and raw AX checks, and the exact legacy cases revisited after the broader runs. The prior broad selection finished 408 of 411 retained cases and 73 of 74 built cases before the final fixture and listener corrections. Every earlier failure was included in the final passing selection. Typecheck, scoped source and test ESLint, and the Manifest check for 52 elements passed on the final tree.

```bash
pnpm exec vitest run --project elements --project elements-browser packages/elements/test/workflow-canvas.test.ts packages/elements/test/workflow-canvas-viewport.test.ts packages/elements/test/browser/workflow-canvas.test.ts -t 'releases real canvas observers|retains native convex|handles a synchronous host resize|custom clipping retained evidence|custom host clips|missing internal SVG reference|custom clip changes|custom clip hides|fully painted scaled outline|composes a host CSS path|when the host removes the pending reveal target|focuses the native picker when removing'
```

The standard Mutation plan against the phase base produced 33 shards and 32 cuts. The local plan supplies the selected changed-source scope. Mutation execution and the resulting verdict remain due. The affected Plants listing selected 21 of 326 cases and judged zero. The full hosted Plants result and the independent final canonical replay and phase review remain due. [Plants listing](plants.md)
