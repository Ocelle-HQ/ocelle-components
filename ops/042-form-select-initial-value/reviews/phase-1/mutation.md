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

## Exact replacement replay

Each replacement came from the report's original source span and replacement text. Only the named
replacement was applied in a detached checkout. The unmodified six-case control passed on the
strengthened fixture and the retained form-select scenarios.

| IDs | Witness and result |
| --- | --- |
| 0, 2 | Emptying the connection hook or inverting its guard omitted the marked option's initial FormData entry. The strengthened fixture failed at the native comparison in both exact replays. |
| 4 | Disabling connection synchronization made six initial FormData assertions fail across the source and built strict-CSP harnesses. The ten controls passed, and the fixed source passed all 16 cases. |
| 1 | Removing the superclass connection call stopped a rendered select from announcing its existing error after moving to a different form in a later task. The form data was still correct. The retained-rule witness passed against the pre-fix source and the implementation. |
| 7, 8 | Bypassing the rendered path submitted an empty value for a select with no selection even though an empty-valued option was present. Each exact replacement failed the retained-rule native FormData comparison. The witness passed against the pre-fix source and the implementation. |
| 10 | Reporting no selected option unconditionally failed all three retained native FormData scenarios. |
| 13 | Removing the rendered form-value write failed the retained script-selection and reset FormData scenario. |
| 3 | Calling synchronization on every connection passed the first-insertion, same-task move and later-task reconnection checks. On reconnection, the rendered path writes the same selected value and restore state to the form internals. It emits no event or request to render. The implementation now uses that unconditional call and removes the redundant connection guard. |

With the simplified implementation, three isolated hook seeds still failed for the expected reasons.
Emptying the hook or removing its synchronization call omitted the initial marked-option entry.
Removing the superclass call suppressed the error announcement on reconnection.

This settles the focused local mutation work in T004. The complete hosted Mutation gate and independent
review still apply to the final candidate.
