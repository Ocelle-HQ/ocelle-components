# T024 hosted Mutation result for truncated jobs metadata

[GitHub Actions run 47515502809](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47515502809), attempt 1, ran exact PR head `5401b78040fa71cfa1cd4394e4603a8a0c02b978` with synthetic checkout `4f82a86cb652a88fbf56b87db49962311ef5b705`, tree `498590e4d1dfba811a662e445842a5cb00904b1f` and ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and that PR head. Its only tree change from the previous tested head was one Actions test that compares a valid jobs page with truncated JSON in the in-memory fixture.

The stock Mutation plan matched all 22 selectors and line counts from run 47513664102. 7 shard jobs succeeded and 15 failed. Required aggregate job 145662283650 reported plan success, shard failure, and exit 1.

| Stock terminal metrics | Prior exact head | Truncated jobs metadata head |
| --- | ---: | ---: |
| changedRows | 1576 | 1576 |
| Survived | 108 | 109 |
| NoCoverage | 3 | 2 |
| Timeout | 11 | 11 |
| CompileError | 460 | 460 |
| zeroEntries | 2 | 2 |

Ordinal 5, `gates/lib/mutation/first-use-actions.ts:121-150`, reported 4 survivors and 0 no-coverage findings, compared with 3 and 1 previously. The line 124 empty-catch finding changed from NoCoverage to Survived. The test reached the catch and the finding still counts. The ordinal reported 58 changed mutants, 32 compile errors, 0 timeouts and 0 zero-mutant entries. These are differences between reported messages. The log does not supply cross-run per-mutant terminal histories.

Selector metrics changed at 3 (Timeout -2), 5 (Survived +1, NoCoverage -1), 10 (Timeout +2). The census binds provider jobs, selectors, summaries, typed finding differences and decoded-log SHA-256 digests. The bounded excerpts preserve the plan, ordinal 5 and aggregate evidence. Full decoded logs remain in private scratch. [Checksums](raw/SHA256SUMS)

Required hosted Mutation remains failing on this candidate. The earlier passing private local canonical replay is separate evidence.
