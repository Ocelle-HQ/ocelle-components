# Data model

- **Clip source** The current computed ancestor path or same-document SVG reference, its effective rule, coordinate context, and tracked definition changes.
- **Resolved geometry** Finite transformed subpaths with effective boundaries, bounds and available work. A source can also be unapplied or applied without verifiable geometry.
- **Measurement** A single current view of the canvas and ancestors. It evaluates an outline against bounds, all effective custom and existing clip regions, and actual browser hit membership.
- **Named reveal** The existing target identifier, initiating control, focus epoch, accepted host state and one viewport request. Tentative placement is separate from verified focus eligibility.
