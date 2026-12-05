# T024 hosted Mutation result for explicit reader fallbacks

[GitHub Actions run 47517592970](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47517592970), attempt 1, ran exact PR head `2cae72a1e5fccbbffe92a47dbbef757cec2ec58c` with synthetic checkout `01e3afe5ac4fa78788369f43de4ada2220fc0b20`, tree `45d19db738f3ce63ac2d8f4be3a2de2ee1210144` and ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and that PR head. Its only tree change from the prior tested head was the two reader fallbacks in the Actions source file.

All 22 stock selectors were retained. Ordinal 9 extended the Actions tail from lines 241–251 to 241–253, and its combined line count changed from 41 to 43. The other 21 stock selectors and line counts matched. 7 shard jobs succeeded and 15 failed. Required aggregate job 145668906910 reported plan success, shard failure, and exit 1.

| Stock terminal metrics | Prior exact head | Reader fallbacks head |
| --- | ---: | ---: |
| Changed mutants | 1576 | 1572 |
| Explicit survivors | 109 | 107 |
| Explicit no-coverage findings | 2 | 2 |
| Timeouts | 11 | 11 |
| Compile errors | 460 | 459 |
| Zero-mutant selector entries | 2 | 2 |

The comparison maps prior finding coordinates onto current coordinates only for unchanged lines in the exact Git diff. Edited ranges keep distinct coordinates. Global matching preserves repeated messages and can match stable identities across shard endpoints. It found 2 missing prior messages and 0 new messages. The prior empty-catch survivor on line 108 was absent after mapping to current line 108. The prior empty-catch survivor on line 124 was absent after mapping to current line 125. The comparison concerns reported finding text and multiplicity. The reports do not establish cross-run per-mutant terminal histories.

The census binds provider jobs, selectors, summaries, typed finding differences and decoded-log SHA-256 digests. The bounded excerpts preserve the plan, both affected selectors and the aggregate. Full decoded logs remain in private scratch. [Checksums](raw/SHA256SUMS)
