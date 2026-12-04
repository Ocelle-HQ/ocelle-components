---
phase: 1
round: 1
verdict: changes_requested
base: b02181df321238a96421db44b263cb4034b2bbd4
head: d6d769f5864002ffb1c5a468e3f906ccfaa24fa2
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|---|---|---|---|---|
| R1-01 | blocking | `packages/elements/src/focusable.ts:123–127`, `:192`, `:207` | The unconditional closed-details branch skips a panel link even when the engine reliably reports that author CSS renders it and includes it in native sequential focus. In pinned Chromium, `details::details-content { content-visibility: visible; }` kept the `open` attribute false while the link was painted and natively focusable. With the same strict-CSP fixture and exact recorded bundles, the baseline dialog and drawer both reached the link on Tab from Summary and Shift+Tab from Close. Both candidate overlays skipped the link, wrapping to Close and Summary respectively. The overlays remained modal and fixture diagnostics were clean. | Preserve the eligibility of descendants when the browser reliably exposes the panel. Keep the first-direct-summary fallback for the WebKit 17.4 missing signal and normal closed panels. Add a red-first trusted Chromium case for the rendered closed panel in both directions. Keep the existing exact WebKit floor and rendered summary controls. |

## Test quality

The canonical check fails with three located assertions on test-only commit `55e88247` and on the phase base with the final test overlay, then passes on implementation `a5893863`. The head adds only replay records. The retained test is identical between the signed red and the review head. It checks candidate order, both initial focus targets, the forward and reverse keyboard paths and modal state for both overlays. The direct walk test covers a closed panel without an authored summary, reopening it, and a scroller whose descendant supplies the only stop. No evidence was deferred by the replay.

The changed traversal uses the first direct HTML summary and still walks its visible children. The test covers a hidden second summary and a nested open panel under the closed ancestor, an ordinary open panel, and an ordinary rendered opaque host. The existing flat-tree traversal for open details, slots and shadow roots stays in place. The CSS case above exercises a separate compatibility boundary that the retained rows did not cover.

## Checks run

- Verified the WebKit 17.4 Linux x64 receipts, both browser bundle hashes and the candidate source blob. The baseline passed 58 of 64 rows and the candidate passed 64 of 64 on the recorded runtime. Both overlays' default closed-panel reverse traversal improved, and their visible summary and opaque controls retained the expected paths.
- The three focused Chromium tests passed independently. The separate strict-CSP built Chromium comparison used both exact bundles and reproduced R1-01 in both overlays. The additional pinned native Chromium probe confirmed the CSS-rendered link is a normal sequential stop. The phase records 123 selected source and built Chromium checks and a successful typecheck.
- Verified the targeted Stryker report for the known survivor. All three mutants on line 192 were killed after the scroller witness. Full hosted Mutation is still required.
- The independent affected Plants listing matched all 21 selections and judged none. The earlier local run was stopped with exit 143 after 15 non-container cases. Full hosted Plants remains required under the standing CI-first decision.

## Earlier findings

This is the first review round.
