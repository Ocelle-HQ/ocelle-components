# Phase 4 full stock Mutation observation for ff85

[GitHub Actions run 47529279715](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47529279715), attempt 1, ran the exact first-push carrier `9a0d356cf2a8b63e17d2a75663e93d41db69a32b` with workflow blob `7480499548005bae0a22d449204e201564c328b0`. The provider confirms that the carrier had one parent and added only the reviewed workflow. The stock gate checked out and verified the parent source `ff85c561dcadc90aaa6da6cfc3d3cda8c63e882e`, tree `a18ce00ec7140a3475ead9f08a32aa87acec829b`, and used the tracked Phase 4 base `34efb2d00d2a9ce5e9f6c6ac5081b4d3e58d8346`. The exact job and log show successful first-push admission, source and workflow verification, and pinned stock setup.

The single stock invocation was `pnpm run gate:mutation -- --base 34efb2d00d2a9ce5e9f6c6ac5081b4d3e58d8346`, with no file selector. The stock step ran from 14:13:49 to 14:58:37 UTC. Job 145702625324 reported exit 1 and a complete native verdict. It reported 102 findings (100 survived and two uncovered), 1,607 mutants on changed lines, 13 timeouts, 480 compile errors, and zero entries without mutants.

| Stock source | Survived | No coverage | Timeouts | Compile errors |
| --- | ---: | ---: | ---: | ---: |
| `first-use-actions.ts` | 23 | 0 | 4 | 215 |
| `first-use-attempt.ts` | 17 | 2 | 4 | 105 |
| `first-use-provenance.ts` | 60 | 0 | 5 | 160 |

The bounded excerpt retains the exact workflow, source and phase base, the native command and summary, and the final provider process exit. The decoded job log is 265,933 bytes. Its SHA-256 and the provider run and job snapshots are covered by the manifest. The detailed file counts were independently tallied from the decoded job log and reconciled with the stock summary.

Required PR #148 CI remains a separate recorded failure on previously tested synthetic merge `31b668366bfc56c9176a405650c2a1e123a3d764` and then-main `bba4a28db59585c8eebb9ee4ab8c306666359428`. GitHub shows that main advanced one commit to `a67dcbe9ee18c51379820acb6bb32490f14ae07c` during the standalone job, at 14:48:32 UTC. The carrier uses immutable source and phase-base operands, so that main advance did not change its inputs. This receipt supplies a failed standalone Phase 4 verdict for ff85 and carries no required CI result for the moved main.
