# Feature Specification — Workflow canvas presentation

**Feature branch** `045-workflow-canvas-presentation`
**Created** 2026-12-01
**Status** Draft
**Input** Issue #118, approved triage 045, and the Software delivery reference.

## User Scenarios & Testing

### User Story 1 — Follow directional connections on a dotted canvas (Priority P1)

An author or reviewer can follow graph direction at a glance and identify each branch by its outcome name.

**Independent test.** Use the existing detailed nodes in a graph with a downward branch, a lateral edge and a self-connection. Inspect the grid and edge geometry and names before and after moving a node, panning, zooming and fitting.

1. **Given** a top-to-bottom branch, **when** it renders, **then** each visible route exits the source bottom center and approaches the destination top center with a visible directional arrow. Names distinguish the branch outcomes.
2. **Given** a positioned edge and an accepted viewport or position update, **when** the canvas redraws, **then** the edge and arrow remain aligned to the measured faces and the subtle grid remains coherent.
3. **Given** a read-only graph or a destination outside the visible map, **when** a reviewer follows the named relationship, **then** the existing reveal and navigation route remains usable and semantic editing requests remain absent.

### User Story 2 — Reach zoom and editing controls without covering the graph (Priority P2)

Authors and reviewers can reach a compact zoom group predictably. Authors see quieter move and wiring marks and retain the established named editing options.

**Independent test.** Measure and operate the zoom group and authoring targets at normal and narrow widths. Exercise pointer, touch, keyboard and forced-color operation with a host that accepts or declines requests.

1. **Given** a supported canvas width in either mode, **when** the canvas renders, **then** Zoom out, Fit and Zoom in appear together inside the lower-left canvas frame in LTR. Their names, focus indicators and targets remain usable.
2. **Given** a graph author, **when** the author uses a quieter mark by pointer or uses the named keyboard or tap alternative, **then** the matching documented request fires once and preserves its existing payload.
3. **Given** a focused node and a separately selected node, **when** the viewport controls and graph are on screen, **then** both states remain distinguishable and toolbar coverage does not hide an eligible action or its focus indicator.

### User Story 3 — Verify the compact Software delivery example (Priority P3)

Contributors can inspect a standalone branching Software delivery canvas with the real compact cards from #117.

**Independent test.** Once #117 is available, load the shipped Storybook example. Measure routes against actual card bounds and exercise host-controlled movement, selection, viewport and named outcomes in authoring and inspection modes.

1. **Given** the compact reference graph, **when** it renders in either theme, **then** the cards, grid, directed routes and docked controls align with the intended presentation.
2. **Given** the example host accepts or rejects an intent, **when** a person navigates, drags or wires a named branch, **then** the display follows the committed host state. Inspection exposes selection and navigation without authoring requests.

### Edge Cases

- Empty, clipped, overlapping or unavailable nodes keep existing named navigation and focus recovery. Lateral and self-connections retain a direction cue when displayed.
- Closely spaced branch names remain distinguishable through the on-map or existing named relationship treatment. In forced colors, background and directional cues remain legible.
- The toolbar remains reachable at narrow sizes and respects RTL. Reduced motion keeps the same target and route behavior.

## Requirements

### Functional Requirements

- **FR-001.** Render a subtle token-based dot grid that stays coherent through pan and zoom. Maintain contrast and legibility in light, dark and forced colors.
- **FR-002.** Draw a visible arrowhead on each displayed directional route. Route top-to-bottom example edges between source bottom center and destination top center. Verify geometry against actual measured cards after movement, zoom and Fit. Preserve lateral and self-connection behavior.
- **FR-003.** Keep branch outcomes identifiable by name and retain the named relationship and reveal paths for clipped destinations.
- **FR-004.** Dock named Zoom out, Fit and Zoom in controls together inside the canvas frame at lower-left in LTR. Make them available in both modes and usable at narrow widths with visible focus and minimum effective targets.
- **FR-005.** Use visually quieter move and wiring affordances while preserving effective pointer and touch target sizes, named tap and keyboard alternatives, and distinct selection and focus cues.
- **FR-006.** Preserve the controlled graph, position, viewport and selection model, stable identifiers and existing request contracts. Continue to honor host acceptance and rejection and read-only inspection.
- **FR-007.** Use the real #117 compact cards in a shipped standalone Software delivery example. Prove branching routes, masked and visible targets, named requests in authoring and inspection, narrow size, forced colors, reduced motion and strict CSP. Capture pinned light and dark baselines.

### Key Entities

- **Canvas viewport** — Host-supplied pan and scale.
- **Directed edge** — Stable source, destination and named outcome presented against measured card bounds.
- **Viewport controls and authoring affordances** — User controls submitting documented requests.
- **Software delivery example** — Fictional branching graph with the #117 compact component contract.

## Success Criteria

- **SC-001.** Each rendered edge in the reference graph visibly points toward its destination and the selected named outcome remains discoverable before and after move, pan, zoom and Fit.
- **SC-002.** The three zoom controls are visible, named, focusable and meet minimum target geometry in supported modes at narrow width. Eligible node and outcome targets remain usable.
- **SC-003.** Trusted pointer, touch and keyboard tests verify one documented request per applicable intent, stable IDs, host rejection and read-only behavior.
- **SC-004.** The final shipped example uses real #117 cards, keeps selected and focused cues distinct, and matches its pinned light and dark captures.

## Assumptions

- Routing and viewport presentation use the currently owned canvas geometry and host state. The independent first work uses the landed detailed cards. The final compact example depends on the real #117 contract.
- Custom host clip paths are tracked in #95. The application editor and its workflow policy belong to the host.
