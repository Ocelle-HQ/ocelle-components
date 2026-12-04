# Feature Specification: Respect custom host clipping in the workflow canvas

**Feature Branch**: `codex/95-canvas-host-clipping`  
**Created**: 2026-12-04  
**Status**: Draft  
**Input**: Triage 053 and issue #95.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Navigate and activate visibly available actions (Priority: P1)

Workflow Studio in the Ocelle web console places workflow graphs inside enclosing panes. A keyboard or assistive-technology user needs the same availability rules for the painted action, its focus outline and the named navigator. Fully visible native actions remain navigable and operable. A clipped action stays out of native navigation and activation while its name remains available through the navigator.

**Why this priority** A custom shape can cut through a focus outline even while the browser reports full rectangular intersection.

**Independent test** Use built strict-CSP Chromium with a curved CSS path, a nonconvex CSS path cutting into the outline, and a same-document SVG clipping definition in an enclosing shadow pane. Include the existing polygon control and both visible and clipped native actions in each relevant fixture. Compare a reference that the browser leaves unapplied with an applied clip whose containment lacks proof. Change a supported host clip at rest, sample native action membership in the accessibility tree, then probe sequential entry separately.

**Acceptance Scenarios**

1. Given a fully visible and a clipped action, when the user traverses using Tab, Shift+Tab, arrows and endpoints, then only eligible native actions participate. The visible action retains its expected name, role, focus indicator and activation request.
2. Given a native action or focus outline cut by a custom clip, when focus or activation is attempted directly or through the supported keyboard and pointer routes, then that action does not take or keep focus and emits no selection request. It is absent from the accessibility tree while its named destination remains discoverable through the navigator.
3. Given an eligible action whose enclosing clip changes during input capture, when activation continues, then the current clip governs focus and activation even if the bounding rectangle and reported intersection ratio stay the same.
4. Given an action visible through the custom clip but hidden by a second supported pane or by existing canvas overlap rules, when the canvas establishes availability, then the composed result keeps it unavailable.
5. Given the existing supported shaped and rectangular panes, when the same navigation controls are used, then their visible and clipped actions keep their existing behavior.
6. Given a selected action with fixed canvas inputs, action and pane bounds, and reported rectangular intersection, when only a supported custom host clip changes to hide the selected action and then expose it again, then availability refreshes in both states before any user input. The native action leaves the accessibility tree when hidden and the same action returns when exposed. A later Tab or Shift+Tab entry reaches the first eligible native action in the hidden state and the original selected action in the exposed state. The host-only transitions emit zero requests.
7. Given a same-document reference that the browser leaves unapplied and an otherwise eligible positioned action, when the strict-CSP fixture exercises the reference and a control with no clip at that pane, then both have the same native accessibility-tree membership, sequential entry and activation behavior.
8. Given a valid applied clip whose full containment of the action and its outline cannot be verified, when the strict-CSP fixture exercises it, then the action stays out of sequential navigation, direct focus, the accessibility tree and activation, with zero selection requests. Its name stays in the navigator. A target without a supplied position remains named with its Reveal and Follow controls unavailable.
9. Given a trusted move with capture and a visible preview, when a host-only custom clip makes the source action or its handle unavailable without changing canvas inputs or frame, then the canvas clears the preview and capture. Release sends zero requests. Existing connection and background pan behaviors stay intact.

### User Story 2 — Reveal a clipped node by name (Priority: P1)

A Workflow Studio keyboard user finds a clipped destination by name and asks the host to expose it. Workflow Studio owns the viewport decision. Focus remains visible while the host considers the request and transfers to the original node action only after verified exposure.

**Independent test** Activate Reveal for a clipped, positioned destination under each custom clip. Check the complete request stream, withhold and then accept a viewport change, and independently move focus away before an accepted update. Repeat named navigation for an already eligible destination and use a named connection's Follow control for both eligibility states.

**Acceptance Scenarios**

1. Given a named clipped target with a supplied position, when the user activates Reveal, then the host receives exactly one existing viewport proposal and focus stays on the visible initiating control.
2. Given a withheld or partially effective change, when the target remains clipped, then focus stays visible and no second request appears. A change that exposes the same target transfers focus to its original native action if the initiating control still owns the handoff.
3. Given the user has moved focus elsewhere or the target no longer exists, when the host applies a delayed update, then the canvas respects the user's new focus or existing recovery route. The canvas does not scroll the host or emit another request.
4. Given a read-only canvas, when a user performs the same named navigation, then only explicit allowed viewport or selection actions can produce requests.
5. Given an already eligible named destination inside a supported custom clip, when the user activates Reveal, then the original native action takes focus locally. The host receives zero viewport proposals.
6. Given a named connection to an eligible destination or to a clipped destination with a supplied position, when the user activates Follow, then it uses the same Reveal operation. Focus transfers locally with zero viewport proposals for the eligible destination. The clipped destination sends one viewport proposal and follows the same host-controlled focus handoff. Both routes emit zero edit requests.
7. Given an unapplied same-document reference and an otherwise eligible destination, when the user reveals or follows the name, then focus transfers locally to the original action with zero viewport or edit requests.
8. Given an applied ancestor clip and a positioned map action whose containment cannot yet be verified, when its verified visible named initiator sends a proposal and a host refresh preserves uncertainty, then the same named focus and pending one-request handoff remain. On later verified exposure, focus transfers to the original native action.
9. Given a named control whose box is visible while its focus outline is clipped, when canvas-managed focus would move to or remain on that control, then a verified visible recovery control takes focus if available. This recovery does not scroll the host or add a request.

