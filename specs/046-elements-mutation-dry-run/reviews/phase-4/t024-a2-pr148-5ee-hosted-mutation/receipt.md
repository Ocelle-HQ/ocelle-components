# PR #148 exact upload-step selection Mutation comparison

GitHub Actions run 47506919333, attempt 1, ran the exact PR head `5ee87efbea65be3ba54402288ea21b7e2ca964ba` with synthetic checkout `4546774f9b512474d72f05dfb56c308ebcf4212c` over main `bba4a28db59585c8eebb9ee4ab8c306666359428`. Official plan job 145633206939 succeeded with the same 22 selectors and line counts as the preceding descriptor candidate. Seven shards passed and fifteen failed. Required aggregate job 145635290031 reported plan success, shard failure, and exit 1. [Official run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47506919333) · [Aggregate excerpt](raw/official-aggregate-excerpt.log)

| Stock result | Prior d4d2/5b47 | Current 5ee/4546 |
| --- | ---: | ---: |
| Changed-line mutant rows | 1,576 | 1,576 |
| Explicit Survived | 124 | 115 |
| Explicit NoCoverage | 4 | 4 |
| Timeout | 6 | 11 |
| CompileError | 460 | 460 |
| Zero-mutant selector entries | 2 | 2 |
| Successful / failed shards | 7 / 15 | 7 / 15 |

The only difference in the reported finding messages, after removing log timestamps and preserving repeated messages, was in ordinal 17, `gates/lib/mutation/first-use-provenance.ts:91-120`. Its explicit survivors fell from 22 to 13. Eight messages at the step filter on line 111 and one at the match guard on line 113 were absent. No message was added. The selector still failed, with 78 changed rows, 25 compile errors and zero timeouts or no-coverage findings. The other 21 shard finding multisets matched exactly. Ordinals 1 and 10 had four and one more timeouts, respectively. The reports establish these observed differences. They do not identify per-mutant terminal outcomes across runs. [Ordinal 17 excerpt](raw/official-ordinal17-excerpt.log) · [Typed census and original log hashes](raw/mutation-census.json)

All 22 shard logs were joined to provider jobs, exact synthetic checkout, base, and stock selector command. Original decoded logs remain in private scratch. The archive retains their digests, exact terminal summaries, the full stock plan, provider status and bounded excerpts. The preceding local canonical archive remains scoped to its exact candidate. Required hosted Mutation remains failing. [Raw checksums](raw/SHA256SUMS)
