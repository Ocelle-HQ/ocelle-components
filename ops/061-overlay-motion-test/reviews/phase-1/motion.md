# Phase 1 overlay motion evidence

The signed tests-only checkpoint `a90bd343782edefe569506a103123b597357cec3` recorded four attributable full-observation failures with the two-file scope. The existing dialog and drawer test registrations and scenario were byte-identical to the predecessor at that checkpoint. Each witness observed the same native animation running before and after the update, then naturally finishing before the legacy read. The full comparator differed only in `entry: []`. The phase base stays pinned at `1175979de0017f1adb99f4dcf78560187d310079`. The signed record and the actual runner evidence are in [red-commits](red-commits) and [red-phase.log](red-phase.log).

The original row is `Rapid toggle during the entry, motion on: open false and true in one task: the dialog stays shown, no event, the entry animation runs on (FR-014, R-06)`. Its source and built registrations for both elements now use the same in-page command. The event recorder is armed before the existing host attribute opens the panel. The page waits for the native entry to be ready, assigns `open` false then true in one task, and waits for the host update. It verifies the original `Animation` object is still the only running entry and captures its normalized frames. The existing post-update settle call, 350 ms event window, exact event and count equality, modal and top-layer state, and focus `b1` remain in the full observation. The standalone witness requests delivery after that original entry finishes, verifies the real panel and historical driver read are then empty, and sends the unchanged capture to the original full comparator.

## Local browser results

The exact signed candidate `f1eea3f3f13d21e51cd8f659aa482e81a987b7c8` passed 37 selected cases across the six exact source and built test files in 20.86 seconds. This included the four original registrations, the four standalone witnesses, and 29 controls covering normal entry and exit, reopening during exit, platform close, close during entry, and reduced motion. The built cases required the existing exact clean fixture result. The name filter left 1,648 cases outside this run.

An earlier run of `30acb77bcc2bb67475ea9accd1feda1d23ea402a` under concurrent load produced 34 passes and three failures. Chromium did not resolve the original built dialog entry's `Animation.ready` within 1,000 ms. The untouched source drawer re-open-during-exit and built RTL drawer exit-motion assertions also failed. The final candidate allows up to 3,000 ms for the page continuation and 3,500 ms for the reply fallback. It still requires the original native `Animation` to be running across the update and to finish naturally at 200 ms in the delayed-delivery control. The earlier raw run is `targeted-final.log` in the local evidence directory.

Both overlays passed five diagnostic cases per harness against Chromium `156.0.8078.4` and Node `26.13.0`. The built diagnostic used the same fixture bundle as the focused run, with SHA-256 `140b98be1a79adba5e6c2b1886d7b602251a776cc8935197964715a369502951`, and recorded clean fixture output in all ten cases. The source diagnostic ran in the configured `elements` browser project.

| Diagnostic | Observation in both harnesses |
| --- | --- |
| Delayed delivery | The original animation was running before and after the update. After natural finish at 200 ms, the retained frames were still the exact full-comparator value. Dialog opacity was `0` to `1`. Drawer translation was `-100%` to `0px`. |
| Legacy read | Substituting the actual post-finish `ownAnimations` read caused the same full comparator to fail for both overlays in both harnesses. All fields except the empty `entry` matched. |
| Missing entry | Actual Chromium reduced-motion emulation yielded `expected one live entry after opening`. |
| Cancelled entry | Cancelling the real running entry during the false write left it `idle`, with zero active animations. The observation failed after the update. |
| Replacement entry | Cancelling the original and starting a distinct real `Animation` with matching native keyframes and timing left the original `idle` and one running replacement. The observation failed after the update. |

The exact final focused and diagnostic outputs are `lane-targeted.log`, `lane-source-probe.log` and `lane-built-probe.log` in the local evidence directory `op061-t002.ecYd7t`. The scripts and built digest are preserved there. The temporary source probe and fixture copy were removed after execution. Exact typecheck, lint, test-lint and sandbox-path checks passed. The affected Plants command exited 0 and selected zero plants. [Plants receipt](plants.md)

## Initial canonical replay

The final [six-file scope](test-scope.txt) includes all four original consumers and both standalone consumers. `.specify/extensions/story/scripts/tdd-check.sh 1` ran once on the exact signed candidate. The command exited 0 and the phase JSON reported `status: fail`. [Canonical verdict](https://github.com/Ocelle-HQ/ocelle-components/blob/1387e580b987f4c4dbfa6b0099fabd6f21cf490e/ops/061-overlay-motion-test/reviews/phase-1/tdd-check.json)

| Arm | Exit class | Observed outcome |
| --- | --- | --- |
| Historical red `a90bd343782edefe569506a103123b597357cec3` | 2 | The expanded six-file run was invalid after 1,191.453 seconds because of a collateral built dialog `Close control activated during the entr…` failure. This invocation accepted zero assertions. [Expanded red receipt](https://github.com/Ocelle-HQ/ocelle-components/blob/1387e580b987f4c4dbfa6b0099fabd6f21cf490e/ops/061-overlay-motion-test/reviews/phase-1/check-red-phase.log) |
| Final tests on base `1175979de0017f1adb99f4dcf78560187d310079` | 2 | The runner recorded the exact correction overlay and declined to select or run tests because no independently proven red assertions were available from this invocation. [Base receipt](https://github.com/Ocelle-HQ/ocelle-components/blob/1387e580b987f4c4dbfa6b0099fabd6f21cf490e/ops/061-overlay-motion-test/reviews/phase-1/check-final-tests-on-base.log) |
| Final candidate `f1eea3f3f13d21e51cd8f659aa482e81a987b7c8` | 0 | All six selected files passed after 1,088.684 seconds. [Candidate receipt](https://github.com/Ocelle-HQ/ocelle-components/blob/1387e580b987f4c4dbfa6b0099fabd6f21cf490e/ops/061-overlay-motion-test/reviews/phase-1/check-head.log) |

Separately, the base-to-candidate tree diff outside the op records contains exactly four test paths. The runner restores every one on the base, including the corrected observer and focused witness. This makes the runnable trees identical after the final test overlay. That static equivalence is a distinct replay limitation and yields no measured official base verdict. The original [signed two-file red](red-phase.log) and four real legacy-observer comparisons remain attributable evidence. T003 stayed open at that point for the replay scope decision, independent review and required hosted checks.

## Integrated replay after #158

On `b05dc839237188447159f49b4dedbc252e2bec17`, the [canonical check](tdd-check.json) passed with main pinned to `02d2f662e907326bd79819ed232357584848d454`. All arms ran fresh. The [historical replay](check-red-phase.log) and [base replay](check-final-tests-on-base.log) each reached the exact four signed assertions in the two original files. The base used both producer blobs in the [declaration](replay-legacy-inputs.json). The [current checkout](check-head.log) passed Dialog, Drawer and the standalone witness in each browser project. That includes the built Dialog close control.

The four changed test files match the earlier native diagnostic revision `f1eea3f3` byte for byte. The diagnostic table above describes that earlier run. No production files changed. Mutation found no changed source lines against the new main. The [affected Plants list](plants.md) selected all 335 against the phase base because of an unmapped workflow. The separate comparison with integrated main selected none. [Hosted checks](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49075835782) cover merge `48e50ff8`, whose tree matches this candidate.
