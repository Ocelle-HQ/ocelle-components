# Feature Specification — Workflow canvas presentation

**Feature branch** `045-workflow-canvas-presentation`
**Created** 2026-12-01
**Status** Draft
**Input** Issue #118, approved triage 045, and the Software delivery reference.

## User Scenarios & Testing

### User Story 1 — Follow directional connections on a dotted canvas (Priority P1)

An author or reviewer can follow graph direction at a glance and identify each branch by its outcome name.

**Independent test.** Use the existing detailed nodes in a graph with two outgoing outcomes, a lateral edge and a self-connection. Observe rendered dot positions and spacing, edge geometry and named relationships before and after moving a node, panning, zooming and fitting.

1. **Given** a source with two top-to-bottom branches, **when** both render, **then** each visible route exits the source bottom center and approaches its destination top center with a visible directional arrow. Each relationship is identifiable by source, named outcome and destination.
2. **Given** a positioned edge and a visible dot grid, **when** a person holds a pan gesture or the host applies pan, zoom or Fit, **then** the dots translate and scale with the graph and remain aligned to the same graph-space positions. Nearby dots keep their spacing on a pan and change their spacing in the same ratio as the graph on a scale update. A declined or canceled pan restores the dots and graph together. A node-only move leaves the grid fixed in graph space. Routes and arrows stay aligned to the measured node faces and legible over the grid.
3. **Given** two named relationships from a source and one destination outside the visible map, **when** a reviewer inspects the relationships, **then** both remain identifiable by source, outcome and destination. The clipped relationship remains available through the existing named view and uses the existing reveal and navigation route. Read-only inspection emits no semantic editing requests.

### User Story 2 — Reach zoom and editing controls without covering the graph (Priority P2)

Authors and reviewers can reach a compact zoom group predictably. Authors see quieter move and wiring marks and retain the established named editing options.

**Independent test.** Measure and operate the zoom group and eligible authoring targets at normal and narrow widths. Exercise pointer, touch, keyboard and forced-color operation with a host that accepts or declines requests. Start with an empty canvas and then supply positioned steps.

1. **Given** a supported canvas width in either mode, **when** the canvas renders with an empty graph, unpositioned steps or a graph that can be fitted, **then** Zoom out, Fit and Zoom in appear together inside the lower-left canvas frame in LTR. Zoom out and Zoom in retain their existing requests when enabled. Fit is visibly and accessibly unavailable and emits no request while the host supplies no positioned steps or a fitted viewport cannot be determined. A resize alone can make Fit operable once the positioned graph can fit the usable map.
2. **Given** a graph author, **when** the author sees and uses an eligible move or wiring affordance, **then** its compact painted cue replaces the dominant painted square and leaves the nearby card and route legible. The effective hit area still meets the published target minimum on both axes. A trusted pointer or touch input reaches the intended target. A completed move or wiring intent, including its named keyboard or tap alternative, emits one matching documented request with its existing payload.
3. **Given** a focused node and a separately selected node, **when** the viewport controls and graph are on screen, **then** both states remain distinguishable and toolbar coverage does not hide an eligible action or its focus indicator.
4. **Given** keyboard focus on Fit, **when** a host accepts or declines its request, **then** Fit keeps focus while operable. If a geometry or host update makes it unavailable, focus moves to a visible, operable named control. Fit's activation leaves the independent command disclosure state intact. Focus deliberately held elsewhere stays there.

### User Story 3 — Verify the compact Software delivery example (Priority P3)

Contributors can inspect a standalone branching Software delivery canvas with the real compact cards from #117.

**Independent test.** Once #117 is available, load the shipped Storybook example. Measure routes against actual card bounds and exercise host-controlled movement, selection, viewport and named outcomes in authoring and inspection modes.

1. **Given** the compact reference graph, **when** it renders in either theme, **then** the cards, grid, directed routes and docked controls align with the intended presentation.
2. **Given** the example host accepts or rejects an intent, **when** a person navigates, drags or wires a named branch, **then** the display follows the committed host state. Inspection exposes selection and navigation without authoring requests.
3. **Given** reduced motion is requested, **when** a person operates a viewport control or the host updates a route, **then** the graph reaches the same final viewport and routes without nonessential animation. The same controls remain reachable and the keyboard focus outcome stays the same.

### Edge Cases

- Empty, clipped, overlapping or unavailable nodes keep existing named navigation and focus recovery. Lateral and self-connections retain a direction cue when displayed. Touching and partially overlapping faces keep a readable exterior arrow approach. A wholly masked relationship remains available through named navigation. The zoom group stays discoverable while Fit is unavailable.
- Closely spaced branch names remain distinguishable through the on-map or existing named relationship treatment. In forced colors, background and directional cues remain legible.
- The toolbar remains reachable and unobscured at narrow sizes and in RTL. Reduced motion preserves target and focus behavior and suppresses nonessential animated movement during viewport and route updates. User-driven dragging remains responsive.

