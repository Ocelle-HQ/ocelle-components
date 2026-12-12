---
op: 061
triage: triage/061-overlay-motion-test.md
issues: [61]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 061: Stabilize the overlay rapid-toggle entry test

## Intent

The shared dialog and drawer row sometimes reports `entry: []` under load. Measure the lifetime of the real entry around the same-task toggle and make the row observe that transition in the page. [Issue #61](https://github.com/Ocelle-HQ/ocelle-components/issues/61) · [Approved triage](../../triage/061-overlay-motion-test.md)

## Acceptance

- A controlled run demonstrates a live entry across the toggle, followed by its natural finish before the legacy read. The legacy row fails on its existing entry assertion in each harness.
- The corrected row proves the same real entry is running on both sides of the toggle, with the existing exact keyframes for each element. A real missing or interrupted entry fails the motion witness with a bounded diagnostic.
- The named dialog and drawer rows retain their shown and modal top-layer state, focus on `b1`, and empty close-request and close event record over the existing observation window. The source and built strict-CSP harnesses and neighboring motion controls pass.

## Constitution principles touched

Principle VIII requires a demonstrated assertion failure before the correction and a non-vacuous motion witness after it. Principles IV and VII retain the existing strict-CSP fixture and the `none` semver classification.
