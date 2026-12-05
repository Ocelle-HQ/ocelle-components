# PR #148 exact f05 stock Mutation comparison

GitHub Actions CI run 47497445782 attempt 1 used PR head `f05f073d89c92e193c8ce46d46da98ea54bc66fa` and synthetic checkout `658197c3b31ae18c647f44474dd39a56eb0ee1d7` with ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and that PR head. The official Mutation plan job 145603628500 succeeded and emitted the same 22 selectors and line counts as run 47494725018. All shard jobs reached terminal states. The aggregate Mutation testing job 145606020928 failed on the exact candidate.

| Evidence | Prior 8a/607c | Current f05/6581 |
| --- | ---: | ---: |
| Changed-line mutant rows | 1,576 | 1,576 |
| Explicit Survived | 184 | 180 |
| Explicit NoCoverage | 4 | 4 |
| Timeouts | 11 | 11 |
| Compile errors | 460 | 460 |
| Zero-mutant selector entries | 2 | 2 |
| Successful / failed shards | 7 / 15 | 7 / 15 |

The only reported finding multiset change (ignoring log-record timestamps) was in ordinal 16, `gates/lib/mutation/first-use-provenance.ts:61-90`. Four previous timestamp-validation diagnostics were absent and no diagnostic was added. The four comprised one regex at line 64 requiring fractional seconds, two displayed constant-true conditionals at line 66 and one OR replacement at line 66. Two anchor-removal regex diagnostics remained. The other 21 shard finding multisets were identical. The transcript comparison establishes reported display differences and does not establish per-mutant kills or attribution across runs.

The archived census binds each full decoded shard log or exact ordinal-16 excerpt by digest, records native terminal summaries and compares them against the prior captures. The provider job list, stock selectors, ordinal-16 transcript and aggregate excerpts anchor the report. Required Mutation remains failed. The local canonical evidence is recorded separately in the parent and carries no required hosted credit.
