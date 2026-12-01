# Implementation Plan — Workflow canvas presentation

## Summary

Deliver graph readability and accessible controls independently with existing detailed nodes. Verify the final branching Software delivery example with the actual #117 card contract. Preserve controlled requests, keyboard navigation and authoring versus inspection ownership.

## Technical context and constitution check

Keep the native Lit and SVG canvas, existing layout/viewport types, logical focus, token system and strict CSP. Phase 1 and 2 update presentation and interaction layout through existing APIs. The final compact-card projection may need a small additive graph input and corresponding MINOR classification, to be verified against the landed component before that phase. No new package, dependency, custom clipping or application policy.

## Phase 1 — Follow directional connections

- Derive a faint dot pattern from the viewport offset and effective scale. Use SVG geometry and existing theme tokens so the dots stay anchored to graph coordinates. Mark decorative geometry inaccessible and noninteractive. Simplify the background in forced colors if its dots interfere with the directional content.
- Derive route anchors from the same projected node boxes that drive placement and eligibility. Use bottom-to-top anchors for a downward relation and the opposite vertical direction for an upward relation when the vertical separation dominates. Preserve lateral and self-connection routes when applicable. Use the terminal tangent to draw a visible arrow at the destination boundary with a stable minimum visual size. Keep preview editing and semantic graph unchanged. Use the existing named relationship list to expose the outcome and reveal.
- Prove the existing rendering red through actual SVG path/arrow geometry and graph-space pattern coordinates. Test a downward branch, lateral and self edges, drag/host position update, pan, zoom and Fit using existing [browser and component consumers](quickstart.md). Check a clipped destination through the named relationship and read-only event trace. Own routing source and shared integration in the canonical worktree.

## Phase 2 — Reach zoom and editing controls

- Move the three existing native zoom/Fit commands into a single lower-inline-start group in the canvas frame. Use a dedicated region beside the map rather than covering eligible node targets. Preserve names and the command dispatch handler. At empty/unpositioned states leave the controls discoverable and make a no-target Fit unavailable. Follow existing viewport behavior for other applicable commands.
- Draw a small visible move/wiring mark inside the effective action geometry. Keep the larger hit shape and existing named pointer, touch and keyboard alternatives. Compare mark and effective bounds and prove trusted gestures near the target edge. Make selection distinct from focus in both themes and forced colors. Respect reduced motion and perform no animated pan, zoom or route interpolation when that preference is active.
- Stage browser proof for layout and functional behavior separately from ordinary request tests when the paths are disjoint. The canonical owner consumes both verified returns and shares the CSS/renderer. Keep scoped assertion-level red/green, changed-source Mutation and applicable Plants. Reconcile affected pinned baselines from measurements for each fold.

## Phase 3 — Verify the real compact composition

- Integrate the landed #117 node presentation in the canvas. Prefer the least additive per-node display data the actual contract requires, leaving detailed defaults and graph semantics intact. Check package semver and document that seam before final implementation.
- Ship one standalone Software delivery branching Storybook example. Measure edge/arrow placement and zoom and edit target accessibility against actual compact card bounds. Exercise native focus and host acceptance/rejection, read-only inspection, narrow size, forced colors and reduced motion. Prove the shipped story via index and real preview behavior, package CSP, pinned light/dark captures, replay, Mutation and all applicable hosted checks.
- Phase 1 and 2 use the landed detailed cards. Phase 3 depends on #117 for truthful final proof. The canonical integration owner reconciles shared Storybook index and Visual/Axe/Plant baselines from the measured captures and coordinates a final current-main landing.

## Verification coverage

Phase 1 proves FR-001–003 and SC-001. Phase 2 proves FR-004–006 and SC-002–003 against preserved controlled graph requests. Phase 3 proves FR-007 and SC-004 and repeats the geometric and interaction requirements with the actual compact faces. Include compatibility consumers where shared presentation affects their renders.
