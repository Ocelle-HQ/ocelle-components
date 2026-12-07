# Phase 1 review, round 1 fixes

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R1-01 | fixed | Test-only `3da3652e` proved four failures. The real comparator command accepted the conflicting raw job metadata with exit 0. Three in-process cases accepted the wrong run, missing head or wrong raw attempt. | The comparison checks the reported run ID, head SHA and raw attempt against the independently verified candidate and the queried attempt before computing elapsed time. The history preserves rejected records, including their reported values, without usable elapsed time. |
| R1-02 | deferred: the separate first-use helper is retained for the existing explicit evidence cases. | The command test now verifies that both the matching sample and the rejected sample report advisory results without first-use or promotion claims. | The command fixture runs the real comparator on exact and conflicting input. Required CI is unchanged. |

The focused comparator suite passed all 10 cases after the change. Targeted TypeScript and lint checks passed. The affected Plants listing selected all 326 plants and judged none. Full hosted Plants remains pending under the standing CI-first decision.
