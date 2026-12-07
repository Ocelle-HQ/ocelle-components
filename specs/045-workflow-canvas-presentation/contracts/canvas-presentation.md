# Canvas presentation contract

The graph, layout and node selection remain controlled through the current properties and events. Zoom and Fit retain the existing `ocelle-workflow-canvas-viewport-request` event with exactly `{ viewport: { x, y, scale } }` as its detail. The graph and grid use the same displayed viewport during a held pan, and cancellation or host rejection restores the accepted viewport. Route anchors, directional marks, grid and hit geometry remain internal. Named relationships and reveal remain available in both modes, including when a destination is masked. Position requests retain graph coordinates.

The named dock stays discoverable when Fit is unavailable. Native Fit is disabled and leaves the request stream empty when current geometry cannot produce a viewport that fits the usable map. When geometry becomes usable it can propose one viewport, which the host may apply or decline. Docked Fit leaves the independent command disclosure state alone. If Fit stays operable it retains its focus. A focused Fit that becomes unavailable recovers to a visible operable named control, while unrelated focus is left alone. Node and editor focus recovery continue to use the established named routes.

## Compact projection dependency

Phase 3 uses the [compact node contract as landed by PR #119](https://github.com/Ocelle-HQ/ocelle-components/blob/0275440b71e11ed0245c11ebb6404760f365aa60/specs/044-workflow-node-presentation/contracts/compact-node.md). A graph node can supply `compact` to opt into the compact card, with optional `typeLabel`, `icon` and `iconTint` strings. Each field accepts `null` to clear its value. An empty object opts in with the node defaults.

Omit `compact` for the detailed card. Removing the object on a subsequent graph update returns the keyed node to detailed rendering and clears the compact display inputs. Existing graph IDs, roles, outcome order, status, selection, and position and viewport request payloads retain the same contract. The host still owns graph edits, validation, selection and the decision to accept or decline requests. [Projection and defaults](../data-model.md#phase-3-projection-record)
