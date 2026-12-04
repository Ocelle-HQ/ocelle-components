# Workflow canvas consumer contract

[Specification](../spec.md) · [Data model](../data-model.md) · [Verification guide](../quickstart.md)

## Element and inputs

`ocelle-workflow-canvas` is a standalone custom element in `@ocelle/elements/ocelle-workflow-canvas.js`. The aggregate and browser entries register the same element. Rich values are JavaScript properties, with their readonly types available from the module. Default to an empty graph, empty layout, identity viewport, no selected node and read-only inspection.

| Property | Value | Consumer behavior |
| --- | --- | --- |
| `graph` | Ordered nodes and connections described in the data model | Supply stable IDs and replace the snapshot when accepting a semantic edit. The connector display reflects the supplied graph. |
| `layout` | Array of `{ nodeId, x, y }` in one graph coordinate space | Supply a layout entry per displayed node. Replace it to accept a node position. |
| `viewport` | `{ x, y, scale }` | Supply the current pan and scale. Apply a proposed viewport independently of a node move or semantic edit. |
| `selectedNodeId` | Stable node ID or null | Set the ID in response to the original workflow-node selection request or other host selection. |
| `mode` | `author` or `read-only` | Read-only retains selection, named relationships, navigation and viewport commands. It cancels pending authoring edits and removes their controls. |

Node labels remain accessible at narrow widths. Where supplemental context is needed to disambiguate names, use the displayed title with accountable role, kind or the visible identifier. Pass node status to the existing noninteractive status content. The documented public surface keeps routing geometry, edge hit areas and editing handles private.

## Host-visible requests

All four request kinds are synchronous, bubbling, composed and noncancelable custom events. A listener above the canvas observes each completed intent once. The host accepts by applying an input update.

| Event | Detail | Trigger |
| --- | --- | --- |
| `ocelle-workflow-node-select` | `{ nodeId }` | Native pointer, Enter or Space activation of the existing node action. The original event reaches the host without a canvas-generated duplicate. |
| `ocelle-workflow-canvas-viewport-request` | `{ viewport: { x, y, scale } }` | Completion of pan, zoom, fit or an offscreen named reveal request. |
| `ocelle-workflow-canvas-position-request` | `{ nodeId, position: { x, y } }` | Completion of an authoring move or its non-drag equivalent. The values are in graph coordinates. |
| `ocelle-workflow-canvas-connection-request` | `{ operation, sourceId, outcomeId, destinationId }` | Completion of an authoring connect, reassign or disconnect. Connect and reassign describe the proposed destination. Disconnect describes the supplied destination to remove. |

The graph, layout, viewport and selected ID are independent. An input update is how the host may change multiple values after handling a request. An unchanged host snapshot retains the same committed display. Displayed drag and connection previews end on completion or cancellation. Focus changes, canceled gestures, no-op connection edits and stale connection submissions give the host an empty request stream.

## Host clipping

Use a rectangular overflow or paint-containment pane, or one of these CSS clip paths on an HTML host pane.

- `inset()` with pixel or percentage offsets, including a linear combination of pixels and percentages. Rounded corners and the border, padding, content and margin reference boxes are supported.
- `circle()` and `ellipse()` with numeric pixel or percentage radii and centers in the default border box.
- A simple straight-edge `polygon()` with pixel or percentage vertices in the default border box.
- `path()` with the computed `nonzero` or `evenodd` fill rule. Use simple disjoint or nested subpaths made of straight
  lines, quadratic and cubic curves, or elliptical arcs. The fill closes open subpaths. Use the border box by default
  or an explicit padding, content or margin box. On HTML, `fill-box` uses the content box and `stroke-box` and
  `view-box` use the border box.
- A same-document `url(#id)` to an SVG `clipPath` with one `path`, `rect`, `circle`, `ellipse`, `polygon` or `polyline`
  accounting for the entire effective silhouette. Use geometry that resolves to a numeric path or shape in the chosen
  coordinate space. The canvas uses that computed geometry and `clip-rule`. Both `userSpaceOnUse` and
  `objectBoundingBox` are supported.

Keep the shaped host pane in one unfragmented box and its HTML ancestor chain axis-aligned. Use translation and
positive scaling, including different horizontal and vertical scales, through the CSS `transform` property. A wrapper
with `display: contents` has no clipping box. For SVG clips, keep the enclosing SVG definition ancestors free of
transforms and extra paint effects. The `clipPath` and its geometry can each use a finite, nonsingular 2D transform
with `transform-box: view-box` and `transform-origin: 0 0`.

