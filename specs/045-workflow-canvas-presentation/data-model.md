# Data model

The existing graph contains stable nodes, named outcomes and directed connections. The host owns the graph, accepted selection, `layout` positions in graph coordinates and the accepted `viewport` `{ x, y, scale }`. Rendered card origins are graph coordinates multiplied by the displayed scale and translated by the displayed pan. The grid uses that same projection for origin and dot intervals. A held pan supplies a temporary displayed viewport without changing any accepted inputs. Node-only movement substitutes a preview origin for that node. Measured face, hit and focus bounds remain separate map-local geometry.

A Fit proposal combines those projected origins with measured card sizes, directional route extents, eligible authoring footprints, clipping and the usable map after reserving the dock. Native command admission and dispatch use the same measured-candidate evaluation. Unmeasured and impossible candidates have no proposal. Selection and editing retain their recorded graph IDs and viewport requests retain exactly `{ viewport: { x, y, scale } }`.

## Phase 3 projection record

Canvas creates the actual workflow-node element and keys it by the existing node ID. The current projection maps identity, label, kind, role, ordered outcome labels and state to the same existing fields. The supplied status remains the node's status content. Verify the current detailed default with callers that supply only those fields.

At the #117 dependency boundary, record the merged #117 SHA and an input-to-node table giving the exact source, type, default and target property or content for compact opt-in, type or provider wording, icon and tint. Align the table with the landed generated node contract before the Phase 3 red tests. Any added canvas property or graph field must specify optionality and fallback for existing callers and be mirrored in the consumer contract, types and applicable generated surface. This projection carries presentation only and does not change host-owned graph editing or event identifiers.
