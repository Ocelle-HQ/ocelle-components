# Local mutation evidence

The source-scoped related gate exited 2 before it produced a report. A diagnostic run identified the existing
US1-15 ariaLive Plant assertion as the dry-run failure. A three-file form-select-only diagnostic stopped in its
baseline at the existing US2-20 innerHTML announcement assertion.

The two-file diagnostic ran the source form-select rules and initial submission suites on the implementation
with the original fixture from `5043d0a8`. It used the pinned element configuration and the exact executable
changed lines at ranges 157–162 and 164–175. With the coverage preload used by the gate, the 19-test baseline
passed. The local result was exit 1, with 9 killed, 4 compile errors, 9 survived, no uncovered mutants and no timeouts.

| Mutant IDs | Local result with the original fixture |
| --- | --- |
| 6, 9, 11, 12, 14, 15, 16, 17, 22 | Killed |
| 5, 18, 19, 21 | Compile errors |
| 0, 1, 2, 3, 4 | Connection hook and its guard survived in the reduced suite. |
| 7, 8, 10, 13 | Rendered synchronization mutations survived in the reduced suite. |

The follow-up fixture creates the element before supplying its options, then connects it and keeps the original
same-task native comparison, before-render flags, reset reads and event checks. A separate checkout replaced
the connection guard with `if (false)`, exactly the replacement generated for mutant 4. Six cases failed at
the custom FormData assertion, three in each harness. The ten controls passed. All 16 passed with the
unchanged implementation. The other reported survivors have yet to be rechecked after strengthening the fixture.

T004 remains open. The complete hosted mutation gate and independent review still need to judge any
remaining changed-code survivors.
