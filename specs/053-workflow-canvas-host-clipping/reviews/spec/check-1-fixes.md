# Spec check 1 fixes

| ID | Resolution | Where |
| --- | --- | --- |
| SPEC-1-01 | fixed | US1 scenarios 7–8, FR-006 and SC-001 define native accessibility, activation and named navigation for unapplied references and applied clips that lack containment proof. The strict-CSP SVG control still covers a valid reference in an enclosing shadow pane. |
| SPEC-1-02 | fixed | US1 scenario 6, FR-002–003 and SC-001 require at-rest removal and restoration of the same native action with fixed canvas inputs, bounds and rectangular intersection. They check accessibility membership before any input, subsequent sequential entry and zero host-only requests. |
| SPEC-1-03 | fixed | US2 scenarios 5–6, FR-004 and SC-002 require one viewport proposal only for a clipped, positioned destination. An eligible destination focuses locally with zero viewport proposals. Follow uses the same operation with zero edit requests. |
| SPEC-1-04 | fixed | US1, US2 and Assumptions identify Workflow Studio in the Ocelle web console and its enclosing-pane accessibility and host-owned Reveal needs. |
