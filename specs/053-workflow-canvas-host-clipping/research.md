# Research: Workflow canvas custom host clipping

## Decision

Use native paint hits after an independent full-outline containment proof. Keep the current host geometry and focus contract. Preserve named discovery and keep an action with unresolved applied clipping out of native routes until its outline is proved visible.

## Rationale

Existing polygon support checks contour intersections before consulting the native probe. Convex corner checks cannot prove containment for an interior notch or enclosed hole. Use exact line intersections and conservative curve bounds. On no-intersection nested contours, use the effective fill to identify transitions between filled and unfilled regions. Reject a possible effective boundary in the action and focus rectangle, including a contained hole. Keep uncertain or complex geometry conservative.

The pinned strict-CSP Chromium probes show that the clipped element's actual DOM tree resolves a local fragment in the supported cases. A slotted light-DOM pane selects the document clip despite a shadow declaration. An inner pane selects its shadow clip through an outer `::part` declaration. Removing the inner definition leaves the pane unclipped even when the document has the same ID. These observed cases are the resolution baseline. Other unverified resolution models need an independent paint and geometry proof before they can grant eligibility. [Probe review](reviews/plan/round-1/refute.md) · [CSS local fragments](https://drafts.csswg.org/css-values-4/#local-urls)

An authored SVG `d` can differ from computed path geometry. An inherited `clip-rule` can change the effective silhouette without changing either path string. Observe the relevant SVG definition, records and inherited inputs, and key reused normalized geometry to the effective values. Use the same probe to witness the result in its actual pane.

Pinned strict-CSP Chromium also paints an interior hole when a secondary clip is attached to the outer definition or its sole geometry. The outward URL, commands, rule, transforms and four corner hits can all stay fixed. Require proof of the entire effective silhouette before reusing simple geometry. In the same browser, a host inset disabled focused Fit and the old border-only branch chose a zoom button whose token ring extended outside the inset. Recovery therefore needs prospective outline proof on the dock as well as the named navigator. [Round 2 probes](reviews/plan/round-2/refute.md)

For both secondary attachment sites, inserting and removing an initially absent target removed and restored the center hit with both computed URLs fixed. A computed fragment alone cannot establish the secondary effect. A separate paint probe at `scale(2,1)` showed the 5 px local focus outset reach 10 px horizontally. A clip edge between them cut the ring even though a raw CSS outset applied in screen space would fit. The plan uses the candidate's own HTML-to-screen mapping to verify recovery. [Round 3 probes](reviews/plan/round-3/refute.md)

Map eligibility and named-control focus have different rectangles and different state. A pending named handoff can survive an uncertain map outline while the initiating control's own outline and paint are verified. A clipped named outline needs verified recovery. The placement search must provide at least one independently witnessed exposing candidate where the inherited rectangular samples fail.

## Alternatives considered

- Rectangular observer ratios, bounds and fixed probes miss a hole or a narrow boundary between samples.
- Path2D offers point fill without observable segments. SVG's fill test uses fill rule and does not establish an SVG clip's whole effective outline.
- Feeding flattened curves into the full contact-line placement search can multiply work. Use bounded placement candidates and one current proof per evaluated outline.
- A latency threshold cannot serve as a reliable red proof on shared hardware. Compare fixed runs under the same conditions and record operation results with elapsed time.

## References

- [CSS Masking](https://drafts.csswg.org/css-masking-1/#clipping-paths)
- [SVG geometry interfaces](https://www.w3.org/TR/SVG2/types.html#InterfaceSVGGeometryElement)
- [Existing canvas benchmark](../029-workflow-canvas/verification.md#shipped-renderer)
