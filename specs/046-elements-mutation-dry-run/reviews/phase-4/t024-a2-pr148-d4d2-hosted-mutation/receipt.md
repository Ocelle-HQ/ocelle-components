# PR #148 exact descriptor placeholder Mutation comparison

GitHub Actions run 47504603130, attempt 1, ran the exact PR head `d4d2b4287046559e420dfdecde300150094efd8d` with synthetic checkout `5b47bcdf3f8d8ba9f696b7d41bb56ecdccf24e72` over main `bba4a28db59585c8eebb9ee4ab8c306666359428`. Official plan job 145625946521 succeeded with the same 22 selectors and line counts as the preceding local-header candidate. Seven shards passed and fifteen failed. Required aggregate job 145628267164 reported plan success, shard failure, and exit 1. [Official run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47504603130) · [Aggregate excerpt](raw/official-aggregate-excerpt.log)

| Stock result | Prior 7fde/c0d0 | Current d4d2/5b47 |
| --- | ---: | ---: |
| Changed-line mutant rows | 1,576 | 1,576 |
| Explicit Survived | 133 | 124 |
| Explicit NoCoverage | 4 | 4 |
| Timeout | 7 | 6 |
| CompileError | 460 | 460 |
| Zero-mutant selector entries | 2 | 2 |
| Successful / failed shards | 7 / 15 | 7 / 15 |

The only difference in the reported finding messages, after removing log timestamps and preserving repeated messages, was in ordinal 20, `gates/lib/mutation/first-use-provenance.ts:181-210`. Its explicit survivors fell from 32 to 23. Nine messages at the descriptor-mode guard on line 210 were absent and no message was added. Three described logical operators involving the local placeholders, and six displayed a constant false condition. The selector still failed, with 154 changed rows, five compile errors and zero timeouts or no-coverage findings. The other 21 shard finding multisets matched exactly. Ordinal 10 had one fewer timeout. The reports establish these observed differences. They do not identify per-mutant terminal outcomes across runs. [Ordinal 20 excerpt](raw/official-ordinal20-excerpt.log) · [Typed census and original log hashes](raw/mutation-census.json)

All 22 shard logs were joined to provider jobs, exact synthetic checkout, base, and stock selector command. Original decoded logs remain in private scratch. The archive retains their digests, exact terminal summaries, the full stock plan, provider status and bounded excerpts. The preceding local canonical archive remains scoped to its exact candidate. Required hosted Mutation remains failing. [Raw checksums](raw/SHA256SUMS)
