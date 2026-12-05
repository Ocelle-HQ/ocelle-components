# T024 hosted Mutation result for unread job-log response cleanup

[GitHub Actions run 47521840302](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47521840302), attempt 1, ran exact PR head `a96d6b1a4c36e5b517727af88428768d1fbb6ab4` with synthetic checkout `d322858c24e484a1616761a8bc2321620d173ca9`, tree `c187a118ec3d4f3b44eaab3b848ca3d4219a220d` and ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and that PR head. Its only tree change from the previous tested head was two in-memory tests asserting cancellation of unread bodies for partial content and a response advertising an oversized body. The original 403 witness remains intact.

The stock Mutation plan matched all 22 selectors and line counts from run 47519846028. 7 shard jobs succeeded and 15 failed. Required aggregate job 145681977856 reported plan success, shard failure, and exit 1.

| Stock terminal metrics | Prior exact head | Unread-body head |
| --- | ---: | ---: |
| Changed mutants | 1572 | 1572 |
| Explicit survivors | 107 | 105 |
| Explicit no-coverage findings | 2 | 2 |
| Timeouts | 7 | 12 |
| Compile errors | 459 | 459 |
| Zero-mutant selector entries | 2 | 2 |

Ordinal 2, `gates/lib/mutation/first-use-actions.ts:31-60`, reported 2 survivors and 0 no-coverage findings, compared with 4 and 0 previously. The ordinal reported 77 changed mutants, 26 compile errors, 0 timeouts and 0 zero-mutant entries. The prior empty discard block and the disabled response-gate condition were absent from the ordinal 2 terminal findings. The two decimal Content-Length anchoring variants remain. The comparison removes log timestamps and preserves message multiplicity.

Selector metrics changed at 1 (Timeout +4), 2 (Survived -2), 10 (Timeout +1). Typed finding changes appeared at 2. The census binds provider jobs, selectors, summaries, typed finding differences and decoded-log SHA-256 digests. The bounded excerpts preserve the plan, ordinal 2 and aggregate evidence. Full decoded logs remain in private scratch. [Checksums](raw/SHA256SUMS)

Required hosted Mutation remains failing on this candidate. The earlier passing private local canonical replay is separate evidence.