## Requirements

### Functional Requirements

- **FR-001.** Render a subtle token-based dot grid anchored in graph coordinates. Apply the same displayed viewport to dots and graph during an in-progress pan and on host-accepted pan, zoom and Fit. The dots move with a pan, their spacing scales with graph magnification, and their alignment to the graph does not jump or reset. Declining or canceling a pan restores the same grid and graph positions. Node-only movement leaves grid positions intact. Maintain node, route and direction-cue legibility in light, dark and forced colors.
- **FR-002.** Draw a visible arrowhead on each displayed directional route. Route top-to-bottom example edges between source bottom center and destination top center. Use an exterior arrow approach when faces touch or partially overlap. Verify geometry against actual measured cards after movement, zoom and Fit. Preserve both lateral directions and self-connection behavior.
- **FR-003.** Keep each outgoing relationship identifiable by source, named outcome and destination. Keep the existing named relationship and reveal paths for clipped destinations in both modes.
- **FR-004.** Dock named Zoom out, Fit and Zoom in controls together inside the canvas frame at lower-left in LTR. Keep the group discoverable in both modes at narrow widths, including on an empty canvas and with unpositioned steps. Keep the existing zoom requests when enabled. Fit is unavailable, excluded from sequential focus and emits no request when current geometry cannot determine a fitted viewport. Enable it once the measured graph, routes, arrows and usable authoring targets fit within the available region beside the dock. An operable Fit keeps focus through a host response. When focused Fit becomes unavailable, recover to a visible operable named control and preserve unrelated focus. Each operable control shows an indicator when keyboard-focused and has an effective hit area that meets `--ocelle-target-min` on both axes.
- **FR-005.** Replace the dominant painted square at each move and wiring affordance with a compact visible mark. The effective pointer and touch hit areas of eligible affordances meet `--ocelle-target-min` on both axes. Preserve named tap and keyboard alternatives, visible keyboard focus on those controls, and distinct selection and focus cues.
- **FR-006.** Preserve the controlled graph, position, viewport and selection model, stable identifiers and existing request contracts. When emitted, the existing `ocelle-workflow-canvas-viewport-request` event carries exactly `{ viewport: { x, y, scale } }` as its detail. Continue to honor host acceptance and rejection and read-only inspection.
- **FR-007.** Use the real #117 compact cards in a shipped standalone Software delivery example. Prove branching routes, masked and visible targets, named requests in authoring and inspection, narrow size, forced colors and strict CSP. Under reduced motion, prove that accepted viewport or route updates produce the same final geometry and focus outcome without nonessential motion. Capture pinned light and dark baselines.

### Key Entities

- **Canvas viewport** — Host-supplied pan and scale.
- **Directed edge** — Stable source, destination and named outcome presented against measured card bounds.
- **Viewport controls and authoring affordances** — User controls submitting documented requests.
- **Software delivery example** — Fictional branching graph with the #117 compact component contract.

## Success Criteria

- **SC-001.** Each rendered reference edge visibly points toward its destination. Identify two branches by their source, outcome and destination before and after move, pan, zoom and Fit. Follow a clipped branch using the named view. Measure rendered dot positions and spacing against the same graph-space points while a real pan is held and after acceptance, rejection and cancellation. Verify the grid leaves nodes and direction cues legible.
- **SC-002.** The three named zoom-group controls remain visible in both modes at narrow width. Verify available zoom requests, visible and accessible disabled Fit and zero Fit requests on empty, unpositioned or insufficiently measured canvases. Verify a geometry-only change enables one valid Fit proposal and that the fitted extents remain usable. Measure the effective hit areas of operable zoom, move and wiring targets against `--ocelle-target-min` on both axes. Deliver trusted pointer and touch input within the measured areas and verify the intended targets receive it. Verify visible keyboard focus on applicable controls and settled Fit focus or its named fallback after host updates.
- **SC-003.** Trusted pointer, touch and keyboard tests verify one documented request per applicable intent, stable IDs, host rejection and read-only behavior.
- **SC-004.** The final shipped example uses real #117 cards, keeps selected and focused cues distinct, and matches its pinned light and dark captures. With reduced motion active, observe viewport and route updates through their transition and verify the same reachable controls, final geometry and focus without nonessential movement or animated transitions.

## Assumptions

- Routing and viewport presentation use the currently owned canvas geometry and host state. The independent first work uses the landed detailed cards. The final compact example depends on the real #117 contract.
- Custom host clip paths are tracked in #95. The application editor and its workflow policy belong to the host.
