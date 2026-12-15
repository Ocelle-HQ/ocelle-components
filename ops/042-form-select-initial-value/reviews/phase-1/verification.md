# Phase 1 verification

The phase base is `ed92241d2648a8d8ddce37484182d14975b45867`. The signed test-only commit
`5043d0a80258146592399acca2ca1678d0ca9fef` proved red at the custom form-data assertion for four cases in the
in-process suite and four in the built strict-CSP suite. Both the native control and the omissions passed.
The new probe and its consumers are in dedicated files so the phase proof can run independently of existing
announcement timing cases. The original tests still cover the rendered control, and their assertions are unchanged.

| Local check | Result |
| --- | --- |
| New in-process and strict-CSP form-select tests | 16 passed across both suites. The built fixture recorder stayed clean. |
| Typecheck, code lint and test lint | Passed. |
| Custom elements manifest | 52 elements checked with no findings. |
| Existing form-select suites and rules | 115 of 117 passed, including the built suite and rule tests. The two failures were FR-027 announcement timing cases in the in-process suite. A targeted run at the unmodified phase base reproduced the A/B/A failure. The 100 ms case failed on the first candidate run and in the first targeted candidate run, and passed on the targeted base run. The second full candidate run also passed 115 of 117. Its two failures were the A/B/A case and US2-22 announcement timing. |
| Related mutation diagnostics | The source-scoped related gate exited 2 before producing a mutation report. An exact-line Stryker baseline identified the existing US1-15 ariaLive Plant assertion. A three-file diagnostic progressed past that Plant and stopped on the existing US2-20 innerHTML announcement assertion. |

The hosted CI run must still pass the complete test, Plants and mutation gates.

## Connection fixture follow-up

The strengthened fixture constructs the native and custom controls while empty and adds their options before
connecting them to the document. The expected FormData, reset, before-render flags and event assertions stay
the same. The focused run with the fixed source passed all 16 cases in the two browser harnesses.
Typecheck and test lint passed again.

A detached checkout running the same changed test files on the exact phase-base source produced seven
FormData assertion failures and one 5 s harness timeout. Rerunning the timed-out built case by itself
failed at the same assertion with both custom FormData reads empty, where the native initial entry was
`lane=written` and the reset entry was `lane=default`. The eight omission controls passed in the first
base execution.

Disabling the new connection sync in a separate source copy failed six cases at the custom FormData
assertion, with ten controls passing. [Local mutation evidence](mutation.md)

## Rendered and reconnect checks

The retained-rule witnesses distinguish an empty rendered option from a rendered select with no selection,
and compare form data and the live-region announcement when a rendered select reconnects to a different form
in a later task. Both passed on the original phase base and the fixed source. The exact reported mutants
failed at the intended assertions. The simplified connection path passed all 29 baseline cases across the
two initial-submission harnesses and the source rule suite. [Seed and replay details](mutation.md)

A targeted run of five existing scenarios passed the two retained FormData cases, the native reset and the
same-task move. The clock-sensitive createElement announcement case still failed in that run. An isolated comparison
in the same detached checkout reproduced the same empty announcement capture with both the prior guarded
source and the simplified source. The existing suite remains unchanged for hosted CI.
