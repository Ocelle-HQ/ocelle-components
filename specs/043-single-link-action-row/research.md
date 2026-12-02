# Research

## R1 — Extend the existing row

The existing action row in mission 012 owns the native button and anchor, current destination, click cancellation, modifier handling, disabled semantics and moved label references. Extend its optional layout so consumers retain these contracts and have one control implementation.

## R2 — Keep decorative image and name proof separate

Issue #69 shows that hiding the slot wrapper removes the image node but can leave the titled SVG in the computed name. Evaluate the same-shadow title reference for the affected fallback path. Op 022 found that a one-character title can have the correct computed name while the pinned Axe gate still reports an incomplete. Keep both name and image observations and the separate short-title Axe check in both native modes. Preserve the moved host attribute contract so a blank value clears an override and an omitted value leaves it in effect. [Op 022 probe](../../ops/022-focus-trap-details-icon-name/reviews/phase-1/notes.md#L127)

The round 3 probe found that moving the leading wrapper beside the native control can fix its name while breaking the inherited color and icon size from the public control part. Treat actual host part styling and native whole-row activation as compatibility conditions for every naming option, including a fallback prompted by Axe. [Round 3 finding](reviews/plan/round-3/lens-fresh.yaml)

## R3 — Provide independent text for unread state

Use a localized description supplied by the host. A nonblank unread label enables an ornamental marker and supplies its accessible equivalent. Preserve the current destination and existing description precedence. An explicit description relationship for unread supersedes the browser's native title fallback even if the tooltip still displays. Include equivalent title text only when that fallback supplies the base description, and test the title-only, higher-priority and no-description routes while focused. [Accessible Name and Description Computation](https://www.w3.org/TR/accname-1.2/#description-computation)

## R4 — Capture independent record states

Reuse the same fictional record fixtures for the four state exports in the [capture inventory](plan.md#phase-2-capture-inventory). Each state has a pinned image in each theme. Keep the stacked-pair geometry and real hover and focus interactions in the browser fixture. Measure the exact index, both pinned engines and affected Plants before editing any generated expectation.

## R5 — Verify the rendered hit area and hover precedence

The existing row positions its hit layer separately from the native control's box. Measure that layer against the resolved target token and confirm it routes actual pointer input to the native anchor. Legacy current fill can mask hover, including at the existing equal-specificity rules. Record rows use a resting fill that allows shared hover to be seen while preserving the current rule. A separate dashed system-color hover cue remains distinguishable when forced colors collapse the fills.
