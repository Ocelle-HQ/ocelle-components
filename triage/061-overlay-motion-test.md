---
triage: 061
issues: [61]
decision: op
target: "overlay-motion-test"
in_scope: [61]
out_of_scope: [14, 16, 27, 30, 57, 71, 97]
semver: none
spec_prompt: "From issue #61 and triage/061-overlay-motion-test.md, stabilize the shared dialog and drawer rapid-toggle entry scenario by observing real browser animation state around the same-task toggle. Preserve its running animation, keyframes, modal state, focus and event assertions in both harnesses."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T03:56:49Z
---

# Triage 061: Stabilize the overlay rapid-toggle entry test

## Issues read

- #61 reports intermittent `entry: []` from the dialog and drawer rapid-toggle entry row under local load during PR #54. The affected cases passed when run alone. The issue is open, assigned and claimed. It has no labels, milestone, parent or sub-issues. Searches by title, component, timing and motion found no duplicate or open repair PR. [Issue #61](https://github.com/Ocelle-HQ/ocelle-components/issues/61)
- Mission 014 recorded the same failed row in both strict-CSP browser files and its passing reruns in `specs/014-selection-input/reviews/phase-6/notes.md:274–283`, review R4-03 and landing L2-01. Mission 018 subsequently recorded another drawer failure on a fold with an unchanged source tree in `specs/018-status-elements/reviews/phase-5/operator-decisions.md:45–54`. These records establish the test symptom. [PR #54](https://github.com/Ocelle-HQ/ocelle-components/pull/54)
- At `40fe524e78cf6c71e70d386fcf24e94f33a5517a`, `packages/elements/test/scenarios/dialog.ts:2386–2396` opens the overlay, sends the `false`/`true` assignments in a single stand-in command, waits through `data-wait`, then reads running animations. `act()` itself crosses a settling attribute call and a separate result read. The browser attribute helper settles multiple frames around updates and the in-process helper settles too. The probe reads `getAnimations()` at the time of the call and does not retain an animation that ended between steps. The overlay starts a Web Animations API animation and its default fixture duration is 200 ms. These are concrete opportunities to miss an otherwise valid entry. The relative timing at the original toggle and at the final observation needs a controlled witness. [Shared row](https://github.com/Ocelle-HQ/ocelle-components/blob/40fe524e78cf6c71e70d386fcf24e94f33a5517a/packages/elements/test/scenarios/dialog.ts#L2386-L2396) [Browser driver](https://github.com/Ocelle-HQ/ocelle-components/blob/40fe524e78cf6c71e70d386fcf24e94f33a5517a/packages/elements/test/browser/driver.ts#L272-L280)

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #61 | Open test defect | In scope | One inherited row exercises both overlays and both harnesses. |
| #16, PR #47 and mission 008 | Completed overlays mission | Out of scope | Supplies the existing same-task toggle and animation contracts and the shared scenario. |
| #14, PR #54 and mission 014 | Completed selection/input mission | Out of scope | The archived landing runs expose the intermittent test and explicitly track it as follow-up. The selection/input changes are independent. |
| #57, PR #64 and op 022 | Completed focus-trap op | Out of scope | Exercises other shared overlay scenarios and leaves the rapid-toggle row unchanged. |
| #71 and PR #129 | Active WebKit focus-trap fix | Out of scope | Shares overlay consumers. The implementation and tests change closed-disclosure focus traversal in `focusable.ts` and `focusable-details.test.ts`. |
| #97 | Active browser runner diagnosis | Out of scope | Tracks a list-detail collection/runner stop and missing subsequent files. #61 reaches its row and reports a concrete animation assertion failure. |
| #27 and #30 | Active package manifest and run-summary work | Out of scope | Neither changes how the overlay scenario observes motion. |
| #1 | Release epic | Context | The overlays are part of the release. The test-only correction can land independently. |

## Decision

One test-only op with one phase and no semver change. `drawer.ts:94,139` inherits the row from `overlayScenarios` with the drawer's keyframes. The in-process and strict-CSP Chromium cases use the same body. Test synchronization can be repaired once inside that scope. The reported symptom supplies a clear expected behavior and leaves the completed mission's public design in place.

## Scope

- Own the single shared rapid-toggle entry row in `packages/elements/test/scenarios/dialog.ts` and a narrowly scoped test-side helper only if required for both harnesses. Observe actual entry animation before the toggle. Keep both assignments in one page task and obtain an after-toggle running-animation observation tied to that entry, with a bounded failure if motion cannot be observed. Preserve exact per-element keyframes, shown/modal state, focus on `b1`, and absence of close-request and close events, plus existing strict-CSP recording.
- Establish a repeatable red witness for the old observation order using a controlled gap or equivalent deterministic fixture. Check the new observation against a real missing or interrupted animation so waiting cannot make the original assertion vacuous. Verify the named dialog and drawer cases in both harnesses and use nearby entry, exit and reduced-motion rows as controls.
- Keep element source, motion tokens and defaults, all other scenario timing, shared driver settling policy, suite concurrency, and CI configuration outside this op.

## Risks and open questions

- The modal remains shown after a normal entry finishes. That state alone cannot prove the animation was live during the toggle, kept running afterward, or was not replaced. Use the actual animation on the inner `<dialog>` as evidence. A late wait for a CSS animation event is insufficient for the current `dialog.animate(...)` implementation.
- Lengthening a duration or polling from the runner can still miss the critical ordering when a runner-to-page round trip stalls. Prove the order at the page boundary with a controlled schedule. Retain the separate event observation window and distinct drawer and dialog keyframes.
- Triage inspected the source and archived failures. It did not attempt to reproduce the intermittent failure under synthetic host load.

## What would change this decision

A merged fix with deterministic evidence for this row in both harnesses would resolve the issue. A live product failure with the entry observed before the toggle and its state sampled on both sides would warrant triaging the product defect separately. A demonstrated need to redesign the common driver or several unrelated motion rows would also need separate scope.
