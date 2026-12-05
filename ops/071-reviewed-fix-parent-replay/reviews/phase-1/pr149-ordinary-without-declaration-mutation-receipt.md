# T004 hosted Mutation after the ordinary no-declaration assertion

GitHub Actions run 47518486766 attempt 1 tested PR #149 head 735abe3cebfb52c2f117aed01fb34d6d445b3034 at synthetic checkout 3cde63ec5fa84eae66f113aa0611975404a870ad and tree a60c6f92283ae26bfbbd633f71b9060fdd2dae07. Ordered parents are bba4a28db59585c8eebb9ee4ab8c306666359428 and the PR head. The stock plan succeeded. Of 16 shards, 6 passed, 10 failed, and 0 were cancelled. The required aggregate reported a successful plan and failed shards, then exited 1. [Mutation aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47518486766/job/145671755329)

The 16 native summaries report 1,040 changed mutation entries and 124 findings, comprising 98 Survived and 26 NoCoverage. They separately report 66 timeouts, 164 compile errors and 3 equivalence records. The [exact census](pr149-ordinary-without-declaration-mutation-census.json) retains selectors, official job IDs, typed comparisons and decoded-log SHA-256 digests. The private raw custody manifest SHA-256 is `a4618ddd6cd81b71866ee092264f0440a335ec1a8a6e6c7b79f65b81dfbb91cd`.

The 16 comparable native selectors match the preceding exact c039 run, and the synthetic diff only changes the story replay admission test. Findings changed from 114 to 124, Survived from 87 to 98, NoCoverage from 27 to 26, and timeouts from 115 to 66. 11 removed finding records match new timeout text and 23 new finding records match former timeout text, by printed path, line, mutator and replacement. These comparisons do not distinguish individual mutation IDs or establish kills. [Prior exact run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47516819856)

Row 7 on L666–695 changed from 13 to 9 findings, with 8 and 10 timeouts respectively. At the ordinary admission lines L684–687 the prior run printed 3 finding records and the current run prints 0. Printed timeouts on those lines changed from 4 to 5. [Exact shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47518486766/job/145669418206)

The prior L685 object and Boolean survivors and the L686 NoCoverage record no longer print as findings. The L685 empty object text matches a newly printed timeout, and all four prior L686 timeout texts remain.

This receipt covers hosted Mutation. The required Mutation gate remains red. Phase, fold and landing approval remain pending.
