# Complete ordinary six-file head diagnostic

One native stock Vitest invocation passed all 1,685 cases across six files in 874.38 seconds on private signed head `343b22759dfb4905171f583828d70db47fb9da7f`, tree `c1971e7489f7634688ebe910bea8347e000fecda`. Live main `bba4a28db59585c8eebb9ee4ab8c306666359428` and PR #139 source `1387e580b987f4c4dbfa6b0099fabd6f21cf490e` matched both ordered parents and remained stable from admission through completion. The invocation used the stock configuration, both project selectors, `--maxWorkers=1`, six exact full path arguments and no name filter.

| Stock project | File under `packages/elements/test/` | Passed |
| --- | --- | ---: |
| `elements (chromium)` | `dialog.test.ts` | 398 |
| `elements (chromium)` | `drawer.test.ts` | 441 |
| `elements (chromium)` | `overlay-entry-toggle.test.ts` | 2 |
| `elements-browser` | `browser/dialog.test.ts` | 400 |
| `elements-browser` | `browser/drawer.test.ts` | 442 |
| `elements-browser` | `browser/overlay-entry-toggle.test.ts` | 2 |

The native default reporter confirmed every stock project/file pair and count. The JSON comparator matched 1,285 historical full-name case identities across five files. This corrects the [original plan](post-bba4-six-file-head-plan.md)'s statement about historical exact names. Built Dialog has 400 historical rows and 157 distinct labels because stock Vitest truncates parameterized titles. The 400 native labels matched the historical multiset, preserving multiplicity, and the exact stock-label sequence independently derived from 400 unique full committed-source names. This establishes current registration order without imputing historical full names inside a shared-label group. No report row was skipped, filtered or failed.

The [previous startup failure](post-bba4-six-file-startup-failure.md) remains recorded. The verified retry preserved all 12 immutable packaged source-browser client assets and verified the expected manifest links. Client inventory SHA-256 is `e2af43d25fd545e1fd6e05a01625769430269ecd3f15bdbbde363c2d6d51d4c4`. Its built aggregate had 392,283 bytes and SHA-256 `15d8b9b417f194479423f82e02e337de70339592bf2b593fef720824b4dd03ef`, matching the earlier whole-Drawer sample. Vite emitted three nonterminal optimizeDeps warnings about Lit directive includes. Both projects completed, native and wrapper exits were 0, and the disposable checkout was removed.

The reviewed launcher SHA-256 is `98bbfd4405792876e6ab52cde2d2fc9a17347e267960fc9d2d330078a01fe245`. The native JSON SHA-256 is `e28d18e40000eb0c71180bf2507d5828c600f5540ac9b0a0a02e79479f1fb4d0`. The combined native log SHA-256 is `2c45c56fb0310142c095c639e89a5eb5af1297efce695bbba2edeb416486727f`. The comparison result SHA-256 is `02cbc5e47c37a07bf6c0ec5470b7d99df79eb202014991cc59f24049f761f8cb`. The committed-source Dialog manifest SHA-256 is `74dd4148e30cf8f8a7b0c48a35ab5454719632731022570d9b0786b574cccd19`.

This result establishes the current ordinary committed-head behavior in the named scope. Op 061 T003 and op 069 T005 remain open. Combined historical red, base and head replay, helper compatibility and causal integration, applicable Plants, required CI and independent phase review remain separate. This diagnostic leaves PR #139 and its existing ownership unchanged.
