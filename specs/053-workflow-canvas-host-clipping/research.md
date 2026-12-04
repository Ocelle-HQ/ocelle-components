# Research: Workflow canvas custom host clipping

## Decision

Use the native hit probe for paint membership and an independent complete-outline boundary test. Preserve the existing geometry and focus consumer contract. Keep complex or unconfirmed applied clips conservatively ineligible for native actions.

## Rationale

The existing shaped-pane code proves polygon interior visibility using segment intersections plus the browser probe. Its corner-only convex proof misses custom concave notches and holes. Current observers watch ancestor class/style and geometric signals. Changes to a referenced SVG definition can preserve all these readings.

A boundary check uses exact line intersections and conservative interval subdivision for curves. For nonintersecting nested subpaths, select the contours that change fill under the effective rule. Geometry that cannot be resolved within the supported contract reports uncertainty. Native hit verification then confirms the coordinate mapping and composed paint result.

## Alternatives considered

- IntersectionObserver, bounding boxes or corner-only probes miss the reported cut.
- Fixed samples along edges miss a narrow notch, and edge-only sampling misses a closed hole inside the outline.
- Path2D offers point fill but exposes no segments for a complete-outline proof. SVG fill geometry is also distinct from the effective clip rule.
- Flattening custom contours into the existing full placement cross-product can multiply the geometric work. Keep eligibility bounds and placement candidates separate.

## References

- [CSS Masking](https://drafts.csswg.org/css-masking-1/#clipping-paths)
- [CSS local fragment references](https://drafts.csswg.org/css-values-4/#local-urls)
- [SVG geometry interfaces](https://www.w3.org/TR/SVG2/types.html#InterfaceSVGGeometryElement)
- [Existing canvas benchmark](../029-workflow-canvas/research.md)
