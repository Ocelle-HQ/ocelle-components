---
phase: 1
round: 2
verdict: changes_requested
base: b02181df321238a96421db44b263cb4034b2bbd4
head: 38d9ed820cb32f47cedf626b94f1c4ff28289432
tdd_check: pass
---

# Phase 1 review, round 2

## Findings

| ID | Severity | Where | Finding | Required change |
|---|---|---|---|---|
| R2-01 | blocking | `packages/elements/src/focusable.ts:123–128`, `:193`, `:208` | A closed details panel rendered through `content-visibility: auto` loses an existing keyboard stop. The phase base reached the painted link first from Summary with Tab and from Close with Shift+Tab. The candidate wraps to Close and Summary respectively. Both the dialog and the drawer reproduce the regression while the link remains rendered and hit-testable. | Preserve native traversal for the painted `auto` case in both directions and both overlays. Retain a red-first painted `auto` witness, the fix for `visible`, and the first-summary fallback for hidden panels and the missing WebKit signal. |

To reproduce, use the built strict-CSP fixture described in [verification.md](../../verification.md). Use `#details::details-content { content-visibility: auto; }` on the closed disclosure. Wait for the modal to finish opening. In pinned Chromium 156.0.8078.4, `details.open` stays false, computed pseudo-element content visibility is `auto`, `link.checkVisibility({ contentVisibilityAuto: true })` returns true, and the center hit reaches the link on both builds. Each run retains one open modal and records clean CSP, request and console diagnostics.

| Trusted keys and initial focus | Phase-base path, both overlays | Candidate path, both overlays |
|---|---|---|
| Tab from `summary` | `panel-link dlg[button] b1 summary panel-link` | `dlg[button] b1 summary dlg[button] b1` |
| Shift+Tab from `dlg[button]` | `panel-link summary b1 dlg[button] panel-link` | `summary b1 dlg[button] summary b1` |

The tested phase-base bundle SHA-256 is `cadb272fc6ceae6fbcdd0c2e7080789de1e542974ef19073f09277ff7054870d`. The candidate bundle SHA-256 is `bdd39b6a17f6fae25a57a716b5b94c2bbccea7ac25b1c5dcdc983c3a26aab5cd`, with reviewed `focusable.ts` blob `8b3953a849f79268d58d5c27eedd59a500839944`.

## Test quality

The original test-only red has three located assertion failures. The first fix test-only commit `b2a2c9b817aa141edcc7761274417598b0c2518a` adds two located failures on the fix base, one per overlay. The final test overlay reproduces the original and fix reds on their respective bases. The candidate passes the five retained tests. No retained test changed after the fix red. The author-rendered case establishes actual CSSOM visibility and hit-testing before checking the action identities, complete trusted focus cycles and modal state. The unknown-signal fixture scopes its stub to the exact details pseudo-element and restores the browser function. The nested and opaque controls retain their assertions.

The canonical TDD report passes with tested head `60195fbc3e7f3affece094b8e63bfe76dc9b474a`. The delta to the review head contains five replay artifacts and leaves the source, tests and runner inputs identical. There are no deferred replay suites. [Canonical TDD report](tdd-check.json)

## Checks run

- Independently ran the five retained Chromium tests. All passed. Verified the recorded 125 selected Chromium checks and repository typecheck and scoped source and test lint. Independently probed the painted `visible`, default hidden and painted `auto` states in both built overlays and compared the phase-base and candidate behavior for `auto`.
- Checked the scratch artifacts and bundle hashes against the exact Linux x64 WebKit 17.4, revision 1992, Playwright Core 1.43.1 run. The shipped baseline passed 58 of 64 rows. Both corrected bundles passed all 64, with identical row records, including the first-summary, nested, open and opaque controls. Checked the built Chromium records for both themes. The prior bundle passed 8 of 12 rows and the candidate passed all 12. [Verification receipts](../../verification.md)
- Inspected the controlled Stryker report for the ten changed source lines. It exited 0 and records 17 killed, ten compile errors, and zero survivors, uncovered mutants or timeouts. The new visibility line had four executable mutants killed and one compile error. The recursion line had three mutants killed. The controlled run covers the retained test file. Full hosted Mutation remains required.
- Repeated the affected Plants listing against the recorded base. All 21 selections matched, and the listing judged zero. The original local run was interrupted with exit 143 after 15 cases. Full hosted Plants remains required under the standing CI-first decision. [Plants receipt](plants.md)

## Earlier findings

R1-01 is resolved for the author-rendered `content-visibility: visible` case. The same link is painted and reached in both directions in both real overlays. The fix preserves the exact WebKit floor and default hidden behavior. R2-01 documents the still-missing `auto` behavior.
