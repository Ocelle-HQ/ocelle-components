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

**Independent test.** In both repository browser harnesses, identify the actual native button and inspect its live accessibility node before opening, while shown and after dismissal. Compare the default mode with matching visual and accessible text and the `describes` mode with distinct supplemental text. While the bubble is independently shown, inspect the enclosing accessibility subtree with a known exposed text peer. Verify actual inner focus when keyboard focus is expected.

1. Given an icon-only button named “Copy link” and a default tooltip with the same text, the inner native button reports role button, name “Copy link” and its authored description when present. The tooltip contributes zero additional descriptions.
2. Given the same button and a `describes` tooltip with text “Copies the current page address”, the same inner button reports its original name and the supplementary description exactly once. Opening or dismissing the visual bubble preserves this relationship. The bubble adds zero duplicate accessible text nodes.
3. Given a decorative SVG with its own title, the explicit button name retains priority in both modes, and the SVG artwork remains visible.

### User Story 2 — Retain authored descriptions through tooltip changes (Priority P2)

A host can keep its button descriptions in their authored order while the tooltip adds and removes its own contribution as the composition changes.

**Independent test.** In both harnesses, compare the actual inner control's live accessibility node and ordered, connected description element identities across updates. Use distinguishable text and a separate equal-text, distinct-element control against the button-alone baseline. Capture the exact tooltip relationship while it applies and verify its absence independently of the accessible text when the relationship ends. Any stored tooltip ID visible through moved ARIA or its existing host mirror must also be absent after unlinking.

1. Given authored button descriptions in a known order, enabling `describes` preserves that order and appends the tooltip text once. Updating tooltip text replaces its prior contribution while preserving the host's current descriptions.
2. While the tooltip contributes text, write a nonempty replacement `aria-describedby` with multiple authored IDs in a known order. The actual button exposes the replacement descriptions in that order followed by the tooltip once. Raw removal of the already consumed host attribute preserves those held authored descriptions and the tooltip. A separate explicit write of `aria-describedby=""` clears the held authored descriptions and their moved-ARIA mirror entries. The tooltip relationship and text still apply once.
3. Removing `describes` or emptying the tooltip text releases its description relationship on the original inner button. The exact accessible name, authored relationships and authored description order are preserved. Use the existing native trigger's description and unlinking behavior as a control.
4. For detach, disconnect the button and then reconnect that same button outside the old tooltip in its original authored document or shadow root. Inspect its live inner button in that connected state. Its previous tooltip relationship and text are absent and the authored relationships and exact ordered descriptions are present.
5. For replacement, keep both buttons and their authored references in one document or shadow root. Inspect the former target outside the old tooltip and the replacement inside it. The former target loses the obsolete tooltip relationship and text and keeps its authored relationships and name. The replacement receives the applicable tooltip relationship and description once. For ordinary transfer, inspect the original button in the second tooltip and verify that only its new supplemental relationship follows the same authored references. Separately establish that the new owner applied its actual reference before old-owner cleanup and verify the exact new reference survives that cleanup on the same native button. Use distinct texts and a same-ID or equal-text identity control.
6. Given a named button whose moved `title` supplies its description, applying `describes` appends the tooltip after that title description. Existing authored ID descriptions take precedence when present. A title supplying the name retains that name without a second description copy. The native title stays in place, and release restores the baseline accessible result.
7. Given the tooltip is ready before its already-assigned button upgrades, the pending trigger's author ID list remains author-only. When that same node upgrades and renders, the applicable supplement appears without a slot reassignment or host text change. A replaced or transferred pending trigger cannot receive a contribution from an obsolete readiness notification. The reverse load order and isolated component entries retain their behavior.

### User Story 3 — Use the icon-only trigger with pointer and keyboard (Priority P3)

A pointer or keyboard user can open and dismiss the tooltip on the button just as they do on a native button. The documentation describes the composition and when to use `describes`.

**Independent test.** In both modes and both harnesses, exercise real pointer and keyboard input. Establish a shown bubble immediately before each independent close control and verify the user's input or the trigger's change of state reached the intended control.

