# #55 stock Mutation assessment, run 47400154833 attempt 1

This dedicated diagnostic pins checkout `7200ba9edcbdebe26fcfe2486a7831e60caf93ad`, tree `ba3661ab304c0b62835f965fcbbc2c3d9a767b58`, literal comparison base `b594b7e98bb5480aad9cc8dcf0bd3f7f378f920f` and workflow commit `511b030300036bb6d1644f036591dcc4578ae1cb`. Hosted plan and arm 237 checkout logs confirm the tested checkout. The runner image is `ubuntu24/20261129.29.1/Linux/X64`. The dedicated workflow uses the ordinary shared setup and stock argv on the pinned checkout, with a 75-minute Elements job cap and the pinned Elements Stryker config's 45-minute initial test cap. The stock report's effective per-mutant options are 5,000 ms plus factor 1.5, concurrency 8, incremental false and 100/100/100 thresholds. [Hosted run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833)

The plan job uploaded artifact `15876829510`. Its GitHub service digest, job upload log digest and verified ZIP SHA-256 agree at `5b8339590bb799fb6f63dd11f6f94bbdeca50eea4d13c3b39859d24f8c632ef3`. The extracted complete 622-row plan hashes to `c56e71afa6080ac8a81dd1cd1ac93f839a23e08e395cc094fd55feed81ee0c20`. Its 1-based rows match all three admitted arm rows, including the code-block sibling in 238. [Plan job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/job/145276108266) · [Plan artifact](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/artifacts/15876829510)

| Ordinal | Lane | Exact Mutation selectors | Requested lines | GitHub job | Stock gate result |
| --- | --- | --- | ---: | --- | --- |
| 236 | button-1 | `packages/elements/src/ocelle-button.ts:601-630` | 30 | [145276466666](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/job/145276466666) | Completed, exit 0 |
| 237 | button-2 | `packages/elements/src/ocelle-button.ts:631-660` | 30 | [145276466508](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/job/145276466508) | Completed, exit 0 |
| 238 | button-3 | `packages/elements/src/ocelle-button.ts:661-674,packages/elements/src/ocelle-code-block.ts:1-30` | 44 | [145276466487](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47400154833/job/145276466487) | Running at first observation |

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

Stryker's initial test passed 4,202 tests in 2,047.038 seconds. The stock gate interval from 18:41:06 to 19:24:33 UTC is 2,607 seconds. The observed setup-through-cleanup log interval from 18:40:42.8461343 to 19:24:35.6204111 UTC is 2,632.774 seconds. Arm 238 remains pending.

## Interim disposition

At 19:36:01 UTC the parent matrix still showed job 145276466487 in the stock Mutation step. Its gate exit, complete setup-inclusive elapsed time and report are unavailable while active. The observation falls after the 50-minute threshold window indicated by the sibling jobs' approximately 18:40:42 UTC start. Record arm 238's own terminal times and outcome when available. The released job telemetry and independent log interval for each completed arm are separate from the stock gate timing. The 236 and 237 input digest manifests match byte for byte. All nine tracked input digests match the pinned Git tree and the installed-lock digest agrees between the arms.

This first diagnostic attempt remains incomplete. SC-005 calls for two complete passing hosted attempts with all three ordinary stock gates green and the slowest setup-inclusive passing arm at most 3,000 seconds under the current 75-minute job cap. Keep the historical 45-minute results tied to their own attempts.
