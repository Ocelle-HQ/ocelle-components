# #55 stock Mutation assessment, run 47400154833 attempt 1

This dedicated diagnostic pins checkout `7200ba9edcbdebe26fcfe2486a7831e60caf93ad`, tree `ba3661ab304c0b62835f965fcbbc2c3d9a767b58`, literal comparison base `b594b7e98bb5480aad9cc8dcf0bd3f7f378f920f` and workflow commit `511b030300036bb6d1644f036591dcc4578ae1cb`. Hosted plan and arm 237 checkout logs confirm the tested checkout. The runner image is `ubuntu24/20261129.29.1/Linux/X64`. The dedicated workflow uses the ordinary shared setup and stock argv on the pinned checkout, with a 75-minute Elements job cap and the pinned Elements Stryker config's 45-minute initial test cap. The stock report's effective per-mutant options are 5,000 ms plus factor 1.5, concurrency 8, incremental false and 100/100/100 thresholds. [Hosted run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833)

The plan job uploaded artifact `15876829510`. Its GitHub service digest, job upload log digest and verified ZIP SHA-256 agree at `5b8339590bb799fb6f63dd11f6f94bbdeca50eea4d13c3b39859d24f8c632ef3`. The extracted complete 622-row plan hashes to `c56e71afa6080ac8a81dd1cd1ac93f839a23e08e395cc094fd55feed81ee0c20`. Its 1-based rows match all three admitted arm rows, including the code-block sibling in 238. [Plan job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/job/145276108266) · [Plan artifact](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/artifacts/15876829510)

| Ordinal | Lane | Exact Mutation selectors | Requested lines | GitHub job | Stock gate result |
| --- | --- | --- | ---: | --- | --- |
| 236 | button-1 | `packages/elements/src/ocelle-button.ts:601-630` | 30 | [145276466666](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/job/145276466666) | Completed, exit 0 |
| 237 | button-2 | `packages/elements/src/ocelle-button.ts:631-660` | 30 | [145276466508](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/job/145276466508) | Completed, exit 0 |
| 238 | button-3 | `packages/elements/src/ocelle-button.ts:661-674,packages/elements/src/ocelle-code-block.ts:1-30` | 44 | [145276466487](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/job/145276466487) | Completed, exit 0 |

## Arm 237

GitHub's service metadata, the job's upload record and retrieved ZIP all agree at SHA-256 `76701bb8a905aca8d4da19495a6e5d7c4d2fc21c63b41c2f2f6ccdcc44c5c72e`. Artifact identity matches the exact plan, repository checkout, workflow, comparison base, runner and requested row. The stock command uses Node 26.13.0, pnpm 12.16.1, Stryker 10.1.1 and Playwright 1.64.1. The Mutation report was initially absent and captured complete. It contains only the requested file and region, 48 mutants on lines 638–659 with 40 killed and 8 compile errors, zero survivors, zero timeouts and zero equivalence records. The eight compile-error rows are explicitly present in the stock stdout and report despite exit 0. [Artifact](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/artifacts/15880174176)

| Captured file | Bytes | SHA-256 |
| --- | ---: | --- |
| gate.stdout | 980 | `f14c647c181655fead214ef432ba312d22e3d8008f701761b561c8c07af2b9d7` |
| gate.stderr | 225 | `3f896a290352e387f996d32d75f0e76a9d9e35fd1a3e396dd94de2bafb65b8ea` |
| mutation-elements.json | 2,384,463 | `90d11b969cb52fb5bb6e32ef36caee9e291780b22004a5399de515cc89b31722` |

Stryker's initial test ran 4,202 tests and passed in 2,032.389 seconds. Artifact gate interval is 18:41:02 to 19:22:16 UTC, 2,474 seconds. The authoritative job log timestamp interval from first setup line to orphan cleanup is 18:40:42.6211457 to 19:22:18.3042431 UTC, about 2,495.683 seconds including setup and upload. The connector job summaries omit API start/completion fields, so the latter measures the observed log interval. No two-attempt SC-005 claim is made from this arm.

## Arm 236

