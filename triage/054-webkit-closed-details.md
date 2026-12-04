---
triage: 054
issues: [71]
decision: op
target: "webkit-closed-details"
in_scope: [71]
out_of_scope: [1, 13, 16, 57, 69, 70, 86]
semver: patch
spec_prompt: "Use #71 and triage/054-webkit-closed-details.md to verify existing dialog and drawer closed-details keyboard rows at the WebKit 17.4 floor. If the floor reproduces the candidate mismatch and failed wrap, fix the closed-details exclusion test-first in the shared focus walk while preserving first-summary, open-details, ordinary opaque-host and Chromium behavior. Record the exact engine, forward/reverse paths and evidence, including any unavailable floor result. Keep the published surface and the required Chromium CI intact."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T02:06:40Z
---

# Triage 054 — Verify closed-details focus wrapping in WebKit

## Issues read

- #71 asks for the existing closed-`details` keyboard rows in WebKit at the 17.4 engine floor and a test-first fix if the direct `display: contents` case fails. The issue is open and assigned, without a milestone or labels. Its timeline links the landed op 022. [#71](https://github.com/Ocelle-HQ/ocelle-components/issues/71) · [PR #64](https://github.com/Ocelle-HQ/ocelle-components/pull/64)
- #57 fixed the Chromium focus leak and a separate button icon naming issue. Its landing follow-up R3-04 records missing WebKit measurement. The dialog scenarios include plain links, opaque hosts, direct and wrapped `display: contents` hosts, and open controls. The drawer inherits the same rows. [#57](https://github.com/Ocelle-HQ/ocelle-components/issues/57) · [Review R3-04](../ops/022-focus-trap-details-icon-name/reviews/phase-1/round-3.md) · [Dialog rows](../packages/elements/test/scenarios/dialog.ts#L683) · [Drawer inheritance](../packages/elements/test/scenarios/drawer.ts#L99)
- The package documents Chromium 135 and WebKit 17.4 as its floor, with Chromium as the currently measured engine. MDN compatibility data records support for `::details-content` starting in Safari 18.4. That dates the missing signal without establishing the older engine's actual Tab behavior. [Engine support](../packages/elements/README.md#engines) · [Browser compatibility data](https://github.com/mdn/browser-compat-data/blob/main/css/selectors/details-content.json)
- On `81f6b5ea`, the unmodified focus walker in pinned strict-CSP Chromium 156.0.8078.4 excluded the direct opaque host from a closed `details` and included it when open. With only the JavaScript lookup of `::details-content` made to return the element's ordinary styles, the actual walker listed the hidden host as its last opaque candidate. It still listed a visible opaque descendant of the first summary in both runs. In the simpler fixture without that summary descendant, native Tab from the summary skipped the direct host when closed and entered it when open. This isolates how the missing signal can desynchronize the walk. The probe covers the walker and native Tab, and the exact WebKit overlay rows remain unmeasured. The overlay's end-of-cycle decision reads the last candidate from this walk. [Focus walker](../packages/elements/src/focusable.ts#L68) · [Overlay wrap](../packages/elements/src/overlay.ts#L716)
- The current workspace has the pinned Chromium executable. The configured Playwright WebKit executable is absent, and no system WebKit runner was found. The Chromium probe simulates only the CSSOM signal, so actual floor measurement remains a prerequisite for resolving the verification request.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #71 | Issue | In scope | Determine whether the shipped dialog and drawer wrap correctly in the closed-details branch at the stated engine floor. |
| #57 and PR #64 | Closed issue and landed op | Prerequisite | Own the existing Chromium fix, shared keyboard rows and the recorded WebKit risk. |
| #16 and PR #47 | Landed mission | Context | Define the shared overlay focus-cycle behavior and existing runnable scenario harness. |
| #13 and PR #77 | Landed mission | Context | Its disclosure work exposed the underlying closed-details focus case. |
| #69 and #70 | Open issues | Out of scope | The same historical op also touched icon naming, which has different code and observable behavior. |
| #86 and PR #108 | Active popover work | Out of scope | The active PR lists no changed focusable, dialog or drawer paths. |
| #1 | Release epic | Context | The patch retains the package engine floor and carries no public interface change. |

## Decision

**Op, PATCH if a product change is needed.** The outstanding question is a bounded compatibility check on one branch of the shared focus walk. The expected behavior is already specified. A hidden non-summary descendant contributes no candidate, and open or visible summary content remains available. A confirmed fix can stay in the overlay's shared focus walk with the existing scenarios and a package patch note. A passing result needs an exact-engine verification record.

## Scope

- Obtain WebKit 17.4 or an explicitly verified matching WebKit build. Run the existing dialog and drawer cases in both directions, including direct opaque `display: contents`, wrapped opaque content, plain links, and the open control. Record the tested browser build and the observed focus sequences. Include first-summary descendants as a control if adding a semantic fallback.
- If the floor case fails, write an assertion-level red before changing production code. Keep a small repeatable witness for absent pseudo-element support that the existing Chromium mutation project can reach. Check the first summary, open panels, ordinary rendered opaque hosts and nested details if a local fallback could affect them. Re-run the exact floor cases on the candidate.
- Keep the required CI matrix and published surface. A broader WebKit rollout, browser dependency updates and unrelated overlay changes are separate scope.

## Risks and open questions

- A modern WebKit result or the Chromium simulation cannot establish the published 17.4 floor behavior. If the actual floor stays unavailable, record that specific blocker and leave the verification issue open.
- An unconditional ancestor rejection would hide the visible first summary or its descendants. A check using only the opaque host's absence of a layout box would also remove a rendered `display: contents` host from an open panel. Preserve both controls if a fallback is needed.

## What would change this decision

An independently verified 17.4 result for the same dialog and drawer behavior would settle the check. If the rows pass, record that result without an implementation change. If the repro requires a wider overlay focus model or persistent cross-engine infrastructure, triage that wider change separately.
