# Settings dialog phase 2 review fixes, round 1

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R1-01 | fixed | [606229896](red-fix-1.log) measured 572 px of excess width at 1920 × 900 with 200% text | [OpenDetail browser test](../../../../storybook/test/integration/settings-dialog.test.ts) and [choice layout](../../../../storybook/stories/settings-dialog.css) |

The two-column threshold is 44rem, which equals 1408 CSS pixels at the tested 200% text size. Below that threshold, the existing stacked layout wraps the choices. At or above 1408 CSS pixels, the new rule wraps the same choices even with the two columns side by side. At normal text size the dialog is capped at 68rem, so it never reaches that upper breakpoint. Both wrapping paths retain the host wrapper’s inline-size limit and both token focus clearances.

The built example passed at 200% text with 1600, 1920 and 2560 CSS pixels in two columns and 320 CSS pixels stacked. Tab reached all seven choices in every case. Their focus rings stayed inside the strip’s inline bounds, and the strip had no excess width and no horizontal offset. At normal size the named scroller still overflowed and Arrow Right changed its offset. All ten settings tests passed.
