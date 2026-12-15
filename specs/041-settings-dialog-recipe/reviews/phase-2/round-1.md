---
phase: 2
round: 1
verdict: changes_requested
base: adcf82cb820eba8717d45f6e3113420aadbf61b4
head: ea9add8a5977765c54f3978b9cc7592ff6345992
tdd_check: pass
---

# Phase 2 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | storybook/stories/settings-dialog.css:103–128 and packages/elements/test/browser/settings-dialog.test.ts:245 | The choice group wraps only when the body is narrower than 44rem. At 200% text a wide desktop can still require horizontal scrolling, contrary to FR-007 and SC-004. | Add a failing wide desktop test at 200% text. Make the choices wrap at enlarged text independently of whether the columns stack. Verify all choices retain visible keyboard focus with no horizontal scrolling and preserve the ordinary wide arrow-key scroller. |

I opened the built OpenDetail example in Chromium at 1920 × 900. I set the root font size to 200% using an adopted stylesheet as in the fixture. The inner scroller had a client width of 1076 and a scroll width of 1648 CSS pixels. Tabbing from the focused heading through the choices moved the horizontal offset from 0 to 217, 428 and 572. I reproduced this after a fresh build. The inner scroller also overflowed at widths of 1600 and 2560. The current wider 200% test uses a width of 1000, which already stacks the layout.

## Test quality

The seven recorded failures replayed against the phase base after positive controls. No red assertion was weakened. The focused run includes the three settings suites, the plant repository test and the Storybook build test. The four deferred suites change only exact aggregate counts. Their unchanged negative assertions and exception inventory remain in place.

## Checks run

- All nine focused settings tests passed, including strict CSP and built Storybook checks. Typecheck, focused ESLint, Stylelint and test lint passed.
- Scoped Mutation on the recipe against the phase base passed with 7067 initial tests, 20 kills, four compile errors, zero timeouts and no survivors or equivalent records.
- The affected Plants list matched all eleven recorded selection lines. The record names the phase base and exit 0.
- [CI for the reviewed head](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49579142988) was pending at review. Before approval verify the corrected candidate's Unit tests plan and shard receipts for the deferred axe, visual, visual-capture and visual-findings suites and the corresponding Accessibility and Visual regression checks.

## Earlier findings

First review.
