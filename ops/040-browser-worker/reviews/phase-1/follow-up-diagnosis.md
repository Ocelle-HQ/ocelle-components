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

## Same-image passing control

Passing job `139349153655` and failing jobs `139413394195` and `139244638603` used runner 2.338.2 and Ubuntu image `20261116.376.1`. The workflow, gate, package and Storybook trees, pinned tool inputs, and exact 68-file plans match. All three ran the same 27 Chromium files and the adjacent `story-redaction.test.ts`. All three emitted the same three Lit dependency prebundle warnings roughly 433–436 seconds into the test step. The passing run reports 3,910 tests across 68 files and uploaded artifact `15044166310`. The two failures emitted the same generic inventory error about 198 seconds after the warning. The matching passing run rules out the warnings and the assignment list alone as sufficient explanations. [Passing shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45654905576/job/139349153655) · [Failing shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45673036035/job/139413394195)

Both failures reported 60 completed files, one pending list-detail file and seven missing Chromium file results. List-detail reached US3-9 and left 37 cases pending, with US3-10 first. The evidence ends before any observed start of US3-10 or browser process exit.

## Matched local Chromium comparison

Both arms used distinct cold checkouts of the historical tested merge `a058cc842c839cd21a777cc491020e23c40ecb69`, tree `1ca675ddc4d67674b756040589e36a8ca434df2f`. The pinned Node 26.13.0, pnpm 12.16.1, Vitest 5.0.5 and Playwright Chromium revision 1248 ran through `node gates/bin/test-shards.ts run <plan> 0 <result>`. Both used the same CPU affinity, configured worker counts and browser diagnostics. The second plan adds only the real `gates-integration` assignment `story-redaction.test.ts` after the same 27 Chromium assignments.

| Arm | Assignments reported | Tests passed | List-detail | Shard duration | Exit |
| --- | --- | --- | --- | --- | --- |
| A, Chromium only | 27/27 | 480 | 55/55 in 28.63 s | 293.474 s | 0 |
| B, Chromium and story-redaction | 28/28 | 495 | 55/55 in 28.39 s | 311.755 s | 0 |

Both arms completed all seven Chromium files omitted from the historical failures, with zero missing, duplicate or unexpected identities, pending cases or runner errors. Chromium file and test identities matched across arms. All 15 story-redaction cases passed in 16.95 s. In arm B, the isolated Node work completed before the Chromium worker started. The comparison covers preceding Node work in the same runner invocation. The logs contain no overlapping Node and Chromium execution, renderer exit or browser disconnect. Neither arm increased the cgroup memory-limit or OOM counters.

The immutable plans, results and diagnostics are in `ab-ready.W6fzV2yN` under the local scratch directory above. Times are UTC.

| Arm | Start to finish on 2026-12-04 | Plan SHA-256 | Result SHA-256 |
| --- | --- | --- | --- |
| A | 07:34:03–07:38:56 | `571a876c5a7486bf8d8dec608aecb79c2b37aab3339462f912bba1eaf2cdf847` | `515331a6a357ce866efe374095a7ca08de769c8eaf2703f48dfe1ec48b396924` |
| B | 07:38:56–07:44:08 | `f833e9a670fffe543030b0dc3808a3effa047230fb393c72c06688b8a0a9bedb` | `cc67974b1d4272b7e47438271fe83a6c79dd139704007230ddce2ec8e1254f94` |

## Status

The five hosted comparisons and the matched local pair completed list-detail. The full historical replay timed out before the original boundary, so the effect of the other co-located projects remains unresolved. T002–T004 remain open. A recurrence with its exact plan, result and browser diagnostics would allow a repair to target the 18 passed and 37 pending fingerprint and an attributable cause.

## Fresh hosted artifact comparison

The six attempt-one pairs below came from the GitHub Actions plan artifact and the result artifact for the assigned `elements (chromium)` shard. Each plan and result agrees on the tested merge SHA. The full assigned and reported `(project, file)` multisets match exactly, with no shard runner errors. All six result files report `packages/elements/test/list-detail.test.ts` passed with 55 passed tests and zero pending tests.

