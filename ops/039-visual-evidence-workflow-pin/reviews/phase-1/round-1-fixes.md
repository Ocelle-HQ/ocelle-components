# Phase 1 review round 1 fixes

| ID | Resolution | Red test | Where |
|---|---|---|---|
| R1-01 | fixed | `453c1977` records both an unrelated block header comment and a mixed-case sibling job ID failing at the new audit receipt assertion. | `tooling/speckit/bin/evidence-reuse-observe.ts` accepts comment-only block values and mixed-case keys and rejects key collisions within each inspected mapping. |

The 31 observer integration tests and 138 policy tests passed at standard settings. The audited base and release PR #121 still produce the same scoped digest. A direct parser check also rejected a case-ambiguous Visual declaration. Typecheck, Code lint and Test lint passed. The full lint retry used a 2304 MB Node heap ceiling after the first ESLint process was killed during shared memory pressure. The mutation plan was empty and the affected Plants run selected none.
