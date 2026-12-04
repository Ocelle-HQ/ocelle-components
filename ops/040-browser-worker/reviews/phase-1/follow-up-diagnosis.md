# Follow-up diagnosis for #97

## Exact hosted comparisons

Compared attempt 1 of three failed PR #120 runs with the final green PR #120 run and the green PR #123 run. For each run, the plan and the result for its Chromium list-detail assignment identify the same tested merge revision. Each result reports every assigned project/file identity exactly once, with no unexpected identities and no runner errors. All five report 55 passed and zero pending list-detail cases.

| Run | Tested merge | Plan / result artifact IDs | Assigned and reported | Required Unit tests |
| --- | --- | --- | --- | --- |
| [PR #120, 47145585708](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47145585708) | `e6ee65b8faa1e91b4773afe77178ba81ca8975e0` | `15746147922` / `15746498892` | Shard 3, 75/75 | Failed |
| [PR #120, 46911811623](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46911811623) | `9f11867cd6ed402e43bddb4b20ac1e0ef1426f90` | `15620147215` / `15623609509` | Shard 3, 73/73 | Failed |
| [PR #120, 46908942623](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46908942623) | `4fd58d938946f618e74b8529b4a49c2df098ec82` | `15619179470` / `15623476931` | Shard 3, 73/73 | Failed |
| [PR #120, 47235399789](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47235399789) | `268187553b9859ee2d18b8da33f2f2077a611cb8` | `15788992041` / `15789397322` | Shard 5, 67/67 | Passed |
| [PR #123, 47245507021](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47245507021) | `6173b7389baebe9c3f1c35e6fcfe604916d7ccd0` | `15794765234` / `15794258317` | Shard 5, 67/67 | Passed |

In all three failed runs, job logs identify failures in shards 0, 1 and 2 for `gates/test/integration/visual-findings.test.ts`, `gates/test/integration/visual.test.ts` and `gates/test/integration/visual-capture.test.ts`, respectively. Run 46911811623 also reports a failure in `storybook/test/integration/workflow-studio.test.ts` on shard 5. Its passing shard 3 accounts for all Chromium list-detail work. These failures have a different signature from the historical interruption, when the list-detail result had 18 passed and 37 pending cases, one runner error and seven omitted file identities. [Original diagnosis](notes.md) · [Additional failed shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46911811623/job/143569374675)

## Extended local replays at the historical tested merge

Both replays used the pinned tools at `a058cc842c839cd21a777cc491020e23c40ecb69` and retained browser pool and API diagnostics. The full replay ran `node gates/bin/test-shards.ts run <artifact-15050801064-plan> 4 <result>` with all 68 historical shard assignments. The outer 1,500-second limit expired with exit 124 during `form-input.test.ts`. The log had yet to reach list-detail and no result was emitted.

The second replay kept the exact ordered `elements (chromium)` subset of historical shard 4, using the existing `historical-chromium-plan.json` as shard 0. The result, `historical-chromium-extended-result.json`, has the historical revision and reports 27/27 expected identities with zero duplicate, unexpected or missing files. All 55 list-detail cases and all seven originally omitted Chromium files passed. List-detail took about 45.45 seconds and the result reports zero runner errors. The invocation exited 1 because `form-input.test.ts` was the only failed file. It completed 55 of 60 cases successfully and reported five assertion failures covering announcement checks and timing, with zero pending cases.

The local scratch evidence is under `/workspace/work/ocelle-97-diagnosis`. The full and Chromium browser logs are `historical-shard-extended.log` and `historical-chromium-extended.log`. The Chromium plan SHA-256 is `a4cf546d92a2e179e8bdfb1d1ea7588b4562313dcdaed44343e6fcd57fc412b9`. Its result SHA-256 is `3e3293762bbe3538e57e65a9ed7edeb112913175bd822f31f964a5675a7bbd39`.

## Status

The complete local Chromium-only group did not reproduce the interruption. The full replay timed out before the original boundary, so the role of the co-located projects remains unresolved. The five hosted comparisons confirm completion on those exact merges but provide no browser cause for the historical stop. T002–T004 remain open. A recurrence with the corresponding plan, result and browser diagnostics is still needed to identify a mechanism for the regression and repair.

## Same-image passing control

Passing job `139349153655` and failing jobs `139413394195` and `139244638603` used runner 2.338.2 and Ubuntu image `20261116.376.1`. The workflow, gate, package and Storybook trees, pinned tool inputs, and exact 68-file plans match. All three ran the same 27 Chromium files and the adjacent `story-redaction.test.ts`. All three emitted the same three Lit dependency prebundle warnings roughly 433–436 seconds into the test step. The passing run reports 3,910 tests across 68 files and uploaded artifact `15044166310`. The two failures emitted the same generic inventory error about 198 seconds after the warning. The matching passing run rules out the warnings and the assignment list alone as sufficient explanations. [Passing shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45654905576/job/139349153655) · [Failing shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45673036035/job/139413394195)

Both failures reported 60 completed files, one pending list-detail file and seven missing Chromium file results. List-detail reached US3-9 and left 37 cases pending, with US3-10 first. No evidence establishes that US3-10 started or that a browser process exited. A matching comparison would keep the exact 27 Chromium files, runtime pins, browser pool and worker counts, then add only the real `story-redaction` work. Record actual execution overlap, nested pool errors, renderer exit or disconnect, and the final inventory. Require the same 18 passed and 37 pending fingerprint plus an attributable cause before changing production or test-runner behavior.
