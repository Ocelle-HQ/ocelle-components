# Feature Specification: Stabilize the overlay rapid-toggle entry test

- **Feature Branch** `codex/61-overlay-motion-test`
- **Created** 2026-12-04
- **Input** [Issue #61](https://github.com/Ocelle-HQ/ocelle-components/issues/61) and [approved triage](../../triage/061-overlay-motion-test.md).

## User Story 1 - Verify the entry through a rapid toggle (Priority P1)

As a maintainer, I can rely on the existing dialog and drawer entry row when the browser and test runner advance at different rates. It proves the entry continues through the same-task false/true update and detects an actual interruption.

**Independent Test** Run the inherited row in the source and built strict-CSP harnesses for both overlays. Force the legacy observation to occur after the observed entry finishes and exercise a missing or interrupted entry as a separate control.

## Acceptance Scenarios

1. Given a motion-enabled overlay with a live entry, when the test assigns `open = false` and `open = true` in one page task and the overlay processes that update, the original entry is still running with the exact expected keyframes for that overlay.
2. Given that update and a delayed runner read, when the real entry finishes naturally before the runner reads the result, the row still returns its verified live observation. The old late observation returns `[]` under the same schedule and fails the existing assertion.
3. Given an absent, cancelled or replaced entry, when the transition is measured, the motion witness fails within its observation bound. A finished animation or a shown panel cannot substitute for continuity.
4. Given the normal dialog or drawer scenario, when the existing event observation ends, the overlay is open, modal and in the top layer with focus on `b1`. No close-request or close event is recorded. The built fixture still asserts its CSP, network, console and page-error record.

## Requirements

- **FR-001** Use the actual animation on the inner `<dialog>` and prove identity and running state before and after the same-task toggle. Retain the existing per-overlay keyframe expectations.
- **FR-002** Preserve the row names, the existing state, focus and event assertions, and the nearby entry, exit and reduced-motion coverage in both harnesses.
- **FR-003** Keep the correction inside the shared rapid-toggle scenario and its test-side support. Product source, public behavior, motion defaults, other scenario timing, shared driver settling, suite concurrency and CI settings are outside this op.
