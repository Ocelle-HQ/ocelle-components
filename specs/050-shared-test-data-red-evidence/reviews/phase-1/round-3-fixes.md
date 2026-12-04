# Round 3 current-main replay

The signed merge `86fbee00b33aad59af8b3f31c7278449fb78a84b` integrates main `c105fc846ff00d4d4ca9b106d3e378fc0f16bbfb`. The story base command pinned that upstream before the ordinary phase 1 replay at exact head `c12b191cdb5492ea64e54efd3ff2ead85b85d8c3`. The replay selected the nine runnable gates files in the replay-base test diff, including the native setup and workflow-evidence suites. [Replay pin](replay-upstream.sha) · [Canonical receipt](tdd-check.json)

The four historical checkpoints and their final-test overlays were freshly executed. Each retained the exact assertion identities in the previous signed receipt, including project, file, named test, assertion text and occurrence, and helper identity where present.

| Checkpoint | Historical red | Final tests on integrated checkpoint base |
| --- | ---: | ---: |
| Phase | 34 | 34 |
| Fix 1 | 4 | 4 |
| Fix 2 | 3 | 3 |
| Fix 3 | 1 | 1 |

All nine selected files were green on the integrated head in 156.759 seconds. The canonical check recorded pass, head exit 0, and no replay problems. [Recorded reds](red-commits) · [Head receipt](check-head.log)

T013 remains open. The independently authenticated original shard still lacks the received child status, stderr and ledger values needed to attribute its fixture-only failure. The isolated historical checkout and plan were prepared. The original shard includes the Docker Visual integration and its pinned image was absent from the local cache, so the full historical replay remains unstarted under the host disk limit. T014 and T015 remain open for the pilot and exact hosted evidence. [Historical failure diagnosis](round-3-unit-evidence.md)

Full local Typecheck at `0d3b5057` exited 0 with no findings. The hosted diagnostic candidate uses the existing Unit parity marker to collect the complete Unit plan and shard results. The historical T013 failure cause remains unverified.
