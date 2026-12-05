# T024 hosted Mutation result for the upload window boundaries

[GitHub Actions run 47511835995](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47511835995), attempt 1, ran exact PR head `5bae38ffcc870170c2c62666f1d21b9f978c64c6` with synthetic checkout `8f15a9edfe0d2a9b9d3f7a2bc787f3e5c7867633`, tree `780526801150392f7dab180dd354a5de994ffd78` and ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and that PR head. Its only tree change from the previous tested head was two positive receipt chronology cases in the provenance test.

The stock Mutation plan matched all 22 selectors and line counts from run 47509347284. 7 shard jobs succeeded and 15 failed. Required aggregate job 145650733019 reported plan success, shard failure, and exit 1.

| Stock terminal metrics | Prior exact head | Upload window head |
| --- | ---: | ---: |
| changedRows | 1576 | 1576 |
| Survived | 112 | 109 |
| NoCoverage | 4 | 4 |
| Timeout | 10 | 11 |
| CompileError | 460 | 460 |
| zeroEntries | 2 | 2 |

Ordinal 17, `gates/lib/mutation/first-use-provenance.ts:91-120`, moved from 10 to 7 explicit survivor messages. 3 of the three targeted strict-comparison messages were absent in the fresh terminal log. These line 117 comparisons concern upload opening at job start, upload opening and completion in one recorded second, and upload completion at job completion. The ordinal had 78 changed mutants, 25 compile errors, 0 timeouts and 0 zero-mutant entries. These are differences between reported messages. The log does not supply cross-run per-mutant terminal histories.

Selector metrics changed at 10 (Timeout +1), 17 (Survived -3). The census binds provider jobs, selectors, summaries, typed finding differences and decoded-log SHA-256 digests. The bounded excerpts preserve the plan, ordinal 17 and aggregate evidence. Full decoded logs remain in private scratch. [Checksums](raw/SHA256SUMS)

Required hosted Mutation remains failing on this candidate. The earlier passing private local canonical replay is separate evidence.
