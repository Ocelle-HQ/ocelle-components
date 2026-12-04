# Feature Specification — Describe an icon-only button through its tooltip

**Feature branch** `codex/56-tooltip-button-trigger`

**Created** 2026-12-04

**Status** Draft

**Input** [Issue #56](https://github.com/Ocelle-HQ/ocelle-components/issues/56) and [approved triage 064](../../triage/064-tooltip-button-trigger.md)

## User Scenarios & Testing

### User Story 1 — Hear the button name and any supplementary description (Priority P1)

A person using assistive technology encounters an icon-only `ocelle-button` nested in `ocelle-tooltip`. The inner native button exposes the same name supplied by the host. Supplemental tooltip text reaches that control when the host opts into `describes`.

**Independent test.** In both repository browser harnesses, inspect the live accessibility node for the actual focused inner control. Compare the default mode with matching visual and accessible text and the `describes` mode with distinct supplemental text. Check the visible state separately from the accessible description.

1. Given an icon-only button named “Copy link” and a default tooltip with the same text, the inner native button reports role button, name “Copy link” and its authored description when present. The tooltip contributes zero additional descriptions.
2. Given the same button and a `describes` tooltip with text “Copies the current page address”, the same inner button reports its original name and the supplementary description exactly once. Opening or dismissing the visual bubble preserves this relationship. The bubble adds zero duplicate accessible text nodes.
3. Given a decorative SVG with its own title, the explicit button name retains priority in both modes, and the SVG artwork remains visible.

### User Story 2 — Retain authored descriptions through tooltip changes (Priority P2)

A host can keep its button descriptions in their authored order while the tooltip adds and removes its own contribution as the composition changes.

**Independent test.** With one or more authored descriptions and distinct text on the tooltip, inspect the same inner control across updates and compare the exact name and description strings, including order and repetition.

1. Given authored button descriptions in a known order, enabling `describes` preserves that order and appends the tooltip text once. Updating tooltip text replaces its prior contribution while preserving the host's current descriptions.
2. Given that the tooltip contributes text, an independent host change to `aria-describedby` becomes the button's new authored contribution. Clearing it leaves the tooltip contribution, and the former authored descriptions disappear.
3. Given that `describes` is removed or the trigger is detached, replaced or moved to a different tooltip, the old inner control loses the previous tooltip contribution. Host descriptions, their order and the inner button name remain intact. A replacement trigger receives the applicable description once through its own relation.
4. Given empty tooltip text or an absent trigger, no stale tooltip text remains on the former target. The existing native-trigger description and unlinking contract provides a control.

### User Story 3 — Use the icon-only trigger with pointer and keyboard (Priority P3)

A pointer or keyboard user can open and dismiss the tooltip on the button just as they do on a native button. The documentation describes the composition and when to use `describes`.

**Independent test.** Exercise real pointer enter and leave and forward keyboard focus arrival and departure on the same button in default and `describes` modes. Assert actual inner focus, bubble visibility and the dismissal sequence in both harnesses.

1. Given an enabled attached button, real pointer hover opens the tooltip and leaving the trigger closes it according to the existing policy. Re-entering after a decline or dismissal can open it again as the existing policy permits.
2. Given real Tab focus inside the button, the tooltip opens. Escape dismisses the shown bubble and leaves focus on the same inner control. Leaving the trigger closes the bubble, and returning re-enables the normal opening behavior.
3. Given a disabled trigger, the tooltip suppresses opening or closes an already-visible bubble when the trigger becomes disabled, following the documented disabled policy. Re-enabling allows the normal pointer or keyboard route.
4. The tooltip README includes a real icon-only `ocelle-button` trigger with an explicit accessible name and a distinct `describes` example or explanation. Native-trigger and default-mode examples remain supported.

### Edge Cases

- Authored description IDs can refer to content in the supported host tree and can change while the tooltip is visible. Keep the constitution's rule for references at shadow boundaries.
- If two authored values contain the same words, retain their existing authored semantics. Remove only the contribution owned by the tooltip on unlink.
- Test the built strict-CSP path for normal browser requests, console or page errors and violations in addition to visual and accessibility outcomes.

## Requirements

- **FR-001.** Preserve the native button's role, explicit accessible name and active name priority in both tooltip modes, including a decorative titled icon.
- **FR-002.** Contribute a single supplemental accessible description to that actual native button in `describes`. Default tooltips contribute no accessible description. Keep the painted bubble out of duplicate assistive output.
- **FR-003.** Retain author ownership and order for pre-existing or rewritten button descriptions. Tooltip text updates, empty values, mode changes and trigger replacement or unlinking affect only the applicable tooltip contribution. Keep existing host ARIA clearing and native-trigger behavior.
- **FR-004.** Use the existing native-trigger focus, hover, Escape, dismissal and disable behavior for this button composition. Preserve inner focus on Escape.
- **FR-005.** Keep the existing public attributes, CSP and shadow-boundary policy. Scope covers icon-only `ocelle-button` in native button mode. Existing activation, link-mode behavior, placement, timing and touch remain governed by their current contracts.
- **FR-006.** Document the example and update the supported `describes` scope. Verify all prescribed interactions and accessibility states in both the in-process and built strict-CSP harnesses.

## Success Criteria

- **SC-001.** Both real browser harnesses return expected role, exact name and description order and count before, during and after tooltip visibility in both supported modes.
- **SC-002.** Both harnesses confirm no stale tooltip contribution after each ownership transition and confirm the unchanged native-trigger and host naming controls.
- **SC-003.** Real pointer and keyboard scenarios pass in both modes, including Escape, correct inner focus and disabled controls. The built cases record zero unexpected requests, browser errors or CSP violations.
- **SC-004.** The example uses the supported public API and the existing exact hosted CI, including changed-source Mutation and both browser verification paths, passes before landing.

## Assumptions

- This work extends the existing `describes` option for the specified button composition. Published element surface and the accessible-name policy already established in op 022 are the context for the spec.
- Tooltips sharing a general custom-trigger abstraction, link-mode triggers and changes to existing browser floors require separate triage.
