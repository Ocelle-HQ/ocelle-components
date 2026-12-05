# T004 hosted Mutation after the mirrored mixed-fix workflow case

GitHub Actions run 47520842738 attempt 1 tested PR #149 head 24c45a96faf28400a5589772d3ce84fa8b9ccaaa at synthetic checkout 9dfba0a8d96a5c61fa9d078751d016a0677e0e6b and tree 152177742716e416709afe8b9db0a9e8a42bea0c. Ordered parents are bba4a28db59585c8eebb9ee4ab8c306666359428 and the PR head. The stock plan succeeded. Of 16 shards, 6 passed, 10 failed, and 0 were cancelled. The required aggregate reported a successful plan and failed shards, then exited 1. [Mutation aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47520842738/job/145679094994)

The 16 native summaries report 1,040 changed mutation entries and 116 findings, comprising 90 Survived and 26 NoCoverage. They separately report 107 timeouts, 164 compile errors and 3 equivalence records. The [exact census](pr149-mirrored-mixed-fix-mutation-census.json) retains selectors, official job IDs, typed comparisons and decoded-log SHA-256 digests. The private raw custody manifest SHA-256 is `ba0188e9cac7bf2b5090ef587229c8d7fe8a103b692cf8d04fffc70beb04c0ae`.

The 16 comparable native selectors match the preceding exact 735 run, and the synthetic diff only changes the story phase test. Findings changed from 124 to 116, Survived from 98 to 90, NoCoverage from 26 to 26, and timeouts from 66 to 107. 16 removed finding records match new timeout text and 9 new finding records match former timeout text, by printed path, line, mutator and replacement. The typed comparison does not establish mutation IDs or kills. [Prior exact run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47518486766)

- Row 4 on `gates/bin/story-evidence.ts:576-605` changed from 6 to 5 findings and 0 to 1 timeouts. [Exact shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47520842738/job/145676779944)
- Row 5 on `gates/bin/story-evidence.ts:606-635` changed from 14 to 17 findings and 11 to 8 timeouts. [Exact shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47520842738/job/145676779948)
- Row 6 on `gates/bin/story-evidence.ts:636-665` changed from 12 to 15 findings and 4 to 1 timeouts. [Exact shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47520842738/job/145676779932)
- Row 8 on `gates/bin/story-evidence.ts:696-725` changed from 27 to 15 findings and 1 to 15 timeouts. [Exact shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47520842738/job/145676779911)
- Row 11 on `gates/bin/story-evidence.ts:935-1050` changed from 6 to 5 findings and 0 to 0 timeouts. [Exact shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47520842738/job/145676780025)

The required Mutation gate remains red. Phase, fold and landing approval remain pending.
