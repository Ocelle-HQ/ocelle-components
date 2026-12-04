# Implementation Plan: Stabilize the overlay rapid-toggle entry test

- **Branch** `codex/61-overlay-motion-test`
- **Date** 2026-12-04
- **Specification** [spec.md](spec.md)

## Measure the old observation first

The row opens the overlay and records events, invokes the property sequence through the page stand-in, waits for `data-wait` settling, and queries `getAnimations()` on a later call. The entry is a finite Web Animation. The ordering makes a late observation plausible. Determine where the interval is lost by tracing the real animation, its state and its natural completion before choosing the correction. [Shared row](../../packages/elements/test/scenarios/dialog.ts#L2386) · [Overlay animation](../../packages/elements/src/overlay.ts#L568) · [Failure history](../../triage/061-overlay-motion-test.md)

Mount motion-enabled overlays using the existing fixtures and defaults. Preserve the opener interaction and arm the event recorder and motion witness before a runner round trip can miss the entry. In the page, capture a real entry on the inner dialog, take both `open` assignments in one task, and measure the same object and its running state after the overlay's update has applied. Record the relevant play states and timing observations for diagnosis. Deliberately defer the legacy `ownAnimations()` call until that exact animation's `finished` promise resolves naturally, then retain the existing assertion. Bound the wait and distinguish cancellation from natural finish. The intended red is a genuine running entry across the toggle followed by `entry: []` on the legacy read, for both elements in both harnesses. If the trace shows a real interruption or no live entry independent of the old read, record the observation and return to triage before treating it as a timing fix.

## Keep the authoritative observation in the page

Use a narrowly scoped test adaptation in `packages/elements/test/scenarios/dialog.ts`, which the drawer already inherits. The existing stand-in runs inside the page in both harnesses. Keep the open-to-observation and toggle-to-observation continuations local to the page, using observable animation and overlay-update boundaries. Sample following the toggle's own update, so an immediate snapshot taken before the update cannot allow a later interruption to pass. Use a bounded wait where a state has to be observed, with stage-specific failures. Require the same animation object to be present and running after the update, and obtain its frames from the live `KeyframeEffect` using the existing keyframe normalization. Return the captured data to the runner. Keep the original final state and focus checks and their separate event observation window. Leave the shared driver, fixture policies and unrelated rows outside the edit.

Use a controlled negative run with a real absent or cancelled entry. Show that the focused motion assertion detects the failure and that a stale or different animation cannot satisfy the identity check. Record the exact test names, expected assertion and actual output for the legacy reproduction, the corrected runs and the negative control. Use the normal animation duration and playback in the positive witness. A fixed sleep, a manual finish or a longer duration would hide whether the actual timing boundary was crossed.

## Verification

- Record the phase base. The focused runner requires a changed runnable test with a new or changed assertion site, so put the preserved comparison at an attributable assertion site in each of the four existing registrations. Keep the same equality and expected values, the same strict-CSP recorder checks, and the same named row. Declare the additional runnable consumers of the shared scenario in `reviews/phase-1/test-scope.txt` as the story runner requires. Run the signed tests-only checkpoint with `.specify/extensions/story/scripts/red.sh 1 phase` before the correction.
- Run the four named row registrations with the pinned toolchain and the nearby entry, exit and reduced-motion controls. Record clean strict-CSP fixture output in the built cases. Run applicable type, lint and test-quality checks, independent phase review, and required hosted CI.
- Run canonical `tdd-check.sh 1` and retain its actual result. The focused replay overlays all changed test paths, which in this op may overlay the corrected observer itself. If that makes the final-base read green, record the limitation and require a reviewed disposition with the signed legacy checkpoint and an exact legacy-observer replay of the final witness. Keep the harness, gate, and product scope intact.

## Constitution Check

The approved `none` op changes one shared test scenario. Principle IV applies to the existing built fixture, Principle VII to unchanged public behavior, and Principle VIII to the deterministic red and the real-animation negative control. Changed-source Mutation has no local source range for this op. The normal hosted requirements still apply.