GitHub service metadata, the job upload log and retrieved artifact `15880585851` agree at ZIP SHA-256 `3007a08e2ac80fee0872be661b6321921aceba8d7f932504c069e52f9074ef34`. The current-attempt job completed successfully and confirmed the same pinned checkout, image and tools. The independently checked capture has gate exit 0, full stock stdout/stderr and the complete report on the requested file only. It has 88 mutants on lines 603–628, with 79 killed and nine compile errors. No survivors or timeouts. [Artifact](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/artifacts/15880585851)

| Captured file | Bytes | SHA-256 |
| --- | ---: | --- |
| gate.stdout | 1,097 | `c6d64b0ad42b333128847bde1ecd183a6854d825ebd57b8de7f7b44a9eb7a5fd` |
| gate.stderr | 225 | `84ef0e74d33b747a8ca1456dd864da1aa47993f83983cb27887d6d2f2fba6c0e` |
| mutation-elements.json | 2,424,957 | `e980544bcdbf1ef7c00e4a8f5911b659d826bf93aa32f908eac4e40fd67112f9` |

Stryker's initial test passed 4,202 tests in 2,047.038 seconds. The stock gate interval from 18:41:06 to 19:24:33 UTC is 2,607 seconds. The observed setup-through-cleanup log interval from 18:40:42.8461343 to 19:24:35.6204111 UTC is 2,632.774 seconds.

## Arm 238

GitHub service metadata, the job upload log and retrieved artifact `15883170556` agree at ZIP SHA-256 `b593bcefae37ee04775d9ba3e7e1fdf2d861048fb377a9ab59829f40a681560c`. The current-attempt job completed successfully and confirmed the same pinned checkout, image and tools. Arm and plan both retain the code-block sibling. The independently checked capture has gate exit 0 and a complete stock report with six mutants on button lines 661–668, five killed and one compile error. The stock stdout reports no survivors, timeouts or equivalence records and one zero-mutant entry for the requested code-block lines 1–30. [Artifact](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/artifacts/15883170556)

| Captured file | Bytes | SHA-256 |
| --- | ---: | --- |
| gate.stdout | 342 | `4b5b6e704df8839c9c77b623d06e57654e0f35a9e888c0c4cb2822efc2f8cbc6` |
| gate.stderr | 273 | `1e823b00fddb16fe975cc40c07f449f67d3e36fbc01a2dd6f1261f6354f892d0` |
| mutation-elements.json | 2,319,407 | `da54b7097fea55f8b66876fdab627faeec6e01d1e9275074db1204de2173e5ed` |

Stryker's initial test passed 4,202 tests in 2,043.076 seconds. The stock gate interval from 18:41:09 to 19:48:02 UTC is 4,013 seconds. The observed setup-through-cleanup log interval from 18:40:43.5292235 to 19:48:04.8596494 UTC is 4,041.330 seconds. At the interim 19:36:01 UTC observation the stock Mutation step was still active. The input digest manifests match byte for byte across all three completed arms. All nine tracked input digests independently match the pinned Git tree and the installed-lock digest agrees across arms.

## Disposition

All three ordinary stock gate verdicts in the first diagnostic attempt passed. Arm 238 exceeded the 3,000-second SC-005 headroom threshold by 1,013 seconds on gate time alone. Its setup-through-cleanup job log already implies a headroom deficit of about 1,562 seconds after applying 1.5× against the 4,500-second cap. The exact Actions API setup-inclusive start/end fields were unavailable through the connector. The authenticated gate interval alone determines the failed timing criterion.

#55 remains open. SC-005 calls for two complete matched hosted attempts and every required-range job to pass with sufficient headroom. This first complete diagnostic attempt fails the timing criterion. The separate historical 45-minute results remain with their original attempts.

## Arm 238 mutation detail

All source slices resolve to `packages/elements/src/ocelle-button.ts` in the pinned checkout. Coordinates are the report's one-based start and exclusive end. The report's `duration` field uses milliseconds. Missing duration and completed-test fields on the compile-error row are left unknown.

