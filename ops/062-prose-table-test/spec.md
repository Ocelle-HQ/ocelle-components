# Feature Specification — Prose-table keyboard-test diagnosis

**Branch** `codex/29-prose-table-test`

**Input** [Issue #29](https://github.com/Ocelle-HQ/ocelle-components/issues/29) and [approved triage 062](../../triage/062-prose-table-test.md)

## User Story 1 — Diagnose a failing 320 px keyboard row

A maintainer can identify the failed table and observed field from the normal Unit tests finding and can distinguish delayed keyboard scrolling from a table that never scrolls.

1. Given an intentionally mismatched measurement in either theme, when the real test assertion fails and Unit tests reports it, then the first nonempty line identifies the theme, 320 px viewport, table ID, field and exact expected and actual values. If multiple measurements differ, each differing field is attributable to its table.
2. Given that a controlled observation produces two equal pre-scroll samples before native movement, when the same observations are checked against the legacy and corrected settling rules, then the legacy rule returns zero and the corrected rule waits for positive movement and subsequent stability. If movement never happens or never settles within the bound, the observation identifies the failed stage and the recorded values. A good delayed sequence and bounded failure controls run without relying on a slowed Chromium job.
3. Given the original strict-CSP prose fixture in each theme, when Chromium drives native Tab and two ArrowRight presses at 320 px, then the captioned and uncaptioned tables keep their exact existing focus, inset ring, accessibility and scroll expectations. The caption geometry still passes after settled LTR scroll. The linked-cell control retains focus on `cell-link`, shows its exact link ring, scrolls `wide-link`, and keeps the page horizontal offset and overflow at zero and false respectively.

## Requirements

- **FR-001** Restrict test edits to `packages/styles/test/browser/prose.test.ts`. Report reachability and focused identity, ring bounds, computed outline fields, focused accessibility role and name, measured table movement and page overflow independently. Keep the expected values and outside-ring plant.
- **FR-002** Change synchronization only for an observation race demonstrated by a controlled failing witness. Retain native keyboard interaction and independent evidence that real Chromium scrolls. Record the historical mismatch as unattributed unless direct evidence identifies it.
- **FR-003** Verify the original rows and dependent caption and linked-cell controls in dark and light. Preserve fixture content and policies, style source, browser configuration, suite scheduling and retry behavior.
