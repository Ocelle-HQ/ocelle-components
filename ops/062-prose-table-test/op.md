---
op: 062
triage: triage/062-prose-table-test.md
issues: [29]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 062: Diagnose and stabilize the prose-table keyboard test

## Intent

Make a 320 px Chromium keyboard-test failure identify the exact table and measurement. Correct a scroll observation race if a controlled witness demonstrates it. The historical dark-theme failure did not expose the differing field. [Approved triage](../../triage/062-prose-table-test.md)

## Acceptance

- An intentionally wrong table observation produces a first-line Unit tests finding with the theme, viewport, table ID, differing field and actual and expected values. A two-table control proves that simultaneous mismatches remain attributable. The normal browser rows retain native Tab and two ArrowRight presses, exact focus ring and accessible name checks, positive table scroll and no horizontal page overflow.
- If the legacy observer accepts two pre-movement samples of zero, reproduce it with a controlled sequence before changing it. The retained witness requires movement followed by settling, and the no-movement control fails with the table ID and measured scroll. Keep caption geometry and the focused linked-cell behavior covered in both themes.
- Preserve the existing outside-ring plant, strict-CSP fixture and reasoned phase evidence. A same-file overlay limitation has its own recorded disposition if encountered.

## Constitution principles touched

Principle IV applies to the built strict-CSP fixture, Principle VII permits the test-only change with no semver bump, and Principle VIII governs the diagnostic and observation witnesses, preserved rejection controls and independent review.
