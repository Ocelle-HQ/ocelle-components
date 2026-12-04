# Phase 1 overlay motion evidence

The signed tests-only checkpoint `a90bd343782edefe569506a103123b597357cec3` recorded four attributable full-observation failures with the two-file scope. The existing dialog and drawer test registrations and scenario were byte-identical to the predecessor at that checkpoint. Each witness observed the same native animation running before and after the update, then naturally finishing before the legacy read. The full comparator differed only in `entry: []`. The phase base stays pinned at `1175979de0017f1adb99f4dcf78560187d310079`. The signed record and the actual runner evidence are in [red-commits](red-commits) and [red-phase.log](red-phase.log).

The original row is `Rapid toggle during the entry, motion on: open false and true in one task: the dialog stays shown, no event, the entry animation runs on (FR-014, R-06)`. Its source and built registrations for both elements now use the same in-page command. The event recorder is armed before the existing host attribute opens the panel. The page waits for the native entry to be ready, assigns `open` false then true in one task, and waits for the host update. It verifies the original `Animation` object is still the only running entry and captures its normalized frames. The existing post-update settle call, 350 ms event window, exact event and count equality, modal and top-layer state, and focus `b1` remain in the full observation. The standalone witness requests delivery after that original entry finishes, verifies the real panel and historical driver read are then empty, and sends the unchanged capture to the original full comparator.

## Local browser results

The normal Vitest source and built strict-CSP projects passed 37 selected cases across six exact test files. This run included the four original registrations, the four standalone witnesses, and 29 controls covering normal entry and exit, reopening during exit, platform close, close during entry, and reduced motion. The built cases required the existing exact clean fixture result. The name filter left 1,648 cases outside this run.

Both overlays passed five diagnostic cases per harness against Chromium `156.0.8078.4` and Node `26.13.0`. The built diagnostic used the same fixture bundle as the focused run, with SHA-256 `140b98be1a79adba5e6c2b1886d7b602251a776cc8935197964715a369502951`, and recorded clean fixture output in all ten cases. The source diagnostic ran in the configured `elements` browser project.

| Diagnostic | Observation in both harnesses |
| --- | --- |
| Delayed delivery | The original animation was running before and after the update. After natural finish at 200 ms, the retained frames were still the exact full-comparator value. Dialog opacity was `0` to `1`. Drawer translation was `-100%` to `0px`. |
| Legacy read | Substituting the actual post-finish `ownAnimations` read caused the same full comparator to fail for both overlays in both harnesses. All fields except the empty `entry` matched. |
| Missing entry | Actual Chromium reduced-motion emulation yielded `expected one live entry after opening`. |
| Cancelled entry | Cancelling the real running entry during the false write left it `idle`, with zero active animations. The observation failed after the update. |
| Replacement entry | Cancelling the original and starting a distinct real `Animation` with matching native keyframes and timing left the original `idle` and one running replacement. The observation failed after the update. |

The raw local run is `op061-t002-targeted.log`. Temporary diagnostic scripts, outputs and the built fixture copy are in `/workspace/work/ocelle-tools/op061-t002.ecYd7t/`. The temporary source diagnostic was removed after execution.

## Canonical replay

The final six-file scope includes all four original consumers and both standalone consumers. The canonical replay against the signed correction is pending. The phase remains open for its outcome, independent review and required hosted checks.
