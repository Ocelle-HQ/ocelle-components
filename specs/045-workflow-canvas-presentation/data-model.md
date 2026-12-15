# Data model

The existing graph contains stable nodes, named outcomes and directed connections. The host owns the graph, accepted selection, `layout` positions in graph coordinates and the accepted `viewport` `{ x, y, scale }`. Rendered card origins are graph coordinates multiplied by the displayed scale and translated by the displayed pan. The grid uses that same projection for origin and dot intervals. A held pan supplies a temporary displayed viewport without changing any accepted inputs. Node-only movement substitutes a preview origin for that node. Measured face, hit and focus bounds remain separate map-local geometry.

A Fit proposal combines those projected origins with measured card sizes, directional route extents, eligible authoring footprints, clipping and the usable map after reserving the dock. Native command admission and dispatch use the same measured-candidate evaluation. Unmeasured and impossible candidates have no proposal. Selection and editing retain their recorded graph IDs and viewport requests retain exactly `{ viewport: { x, y, scale } }`.

## Phase 3 projection record

Phase 3 starts at the reviewed Phase 2 fold and replay `38cd7f26503c8cb8011e84fe840dc82c9df84ee9`. The real compact node comes from #117 as landed by PR #119 at `0275440b71e11ed0245c11ebb6404760f365aa60`. Its generated manifest exposes `presentation`, `typeLabel`, `icon` and `iconTint` as `string | null`, each defaulting to `null`.

The canvas keeps its actual `ocelle-workflow-node` keyed by graph node ID. The optional `WorkflowCanvasNode.compact` object supplies presentation only. An empty object opts in, so callers can request a compact card with the defaults.

| Graph input | Node property | Projection and fallback |
| --- | --- | --- |
| `compact` | `presentation` | When the object is present, assign `"compact"`. When omitted, assign `null` and use the detailed presentation. |
| `compact.typeLabel` | `typeLabel` | Assign the supplied string or `null`. The node trims it for display and falls back to a nonblank `kind`. |
| `compact.icon` | `icon` | Assign the supplied string or `null`. The node uses an exact icon registry name and omits the decorative icon when the name is absent or unrecognized. |
| `compact.iconTint` | `iconTint` | Assign the supplied string or `null`. The node supports neutral, accent, info, success and warning and falls back to neutral. |

The canvas clears all three metadata properties when `compact` is omitted, including on an already rendered node. Existing node identity, label, kind, accountable role, ordered outcome labels, state and slotted status continue through the existing projection. Selection and editing still use the same host-owned graph IDs and request payloads. The optional graph input is a MINOR addition. The [Phase 3 pin](reviews/phase-3/dependency-pin.md) records the source, manifest inputs and test paths.
