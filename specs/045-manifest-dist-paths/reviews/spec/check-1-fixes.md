# Spec check 1 fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed: three input forms listed, subdirectories map to `dist/<sub>/<n>.js`, FR-003 failure defined on the missing source file | spec.md FR-002, FR-003, Edge Cases "Subdirectories and parent-relative re-exports" |
| SPEC-1-02 | fixed: option (a), new FR-013 and scenario 1a build and check every `dist/` path | spec.md US1 independent test and scenario 1a, FR-013, SC-001, Assumptions |
| SPEC-1-03 | answered (operator): keep as `kind: "js"` with `dist/` paths; recorded as final orchestrator ruling, 2026-12-04 | spec.md Assumptions bullet 1, Edge Cases |
| SPEC-1-04 | fixed: Edge Cases says non-element targets are files, not exported entry points, and this is accepted | spec.md Edge Cases "Internal bases" |
| SPEC-1-05 | fixed: clause shown by a generator unit test on a fixture | spec.md US2 scenario 2 |
| SPEC-1-06 | fixed: "in declaration order" | spec.md FR-006 |
| SPEC-1-07 | fixed: README Manifest paragraph gains one sentence | spec.md FR-011 |
| SPEC-1-08 | fixed: counts 52, 64, 75, 5 and 47 unchanged `lit` references | spec.md SC-001 |
| SPEC-1-09 | fixed: style-lint plants named | spec.md US3 scenario 4 |
| SPEC-1-10 | fixed: header branch corrected to `045-manifest-dist-paths` (as the check states; the checked-out git branch is still `claude/027-manifest-dist-paths`) | spec.md header |
| SPEC-1-11 | fixed: release #11 / PR #121 and the consumers named | spec.md US1 Why this priority |
