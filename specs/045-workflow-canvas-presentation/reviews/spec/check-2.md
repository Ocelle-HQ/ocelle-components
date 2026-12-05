---
check: 2
verdict: clean
---

# Spec check 2

| ID | Severity | Where | Finding | Fix |
|---|---|---|---|---|

## Verified resolutions

- SPEC-1-01 is resolved. US1 scenario 2, FR-001 and SC-001 make graph-space anchoring observable through rendered dot positions and spacing. Pan preserves spacing, zoom scales it with the graph, and a node-only move preserves the grid.
- SPEC-1-02 is resolved. US2 scenario 2, FR-004–005 and SC-002 distinguish the compact painted cue from the effective target. They require measurements against `--ocelle-target-min` on both axes, trusted delivery within the measured areas and visible focus on the applicable keyboard controls.
- SPEC-1-03 is resolved. US2 scenario 1, FR-004, FR-006 and SC-002 retain the zoom group for empty and unpositioned graphs. Fit is visibly and accessibly unavailable and emits zero requests until a fitted viewport can be calculated. Its available state retains the exact viewport event detail.
- SPEC-1-04 is resolved. US3 scenario 3, FR-007 and SC-004 require observing viewport and route updates under reduced motion. The controls, final geometry and focus outcome remain equivalent while nonessential animation is suppressed.
- SPEC-1-05 is resolved. US1 scenarios 1 and 3, FR-003 and SC-001 identify both outgoing branches by source, named outcome and destination. The named view still exposes the clipped relationship and its existing reveal path.

The revised scenarios are observable and retain the approved separation between the canvas work and the final example with real #117 cards. No new findings or operator questions remain.