### User Story 3 — Keep clipped graphs responsive (Priority: P2)

An author works with the canvas in a small branching graph and a larger representative graph. The clipping check preserves predictable navigation and responsiveness in both.

**Independent test** Measure baseline and candidate on the same small and larger fixtures. Record graph sizes, representative operations, clipping measurements and supported-pane control results on the same browser and runtime.

**Acceptance Scenarios**

1. Given identical baseline and candidate fixtures, when traversing and updating the viewport, then the verification records the clipping cost and interaction behavior for both sizes, including the existing pane control.
2. Given the built strict-CSP examples, when they load and run the custom clip cases, then the examples and components need no extra CSP allowance or external resource.

### Edge Cases

- A concave boundary crosses the interior of a focus outline while all corners and the complete rectangular overlap appear visible.
- The clipping definition lives in an enclosing shadow pane and another supported pane applies a separate clip.
- A host-only change to a supported clip refreshes eligibility at rest with fixed canvas inputs, bounds and rectangular intersection. A capture-time change also invalidates prior visibility.
- A target is clipped after initial focus or vanishes during a delayed named Reveal.
- A same-document reference the browser leaves unapplied contributes no clip. An applied clip whose containment cannot be verified leaves the action unavailable through native routes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** Support curved and nonconvex CSS path clips and same-document SVG clip references in enclosing shadow panes using the browser's effective clipped region.
- **FR-002** Evaluate the native action and complete focus outline under the effective canvas and host clipping and existing overlap rules. Keep native focus, accessibility-tree membership and activation eligibility consistent. Keep the unavailable action's name in the named navigator.
- **FR-003** Refresh native action availability when a supported custom host clip changes at rest with fixed canvas inputs, bounds and rectangular intersection. Exclude the hidden action from sequential entry and the accessibility tree, restore the original eligible action and focus order on exposure, and emit zero requests for the host-only transitions. Use current clipping for capture-time activation and navigation. Clear an active move and its capture when the source becomes unavailable. That cancellation emits zero requests.
- **FR-004** Use the same named operation for Reveal and Follow. Focus an already eligible destination locally with zero viewport proposals. For a clipped destination with a supplied position, emit one existing viewport proposal and keep focus visible. Transfer focus to the original action only after verified exposure while the handoff is still intended. Keep a destination without a supplied position named, with its Reveal and Follow controls unavailable. Prove that candidate placement reaches an exposing viewport when the covered off-center pocket fits the full action. Treat a proposal without proof of exposure as provisional.
- **FR-005** Preserve host scroll during canvas-performed focus or recovery, existing request semantics, read-only operation and the published canvas surface. Use the full named focus outline to decide whether the initiating or recovery control can hold managed focus.
- **FR-006** Preserve supported pane controls and offline strict CSP. When the browser leaves a reference unapplied, derive native eligibility and named navigation from the other effective clips and existing overlap rules. When an applied clip lacks proof of full action and outline containment, withhold native focus, accessibility-tree inclusion and activation. Keep named navigation discoverable and use the clipped-target rules from FR-004.
- **FR-007** Record the clipping cost and representative interaction results for both graph sizes and a supported-pane control.

### Key Entities

- **Native action** The same focusable node action used for selection and named Reveal.
- **Effective clip** The combined visible region for the action and outline after applying canvas and host panes.
- **Reveal handoff** The single existing viewport proposal and focus ownership retained until the host exposes the target or the handoff is cancelled.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** Built strict-CSP Chromium cases cover curved and nonconvex paths, the interior notch, capture-time clipping, and a valid same-document reference in an enclosing shadow pane. The unapplied-reference control retains ordinary eligibility. Clipped actions and actions whose full containment cannot be verified have zero native focus or activation outcomes and zero selection requests. The host-only at-rest case records zero requests, removal and restoration of the same native action in the accessibility tree, and the corresponding sequential entry results with fixed canvas inputs, bounds and rectangular intersection.
- **SC-002** Named Reveal and Follow each report exactly one viewport proposal for a clipped, positioned destination and zero viewport proposals when the original native action can take focus locally. The checks record zero unexpected requests during host updates or focus recovery, zero edit requests from Follow, and the same host scroll positions before and after canvas-managed focus. The exposing placement proof applies the one proposal to fit the full action in the visible pocket. The handoff checks record a visible outline and the expected action availability in light, dark and forced colors.
- **SC-003** The equivalent polygon and other existing supported-pane tests retain their verified eligibility, and the custom fixtures load with the existing strict policy.
- **SC-004** The verification records graph sizes, timing and operation coverage for matched small and larger fixtures on the same browser runtime.

## Assumptions

- The consumer is Workflow Studio in the Ocelle web console. Its enclosing panes need consistent clipping, native action accessibility and host-owned Reveal behavior. The workflow canvas keeps using its published surface and existing host request contract. [Consumer contract](../029-workflow-canvas/contracts/workflow-canvas.md#keyboard-touch-and-host-inspector)
- The requested same-document SVG definition is supplied in the host's document or enclosing shadow pane. Remote SVG files and new public inputs are outside scope.
- The existing canvas consumer contract defines supported transforms and other host pane geometry. Plan review will define the supported coordinate conditions for the added clip forms.
