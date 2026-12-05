# T004 exact local Phase 1 replay

The reviewed R5 launcher passed the stock Phase 1 replay on head `038e1c7de92566328969d9a4ebf94b1b73cf65a1`, tree `1e499a70b581a9a85c970d48e2100b8b314ca66e`. The report pins historical base `1451b45ba68a5780693d69935e8a87f9c7419fc6`, replay upstream `bba4a28db59585c8eebb9ee4ab8c306666359428`, and projected base `b62855e7cbab770cf24e548e36ebe353b288dfc1`. The stock process and cleanup both exited zero. Stdout matches the report byte for byte and stderr is empty. The report has no problems or deferred CI. [Exact pass evidence](t004-r5-pass/SHA256SUMS)

| Fresh lane | Exact project and file result |
| --- | --- |
| Historical producer `66bcdcac20e1b3bce9e6a233f25bb1080b254616` | Both selected files reached all six signed assertions. |
| Projected base overlaid from exact head | The same two files reached the same six assertions. The overlay receipt binds the projected base checkout identity to the exact app-shell browser test, CSS fixture and top-bar test. |
| Exact head | Both selected files passed. |

The two rows are app-shell in `elements-browser` and top-bar in `elements (chromium)`. Independent review matched project, file, test title, source text, occurrence and source line to the committed producer log. Both red lanes cover light, dark and forced colours. All three raw headers match the report's selected inventory, evidence, input and elapsed time and none resumed. The smallest disk sample was 2,661,666,816 bytes. The local browser was system Chromium 156.0.8078.79. Package cache metadata matched before and after the replay and the supervisor reported no remaining descendants.

The previous R5 attempt reproduced all six historical assertions, then its private worktree hook refused admission for projected base at 2,497,716,224 bytes and head at 2,497,671,168 bytes. Neither reached setup or tests, and the base restore hook was never reached. This is separate from the [R4 restore-hook rejection](t004-current-main-r4-terminal.md). [Exact disk-decline evidence](t004-r5-disk-decline/SHA256SUMS)

T004 still requires the inherited menu and actions evidence, actual changed-source Mutation output, strict CSP, Visual on the required engines, and required CI on the exact candidate, including the Plants aggregate. The replay used a local Chromium allocation. The later mission phases remain open.
