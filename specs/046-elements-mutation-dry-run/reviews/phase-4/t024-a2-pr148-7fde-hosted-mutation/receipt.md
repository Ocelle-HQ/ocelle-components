# PR #148 exact local ZIP header Mutation comparison

GitHub Actions run 47501826690, attempt 1, ran the exact PR head `7fde5c0bae658a4e336372487b5ca2fc911f4eba` with synthetic checkout `c0d011f533a2fe0f2197620f5f8a77e600a4767f` over main `bba4a28db59585c8eebb9ee4ab8c306666359428`. Official plan job 145617371633 succeeded with the same 22 selectors and line counts as the preceding ZIP metadata candidate. Seven shards passed and fifteen failed. Required aggregate job 145619690555 reported plan success, shard failure, and exit 1. [Official run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47501826690) · [Aggregate excerpt](raw/official-aggregate-excerpt.log)

| Stock result | Prior e3/832c | Current 7fde/c0d0 |
| --- | ---: | ---: |
| Changed-line mutant rows | 1,576 | 1,576 |
| Explicit Survived | 148 | 133 |
| Explicit NoCoverage | 4 | 4 |
| Timeout | 14 | 7 |
| CompileError | 460 | 460 |
| Zero-mutant selector entries | 2 | 2 |
| Successful / failed shards | 7 / 15 | 7 / 15 |

The only difference in the reported finding messages, after removing log timestamps and preserving repeated messages, was in ordinal 20, `gates/lib/mutation/first-use-provenance.ts:181-210`. Its explicit survivors fell from 47 to 32. Fifteen previous messages at the local-header guard were absent and no message was added. The selector still failed, with 154 changed rows, five compile errors and zero timeouts or no-coverage findings. The other 21 shard finding multisets matched exactly. Ordinals 1, 3 and 10 had four, two and one fewer timeouts, respectively. These native summaries and displayed findings establish the observed comparison. They do not identify per-mutant terminal outcomes across runs. [Ordinal 20 excerpt](raw/official-ordinal20-excerpt.log) · [Typed census and original log hashes](raw/mutation-census.json)

All 22 shard logs were joined to provider jobs, exact synthetic checkout, base, and stock selector command. Original decoded logs remain in private scratch. The archive retains their digests, exact terminal summaries, the full stock plan, provider status and bounded excerpts. The preceding local canonical archive remains scoped to its exact candidate. Required hosted Mutation remains failing. [Raw checksums](raw/SHA256SUMS)
