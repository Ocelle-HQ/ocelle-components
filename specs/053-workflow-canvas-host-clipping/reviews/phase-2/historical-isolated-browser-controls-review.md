# Historical isolated browser controls

Independent review verified both native exit files and raw Vitest reports. Each isolated run used the ordinary `elements-browser` project on historical revision `e1c305608eec0e970f947f1315d7629bd6557df3` and selected one named row. Neither row failed in isolation.

| Historical observation | Isolated outcome | Raw report SHA-256 |
| --- | --- | --- |
| [Phase 1 Notice](../phase-1/terminal-notice-plant-observation.md) | Exit 0. The US1-11 Notice row in `packages/elements/test/browser/plants.test.ts` passed. Three unselected rows were skipped. | `1ef729d1efa3780b459314cd772a7ff5924cb0ad2a6bd3b6e41a946ae7ba0141` |
| [Phase 2 live motion](terminal-live-motion-observation.md) | Exit 0. The exact reduced-motion viewport and host route row in `packages/elements/test/browser/workflow-canvas.test.ts` passed. The other 114 rows were skipped. | `216a79484ab79afe9f05fdd5544dd0f57f2f7568cfef740c8c771a52b958b0e5` |

The Notice bundle's ten manifest entries match their bytes. The recorded checkout is detached at the exact historical head and tree `79b16554b22318e230f16511d657d17ac9e54345`. Its recorded plant test, global setup and Vitest config blobs match the Git objects. The raw report reaches “empty-state start: the wait ignores the empty state's start turns US1-11 text (startDocument) red” with an empty failure list.

The live-motion launcher created a separate detached checkout at the same exact historical head. Before setup it checked the test, lock and Vitest config bytes against Git blobs `e732be3bb477a5d6c4751c52bb368ef528b2bebc`, `7b883ac9dbdd3866f907a7102f401575bb1f1a69` and `17893af3f8df99853603ce595573c5b5a46fe60d`. Offline setup reports system Chromium at `/usr/bin/chromium`. The raw report reaches “keeps viewport and host route updates direct with reduced motion and retains normal final geometry and focus” with an empty failure list. The worktree was removed after the run. The live-motion JSON records the selected test and result. The launch guard supplies the checkout and blob identity.

The broad historical Phase 1 and Phase 2 outcomes still stand. An isolated pass does not identify either original exception, restore a canonical pass, complete any full gate or establish current-main replay. Keep the two historical failures and these two passing controls as separate evidence.
