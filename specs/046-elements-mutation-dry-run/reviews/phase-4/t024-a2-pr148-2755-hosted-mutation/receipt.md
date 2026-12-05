# T024 hosted Mutation result for direct job-log fallback statuses

[GitHub Actions run 47519846028](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47519846028), attempt 1, ran exact PR head `2755a2a2c239354b1df5b4934a4a2a77a39b75f2` with synthetic checkout `09822b5360f3ac0069cb29c973dd28e1794db254`, tree `7566980fc52106c70236a622cb6f58b3026a9f3f` and ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and that PR head. Its only tree change from the previous tested head was two in-memory job-log fallback cases for HTTP 404 and 410. The original 403 witness remains intact.

The stock Mutation plan matched all 22 selectors and line counts from run 47517592970. 7 shard jobs succeeded and 15 failed. Required aggregate job 145676072006 reported plan success, shard failure, and exit 1.

| Stock terminal metrics | Prior exact head | Fallback-status head |
| --- | ---: | ---: |
| changedRows | 1572 | 1572 |
| Survived | 107 | 107 |
| NoCoverage | 2 | 2 |
| Timeout | 11 | 7 |
| CompileError | 459 | 459 |
| zeroEntries | 2 | 2 |

Ordinal 4, `gates/lib/mutation/first-use-actions.ts:91-120`, reported 5 survivors and 0 no-coverage findings, compared with 5 and 0 previously. The ordinal reported 41 changed mutants, 17 compile errors, 0 timeouts and 0 zero-mutant entries. Finding comparisons remove log timestamps and preserve message multiplicity.

Selector metrics changed at 1 (Timeout -2), 10 (Timeout -2). Typed finding changes appeared at no selectors. The census binds provider jobs, selectors, summaries, typed finding differences and decoded-log SHA-256 digests. The bounded excerpts preserve the plan, ordinal 4 and aggregate evidence. Full decoded logs remain in private scratch. [Checksums](raw/SHA256SUMS)

Required hosted Mutation remains failing on this candidate. The earlier passing private local canonical replay is separate evidence.
