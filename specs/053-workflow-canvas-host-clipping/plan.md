# Implementation Plan: Respect custom host clipping in the workflow canvas

**Branch**: `codex/95-canvas-host-clipping` | **Date** 2026-12-04 | [Specification](spec.md)

## Summary

Extend the existing live clip measurement with conservative path geometry plus browser paint witnesses. Use that measurement for the current native eligibility and named focus handoff. Add invalidation for relevant host and referenced SVG geometry changes without making graph navigation scan the clip continuously.

## Technical Context

- TypeScript, Lit and pinned Chromium. Work inside the current workflow-canvas modules and built strict-CSP harness.
- Supported hosts retain the consumer contract's unfragmented HTML pane and positive axis-aligned CSS transformations.
- The existing graph, event types, native actions, property API, Storybook composition and token hooks supply the delivery surface.

## Constitution Check

- Approved triage 053 is linked. Workflow Studio in the Ocelle web console is the named consumer.
- Test first in the existing supported input paths. Verify actual keyboard focus, native action identity, raw accessibility tree membership and recorded requests.
- Keep the native paint probe, limited to synchronous reads and removed before paint. Use local DOM and geometry only. The page needs no additional style, script or network allowances.
- Keep existing UI contracts, token styling, visual baselines where applicable and full named CI. No exception is proposed.

## Project Structure

- `packages/elements/src/workflow-canvas-viewport.ts` measures composed ancestor clipping and owns existing placement mathematics.
- `packages/elements/src/workflow-canvas-custom-clip.ts` owns path normalization, local reference resolution and bounded outline proof. Expose it internally to the viewport helper without changing package exports.
- `packages/elements/src/ocelle-workflow-canvas.ts` owns live paint probes, native eligibility, observer registration and focus handoff.
- Use `packages/elements/test/workflow-canvas-viewport.test.ts`, `packages/elements/test/workflow-canvas.test.ts`, `packages/elements/test/browser/workflow-canvas.test.ts` and the existing strict-CSP fixture. Extend the representative benchmark using the mission 029 graph fixtures.
- Update the host clipping documentation in `packages/elements/README.md` and the canvas consumer contract.

## Design

### Phase 1 — Prove full custom clip containment and keep eligibility current

1. Preserve the fast paths for the contract's existing rectangular and shaped panes. Classify each custom ancestor clip as unapplied, verified geometry or applied without proof. Classify an inactive local reference from its browser resolution behavior, including missing and wrong-kind targets that apply no clip. An empty applied clip or a resolved reference with unsupported content cannot grant native eligibility.
2. Normalize CSS `path()` closed or implicitly closed subpaths and a local SVG `clipPath` containing a single path and any path-equivalent simple geometry used in the accepted fixtures. Support the CSS computed fill rule and SVG effective clip rule. Resolve same-document fragments in the scope that supplied the declaration, including local shadow-root identity and outer resolution where the browser applies it. Confirm ordering in the actual browser, including duplicate IDs and missing local IDs. Keep resolution local and repeat it after source changes. The CSS path is mapped through its computed reference box. SVG covers tested user-space and object-bounding-box units, mapped through the same positive axis-aligned transform contract. Verify the screen mapping against the browser for translated and nonuniformly scaled panes.
3. Normalize lines, quadratic and cubic curves and elliptical arc geometry used by valid supported paths into closed subpath segments. Use exact line/slab intervals and conservative curve interval bounds. Reject a possible effective boundary in the open action-plus-outline rectangle, including contours that lie entirely inside it. For disjoint and nested subpaths, account for parity and nonzero winding. A nested contour that leaves both sides filled does not clip the action. For intersecting, unresolvable, unsupported or numerically uncertain paths, preserve the applied-without-proof state. Do not treat a sample set or a bounding box as full containment proof. Apply a finite measured subdivision/work budget, conservative at its limit. Preserve corner/native hit probes as the browser paint witness after geometry proves no interior boundary, using the same probe as the supported shape path.
4. Reuse the live measurement for traversal, direct native focus, activation, roles and eligibility behind the existing inert/wrapper mechanism. Preserve synchronous capture and arrow checks. Keep visible named navigation independent of map-native eligibility. Measure the actual named control separately and keep the existing visible recovery behavior if its own outline cannot be proven. Do not let unverified map geometry remove the named target or prevent a positioned target's valid viewport proposal.
5. Retain resize, scroll, ancestor class/style and intersection signals. Add filtered, disposable source/root invalidation for a referenced SVG clip, its geometry and ID/child replacement without changing its CSS URL. Re-resolve the source after replacement, and ignore temporary canvas probe mutations. Verify at-rest axis-aligned declarative geometry and document the notification boundary for unsupported arbitrary CSSOM and unobserved animated geometry. Use one coalesced refresh per relevant idle burst, and read live geometry on capture even before idle reconciliation. Cache parsed commands per geometry input, with current screen mapping verified on each relevant measurement rather than parsed for each node.

### Phase 2 — Complete named Reveal and Follow under custom clipping

1. Keep the common named operation. When containment and eligibility are already proven, focus the original action locally with zero viewport requests. When a positioned action is clipped or its visibility is unverified, create one finite viewport proposal from the existing placement mechanism.
2. Keep custom curve segments out of the existing contour contact-line cross-product in `canvasClipSections`. Use conservative outer bounds, a bounded candidate set and the same live proof on any candidate claimed to expose the action. If a positioned destination has no proved fit, use an existing finite framing proposal as provisional. An accepted proposal alone does not authorize focus.
3. Preserve the generation, focus-epoch and relationship checks, cancellation after user focus leaves, and host scroll invariance through the existing focus options. Retain the visible initiator or verified recovery control until the host exposes the same action. Host input and further measurements alone emit zero additional requests. A missing positioned action remains discoverable with an unavailable Reveal/Follow control.

### Phase 3 — Compare representative graphs and preserve pane behavior

Use the mission 029 12-node/14-edge and 96-node/126-edge fixtures at matching runtime, viewport and DPR. Compare existing polygon, custom CSS and SVG cases using 10 warm-up and 40 measured frames across three fresh pages per build where the timing harness supports it. Record initial and idle refresh, arrow/capture, viewport, and Reveal/Fit timing and counts. Apply only focused work in the custom hot paths and use measured results to assess any regression. Record exact runtime and fixture parameters, and publish the supported custom clip forms and fallback limits.

## Verification

- Prove a curved notch, a nonconvex interior notch and a contained evenodd hole where corners and browser intersection alone report visible. Cover nonzero nested contours, clear siblings, local tree ID collisions, an unapplied reference and an applied-but-unverified reference. Cover tested SVG units and positive axis scaling with explicit fixtures.
- In the built strict-CSP harness, exercise trusted pointer/keyboard capture, direct native focus, Tab and arrows, and accessibility membership. Change only a CSS clip property or SVG path data at rest. Sample the accessibility tree before input, require removal and restoration of the same native action and capture the empty host-only request stream.
- Exercise eligible and clipped Reveal/Follow, pending view rejection, cancellation, an unpositioned target, unchanged host scroll, and visible named control recovery. Check the complete request stream and exact action identity.
- Preserve polygon, overflow, Fit and existing workflow interaction cases. Run the standard test, type/style/accessibility, mutation, affected Plants and full hosted CI procedures.

## Complexity Tracking

No exceptions.
