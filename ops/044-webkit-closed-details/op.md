---
op: 044
triage: triage/054-webkit-closed-details.md
issues: [71]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: patch
status: started
---

# Op 044 — Verify closed-details focus wrapping in WebKit

## Intent

Measure the shipped dialog and drawer keyboard cycles for closed `details` on WebKit 17.4. If the engine's native Tab path and the overlay's list of stops disagree, correct the shared focus walk in the same phase.

## Acceptance

- Run the existing closed-details rows in both directions on the pinned WebKit 17.4 build and record the full expected and observed paths. The fixture shows the actual overlay open and modal throughout each cycle.
- At the end of a closed `details`, Tab from its summary wraps to the close control and Shift+Tab from the close control wraps to the last visible stop. The direct closed-shadow host with `display: contents` stays out of the cycle.
- An open `details`, a visible descendant of its first summary, and an ordinary rendered opaque host remain available in their expected order. The existing plain-link and wrapped opaque controls retain their behavior.
- If the baseline reproduces the failure, the retained Chromium regression must first fail on the focus or candidate path when the pseudo-element signal is absent. The same case must pass after the shared fix, and the affected WebKit rows must pass on the rebuilt candidate.
- A passing baseline resolves the verification with the exact-engine record. A missing, unusable, or ambiguous floor run leaves the issue open, with the concrete reason recorded.

## Constitution principles touched

- III. Preserve keyboard focus containment and visible controls in both overlays.
- IV. Use the existing strict-CSP fixture and trusted browser input.
- VII. A focus correction is a PATCH to `@ocelle/elements` with the existing public surface.
- VIII. Show an assertion-level red before changing focus behavior. Retain the focused replay and mutation evidence.
