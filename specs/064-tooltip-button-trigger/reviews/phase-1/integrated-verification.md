# Phase 1 ownership and upgrade verification

[Run 49184872154](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49184872154) built commit `7a4fb0cf366be3abfdff18b9d6c6fb8562d68153` from main `7d2285ad070a8eb1aed64b80191d077f3ec2ba3f` and head `846468892cd43731702e9d499b120ebfc579991a`. Only pnpm-lock.yaml differs between head and merge. The checked-in replay uses the head’s integrated upstream `f99bd33fc892b8f51a118c80c3ef43ad9e4d18a6`. The cold replay on the test merge changed only replay-upstream.sha to pin the new main. Both reproduced the original 34 and follow-up two assertions and their respective final-test overlays, with all nine files green on current code.

The [six Unit shards](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49184872154/job/151315941606) and the plan were downloaded and checked against their GitHub SHA-256 digests. The repository’s verifyTestShards accepted 15,935 tests in 465 files on the merge revision. The following files are relative to packages/elements/test.

| Project | File | Shard | Passed |
| --- | --- | --- | --- |
| elements (chromium) | tooltip.test.ts | 5 | 136 |
| elements (chromium) | tooltip-upgrade.test.ts | 2 | 3 |
| elements (chromium) | tooltip-upgrade-button-first.test.ts | 1 | 1 |
| elements (chromium) | tooltip-no-popover.test.ts | 0 | 1 |
| elements (chromium) | entry-button.test.ts | 5 | 1 |
| elements (chromium) | entry-tooltip.test.ts | 3 | 1 |
| elements-touch (chromium) | tooltip.touch.test.ts | 1 | 2 |
| elements-browser | browser/tooltip.test.ts | 2 | 125 |
| elements-browser | browser/tooltip.touch.test.ts | 5 | 2 |

The strict-CSP entry-order cases compared the actual response policy and same-origin request set with the fixture inventory. The compiled scenarios reported no request failures, unexpected requests, policy violations, console or page errors. Both entry orders preserve the original constructor and assigned trigger. The rendered references, name and description are checked on the actual native control and enclosing accessibility tree.

The [earlier run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49180912591/job/151293454451) exposed a surviving deletion of the observer disconnect at ocelle-tooltip.ts line 443. The new test releases the real contribution, stages pending readiness and adds a comment without changing assignment. With the call removed, a stale observer restored the span early. With it present, the authored references remain alone until publication. All five ownership guards passed after restoration. Focused Stryker on lines 431–460 then killed all 22 runnable mutants with ten compile errors and no timeout.

The earlier test setup ran the actual upgrade outside a test. Moving it into a shared promise started by the first selected test kept each of the three cases independently runnable. On the same 139-test probe of the two helper files, static mutants fell from 66 to zero. Stryker killed 70 of 83, with 13 compile errors. No required configuration, selector or threshold changed.

## Scoped Mutation

The phase-base plan includes unrelated changes merged from main. All five phase source files are identical between the phase base and main, including absent files. Filtering the phase-base plan to these files yields the same file ranges as the required run. Only their grouping differs. In required plan order, each job checked out the exact integrated candidate, passed 4,330 baseline tests and reported zero survivors, timeouts, zero-mutant entries or equivalent records.

| Job order | Mutation job | Mutants | Compile errors |
| --- | --- | --- | --- |
| 1 | [151306234500](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49184872154/job/151306234500) | 47 | 8 |
| 2 | [151306234575](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49184872154/job/151306234575) | 40 | 17 |
| 3 | [151306234529](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49184872154/job/151306234529) | 71 | 25 |
| 4 | [151306234539](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49184872154/job/151306234539) | 32 | 10 |
| 5 | [151306234498](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49184872154/job/151306234498) | 19 | 7 |
| 6 | [151306234523](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49184872154/job/151306234523) | 10 | 7 |
| 7 | [151306234545](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49184872154/job/151306234545) | 42 | 3 |

All 19 required checks and [Sonar](https://github.com/Ocelle-HQ/ocelle-components/runs/151306550830) passed. This is the Phase 1 checkpoint. Phase 2 and the final post-fold candidate need fresh verification.

## Round 2 after R1-01

[Run 49190884281](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49190884281) passed all 19 required checks and [Sonar](https://github.com/Ocelle-HQ/ocelle-components/runs/151325893871). The tested merge `57ac26269ec87a58441817e4b1d370c5ac09e148` has parents `7d2285ad070a8eb1aed64b80191d077f3ec2ba3f` and `f772887d6a047901d087162374bc38901514b281`. Only pnpm-lock.yaml differs from the head. Verified both parents against live refs and checkout logs. The PR metadata comparison base still identifies f99bd33fc.

The head replay and the cold integrated replay with only replay-upstream.sha pinned to the new main both passed. The two new assertions reproduced at fix-2 and on the corresponding final overlay. The original 34 and first two follow-up failures still reproduced. All nine current files passed. The [Unit aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49190884281/job/151336720201) passed and verifyTestShards accepted 15,939 tests in 465 files against the merge SHA after verification of the plan and all six artifact digests. The table above retains its project, path and shard assignments. The built tooltip file now passes 126 tests and the source tooltip file 139. Both exercise the trusted slot event, original button and newly attached span while the bubble remains painted.

Each required Mutation job passed 4,333 initial tests. The historic phase and main plans retain the same 11 selectors for the five feature files. There were no survivors, timeouts, zero-mutant entries or equivalent records.

| Job order | Mutation job | Mutants | Compile errors |
| --- | --- | --- | --- |
| 1 | [151325665108](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49190884281/job/151325665108) | 47 | 8 |
| 2 | [151325665071](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49190884281/job/151325665071) | 40 | 17 |
| 3 | [151325665058](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49190884281/job/151325665058) | 74 | 26 |
| 4 | [151325665086](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49190884281/job/151325665086) | 38 | 11 |
| 5 | [151325665072](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49190884281/job/151325665072) | 18 | 4 |
| 6 | [151325665029](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49190884281/job/151325665029) | 17 | 10 |
| 7 | [151325665123](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49190884281/job/151325665123) | 42 | 3 |