1. With keyboard focus elsewhere, real pointer hover opens the enabled button's bubble. Confirm it is shown, move the pointer clear of the trigger and bubble, and verify that the bubble closes. A new pointer entry shows it again under the existing policy.
2. With the pointer clear of the trigger and bubble, real Tab focus reaches the inner button and opens the bubble. Confirm it is shown immediately before tabbing onward, then verify focus is on the next control and the bubble closes. This sequence begins with a fresh opening and uses focus departure as the dismissal input.
3. In a separate keyboard sequence, open the bubble with real inner focus. Escape dismisses it while retaining focus on that same inner control. Check that dismissal persists until the next qualifying entry and that a fresh Tab arrival opens the bubble again. Verify real leaf focus and Escape for the supported composition inside a closed enclosing authored root. A refused opening or synchronous close leaves Escape with the legitimate shown owner or the surrounding context.
4. Establish the enabled hover interval with a real pointer entry and a positive open event and painted bubble. A button disabled from the outset is truly disabled at the native control. Real hover leaves it hidden without an open transition, and Tab skips it. In a separate sequence, disable after a trusted pointer entry and before its verified hover deadline. Observe zero open transitions and no paint. In a third sequence disable an independently shown bubble with the pointer still over its trigger and verify closure and the actual native disabled state. A fresh entry after re-enabling opens it. A focused busy button retains its existing ARIA, blocked activation and tooltip help. Visibility suppression leaves an independently valid description in place.
5. The tooltip README includes a real icon-only `ocelle-button` trigger with an explicit accessible name and a distinct `describes` example or explanation. The public manifest attribute and field descriptions describe the same supported composition and retain their established shapes. Native-trigger and default-mode examples remain supported.

### Edge Cases

- The tooltip controller, direct selected button and its managed description share the same authored document or shadow root, including supported open and closed author roots. Literal IDs resolve in that tree. The button's separate native-control shadow receives only the valid element references under the existing reflection policy. Prove open-root resolution with an identically named document decoy and keep the distinct cross-tree refusal. Authored IDs can change while the tooltip is visible.
- If two authored values contain the same words, retain their existing authored semantics. Remove only the contribution owned by the tooltip on unlink.
- Test the built strict-CSP path for normal browser requests, console or page errors and violations in addition to visual and accessibility outcomes.

## Requirements

- **FR-001.** Preserve the native button's role, explicit accessible name and active name priority in both tooltip modes, including a decorative titled icon.
- **FR-002.** Contribute a single supplemental accessible description to that actual native button in `describes`. Default tooltips contribute no accessible description. Keep the painted bubble out of duplicate assistive output.
- **FR-003.** Preserve the button's ordered authored relationships, title fallback and moved-ARIA semantics for replacement, explicit empty-value clearing and raw removal of the consumed `aria-describedby` as specified in Story 2. When the tooltip stops describing a trigger, release its obsolete relationship and any stored tooltip ID while preserving applicable authored relationships and native-trigger behavior. Protect the author input and mirror during pending upgrade, and keep the current exact contribution through late cleanup of a prior owner.
- **FR-004.** Apply the existing native-trigger behavior to this button composition. Opening, pointer departure, focus departure, Escape, initial and pending suppression and closure on native disablement must meet Story 3 under their own starting conditions. Preserve the current button's actual inner focus on Escape, ordinary Escape delivery after refused or immediately closed openings, and normal re-entry and re-enabled behavior. Preserve busy focus and help independently of native disablement.
- **FR-005.** Keep the existing public attributes, CSP and shadow-boundary policy. Scope covers icon-only `ocelle-button` in native button mode. Existing activation, link-mode behavior, placement, timing and touch remain governed by their current contracts.
- **FR-006.** Document the example and update the supported `describes` scope in the README and generated manifest attribute and field descriptions. Verify all prescribed interactions and accessibility states in both the in-process and built strict-CSP harnesses, with reciprocal isolated entry checks.

## Success Criteria

- **SC-001.** Both real browser harnesses return expected role, exact name and description order and count before, during and after tooltip visibility in both supported modes. An enclosing AX subtree with a positive coverage control shows no separately exposed painted bubble text.
- **SC-002.** Both harnesses verify the nonempty rewrite, raw removal and explicit clear on the inner control, and both title precedence cases. At each ownership transition verify exact accessibility text, retained element identities and absence of the obsolete relation and stored tooltip ID. Observe real same-tree reattachment, late owner cleanup, pending upgrade and obsolete readiness. Retain native-trigger and host naming controls.
- **SC-003.** Both modes and harnesses independently demonstrate pointer departure, keyboard focus departure, leaf-focus Escape and normal re-entry, and the initial, pending and shown native-disabled controls at the actual popover. Verify ordinary Escape delivery after refusal and actual busy focus and shown help. The built cases record zero unexpected requests, browser errors or CSP violations.
- **SC-004.** The example and both generated `describes` descriptions document the supported public composition. Reciprocal entry isolation, changed-source Mutation, manifest and Plants evidence and both browser verification paths pass on the exact candidate before landing.

## Assumptions

- This work extends the existing `describes` option for the specified button composition. Published element surface and the accessible-name policy already established in op 022 are the context for the spec.
- Tooltips sharing a general custom-trigger abstraction, link-mode triggers and changes to existing browser floors require separate triage.
