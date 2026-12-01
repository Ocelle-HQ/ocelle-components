# Canvas presentation contract

The graph, layout and node selection remain controlled through the current properties and events. Zoom and Fit retain the existing `ocelle-workflow-canvas-viewport-request` event with exactly `{ viewport: { x, y, scale } }` as its detail. The graph and grid use the same displayed viewport during a held pan, and cancellation or host rejection restores the accepted viewport. Route anchors, directional marks, grid and hit geometry remain internal. Named relationships and reveal remain available in both modes, including when a destination is masked. Position requests retain graph coordinates.

The named dock stays discoverable when Fit is unavailable. Native Fit is disabled and leaves the request stream empty when current geometry cannot produce a viewport that fits the usable map. When geometry becomes usable it can propose one viewport, which the host may apply or decline. Docked Fit leaves the independent command disclosure state alone. If Fit stays operable it retains its focus. A focused Fit that becomes unavailable recovers to a visible operable named control, while unrelated focus is left alone. Node and editor focus recovery continue to use the established named routes.

## Compact projection dependency

Existing consumers retain detailed cards and identical request semantics. At the #117 boundary, pin the merged contract and fill in the exact canvas inputs, defaults, supported values and node projection described in the data model. This section and the generated public surface must reflect an additive public input before the final compact example ships. Application graph, layout, validation, selection and acceptance or rejection remain host-controlled.
