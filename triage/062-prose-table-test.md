---
triage: 062
issues: [29]
decision: op
target: "prose-table-test"
in_scope: [29]
out_of_scope: [6, 17, 27, 30, 61, 63, 97]
semver: none
spec_prompt: "From issue #29 and triage/062-prose-table-test.md, make failures in the 320 px Chromium prose-table keyboard scenario identify the exact table and field, and fix any demonstrated observation race while preserving native Tab and ArrowRight, inset ring, accessible name and page overflow assertions."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T03:59:17Z
---

# Triage 062: Diagnose and stabilize the prose-table keyboard test

## Issues read

- #29 is open, assigned and claimed, with no label, milestone, parent or sub-issues. It reports one failure in 2,532 tests in the dark 320 px US3-3 keyboard row during the mission 005 landing. The archived log ends with the one-line assertion and `wide.ring: []` on both sides. It does not identify the unequal table or field. The current Unit tests gate also reports the first line of the assertion. Four other full runs passed on the same commit according to the issue, and the archived phase 2 replay records a passing HEAD on `c331eceaee33ccd6350ed41515c574b8ee4393ea`. [Issue #29](https://github.com/Ocelle-HQ/ocelle-components/issues/29) [Failure log](https://github.com/Ocelle-HQ/ocelle-components/blob/40fe524e78cf6c71e70d386fcf24e94f33a5517a/specs/005-icons-brand-mark/reviews/landing/phase-2-head-first-run.log#L37-L42)
- `packages/styles/test/browser/prose.test.ts` has no diff between that historical commit and `40fe524e78cf6c71e70d386fcf24e94f33a5517a`. The named `styles-browser` row reads actual Tab focus, ring bounds and exact computed outline, focused accessibility role and name, two ArrowRight presses, table `scrollLeft`, and page overflow for `wide` and `wide-plain`. It also requires the `table-ring` plant to put each ring outside the viewport. It runs in both themes under the strict-CSP browser fixture. [Current row](https://github.com/Ocelle-HQ/ocelle-components/blob/40fe524e78cf6c71e70d386fcf24e94f33a5517a/packages/styles/test/browser/prose.test.ts#L349-L384)
- The mission 003 spike measured native smooth keyboard scroll and calls for positive movement before treating the position as stable. Today `arrowRight()` waits 50 ms, and `settledScroll()` returns the first pair of equal samples, including `0, 0` before scrolling begins. That is a concrete candidate for deterministic test proof. The archived log does not identify scrolling, focus, outline or the CDP accessibility read as the historical mismatch. Searches by title, scenario and component found no duplicate or active repair PR. [Current sampling helpers](https://github.com/Ocelle-HQ/ocelle-components/blob/40fe524e78cf6c71e70d386fcf24e94f33a5517a/packages/styles/test/browser/prose.test.ts#L99-L117) [Original spike](https://github.com/Ocelle-HQ/ocelle-components/blob/40fe524e78cf6c71e70d386fcf24e94f33a5517a/specs/003-base-styles/reviews/phase-2/spike.md#L159-L167)

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #29 | Open browser-test defect | In scope | A single scenario needs precise failure output and a demonstrated synchronization correction. |
| #6, PR #21 and mission 003 | Completed base styles mission | Out of scope | FR-017 defines native keyboard reachability, inset ring, table-only horizontal scroll and the focused table's accessible name. The stylesheet and those contracts remain the reference for verification. |
| #17, PR #26 and mission 005 | Completed icons mission | Out of scope | The landing produced the diagnostic evidence. The icons and brand work did not change `@ocelle/styles`. |
| #61 | Active overlay timing op | Out of scope | It concerns a dialog and drawer entry animation in the element harnesses. This row drives Chromium's native table scroll through the styles harness. |
| #63 and PR #130 | Active Chromium rasterization op | Out of scope | It compares Link text pixel rendering between local and hosted Unit tests. The prose row reads keyboard, geometry, styles and accessibility state, with no screenshot comparison. |
| #97 | Active browser runner diagnosis | Out of scope | It concerns an elements project worker stopping before later files run. The prose browser row ran and produced an assertion failure. |
| #27 and #30 | Active manifest and run-summary work | Out of scope | Neither works on the prose browser row or its observation helpers. |
| #1 | Release epic | Context | Base styles are already part of the release. The test correction can land independently. |

## Decision

One test-only op with one phase and no semver change. The archived failure and current observation helper justify focused diagnosis in one test file. The expected browser behavior is already specified. Begin by making the exact measured mismatch visible, then use a bounded deterministic witness to justify any synchronization change.

## Scope

- Keep the change in `packages/styles/test/browser/prose.test.ts`. Make a focused failure report identify each table, theme and differing field and retain enough observed values to distinguish tab reachability, ring bounds and outline, focused accessibility role and name, table movement and page overflow. Verify the diagnostic through the normal Unit tests output. Keep the global reporter outside this op.
- Exercise an observed or controlled failing sequence before changing synchronization. For the stable-scroll candidate, a delayed positive movement must be distinguishable from a table that never moves, and caption geometry callers must still wait for movement to settle. Use a bounded observable condition if the witness confirms the timing gap. Retain native Tab, two ArrowRight presses, the exact ring and accessibility assertions, and the existing outside-ring plant.
- Run the targeted US3-3 rows in dark and light at 320 px under `styles-browser`. If the shared scroll helper changes, verify its LTR caption callers and the linked-cell US3-12 row too. Production `base.css`, fixture styles, ring tolerances, browser launch configuration, suite scheduling and retry policy are outside scope.

## Risks and open questions

- The archived line cannot attribute the historical failure. Keep its result distinct from the independent proof of any current race. Triage inspected the archive and source without starting a browser reproduction.
- The keyboard contract distinguishes plain tables from the fixture whose cell contains a link. Waiting for scroll must return a clear failure for no movement and preserve the linked cell's natural focus. Waiting only for stability can accept an initial zero, while returning at the first movement can sample the sticky caption before the scroll settles.
- A single failure line can omit a full object diff. Ensure the normal failure output names the specific table and field even if only the first line is retained.

## What would change this decision

A merged repair with a reproducible diagnostic and unchanged keyboard, ring and scroll controls would resolve the issue. A stable repro showing a violation of FR-017 after the browser's state has settled would need separate triage for a product change. If bounded trials prove neither a failing timing sequence nor a product defect, retain the improved diagnostics and the unresolved cause.
