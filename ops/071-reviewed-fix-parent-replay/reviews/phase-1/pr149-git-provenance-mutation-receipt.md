# T004 hosted Mutation after the stock Git provenance assertion

GitHub Actions run 47515141233 attempt 1 tested PR #149 head 318c6742eb057228f2bc3027fc5a64eee273c22a at synthetic checkout ab75bff0940d43500b19c41d144e0ed2f96e5f8b and tree 475ad29886bc864f08324dcad49eb3dbe28a8ada. Ordered parents are bba4a28db59585c8eebb9ee4ab8c306666359428 and the PR head. The stock plan succeeded. Of 16 shards, 6 passed, 10 failed, and 0 were cancelled. The required aggregate reported a successful plan and failed shards, then exited 1. [Mutation aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47515141233/job/145661512436)

The 16 native summaries report 1,040 changed mutation entries and 104 findings, comprising 77 Survived and 27 NoCoverage. They separately report 147 timeouts, 164 compile errors and 3 equivalence records. The [exact census](pr149-git-provenance-mutation-census.json) retains selectors, official job IDs, typed comparisons and decoded-log SHA-256 digests. The private raw custody manifest SHA-256 is `d790e09a91339c807ffb6b96c68104e562923321392816fae4f8e79e04c2f828`.

The 16 comparable native selectors match the preceding exact 81b3 run, and the synthetic diff only changes the story replay admission test. Findings changed from 119 to 104, Survived from 92 to 77, NoCoverage from 27 to 27, and timeouts from 112 to 147. 16 removed finding records match new timeout text and 3 new finding records match former timeout text, by printed path, line, mutator and replacement. These comparisons do not distinguish individual mutation IDs or establish kills. [Prior exact run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47512698663)

Row 9 on L726–755 changed from 14 to 12 findings, with 1 and 1 timeouts respectively. At the provenance line L735 the prior run printed 2 finding records and the current run prints 0. Printed timeouts on that line changed from 0 to 0. [Exact shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47515141233/job/145659003419)

This receipt covers hosted Mutation. The required Mutation gate remains red. Phase, fold and landing approval remain pending.
