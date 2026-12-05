# PR #148 exact ZIP metadata Mutation comparison

GitHub Actions run 47499850043, attempt 1, ran the exact PR head `e3fe4e94ff3a962d1afbc47938d696dbba534255` with synthetic checkout `832c76f95aabfcc156abfe21e6f08ff3aee5535d` over main `bba4a28db59585c8eebb9ee4ab8c306666359428`. Official plan job 145611174492 succeeded with the same 22 selectors and line counts as the preceding timestamp candidate. Seven shards passed and fifteen failed. Required aggregate job 145613486002 reported plan success, shard failure, and exit 1. [Official run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47499850043) · [Aggregate excerpt](raw/official-aggregate-excerpt.log)

| Stock result | Prior f05/6581 | Current e3/832c |
| --- | ---: | ---: |
| Changed-line mutant rows | 1,576 | 1,576 |
| Explicit Survived | 180 | 148 |
| Explicit NoCoverage | 4 | 4 |
| Timeout | 11 | 14 |
| CompileError | 460 | 460 |
| Zero-mutant selector entries | 2 | 2 |
| Successful / failed shards | 7 / 15 | 7 / 15 |

The only difference in the reported finding messages, after removing log timestamps and preserving repeated messages, was in ordinal 20, `gates/lib/mutation/first-use-provenance.ts:181-210`. Its explicit survivors fell from 79 to 47. Thirty-two messages on lines 190, 191, 194, 195 and 196 were absent and no message was added. The selector still failed, with 154 changed rows, five compile errors and zero timeouts or no-coverage findings. The other 21 shard finding sets matched exactly. Ordinals 3 and 10 had two and one additional timeouts, respectively. These are native report comparisons, whose text does not identify individual mutant outcomes across runs. [Ordinal 20 excerpt](raw/official-ordinal20-excerpt.log) · [Typed census and original log hashes](raw/mutation-census.json)

All 22 shard logs were joined to provider jobs, exact synthetic checkout, base, and stock selector command. Original decoded logs remain in private scratch. The archive retains their digests, exact terminal summaries, the full stock plan, provider status and bounded excerpts. The preceding local canonical archive remains scoped to its exact candidate. Required hosted Mutation is still failing. [Raw checksums](raw/SHA256SUMS)
