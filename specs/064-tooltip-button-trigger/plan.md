# Implementation Plan — Describe an icon-only button through its tooltip

**Branch** `codex/56-tooltip-button-trigger` | **Date** 2026-12-04 | **Spec** [Tooltip button trigger](spec.md)

## Summary

Prove and correct the description and interaction behavior of a real icon-only `ocelle-button` declared as the first direct trigger of `ocelle-tooltip`. Use the two existing tooltip harnesses for actual inner-control accessibility and trusted input. Keep the standalone native tooltip and existing button host ARIA contracts as controls.

## Technical context

| Area | Project convention |
| --- | --- |
| Runtime | Lit custom elements, pinned Node 26.13.0, pnpm 12.16.1, TypeScript and Vitest 5.0.5. |
| Browsers | The existing pinned Chromium 156.0.8078.4 source and strict-CSP fixture harnesses. Preserve published browser support and verify the required ARIA element reflection and focus mechanism where the existing button already uses them. |
| Surface | Public `ocelle-tooltip` and `ocelle-button` attributes already exist. Use a private component capability for this composition. |
| Existing controls | Native-trigger tooltip description, independently authored button ARIA and name priority, visible decorative icon, focus and Escape, overlay close policy, and existing disabled native trigger. |

## Constitution check

Use exact red assertions through the normal browser entry points and retain reviewed red identities. The authored button ARIA remains independently owned. Observe actual AX membership and references alongside paints and trusted input, including on unlink and transfer. Retain the strict CSP, current dependency and browser pins, and independent Visual, Axe, manifest, Mutation, Plants and other required hosted checks. Keep module import side effects isolated so loading just one element defines only that element. Use an existing internal seam where it fits. A private module for the cross-component relationship is appropriate only when needed to avoid a reverse import or public protocol. No public attribute, event, renderer or constitution exception is required.

## Project structure

- Production ownership starts in `packages/elements/src/ocelle-tooltip.ts` and `packages/elements/src/ocelle-button.ts`. Review `packages/elements/src/control.ts` for existing moved ARIA semantics before considering any edit to it.
- Source and strict-CSP coverage uses `packages/elements/test/tooltip.test.ts`, `packages/elements/test/browser/tooltip.test.ts` and `packages/elements/test/scenarios/tooltip.ts`. Reuse the existing scenario Driver methods. Record any genuinely needed new shared Driver declaration and its owner before dispatching test work.
- Update the tooltip section in `packages/elements/README.md` and add the existing-element PATCH note under repository rules.

[Research](research.md) · [State model](data-model.md) · [Composition contract](contracts/tooltip-button.md) · [Quickstart](quickstart.md)

## Phase 1 — Attach and release the supplemental description

1. Pin the phase. In each real harness establish the native inner button role and exact name through the existing AX read. Use an icon with a distinct SVG title and verify it paints. Compare the default tooltip with duplicate name text, a `describes` tooltip with distinct supplemental text, and a native trigger control.
2. Drive existing host inputs and tooltip lifecycle. Retain exact authored ID order and distinct strings. Check that setting a nonempty `aria-describedby` replaces the held author value, removing an already-consumed attribute retains it and an explicit empty write clears it. Establish both AX text and the actual element-reference relation when the supported harness can inspect it. Include current mirrored author state and old tooltip ID absence, so removal of a span cannot hide stale relationship state.
3. Test both browser paths through tooltip text replacement, empty text, mode toggle, same-tree unlink and reattach, direct button replacement and transfer between tooltips. Reacquire the same element after reattachment and verify exactly the new source relationship. Detect late cleanup from the old owner clearing a new contribution. Before an unsupported root or link-mode control expects no extension, independently establish the target and relationship boundary and preserve its existing behavior.
4. Record exactly the observed behavioral red tests. Use existing button logic to resolve authored references and set the inner native control's ARIA element arrays. Add a separate tooltip-owned element reference to the reflected description for button mode, ordered after author values and with no duplicate contribution. Keep the author input and its mirror out of tooltip writes. Keep native triggers on their established host-ID path. Source ownership, same-tree validation, connectedness and native mode must be established when applying the contribution. Use an internal one-way capability or compositor, with removal keyed to the exact owner and refresh on relevant lifecycle transitions. Retain no proprietary public method, generic custom-trigger capability or cross-shadow raw ID.
5. Preserve the single-element import boundary and existing component behavior. Check either connection or render order, inner replacement for existing modes and synchronous or queued host edits. Require independent phase review with affirmative authority and cleanup proof before the next phase.

## Phase 2 — Show and dismiss through the real inner control

1. Independently establish open state for each dismissal witness. Run pointer enter and leave, Tab focus arrival and departure, and Escape as distinct cases in both modes and both harnesses. Observe the trusted target, real inner focus and visible bubble. Include same-focus Escape with restoration of the normal re-entry state.
2. Cover initially disabled and disabling while an independently confirmed bubble is open and hover remains. Assert closure, no reopening while disabled, and reopening after enable through the ordinary input route. Keep native disabled behavior and button link/busy semantics as controls, with no wider change to tooltip placement, delays or touch.
3. Record red for any proven interaction defect and repair through the smallest existing entry seam. The tooltip should use the existing native disabled check and the proven button-mode availability from the same internal capability where needed. Share that check only among the existing open, pending and follow sites that govern the same policy. Retain current real focus and Escape handling.
4. Add the documented icon-only trigger and describe the supported `describes` exception and native controls. Verify required contract/harness tests, exact browser diagnostics, scope-limited local Mutation and affected Plants receipts, independent phase review and full hosted CI before landing.

## Pilot coordination and evidence

Use exact author, trigger, description and focus identities in the receipts. Preserve #57's titled-icon control and #70's independent selection-control/icon changes. #61 and #71 work on dialog and drawer paths. Shared manifest path generation remains in #27’s session. Confirm exact build revision, scoped test settings and checked-out CI configuration when landing. No new baseline images, workflow names or release capability are expected.
