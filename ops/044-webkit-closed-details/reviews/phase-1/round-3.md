---
phase: 1
round: 3
verdict: approved
base: b02181df321238a96421db44b263cb4034b2bbd4
head: ae8f6df79e5cabc9e949d6c1a81f7c0ede5cd506
tdd_check: pass
---

# Phase 1 review, round 3

## Findings

No blocking findings or notes.

## Test quality

The signed test-only `2c8e9f8f31408a8ce2b766ed0e1eb4344fc8fb0d` witness first establishes a closed details, computed `auto`, a rendered and hit-tested link, and one open modal. It then asserts the same link's identity in the flat and ordered lists from both the disclosure and overlay roots and the full trusted Tab and Shift+Tab paths. Both overlay tests reach the focus assertion on the fix base and fail there because the panel link is omitted. The retained test file is identical to that test-only commit. The `visible` witness and its hidden and open controls still use real CSSOM. The WebKit simulation overrides only the precise pseudo-element style read, separately reproduces the measured positive closed-link visibility read, and restores the browser function. The nested and first-summary controls and the scroll-container witness retain their behavioral assertions. [Round 2 red](red-fix-2.log)

The canonical TDD report is `pass` at `1ec8b91094dd3efb08cabe602acce14e74951210`. I compared that tree to the review head. Only the six replay artifacts differ, so the source, tests and runner inputs are identical. The canonical replay records three intended phase assertions and two assertions for each fix, reproduces each on the corresponding base with the final test tree, and exits 0 on the candidate. No suites are deferred. [Canonical TDD report](tdd-check.json)

I verified the archived Stryker JSON's embedded `focusable.ts` hashes to candidate blob `3a91b0a1848a4bd36e7cf4d64e5ae7b02778484f`. The controlled run exited 0 with 20 killed and 12 compile errors. It records zero survivors, timeouts and uncovered mutants. The `visible` and `auto` comparison removals are killed by their corresponding real paint witnesses. Both changes that allow an empty signal are killed by the omitted-signal witness, and the recursion change is killed by the existing overflowing-container assertion. Full hosted Mutation remains required. [Mutation evidence](../../verification.md#review-round-2--painted-panels-using-auto)

## Checks run

- Compared the archived rows against their expected focus and modal objects and checked the diagnostics and bundle identity directly. The pinned Linux x64 WebKit 17.4 runtime, revision 1992 through Playwright Core 1.43.1, has 64 of 64 passing rows, with all 64 case records identical to the previous corrected bundle. Its shipped baseline has 58 of 64 passing rows. The WebKit archive records no support for the pseudo-element selector. Both corrected browser archives name the measured bundle SHA-256 `d28bdeddd45973b027dd10680ef6c1390937629e7b57f01ff7fd15ef88dbcd0c`. [Runtime and baseline](floor-baseline.md) · [Candidate verification](../../verification.md#review-round-2--painted-panels-using-auto)
- Confirmed all 16 archived strict-CSP Chromium 156.0.8078.4 rows pass, with zero CSP violations, out-of-fixture requests, failed requests or console messages. The prior bundle passed the 12 hidden, `visible` and open controls and missed all four painted `auto` rows. The corrected bundle reaches the actual panel link first from Summary with Tab and from Close with Shift+Tab in both overlays and themes. The focused Chromium log records 127 passing tests across five files. The candidate record also reports repository typecheck and scoped source and test ESLint passing. [Candidate verification](../../verification.md#review-round-2--painted-panels-using-auto)
- Repeated the affected Plants listing on the phase base. It exited 0 and matched all 21 recorded selections out of 326, with zero judged. Full hosted Plants remains required. [Plants receipt](plants.md)

## Earlier findings

R2-01 is resolved. The shared walker uses the exact details pseudo-element result at both recursion and root entry. `visible` and `auto` follow ordinary traversal and its unchanged rendered, disabled, hidden and inert checks. Hidden, empty and unrecognized results use the first direct summary. Open details, the ordinary opaque-host path and the shared overlay entry retain their existing behavior. The normal dialog and drawer routes are covered by the trusted keyboard rows. [Visibility branch](../../../../packages/elements/src/focusable.ts#L123) · [Shared overlay entry](../../../../packages/elements/src/overlay.ts#L713)
