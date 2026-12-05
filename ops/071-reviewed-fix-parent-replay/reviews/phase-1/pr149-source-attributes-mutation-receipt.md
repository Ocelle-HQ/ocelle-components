# T004 hosted Mutation after the source-attributes custody test

GitHub Actions run 47508920940 attempt 1 tested PR #149 head 2b2d85334eb08091accbd1b7bbe77a2436729f0a at synthetic checkout db1b84cad23b607641aa2c399120ebc41a90f758 and tree 1f8126e2219988b2c77237834e504f0fbc3f0f23. Ordered parents are bba4a28db59585c8eebb9ee4ab8c306666359428 and the PR head. The stock plan succeeded. Of 16 shards, 5 passed, 11 failed, and 0 were cancelled. The required aggregate reported a successful plan and failed shards, then exited 1. [Mutation aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47508920940/job/145641953632)

The 16 native summaries report 1,040 changed mutation entries and 133 findings, comprising 106 Survived and 27 NoCoverage. They separately report 96 timeouts, 164 compile errors and 3 equivalence records. The [exact census](pr149-source-attributes-mutation-census.json) retains selectors, official job IDs, typed comparisons and decoded-log SHA-256 digests. The private raw custody manifest SHA-256 is `5898a9b181cc41cf57b80064fbd0ae770439177e6008e5ecc1af3123d17bc675`.

The 16 comparable native selectors match the preceding exact 87a run, and the synthetic diff only changes the admission test. Findings changed from 152 to 133, Survived from 125 to 106, NoCoverage from 27 to 27, and timeouts from 112 to 96. 20 removed finding records match new timeout text and 4 new finding records match former timeout text, by printed path, line, mutator and replacement. These comparisons do not distinguish individual mutation IDs or establish kills. [Prior exact run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47506298107)

Row 7 on the source-custody guard lines 695–696 prints 3 prior finding records and 2 current records. Printed timeouts on those lines change from 4 to 5. [Exact shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47508920940/job/145639603007)

Row 8 on the source-custody guard lines 697–700 prints 9 prior finding records and 1 current records. Printed timeouts on those lines change from 0 to 5. [Exact shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47508920940/job/145639603086)

At L697 the prior three survivors are absent, with the empty-arrow replacement appearing as a same-text timeout. At L698 the prior false conditional survivor is absent and the current shard prints no same-line timeout. The L696 false conditional remains a timeout, while L699 still reports an empty-string survivor. These are native printed observations.

Decoder row 13 reports zero findings in both runs. Its timeout count changed from 36 to 1 on the same selector and source.

This receipt covers hosted Mutation. The required Mutation gate remains red. Phase, fold and landing approval remain pending.
