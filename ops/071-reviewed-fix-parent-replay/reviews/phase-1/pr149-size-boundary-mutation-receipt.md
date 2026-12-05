# T004 hosted Mutation after the inclusive replacement-size test

GitHub Actions run 47510869323 attempt 1 tested PR #149 head 34d8cfb5507ab240e872e0cf2145de600e4fc7c3 at synthetic checkout bec440f5be0f70ea2d0ae539177eea1559b4cecf and tree 6e5516aab1f45539efb62989901216b104a45293. Ordered parents are bba4a28db59585c8eebb9ee4ab8c306666359428 and the PR head. The stock plan succeeded. Of 16 shards, 5 passed, 11 failed, and 0 were cancelled. The required aggregate reported a successful plan and failed shards, then exited 1. [Mutation aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47510869323/job/145648373395)

The 16 native summaries report 1,040 changed mutation entries and 127 findings, comprising 100 Survived and 27 NoCoverage. They separately report 105 timeouts, 164 compile errors and 3 equivalence records. The [exact census](pr149-size-boundary-mutation-census.json) retains selectors, official job IDs, typed comparisons and decoded-log SHA-256 digests. The private raw custody manifest SHA-256 is `b48c6772528850e6eb5c6dccbbe11692bde06835d547a542c5ee10c8797b7ebc`.

The 16 comparable native selectors match the preceding exact 2b2d run, and the synthetic diff only changes the story replay test. Findings changed from 133 to 127, Survived from 106 to 100, NoCoverage from 27 to 27, and timeouts from 96 to 105. 18 removed finding records match new timeout text and 16 new finding records match former timeout text, by printed path, line, mutator and replacement. These comparisons do not distinguish individual mutation IDs or establish kills. [Prior exact run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47508920940)

Row 2 on L342–371 changed from 37 to 33 findings, with 2 and 2 timeouts respectively. At L344, the prior greater-than-or-equal replacement and one of the two false conditional survivor records are absent. One false conditional survivor remains, and neither run prints a timeout at that line. [Exact shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47510869323/job/145645732710)

This receipt covers hosted Mutation. The required Mutation gate remains red. Phase, fold and landing approval remain pending.