| Run | Tested merge | Plan / result artifact IDs | Shard and reported files | List-detail elapsed |
| --- | --- | --- | --- | --- |
| [PR #140, 47301242728](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47301242728) | `0462ab4c9a532ef7a2d8fcb3923502866ea977b3` | `15824436827` / `15826520498` | 1, 62/62 | 28.242 s |
| [PR #136, 47312209621](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47312209621) | `9f6672928f0bd2f2c58724f36ac3372665c01b80` | `15829572216` / `15830083282` | 1, 65/65 | 28.257 s |
| [PR #127, 47330059316](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47330059316) | `66457352ebbb357a5f82b18ef0edfa97bf542feb` | `15838242828` / `15840006147` | 1, 65/65 | 28.253 s |
| [PR #131, 47365464335](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47365464335) | `28542797d15975d9a38c8637d0a274152b70ddc4` | `15854824526` / `15857128917` | 1, 65/65 | 28.265 s |
| [PR #141, 47365471750](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47365471750) | `c39aab2951f3ee549ffbc36f6ee83139d55b3b42` | `15856861968` / `15858858953` | 1, 66/66 | 28.234 s |
| [PR #142, 47378338706](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47378338706) | `e88e0f80c00de21024295a5b67dc506ca78cd6c0` | `15863810603` / `15865740218` | 2, 65/65 | 28.180 s |

The six current controls all completed the file. The historical interruption remains unresolved. T002–T004 stay open until the original failure is attributable or a recurrence supplies the exact plan, result, and worker exit or disconnect diagnostics.

## PR #131 current-main recheck

[Run 47392623306](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47392623306) attempt 1 records synthetic merge `ddd2a2fc261ca8b9f3354c28f11423746c8670ef` in the plan and the needed result artifacts. The plan assigns Chromium list-detail to shard 1. Its ordered 65 project/file assignments are identical to the earlier passing PR #131 run 47365464335.

| Control | Plan / result IDs | Full inventory | Chromium list-detail | Hosted job elapsed |
| --- | --- | --- | --- | --- |
| [Current shard 1](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47392623306/job/145250047123) | `15871956077` / `15874005719` | 65/65, zero runner errors | 55 passed, zero pending, 28.293 s | 19m 40s |
| [Prior shard 1](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47365464335/job/145154338689) | `15854824526` / `15857128917` | 65/65, zero runner errors | 55 passed, zero pending, 28.265 s | 22m 17s |

The current plan JSON SHA-256 is `591f772e90ecf37978923754cdc00d7f6f6377143f3c274528516d947e0903d8`. The current shard 1 result JSON SHA-256 is `8465d6a210a9d9bb553749fd1e5a7888d21fdb2ceb49db3749e85b846896624f`.

The initially slow [shard 0](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47392623306/job/145250047190) succeeded and artifact `15873966347` accounts for 65/65 assignments with zero runner errors. At 18:24:52 UTC the [shard 2](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47392623306/job/145250047004) test step was still executing after 26m 07s, within the prior successful 28m 08s test step for its identical ordered 67-file inventory. List-detail had completed in shard 1. The #97 historical cause and T002–T004 remain open.

## Post-#30 landing control

[PR #143 run 47398170006](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47398170006), attempt 1, planned Chromium list-detail in shard 1 at synthetic merge `c87562e62db995dcea4930ab837bbbb200f86817`. The plan and [successful shard result](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47398170006/job/145269440417) agree on the revision and all 66 project/file identities. The result has zero runner errors. The affected file passed all 55 tests in 28.244 seconds, with zero pending or file errors. This is the first passing observation here with 66 assigned files. The preceding passing inventories had 65. It supplies no failure to attribute, so T002–T004 remain open.

The GitHub artifact API ZIP digests matched both downloaded archives. Plan artifact `15873712860` JSON SHA-256 `c37b0bacf31dbc3d5123f619094f3591cf7baff4454155388fe1f2027a95f2d5`. Shard result artifact `15878187225` JSON SHA-256 `0685848efa219dde3931c58c730e1674ba7d051e08d8c2b417200ba81f0a8a45`.

## Post-#144 adjacent browser-fixture control

[PR #144 run 47417482310](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47417482310), attempt 1, planned the `elements-browser` fixture file `packages/elements/test/browser/list-detail.test.ts` in shard 2 at synthetic merge `abd5e5051464a01aaef282ef114867a03406b1df`. The plan and [successful shard result](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47417482310/job/145337237774) agree on the revision and the full 70-file project and file assignment multiset. The list-detail file passed all 59 tests in 30.365 seconds, with zero pending or file errors. This is a passing control for the separate built-browser fixture suite. Historical #97 concerns the in-process Chromium project and a different test file.

Both downloaded original ZIPs matched the GitHub artifact API digests. Plan artifact `15885413244` JSON SHA-256 `78909c9d340956155c203b2e8c96bacdf40f8160ee2d0e50543a1c723b51ac7d`. Shard result artifact `15890365152` JSON SHA-256 `ab9677a6b2e0bf6523cb9e7521a175b2c0812a3ff86b01b929becc69a32155d6`.

## Superseded #135 adjacent browser-fixture control

[PR #135 run 47418888131](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47418888131), attempt 1, planned the `elements-browser` fixture file `packages/elements/test/browser/list-detail.test.ts` in shard 2 at synthetic merge `d6b3b5e3df2ca03451339d462c6dc0eaf8c7288f`. The [shard test and upload steps](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47418888131/job/145342151476) succeeded before the refreshed PR superseded the overall workflow. The plan and result agree on the synthetic revision and all 69 selected project and file assignments. The list-detail file passed all 59 tests in 30.512 seconds, with zero pending, file errors, or runner errors. This is a second passing 59-test observation for the separate built-browser fixture suite. The current #135 candidate and #97's historical cause still require separate evidence.

Both original ZIPs matched GitHub's artifact API digests. Plan artifact `15884053716` JSON SHA-256 `efad10e1794f02cff7d5de2b023cb9ba9b9706d242696f12c394a01e014f26d0`. Shard result artifact `15887988394` JSON SHA-256 `55eec6d53a895409b92ea77084fd01131cd6bcd02d326adf12dd0cdcff37240f`.

## PR #132 adjacent browser-fixture control

[PR #132 run 47425821697](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47425821697), attempt 1, selected the `elements-browser` fixture file `packages/elements/test/browser/list-detail.test.ts` in shard 2 at synthetic merge `1aac60e6bb8cd606e6979530aecd6e72b2ec025c`. The [shard test and upload steps](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47425821697/job/145366205487) succeeded. The plan and result agree on all 70 selected project and file assignments. All 59 list-detail cases passed in 32.816 seconds with no pending, file errors, or runner errors. This is a passing control for the separate built-browser fixture suite. The historical #97 file ran in shard 1, recorded below.

Both original ZIPs matched GitHub's artifact API digests. Plan artifact `15888474699` JSON SHA-256 `25a485c13b00e4d4f7d38ffee45422ab516bc050525f828d26b4876b6bd1f52a`. Result artifact `15891769912` JSON SHA-256 `d391442fe1f6b6a63ab6db3fb9071e19faa8989d1b598063a154635ebcf4c5af`.

## PR #132 control for the historical file

The historical #97 failure is `elements (chromium) / packages/elements/test/list-detail.test.ts`. Vitest config runs that project inside Chromium. The similarly named `elements-browser / packages/elements/test/browser/list-detail.test.ts` runs in Node and drives the built fixture through Playwright. The 59-case observations above therefore describe a separate suite.

The original GitHub Actions plan and result for [run 45673036035](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45673036035) match GitHub's published ZIP digests. Both report tested merge `a058cc842c839cd21a777cc491020e23c40ecb69`. Shard 4 planned 68 files and reported 61. All seven missing files were in `elements (chromium)`. The historical list-detail file reported 18 passed and 37 pending. Its runner error was “Failed to run the test packages/elements/test/list-detail.test.ts.” Plan artifact `15050801064` JSON SHA-256 `abef6532fa363f74ac337a39059611f7611886032cc88ddd18e88a0f37425418`. Shard result artifact `15052135658` JSON SHA-256 `97f5a51e2d41984c1f2f8a77a4b08e0d3587fb3b2525fe75dc882844778198c7`.

[PR #132 run 47425821697](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47425821697), attempt 1, placed that exact historical project and file in shard 1, at zero-based plan position 17. The tested merge was `1aac60e6bb8cd606e6979530aecd6e72b2ec025c`. Both GitHub revisions have the same test file blob `3a578dbecabf81d2fcff04777aeb2bd844b01d0f`, and the result artifacts contain the same 55 test names. All 64 planned project/file assignments passed, including all 55 target tests in 28.255 seconds. There were zero pending tests, file errors or runner errors. The shard's [test and upload steps](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47425821697/job/145366205788) succeeded. The different shard inventories and execution inputs limit attribution. This passing control records no recurrence and leaves T002–T004 open.

Both original ZIPs matched GitHub's artifact API digests. Plan artifact `15888474699` ZIP SHA-256 `8f446a497e920d639f2fc1aa0648e616c4df2ead49968addb59972860f11e6f3` and JSON SHA-256 `25a485c13b00e4d4f7d38ffee45422ab516bc050525f828d26b4876b6bd1f52a`. Shard result artifact `15893195827` ZIP SHA-256 `f4f9ae0b89a28d1474341ff6770734c4c5757e80c4b5a44bb385e02f0313e622` and JSON SHA-256 `3cbda741139e2eb804325921d77efd2a06901fb11911753bcfc0e12ab13f07cf`.

## Shard diagnostics already on main

[PR #101](https://github.com/Ocelle-HQ/ocelle-components/pull/101) landed as `64c575785b325d2ef949b664b3eb48856d1ff791` and addresses the issue's second request. The unit-shard CLI preserves the failing raw artifact, reports the actual matrix index, and names missing and unexpected project/file identities plus top-level runner errors. The diagnostic bounds the visible error list and retains the complete errors in `result.json`. The landed shard and CLI tests cover missing-only, unexpected-only, duplicate and wrong-project inventory, a pure runner failure, and output bounds. These diagnostics help interpret a future failure. The original worker interruption remains unexplained.

## Historical browser-pool error boundary

Both original failures concerned the in-process `elements (chromium) / packages/elements/test/list-detail.test.ts` file rather than the separate 59-case built-browser fixture suite. The two original pairs below match GitHub's published ZIP digests. Both plan and result files pin the listed tested merge.

| Attempt 1 | Tested merge | Plan / result artifacts | Original ZIP SHA-256, plan / result |
| --- | --- | --- | --- |
| [45673036035, job 139413394195](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45673036035/job/139413394195) | `a058cc842c839cd21a777cc491020e23c40ecb69` | `15050801064` / `15052135658` | `d408aa74369d092547f1b257f7fd0918eede62e42ef0f368cccccba6a3efbb2d` / `605cb5f73eaa6e3689c50a89b58abebcdf44cc14fe0477a8c3ed86dd17cf6a5f` |
| [45625428767, job 139244638603](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45625428767/job/139244638603) | `0ac02527108bdb25a5d60b535ea5b94957569313` | `15028128124` / `15029516077` | `82338600d803b233313bc274ca64e4a31ad600541b4ce858f2759da6f0379035` / `32e82ee57b0e760ddac89fdf85e509bacd3fb4e7261f30124b243f86349ff9bd` |

The second pair's plan JSON SHA-256 is `98495b3b91b97b5bb9ae227b4d8ee29739bfa0ce4e8c17899bc30af0001de6be`. Its shard result JSON SHA-256 is `ea813e6224b492ef041b3438f04c0db9f69ec2994e90c8d938e7f65c439bd41e`. Both plans have the same ordered 68 shard-4 entries, and both results have the same ordered 61 project/file identities and states. The target finished the same 18 named cases through US3-9 and left 37 pending. The same seven Chromium assignments were missing. The shard's only runner error was “Failed to run the test packages/elements/test/list-detail.test.ts.” The logs show successful setup and artifact upload. Inside the failing test step, the three Lit optimization warnings precede the generic inventory error and exit 1. They provide no browser crash, disconnect, worker exit, stack or OOM evidence.

The installed pinned Vitest 5.0.5 browser-pool code in `dist/chunks/index.1TqnEahn.js` wraps an asynchronous tester creation or continuation error at line 4757 as `new Error("Failed to run the test …", { cause: error })`. The rejection stores the first error and clears the remaining queue. This explains how the observed browser-pool rejection can leave later files without results. The historical shard runner recorded only each error's name and message through `gates/lib/vitest-run.ts`, discarding the wrapper's underlying cause and stack. Current main still serializes that same shape and runs with `reporters: []`. PR #101 surfaces the generic error and missing identities in the CLI. The original cause remains unavailable from either retained input, and the repeated fingerprint alone cannot identify a renderer crash, timeout or load problem.

If an explicitly approved diagnostic exposure is available, keep the exact stock shard command, workload, configuration and timeouts. Enable the pinned browser pool's existing `DEBUG=vitest:browser:pool` channel only for that exposure. It logs the underlying error immediately before wrapping it. Preserve its timestamped stderr with the checked plan, result, merge SHA, attempt, job, and browser/runtime versions. If the underlying message suggests process termination, correlate it with Playwright's browser process diagnostics and a bounded before/after cgroup OOM counter sample. The stock required route remains unchanged. This receipt authorizes no replay and leaves T002–T004 open.

## Bounded browser-pool diagnostic opt-in

The pinned Vitest 5.0.5 pool at SHA-256 `4e311af8b4db378a5c3d4e768b5210b0779d2ae0d0ec05f81a72378dbaf25412` logs the session ID, file object and the immediate rejection before it constructs the generic error. The actual `filepath` comes from the test specification's module ID. The pinned obug 3.0.0 Node logger writes that entry to stderr independently of Vitest reporters. A Node-only probe reused the exact installed debugger constructor, namespace and catch log format with a synthetic error and nested cause. The disabled control emitted zero bytes. The enabled control emitted a timestamp, session ID, full path, immediate error message, stack and code, with raw stderr SHA-256 `171a3d07e37c442a19d04fff8c9b90d3fa88343e8f1d999935c461b6ae265e9f`. It printed the nested cause as `[Error]` even with `DEBUG_DEPTH=4`. The built-in channel can recover the first rejection that the shard discarded. A deeper renderer or operating-system cause can still be absent.

For one approved non-required exposure, take the plan from the proposed tested revision and bind its SHA-256 and exact checkout HEAD in the private evidence record before launch. The zero-based shard comes from the single matching pair `elements (chromium) / packages/elements/test/list-detail.test.ts`; archive the matching within-shard position. An inert check on original run 45673036035 found shard 4 and position 21 and rejected shard 1 (the adjacent fixture), a different revision, and a duplicate target assignment.

Run the effective stock command in that exact checkout with its stocked Node, pnpm and Chromium setup. Set the debug namespace on the shard child only. Keep the plan and all its assigned files, browser options, timeouts and worker limits. Here `plan` points to the byte-verified stock plan, `shard` is the uniquely identified index, and `evidence` is an empty private output directory. Capture the exit even on failure.

```bash
code=0
DEBUG=vitest:browser:pool node gates/bin/test-shards.ts run \
  "$plan" "$shard" "$evidence/result.json" \
  >"$evidence/shard.stdout" 2>"$evidence/shard.stderr" || code=$?
printf '%s\n' "$code" >"$evidence/exit"
```

Record hashes of the checked plan, raw result and both streams with attempt, job, merge SHA, test blob, runner and browser versions. Match the exact path under that checkout and the same session's multiline error block to the wrapper in `result.json`. Check the planned project/file identity at the recorded position. Preserve a privately reviewed stderr copy before quoting it, since the raw stream can contain paths and runtime values. If the immediate message indicates a renderer exit or contains only a generic disconnect, correlate the same attempt with bounded Playwright browser-process exit stderr and before/after cgroup `memory.events` counters. Without that signal, record the observable cause boundary or no recurrence and retain the open investigation. No CI workflow change or live shard run was needed for this probe.