In the verified browser cases, a slotted light-DOM pane resolves a local fragment in the document, and a pane inside
a shadow root resolves it in that root. Use a unique ID in the pane's actual tree. A verified missing or wrong-kind
primary target leaves the reference unapplied, even with an outer homonym. Other effective clips and canvas overlap
still govern availability. A secondary fragment on the definition or its shape contributes no clipping only when
its target is demonstrably missing in the attachment element's own tree and the browser leaves it unapplied. Local
clips work under the canvas's existing strict CSP.

Ambiguous references, unsupported geometry and transforms, applied secondary clips, and paint effects such as
masking or filtering are treated as unverified when their contribution cannot be proved. A resolved empty shape
exposes zero actions. The canvas checks the whole native action and focus outline through the composed clips,
including interior notches and holes. A shaped clip requires this proof even at full rectangular intersection.
When proof is unavailable, including when the bounded check runs out of work, the action stays out of sequential
and direct focus and the accessibility tree. It cannot activate, and its name remains in the navigator.

The idle refresh covers declarative attribute and child changes that affect the computed clip. This includes host
or definition class and style changes, effective path geometry and inherited clip rule, and replacing the local
definition. A matching target inserted, removed, replaced or renamed in the relevant tree refreshes a primary or
secondary reference even with the same URL and canvas inputs. These changes are coalesced. A stylesheet edit
through the CSSOM or unobserved animation can require the next live geometry or input check to refresh eligibility.
[Verification of custom host clips](../../053-workflow-canvas-host-clipping/quickstart.md)

## Keyboard, touch and host inspector

Tab or Shift+Tab enters the node group at the eligible selected node or the first eligible node in graph order. An eligible action and its focus inset are fully visible through the map and its enclosing panes and free from overlap. Unavailable map actions are excluded from focus, assistive-technology navigation and user activation. Find their names in the visible named navigator. Left and Up reach the previous eligible action, Right and Down reach the next, and Home and End reach the ends. These motions stop at the bounds. Tab or Shift+Tab from the currently active node action leaves the group. Host reorder retains the same eligible action's focus when the canvas owns the focus loss.

A target inside the effective clip can be raised and focused locally with zero viewport requests while the host's graph and coordinates stay intact. Reveal and Follow share one handoff. With a verified initiating control and usable map geometry, a clipped or unverified positioned target can emit one viewport proposal. A proposal can be provisional if the bounded placement search cannot prove exposure. Withheld or partial updates keep the original action unavailable, retain verified initiating focus and emit zero additional requests. A host viewport or scroll update that exposes the same original native action can complete the handoff while the initiating control still owns it. Moving focus elsewhere, removing the target or invalidating the relationship ends that handoff. If no position is available, the name stays visible and reveal is unavailable.

Before keeping or restoring focus, the canvas verifies the prospective full outline of each initiating or fallback control in screen space using that control's own transform. If the initiating outline loses proof, the canvas cancels the handoff and uses a verified named fallback when one is available. With no verified candidate it releases its own focus. The same proof applies to recovery from a disabled Fit control or an invalidated editor. These focus changes preserve host scroll and unrelated focus and emit zero requests.

Moving an enclosing pane or changing its supported clip refreshes map action availability. When an action leaves the effective clip it becomes unavailable for Tab, assistive technology and selection. Restoring exposure returns the same eligible native action and its place in the canvas focus order even with fixed canvas inputs, bounds and rectangular intersection. These availability changes emit zero requests. Current clipping also governs native activation and navigation when the host changes a clip during input capture.

In either mode, the named view presents the supplied source, outcome and current destination together, including connections to clipped destinations. Follow a named destination through the same reveal operation. It uses the existing viewport request when a host viewport update is needed and emits zero edit requests.

Native named controls outside the clipped map provide pan, zoom, Fit and authoring operations. Use the named move control or the host inspector to move without dragging. The on-map move and outcome affordances are pointer hit targets for eligible nodes. Separate named choices of source, outcome and destination enable keyboard and taps without dragging, and the named disconnect action removes the supplied connection after host acceptance. Escape, a geometry-frame change during a captured gesture, or switching to read-only during an authoring edit cancels the preview and emits zero requests. A frame change clears the preview while capture is active, even when the pointer is stationary. A clip-only change also clears a captured move and releases capture when the source action or handle from the capture frame loses eligibility. Releasing after cancellation emits zero requests. The existing native node action remains the sole selection control for that step.

A host inspector can show the same named choices and use the same operation and identifier tuple when applying its own domain policy. It can propose an absolute graph-space position or a viewport independently. For acceptance it replaces the corresponding property, and for rejection it keeps the existing one. The host owns validation, persistence, serialization, execution and undo.
