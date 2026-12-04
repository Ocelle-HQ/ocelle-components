# Feature Specification — Describe an icon-only button through its tooltip

**Feature branch** `codex/56-tooltip-button-trigger`

**Created** 2026-12-04

**Status** Draft

**Input** [Issue #56](https://github.com/Ocelle-HQ/ocelle-components/issues/56) and [approved triage 064](../../triage/064-tooltip-button-trigger.md)

## Consumer Need

Kitty Desktop and Kitty Dashboard need buttons with slotted icons and host-specified ARIA that reaches the real control. The existing icon-only navigation tooltip establishes the related pattern of keeping the accessible name while showing text on hover and focus. Issue #56 brings these needs together in a supported button composition that can also expose supplementary text. [Button consumers](../012-button-action-row/spec.md#consumer-need) · [Tooltip consumers](../008-overlays/spec.md#consumer-need)

## User Scenarios & Testing

### User Story 1 — Hear the button name and any supplementary description (Priority P1)

A person using assistive technology encounters an icon-only `ocelle-button` nested in `ocelle-tooltip`. The inner native button exposes the same name supplied by the host. Supplemental tooltip text reaches that control when the host opts into `describes`.

**Independent test.** In both repository browser harnesses, identify the actual native button and inspect its live accessibility node before opening, while shown and after dismissal. Compare the default mode with matching visual and accessible text and the `describes` mode with distinct supplemental text. Observe the bubble's visibility separately and verify actual inner focus when keyboard focus is expected.

1. Given an icon-only button named “Copy link” and a default tooltip with the same text, the inner native button reports role button, name “Copy link” and its authored description when present. The tooltip contributes zero additional descriptions.
2. Given the same button and a `describes` tooltip with text “Copies the current page address”, the same inner button reports its original name and the supplementary description exactly once. Opening or dismissing the visual bubble preserves this relationship. The bubble adds zero duplicate accessible text nodes.
3. Given a decorative SVG with its own title, the explicit button name retains priority in both modes, and the SVG artwork remains visible.

### User Story 2 — Retain authored descriptions through tooltip changes (Priority P2)

A host can keep its button descriptions in their authored order while the tooltip adds and removes its own contribution as the composition changes.

**Independent test.** In both harnesses, start with two distinguishable authored descriptions and distinct tooltip text. Observe the actual inner control's description relations and live accessibility node across updates. Compare the exact name and description text, including order and repetition. Capture the tooltip's relationship while it applies, then check its absence independently of the accessible text when the relationship ends. Any stored tooltip ID visible through moved ARIA or its existing host mirror must also be absent after unlinking.

1. Given authored button descriptions in a known order, enabling `describes` preserves that order and appends the tooltip text once. Updating tooltip text replaces its prior contribution while preserving the host's current descriptions.
2. While the tooltip contributes text, write a nonempty replacement `aria-describedby` with multiple authored IDs in a known order. The actual button exposes the replacement descriptions in that order followed by the tooltip once. Raw removal of the already consumed host attribute preserves those held authored descriptions and the tooltip. A separate explicit write of `aria-describedby=""` clears the held authored descriptions and their moved-ARIA mirror entries. The tooltip relationship and text still apply once.
3. Removing `describes` or emptying the tooltip text releases its description relationship on the original inner button. The exact accessible name, authored relationships and authored description order are preserved. Use the existing native trigger's description and unlinking behavior as a control.
4. For detach, disconnect the button and then reconnect that same button outside the old tooltip in its original authored document or shadow root. Inspect its live inner button in that connected state. Its previous tooltip relationship and text are absent and the authored relationships and exact ordered descriptions are present.
5. For replacement, keep both buttons and their authored references in one document or shadow root. Inspect the former target outside the old tooltip and the replacement inside it. The former target loses the obsolete tooltip relationship and text and keeps its authored relationships and name. The replacement receives the applicable tooltip relationship and description once. For transfer, use two tooltips with distinct text in the original button's authored tree. Inspect that button in the second tooltip and verify the first relationship and text are gone, its authored descriptions remain in order, and the new relationship and description follow once.

### User Story 3 — Use the icon-only trigger with pointer and keyboard (Priority P3)

A pointer or keyboard user can open and dismiss the tooltip on the button just as they do on a native button. The documentation describes the composition and when to use `describes`.

**Independent test.** In both modes and both harnesses, exercise real pointer and keyboard input. Establish a shown bubble immediately before each independent close control and verify the user's input or the trigger's change of state reached the intended control.

1. With keyboard focus elsewhere, real pointer hover opens the enabled button's bubble. Confirm it is shown, move the pointer clear of the trigger and bubble, and verify that the bubble closes. A new pointer entry shows it again under the existing policy.
2. With the pointer clear of the trigger and bubble, real Tab focus reaches the inner button and opens the bubble. Confirm it is shown immediately before tabbing onward, then verify focus is on the next control and the bubble closes. This sequence begins with a fresh opening and uses focus departure as the dismissal input.
3. In a separate keyboard sequence, open the bubble with real inner focus. Escape dismisses it while retaining focus on that same inner control. Check that dismissal persists until the next qualifying entry and that a fresh Tab arrival opens the bubble again.
4. A button disabled from the outset is truly disabled at its native control. A real hover leaves the bubble hidden and Tab skips that control. In a separate sequence, start enabled, open by hover and confirm the bubble is shown. Disable the button with the pointer still over the trigger and verify both the real inner disabled state and the bubble's closure. After re-enabling, a fresh pointer entry opens it again under the existing policy.
5. The tooltip README includes a real icon-only `ocelle-button` trigger with an explicit accessible name and a distinct `describes` example or explanation. Native-trigger and default-mode examples remain supported.

### Edge Cases

- Literal authored description IDs resolve only in the trigger host's document or shadow root. The accessible relationship reaches the native button within the existing shadow-boundary policy. Authored IDs can change while the tooltip is visible.
- If two authored values contain the same words, retain their existing authored semantics. Remove only the contribution owned by the tooltip on unlink.
- Test the built strict-CSP path for normal browser requests, console or page errors and violations in addition to visual and accessibility outcomes.

## Requirements

- **FR-001.** Preserve the native button's role, explicit accessible name and active name priority in both tooltip modes, including a decorative titled icon.
- **FR-002.** Contribute a single supplemental accessible description to that actual native button in `describes`. Default tooltips contribute no accessible description. Keep the painted bubble out of duplicate assistive output.
- **FR-003.** Preserve the button's ordered authored relationships and moved-ARIA semantics for replacement, explicit empty-value clearing and raw removal of the consumed `aria-describedby` as specified in Story 2. When the tooltip stops describing a trigger, release its obsolete relationship and any stored tooltip ID while preserving the applicable authored relationships and native-trigger behavior.
- **FR-004.** Apply the existing native-trigger behavior to this button composition. Opening, pointer departure, focus departure, Escape, initial suppression and closure on disable must each meet Story 3 under their own starting conditions. Preserve inner focus on Escape and allow normal re-entry and re-enabled behavior.
- **FR-005.** Keep the existing public attributes, CSP and shadow-boundary policy. Scope covers icon-only `ocelle-button` in native button mode. Existing activation, link-mode behavior, placement, timing and touch remain governed by their current contracts.
- **FR-006.** Document the example and update the supported `describes` scope. Verify all prescribed interactions and accessibility states in both the in-process and built strict-CSP harnesses.

## Success Criteria

- **SC-001.** Both real browser harnesses return expected role, exact name and description order and count before, during and after tooltip visibility in both supported modes.
- **SC-002.** Both harnesses verify the nonempty rewrite, raw removal and explicit clear on the inner control. At every ownership transition, verify its exact accessibility text, presence of retained authored relationships and absence of the obsolete tooltip relationship and any stored tooltip ID. Observe a detached trigger after actual reattachment in its original authored tree. Retain the native-trigger and host naming controls.
- **SC-003.** In both modes and harnesses, independently demonstrate pointer departure, keyboard focus departure, Escape with retained inner focus, initial disabled suppression and shown-to-disabled closure, followed by normal reopening where prescribed. The built cases record zero unexpected requests, browser errors or CSP violations.
- **SC-004.** The example uses the supported public API and the existing exact hosted CI, including changed-source Mutation and both browser verification paths, passes before landing.

## Assumptions

- This work extends the existing `describes` option for the specified button composition. Published element surface and the accessible-name policy already established in op 022 are the context for the spec.
- Tooltips sharing a general custom-trigger abstraction, link-mode triggers and changes to existing browser floors require separate triage.
