# Specification — Decorative selection icons

Triage 052 approved #70 as one patch op. Listbox options, tabs and segmented-choice buttons already document their icon slots as decorative. This change restores that behavior.

## User story

As a screen-reader user navigating a selection group, I hear the control's visible or author-provided name without the decorative artwork title or a separate image announcement.

## Acceptance scenarios

1. Given `ocelle-option` in `ocelle-listbox` labelled “Spec”, `ocelle-tab` in `ocelle-tabs` labelled “Plan”, or `ocelle-segment` in `ocelle-segmented-choice` labelled “Mine”, when the control contains a direct slotted SVG titled “Folder”, then browser accessibility shows exactly `option / Spec`, `tab / Plan`, or `button / Mine`. It shows no decorative image. The selected tab panel has role `tabpanel` and name “Plan”.
2. Given both a valid same-tree `aria-labelledby` and an `aria-label` on the control, when each is removed in turn, then the names follow the existing referenced label, authored label and visible label order. The presence of the icon does not change that order. The selected panel keeps its existing association and default name.
3. Given a short visible label and a titled SVG added after first render, when the title or visible label changes and the SVG is reassigned or removed, then the control and its paired shown panel use the current label. Artwork in the icon slot remains absent from the accessibility tree. If the implementation temporarily owns an attribute on the SVG, leaving the slot restores the author's latest value.
4. Given the same named controls under the built package's strict CSP, when a keyboard user moves focus and selects or presses another item, then focus, selection state, value and existing change behavior remain intact, and the named control and shown panel remain correct.
5. Given the existing landed Action Row button and link tests, when they run as controls, then their exact name and decorative-image checks still pass.

## Requirements

- Apply the same behavior to the ordinary and joined segmented choices. Keep role ownership on the existing hosts and retain the tabs' same-tree tab/panel association.
- Keep each icon visible and preserve host name attributes. Existing standalone behavior, keyboard paths, events, disabled and selected or pressed state, styling, tokens and public surface remain as documented.
- Show the original name or image failure with real accessibility-tree assertions and run the same cases against the corrected source and build.
- Keep the Action Row correction in its already-landed source and note the selection control fix in the elements changelog.
