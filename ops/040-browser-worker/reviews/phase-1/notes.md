# Phase 1 diagnosis — Chromium shard interruption

## Hosted evidence

I compared each run's `unit-test-plan` with its `unit-test-shard-4`. All three plans have the same ordered 68 project/file identities in shard 4. Each receipt uses the same tested merge SHA as its plan.

| Run | Tested merge | Plan / result artifact | Reported files | List-detail cases |
| --- | --- | --- | --- | --- |
| [45673036035](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45673036035) | `a058cc842c839cd21a777cc491020e23c40ecb69` | `15050801064` / `15052135658` | 61 of 68 | 18 passed, 37 pending |
| [45625428767](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45625428767) | `0ac02527108bdb25a5d60b535ea5b94957569313` | `15028128124` / `15029516077` | 61 of 68 | 18 passed, 37 pending |
| [45654905576](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45654905576) | `95e1e3cb6f5d026c77a8cb05d5e9db3d2345dc62` | `15041908675` / `15044166310` | 68 of 68 | 55 passed |

In both failed receipts the last completed case is US3-9 (Frame S, one pane). The first pending case is US3-10 (Frame W, collapse thresholds). The reported sum of completed list-detail test durations is 8.447 s and 8.435 s respectively. Both receipts have empty file errors and one top-level runner error reading `Failed to run the test packages/elements/test/list-detail.test.ts.` Both omit the same seven identities in `elements (chromium)`: `card.test.ts`, `context-sidebar.test.ts`, `drawer-repeated-escape.test.ts`, `empty-state.test.ts`, `entry-button.test.ts`, `entry-context-sidebar.test.ts` and `entry-ocelle-tab-panel.test.ts`. There are no duplicate or unexpected identities. The passing receipt has no runner errors.

The failed job logs both identify runner image `ubuntu-24.04` version `20261116.376.1`. Their shard steps finish after about 631.5 seconds and report the generic old verdict. This time applies to the whole shard and cannot locate the browser failure in time. The passing and latest failing PR heads differ only in a triage Markdown file. [Failed job 139413394195](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45673036035/job/139413394195) · [Failed job 139244638603](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45625428767/job/139244638603)

## Local comparison

Both checkouts passed pinned frozen install. The runs used Node 26.13.0, pnpm 12.16.1, Vitest 5.0.5, Playwright 1.64.1 and its pinned Chromium headless shell. The full affected runs used the respective shard receipts and enabled the existing Vitest browser pool and Chromium GC diagnostics. The local execution environment had four CPU equivalents and a 16 GiB cgroup memory limit. Other verification ran concurrently during parts of the comparison. The environment is distinct from the original hosted runner.

- At `7f37e5fbf2d0e306b64d831a077fd302b77a1058` (current main plus op records), `pnpm exec vitest run --project 'elements (chromium)' packages/elements/test/list-detail.test.ts` completed all 55 tests, exit 0.
- At the exact failed hosted merge `a058cc842c839cd21a777cc491020e23c40ecb69`, the same command with `--testNamePattern 'US3-(9|10):'` completed both selected boundary cases, exit 0. This verifies the two adjacent cases can complete on the historical tree. It omits the prior scenarios and the rest of the shard.
- The exact historical tree completed all 55 list-detail cases in the isolated Chromium file, exit 0. Both 55-case isolated runs took about 45 seconds. The command with a literal `--` before `--project` did not isolate the file locally and was discarded.
- The current required-shard command `node gates/bin/test-shards.ts run <current-plan> 3 <result>` selected the 73-file group from a fresh six-shard plan. Its 310-second outer diagnostic limit expired before the named Chromium project started. It emitted no result. That limit and selection differ from the original hosted failure.
- The exact historical required-shard command `node gates/bin/test-shards.ts run <artifact-plan> 4 <result>` used all 68 ordered identities from artifact `15050801064` on `a058cc84`. Its 450-second outer limit expired while the shard was still executing. The named Chromium project had not started in the captured browser log, and the command emitted no result.
- The same historical shard runner with a plan reduced to the 27 original `elements (chromium)` identities removed the co-located projects as a control. Its outer 260-second limit expired while executing `form-input.test.ts`, before reaching list-detail. The diagnostic emitted no result.
- A second reduced historical plan contained list-detail and exactly the seven omitted Chromium files. With pool and API diagnostics the runner completed the list-detail invocation, advanced through four of the seven later files and was executing card when the 160-second outer limit expired. It emitted no result. This exercises the original failure boundary without reproducing the interruption, under a reduced selection.
- All bounded shard timeouts above exited 124. They provide no pass verdict and no matched reproduction of the hosted interruption. The environment recorded no cgroup out-of-memory kill during these runs.

## What the evidence can establish

The historical result stops inside the named file after 18 completed tests. That rules out a failure before any test in that file had run. The first pending case is a useful diagnostic target. A pending state does not establish that the case itself threw, timed out or initiated the interruption.

Vitest wraps an error in the browser-pool run chain in `Failed to run the test …` with the underlying error as `cause`. The shard serializer in `gates/lib/vitest-run.ts` records the top-level name and message. The two hosted receipts and logs lack the underlying cause and renderer state. A recurrence needs the Vitest browser pool and API diagnostics (the existing `vitest:browser:pool` and `vitest:browser:api` debug namespaces) and the shard plan/result from the same exact run. That evidence can distinguish session disconnect or heartbeat, renderer failure and other causes before changing a test or the runner.

## Phase status

The bounded diagnosis is complete. The hosted interruption did not reproduce with a distinguishable cause in local runs. T002–T004 remain open, with no red test, implementation change or landing candidate. In particular, the passing isolated controls cannot establish a fix for the complete hosted group.
