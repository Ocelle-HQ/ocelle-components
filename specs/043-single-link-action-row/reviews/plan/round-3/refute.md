# Squad round 3: refute

| ID | Verdict | Kind | Decision | Reason |
|----|---------|------|----------|--------|
| PLAN-FRESH-3-001 | confirmed | fix | - | The README and manifest source document `control` as the icon-and-title part. The slotted leading artwork inherits its color and size token through the wrapper inside that part (`ocelle-action-row.ts:103–105,647` and `icon-slot.ts:60–67`). The Phase 1 contingency preserves position and clicks but does not protect that inheritance. A Chromium 156 probe using the repository's row and slot CSS applied a host `::part(control)` override of RGB(17, 91, 147) and 26 px. Moving the hidden wrapper beside the anchor corrected the name from `Folder S` to `S` but changed the icon to RGB(48, 48, 48) and 16 px while the anchor retained its overridden color. Make preservation of the existing part styling a condition of any fallback and verify host color and icon-size overrides alongside the short-label name and Axe checks in both native modes. |
