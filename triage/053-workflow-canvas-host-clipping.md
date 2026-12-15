---
triage: 053
issues: [95]
decision: mission
target: "053-workflow-canvas-host-clipping"
in_scope: [95]
out_of_scope: [1, 7, 15, 72, 73, 76, 92, 117, 118]
semver: patch
spec_prompt: "Use #95 and triage/053-workflow-canvas-host-clipping.md to extend the existing ocelle-workflow-canvas focus eligibility check to curved and nonconvex CSS path() clips and same-document SVG clipPath references in enclosing shadow panes. Test fully visible and clipped native actions, live input capture, keyboard and accessibility-tree exclusion, and one named Reveal viewport proposal with focus retained until the host exposes the original action. Verify request streams and host scroll, retain the supported panes and current public surface, and measure clipping on representative workflow graphs under strict CSP."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T01:43:11Z
---

# Triage 053 for custom workflow canvas host clipping

## Issues read

- #95 is open, with no labels, milestone, parent or sub-issues. It asks for curved CSS paths, a nonconvex path with an interior notch, and a same-document SVG clip reference in an enclosing shadow pane. The historical Chromium reproduction shows an outline clipped at an interior point while intersection reports 1. Publish remains eligible for keyboard activation and appears in the accessibility tree. Named Reveal focuses it and emits zero viewport proposals. The equivalent straight-edge polygon is the passing control. No open pull request for the remaining change appeared in the searches. [Issue #95](https://github.com/Ocelle-HQ/ocelle-components/issues/95) · [Recorded Chromium observation](../specs/029-workflow-canvas/reviews/phase-1/implementation.md#verification-after-round-5-fixes)
- #73 and #118 are closed. Their merged work gives the current canvas its controlled request and selection behavior, and its refreshed grid, routes, dock and affordances. Both work records expressly leave custom clipping with #95. [PR #94](https://github.com/Ocelle-HQ/ocelle-components/pull/94) · [PR #120](https://github.com/Ocelle-HQ/ocelle-components/pull/120) · [Triage 045](045-workflow-canvas-presentation.md)

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| #95 | Custom host clipping | In scope | Verify the remaining eligibility, focus handoff and performance behavior on the landed canvas. [Issue #95](https://github.com/Ocelle-HQ/ocelle-components/issues/95) |
| #73, PR #94, mission 029 | Existing controlled canvas | Dependency satisfied | Landed in `6a6d74c2`. Supplies current native actions, focus and reveal contracts, and the rectangular and supported shaped pane controls. The landing fix already handles stale host state and changing focus during native Reveal activation. [PR #94](https://github.com/Ocelle-HQ/ocelle-components/pull/94) · [Consumer contract](../specs/029-workflow-canvas/contracts/workflow-canvas.md#host-clipping) |
| #118, PR #120, mission 045 | Canvas presentation | Landed integration baseline | Pinned main `81f6b5ea` is the merge. It changes the grid, routes, dock, handles and usable Fit geometry. The viewport helper change adds Fit rooms and leaves clip shape dispatch as before. Its spec excludes custom host clips. [PR #120](https://github.com/Ocelle-HQ/ocelle-components/pull/120) · [Presentation spec](../specs/045-workflow-canvas-presentation/spec.md) |
| #72, PR #81 and #117, PR #119 | Workflow node and compact cards | Landed inputs, out of scope | Preserve the same native selection action and existing node modes. The compact Software delivery composition can serve as an integration control. [PR #81](https://github.com/Ocelle-HQ/ocelle-components/pull/81) · [PR #119](https://github.com/Ocelle-HQ/ocelle-components/pull/119) |
| #76, PR #116 | Storybook Workflow Studio compositions | Out of scope | The landed authoring and inspection examples supply compatibility fixtures. Application editor, inspector and execution policy remain with the host. [Issue #76](https://github.com/Ocelle-HQ/ocelle-components/issues/76) · [PR #116](https://github.com/Ocelle-HQ/ocelle-components/pull/116) |
| #1, #7, #15 and #92 | Release and workflow primitives | Tracking context, out of scope | Status and layout primitives need no new behavior for this change. Workflow Studio tracks shared components and leaves application state to consumers. [Release epic #1](https://github.com/Ocelle-HQ/ocelle-components/issues/1) · [Workflow epic #92](https://github.com/Ocelle-HQ/ocelle-components/issues/92) |

## Decision

**Mission, semver patch on the proposed scope.** The change retains the existing elements, attributes, events, payloads, slots, parts, tokens and base-style hooks. It needs a reviewed geometry design and changes accessibility behavior across focus eligibility, capture-time activation and the host-controlled reveal handoff. The full spec and plan cycle applies. There is no active mission to fold it into.

Source inspection confirms the remaining gap on pinned main. `canvasClipping()` still derives shaped clip geometry from supported insets, circles, ellipses and polygons. The canvas uses their contours and corner hit tests when measuring action outlines. Neither `path()` nor `url()` supplies geometry or enables the live probe. The README and consumer contract still exclude these shapes. Triage reviewed the historical reproduction and current source. A fresh browser red belongs to implementation on the updated baseline. [Clip measurement](../packages/elements/src/workflow-canvas-viewport.ts#L164) · [Focus eligibility](../packages/elements/src/ocelle-workflow-canvas.ts#L1633) · [Consumer contract](../specs/029-workflow-canvas/contracts/workflow-canvas.md#host-clipping)

## Scope

- Add test-first coverage in built strict-CSP Chromium for curved `path()`, a nonconvex interior notch and same-document `clipPath` in an enclosing shadow pane. Reproduce the mismatch between full rectangular intersection and partially clipped focus outlines. Include fully visible native actions and the supported straight-edge polygon control.
- Make traversal, direct focus, native activation and accessibility-tree inclusion agree with the action and focus outline's effective clip. Exercise a clip applied during input capture so a stale observation cannot admit an activation. Preserve existing supported panes, keyboard navigation and the native action's role and identity.
- For a named clipped action, send exactly one existing viewport proposal. Keep focus on the visible initiating control while the host still clips the target and transfer focus only to the original action once exposed. Check the full request stream, explicit acceptance and unchanged host scroll. Preserve existing cancellation and read-only behavior.
- Measure clipping checks on representative small and larger workflow graphs. Report the fixture sizes and compare supported-pane behavior before and after the change. Document the supported custom clip forms and keep the existing offline strict CSP.

## Risks and open questions

- The spec and plan should define coordinate and fill behavior for the requested CSS and SVG forms, including same-document reference resolution in the enclosing shadow pane. Determine the behavior of unresolved or unsupported geometry without broadening the issue to remote SVG resources or relaxing CSP. [Constitution](../.specify/memory/constitution.md)
- Axis-aligned bounds, observer ratios and corner-only hit tests can miss an interior notch. The design must account for the complete focus outline and its coordinate mapping. It must also cover clip changes with unchanged bounds and recheck synchronously during capture and reveal. [Canvas geometry design](../specs/029-workflow-canvas/plan.md)
- The new path must compose with existing clipping, viewport, paint-order and focus ownership behavior. Measure the cost of any geometry or hit-testing work on the representative graphs under the same conditions as the controls. [Existing responsiveness criteria](../specs/029-workflow-canvas/spec.md)

## What would change this decision

If the updated canvas already passes all three strict-CSP red candidates, including the capture-time and named reveal cases, identify the landed revision and reconsider whether remaining work is limited to coverage or documentation. Revisit semver if the supported design needs a new public input, token or part. Bring any necessary breaking API or CSP change back to the operator before expanding scope.
