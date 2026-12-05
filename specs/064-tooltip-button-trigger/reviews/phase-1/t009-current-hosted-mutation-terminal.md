# T009 exact PR #145 terminal Mutation result

GitHub Actions run 47477834407 attempt 1 finished cancelled on exact head `3d5cb2edf03a760dd177d7b56967af18cc13562d`. Independent review bound the stock Mutation logs to synthetic checkout `09dd69701fceecfce656c2dfb39c93ad50b09748`, ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and the PR head, and tree `7f328c90`. Of 112 jobs, 106 succeeded, four were cancelled, one failed, and one was skipped. Code lint, Test lint, Typecheck, Plants, Unit, and the separate SonarCloud check passed.

The two earlier green shards remain valid for this attempt. The Tooltip ownership shard recovered its three previously reported survivors, with unchanged totals of 25 changed-line mutants, 13 compile errors, and zero mutant timeouts. Its outcome applies to that selector only.

GitHub cancelled four remaining Mutation jobs at the configured 75-minute job boundary. All four reached the correct stock gate invocation and emitted no initial-run result, changed-mutant census, survivors, compile errors, or Stryker timeout summary before cancellation. These logs provide no classification of their mutants.

| Job | Selector | Decoded log SHA-256 |
| --- | --- | --- |
| 145541567872 | `tooltip-button.ts:31-47` | `4d6457d8b696730d86c3c23f19f80b76d1e7f4606121b1a7db24d5e8e302da99` |
| 145541567903 | `ocelle-button.ts:701-726,ocelle-tooltip.ts:15-430` | `542f9bb3fbed2914370b1264cb2cfcc3314f9fb11ebfc7a4c3d5f27ada7b008a` |
| 145541567913 | `ocelle-button.ts:609-700` | `972389442d41a1abb8cb2915de8094f9e51ee23fb4ca23effe73f4dc2a1c8cd0` |
| 145541567979 | `ocelle-tooltip.ts:431-460` | `3f7166a9c94d78d3020b9c3d6edc754e30015cf34ef11ae2501908218839a05d` |

The [Mutation aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47477834407/job/145562607307) failed with a successful plan and cancelled shards. Its decoded log SHA-256 is `460760c480244486c5f2edee669dba8557191cd3bc9bd7af55ce4fb6b75c7ef9`. T009's phase-base Mutation and affected Plants receipts, independent phase approval, and required hosted Mutation remain open.
