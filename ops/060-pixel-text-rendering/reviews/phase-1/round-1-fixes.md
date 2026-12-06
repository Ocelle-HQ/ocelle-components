# Phase 1, round 1 fixes

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R1-01 | fixed | The existing exact browser-command contract failed at its ordinary Unit entry point, with one failure out of 15 tests. The targeted Vitest diff showed `observePixelText` in both received lists and absent from their shared expected list. This expectation maintenance uses the same command before and after, with no additional behavior-red checkpoint. | [Exact test](../../../../gates/test/vitest-config.test.ts#L157) · [Direct local replay scope](test-scope.txt) |

On `b048b84c8daaa22221a7e76826b5eb3c5c45eea9`, the test and registered browser configuration match correction baseline `57021ca15731f3c2c7b28b7b733e6829e8b2aa31`. Running `pnpm run gate:unit-tests --project gates gates/test/vitest-config.test.ts` exited 1 with the expected exact-object failure. After inserting `observePixelText` in sorted order for both projects, the same command exited 0 with all 15 tests in the file passing. Exact equality still covers the command inventories, enabled browser mode, 1280 × 800 viewport and the mouse versus touch settings. Changed-file Test ESLint passed.

The phase's original signed red `779bcff1525e1b50eefb5c9cfb968830f103e292` retains its four assertions. The authenticated hosted RGB receipt for run `47262878553`, attempt `1`, job `144806577402`, retains SHA-256 `3bd35442f22e0e1b46bd70d9609e6baf4659ae8af4db4bab038c9a44de5c9cd6`. The affected Plants listing again selected 326 cases and judged none under CI-first. The orchestrator will record canonical replay of the updated 15-file scope. [Phase red](red-phase.log) · [Hosted receipt](hosted-pixel-text.json) · [Plants record](plants.md)
