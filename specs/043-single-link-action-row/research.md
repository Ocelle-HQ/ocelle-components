# Research

## R1 — Extend the existing row

The existing action row in mission 012 owns the native button and anchor, current destination, click cancellation, modifier handling, disabled semantics and moved label references. Extend its optional layout so consumers retain these contracts and have one control implementation.

## R2 — Keep decorative image and name proof separate

Issue #69 shows that hiding the slot wrapper removes the image node but can leave the titled SVG in the computed name. Use the same-shadow title reference for the affected fallback path. Preserve the existing host reference and label precedence and retain the actual accessibility-tree cases in both native modes.

## R3 — Provide independent text for unread state

Use a localized description supplied by the host. A nonblank unread label enables an ornamental marker and supplies its accessible equivalent. Preserve the current destination and existing description precedence. Test combining states and changing unread while focused.

## R4 — Capture one isolated record scenario

One new story shows an ordinary row and a current unread row side by side or stacked as width allows. It uses two fictional records without surrounding inbox behavior. Measure the exact index, both pinned engines and affected Plants before editing any generated expectation.
