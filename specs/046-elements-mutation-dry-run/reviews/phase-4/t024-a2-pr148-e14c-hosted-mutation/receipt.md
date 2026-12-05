# T024 hosted Mutation result for direct job-log outcomes

[GitHub Actions run 47513664102](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47513664102), attempt 1, ran exact PR head `e14c6ce99c56af0c652c61446ea8176a4055b80d` with synthetic checkout `5c7f5b9bd12781eb1d15dd11b0427e52bc12d28a`, tree `9ac3d15dc624b331877bc7a42649842c370c78bb` and ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and that PR head. The only tree change from the previous tested head was in the Actions test file. The change added four direct job-log cases using the in-memory fetch stub.

The stock Mutation plan matched all 22 selectors and line counts from run 47511835995. 7 shard jobs succeeded and 15 failed. Required aggregate job 145656587704 reported plan success, shard failure, and exit 1.

| Stock terminal metrics | Prior exact head | Direct job-log head |
| --- | ---: | ---: |
| changedRows | 1576 | 1576 |
| Survived | 109 | 108 |
| NoCoverage | 4 | 3 |
| Timeout | 11 | 11 |
| CompileError | 460 | 460 |
| zeroEntries | 2 | 2 |

Ordinal 4, `gates/lib/mutation/first-use-actions.ts:91-120`, moved from seven survivors and one no-coverage finding to six survivors and zero no-coverage findings. Two conditional findings at line 101 were absent. The line 108 empty-catch finding changed from `NoCoverage` to `Survived`. This observed result confirms the catch was reached in this run and that its finding still counts. The ordinal had 43 changed mutants, 18 compile errors, 0 timeouts and 0 zero-mutant entries. These are differences between reported messages. The log does not supply cross-run per-mutant terminal histories.

Selector metrics changed at 3 (Timeout +2), 4 (Survived -1, NoCoverage -1), 10 (Timeout -2). The census binds provider jobs, selectors, summaries, typed finding differences and decoded-log SHA-256 digests. The bounded excerpts preserve the plan, ordinal 4 and aggregate evidence. Full decoded logs remain in private scratch. [Checksums](raw/SHA256SUMS)

Required hosted Mutation remains failing on this candidate. The earlier passing private local canonical replay is separate evidence.