| ID | Exact range and expression | Mutator and replacement | Static | Status | Covered test IDs | Completed tests | Duration (ms) |
| --- | --- | --- | --- | --- | ---: | ---: | ---: |
| 0 | 661:39–664:6, body of `for (const [state, on] of states)` containing the add and delete branches | BlockStatement → `{}` | false | Killed | 184 | 33 | 2,755.8 |
| 1 | 662:11–662:13, `on` | ConditionalExpression → `true` | false | Killed | 184 | 33 | 2,674.0 |
| 2 | 662:11–662:13, `on` | ConditionalExpression → `false` | false | Killed | 184 | 33 | 2,783.2 |
| 3 | 662:15–662:49, `this.#internals.states.add(state);` | CallExpression → `;` | false | CompileError, TS1313 | 17 | — | — |
| 4 | 663:12–663:49, `this.#internals.states.delete(state);` | CallExpression → `;` | false | Killed | 183 | 32 | 2,393.5 |
| 6 | 668:8–668:23, `"ocelle-button"` in module-scope `define("ocelle-button", OcelleButton)` | StringLiteral → `""` | true | Killed | 1 | 3,156 | 1,860,233.5 |

The four runtime state mutants all reach ID 485, the custom-state assertion in `packages/elements/test/control.test.ts:345`. Static ID 6 reports coverage and kill from ID 2054 only, the root exports case in `packages/elements/test/exports.test.ts:20`. Its dynamic import loads top-level registration, which rejects the empty custom-element name. The report nevertheless records 3,156 completed tests for this mutant. The exact stock configuration uses Stryker 10.1.1, per-test coverage, Vitest with `related: false`, threads and concurrency 8.

