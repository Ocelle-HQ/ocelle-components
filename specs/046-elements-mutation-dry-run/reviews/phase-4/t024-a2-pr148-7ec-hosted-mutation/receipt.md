# T024 hosted Mutation result for the valid timestamp tie

[GitHub Actions run 47509347284](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47509347284), attempt 1, ran exact PR head `7ec870c5077359a3c9bded7d3aa9ac16de3a2525` with synthetic checkout `7240e34ce2b4b562024346e5210a9330c782efb2`, tree `b55c766dc8980c4670bdaf54c62f5c21d7f7701b` and ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and that PR head. The only tree change from the previous PR head was the positive timestamp tie case in the provenance test.

The stock Mutation plan matched all 22 selectors and line counts from run 47506919333. Seven shard jobs succeeded and 15 failed. Required aggregate job 145643265849 reported plan success, shard failure, and exit 1.

| Stock terminal metrics | Prior exact head | Timestamp tie head |
| --- | ---: | ---: |
| Changed mutants | 1576 | 1576 |
| Explicit survivors | 115 | 112 |
| Explicit no-coverage findings | 4 | 4 |
| Timeouts | 11 | 10 |
| Compile errors | 460 | 460 |
| Zero-mutant selector entries | 2 | 2 |

Ordinal 17, `gates/lib/mutation/first-use-provenance.ts:91-120`, fell from 13 to 10 explicit survivor messages. Exactly three line 104 messages disappeared, one for each strict comparison substituted for the three inclusive timestamp boundaries exercised by the added test. The remaining typed finding multiset stayed identical after removing log timestamps. Ordinal 17 still reported 78 changed mutants, 25 compile errors, zero timeouts and zero zero-mutant entries. These are differences between reported finding multisets. The log does not supply cross-run per-mutant terminal histories.

Ordinal 10 reported one fewer timeout. The selector counts otherwise matched apart from the three ordinal 17 survivor messages. The full census retains exact provider job joins, stock selectors, per-shard terminal summaries and decoded-log SHA-256 digests. The bounded excerpts preserve the plan, ordinal 17 and aggregate evidence. Full decoded logs remain in private scratch. [Checksums](raw/SHA256SUMS)

Required hosted Mutation remains failing on this candidate. The earlier passing private local canonical replay is separate evidence.
