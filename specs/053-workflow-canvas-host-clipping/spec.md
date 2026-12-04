# Feature Specification: Respect custom host clipping in the workflow canvas

**Feature Branch**: `codex/95-canvas-host-clipping`  
**Created**: 2026-12-04  
**Status**: Draft  
**Input**: Triage 053 and issue #95.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Navigate and activate visibly available actions (Priority: P1)

A keyboard or assistive-technology user works in a workflow canvas inside a custom clipped pane. Fully visible native actions remain navigable and operable. A node whose action or focus outline is clipped stays out of navigation and activation.

**Why this priority** A custom shape can cut through a focus outline even while the browser reports full rectangular intersection.

**Independent test** Use built strict-CSP Chromium with a curved CSS path, a nonconvex CSS path cutting into the outline, and a same-document SVG clipping definition in an enclosing shadow pane. Include the existing polygon control and both visible and clipped native actions in each relevant fixture.

**Acceptance Scenarios**

1. Given a fully visible and a clipped action, when the user traverses using Tab, Shift+Tab, arrows and endpoints, then only eligible native actions participate. The visible action retains its expected name, role, focus indicator and activation request.
2. Given a native action or focus outline cut by a custom clip, when focus or activation is attempted directly or through the supported keyboard and pointer routes, then that action does not take or keep focus and emits no selection request. It is absent from the accessibility tree while its named destination remains discoverable through the navigator.
3. Given an eligible action whose enclosing clip changes during input capture, when activation continues, then the current clip governs focus and activation even if the bounding rectangle and reported intersection ratio stay the same.
4. Given an action visible through the custom clip but hidden by a second supported pane or by existing canvas overlap rules, when the canvas establishes availability, then the composed result keeps it unavailable.
5. Given the existing supported shaped and rectangular panes, when the same navigation controls are used, then their visible and clipped actions keep their existing behavior.

### User Story 2 — Reveal a clipped node by name (Priority: P1)

A keyboard user finds a clipped destination by name and asks the host to expose it. Focus remains visible while the host considers the viewport request and transfers to the original node action only after the host exposes it.

**Independent test** Activate Reveal under each custom clip, check the complete request stream, withhold and then accept a viewport change, and independently move focus away before an accepted update.

**Acceptance Scenarios**

1. Given a named clipped target with a supplied position, when the user activates Reveal, then the host receives exactly one existing viewport proposal and focus stays on the visible initiating control.
2. Given a withheld or partially effective change, when the target remains clipped, then focus stays visible and no second request appears. A change that exposes the same target transfers focus to its original native action if the initiating control still owns the handoff.
3. Given the user has moved focus elsewhere or the target no longer exists, when the host applies a delayed update, then the canvas respects the user's new focus or existing recovery route. The canvas does not scroll the host or emit another request.
4. Given a read-only canvas, when a user performs the same named navigation, then only explicit allowed viewport or selection actions can produce requests.

### User Story 3 — Keep clipped graphs responsive (Priority: P2)

An author works with the canvas in a small branching graph and a larger representative graph. The clipping check preserves predictable navigation and responsiveness in both.

**Independent test** Measure baseline and candidate on the same small and larger fixtures. Record graph sizes, representative operations, clipping measurements and supported-pane control results on the same browser and runtime.

**Acceptance Scenarios**

1. Given identical baseline and candidate fixtures, when traversing and updating the viewport, then the verification records the clipping cost and interaction behavior for both sizes, including the existing pane control.
2. Given the built strict-CSP examples, when they load and run the custom clip cases, then the examples and components need no extra CSP allowance or external resource.

### Edge Cases

- A concave boundary crosses the interior of a focus outline while all corners and the complete rectangular overlap appear visible.
- The clipping definition lives in an enclosing shadow pane and another supported pane applies a separate clip.
- Host input updates invalidate prior visibility without changing bounding geometry.
- A target is clipped after initial focus or vanishes during a delayed named Reveal.
- A locally defined SVG clip reference cannot be resolved to an effective supported shape.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** Support curved and nonconvex CSS path clips and same-document SVG clip references in enclosing shadow panes using the browser's effective clipped region.
- **FR-002** Evaluate the native action and complete focus outline under the effective canvas and host clipping and existing overlap rules. Keep visibility, focus, accessibility and activation eligibility consistent.
- **FR-003** Apply current effective clipping to capture-time activation and navigation. A stale visible observation cannot admit a newly clipped action.
- **FR-004** Use the existing named Reveal request and host-controlled handoff. Emit one viewport proposal, retain visible focus, and expose the original action only when effectively visible and still intended.
- **FR-005** Preserve host scroll during canvas-performed focus or recovery, existing request semantics, read-only operation, and the published canvas surface.
- **FR-006** Preserve the supported pane controls and offline strict CSP. Where an unresolvable reference has no effective supported shape, preserve the existing behavior without granting a clipped action eligibility based on unverified geometry.
- **FR-007** Record the clipping cost and representative interaction results for both graph sizes and a supported-pane control.

### Key Entities

- **Native action** The same focusable node action used for selection and named Reveal.
- **Effective clip** The combined visible region for the action and outline after applying canvas and host panes.
- **Reveal handoff** The single existing viewport proposal and focus ownership retained until the host exposes the target or the handoff is cancelled.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** The built strict-CSP Chromium cases prove each custom form, including the interior notch and capture-time clip change. Clipped actions have zero eligible focus or activation outcome and zero selection requests. Fully visible controls behave as expected.
- **SC-002** Each named Reveal case reports exactly one viewport proposal, no unexpected request from host updates or focus recovery, and unchanged host scroll before and after canvas-managed focus.
- **SC-003** The equivalent polygon and other existing supported-pane tests retain their verified eligibility, and the custom fixtures load with the existing strict policy.
- **SC-004** The verification records graph sizes, timing and operation coverage for matched small and larger fixtures on the same browser runtime.

## Assumptions

- The requested same-document SVG definition is already available in the host's document or enclosing shadow pane. Remote SVG files and new public inputs are outside scope.
- The existing canvas consumer contract defines supported transforms and other host pane geometry. Plan review will define the supported coordinate conditions for the added clip forms.