| Arm | Gate wall (s) | Initial test wall (s) | Gate less initial test (s) | Non-static killed (sum of reported row durations, s) | Static killed (reported row duration, s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 236 | 2,607 | 2,047.038 | 559.962 | 79, total 2,296.279 | 0 |
| 237 | 2,474 | 2,032.389 | 441.611 | 40, total 2,170.578 | 0 |
| 238 | 4,013 | 2,043.076 | 1,969.924 | 4, total 10.6065 | 1, duration 1,860.2335 |

The stock results observed the same initial suite in each arm. The remainder is an arithmetic interval covering remaining gate work, including any setup outside the reported initial-test timer, checks, mutation workers and result writing. Concurrent worker durations are overlapping observations. Their sum does not measure a job stage or wall time. The 1,860-second static row is the strongest measured contributor to the long 238 remainder. The evidence does not timestamp its scheduling, count per-file execution outside the recorded tests-completed value, or subdivide worker startup from test execution.

## Candidate diagnostic follow-ups

A later independently approved diagnostic can retain the exact full stock arm as the reference and run two bounded stock selectors from the same head, tree, base, lock, tooling and hosted setup. Select `ocelle-button.ts:668-668` to isolate the registration literal and `ocelle-button.ts:661-664` together with the existing `ocelle-code-block.ts:1-30` sibling for the state-loop comparison. Require the exact reported source/mutator identities, static flag, test IDs, result, input hashes, caps and clocks. Verify that the static isolation reproduces its large tests-completed count and duration while the second arm reproduces the four non-static kills and compile error. Each stock invocation starts a separate full initial suite. Compare like-for-like per-stage results and keep diagnostic totals separate from the ordinary required shard.

Alternatively, first inspect the pinned runner's existing trace or debug event support and propose a diagnostic mirror of unmodified arm 238 that records initial-test, checker, static worker and completion events. Keep stock selectors, test discovery, runner configuration, initial/job caps and required verdict unchanged. Before relying on the timed trace, compare same-identity results with the uninstrumented stock capture and record logging overhead. Either route leaves the registered tag, root import, test coverage and required gate intact. No additional runs were made for this analysis.

## Next decision for the static registration cost

Read the locked Stryker core and Vitest runner implementation for this attempt before deciding which diagnostic to fund. The static or hybrid branch in Stryker 10.1.1's `mutant-test-planner.js` schedules a full test run when static mutants are enabled. Its per-test hit list remains report metadata. It passes the global filter rather than `coveredBy` and requires a fresh activation environment. The Vitest runner clears previous state, sets the active mutant and uses bail after the first failed test by default. Vitest 5.0.5's `BaseSequencer.sort` orders projects and isolation groups before cached failures, past durations and fallback file sizes. The one covering and killing test ID therefore does not imply a one-test execution. This supplies a mechanism for the 3,156 completed tests without explaining how the 1,860 seconds divides between runner preparation, scheduling and work before the kill. [Pinned arm and report](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/job/145276466487)

The registration literal is evaluated at module initialization and changes actual public behavior when replaced by the empty name. Moving the registration into a helper called at module initialization preserves static activation. Delaying registration would change the import-time contract. Relocating the tag to another file only moves the static cost across changed-line selection. Ignore flags, related filtering, selective mutation, changed limits or a declared equivalent record would lose or change required evidence. Preserve the existing root-export test, top-level registration, source test discovery, browser mode, file isolation, concurrency, mutation thresholds, all ranges, the 45-minute initial test allowance and 75-minute job limit. #40's first-use compactor and #33's timeout disposition supply separate evidence. [First-use continuation](first-use-continuation-plan.md) · [Threshold](../spec.md)

### Bounded decision fork

Prefer a full-row 238 diagnostic with a passive observer over two additional initial suites that only reconfirm which already-measured mutant is costly. Preserve the exact ordinary plan row `661-674` and its Code block sibling, checked-out tree, base, lock, image, package settings, full initial phase and per-mutant run. Start with the pinned stock logging surfaces. The core offers `logLevel` and `fileLogLevel`, including debug and trace, and the runner exposes its resolved Vitest config at debug level. The inspected core timeout logger alone does not bind test-start events to the mutant identity, so do not infer per-file ordering from those logs. If a separate advisory observer is approved, use bounded timestamp events around the pinned test-runner's `mutantRun` and Vitest test-module lifecycle, with the exact active mutant ID and the existing module/test identity. Keep this instrumentation out of the required workflow and package source. Track upload and runner overhead and compare to the unmodified stock control before treating timing as causal.

Retain a complete initial test inventory and count, static worker invocation/ready and first file timestamps, the order and elapsed span until the root-export case begins/fails, bail and teardown, ordinary state-row outcomes, the Code block sibling result, installed pins and the authenticated job/report chain. Compare mutant identity by file, precise span, operator and replacement because inventory IDs can change. If logging cannot resolve the ready/start boundaries or record the first culprit test reliably, report the trace as inconclusive. The already-recorded complete gate and setup interval still fails SC-005.

| Observation | Resulting decision |
| --- | --- |
| The static worker is ready promptly and most of its delay precedes the root-export case in the ordinary browser file order. | Propose an independently scoped advisory test of order alone. Delegate to the pinned Vitest base sequencer, then stably move just the existing root-export file ahead of peers in its own project and isolation group. Preserve every spec, case and browser context. With no unique exact file match, abort the candidate. A failing mutation still bails under the ordinary rule. A clean initial execution and passing static controls must run the same full suite. |
| Worker setup or module graph preparation dominates, or the root-export case already starts early. | Drop ordering as an unattributable candidate. Report the measured stage and exact remaining headroom. There is no sound stock-preserving button source trial in the signed scope. |
| The order-only candidate changes discovered tests, runtime controls, expected static outcomes or the native browser/isolated contexts, or cannot recover enough setup-inclusive wall time. | Reject the diagnostic candidate and leave the standard path intact. Keep any later infrastructure or sequencing proposal independently scoped. |

On attempt 1 the observed setup-through-cleanup interval of 4,041.330 seconds needs at least 1,041.330 seconds of end-to-end improvement to reach the 3,000-second SC-005 limit. Any estimate from removing or advancing a static row is only a hypothesis because initial work, runner stages and concurrent mutations overlap. An advisory ordering trial qualifies only as attribution. A required-path change would need its own signed approval and all coverage preserved, followed by two complete fresh matched ordinary attempts across all three exact button arms, every arm green and the longest authoritative setup-inclusive job at most 3,000 seconds. No diagnostic, candidate trial, production change or gate change occurred in this checkpoint.
