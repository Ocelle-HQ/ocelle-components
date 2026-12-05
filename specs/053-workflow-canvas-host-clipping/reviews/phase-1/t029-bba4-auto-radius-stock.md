# Stock Chromium control for automatic SVG rectangle radii

One exact native Chromium invocation passed both new mirrored automatic-radius cases in `packages/elements/test/workflow-canvas-viewport.test.ts`. The tested candidate was `ff1ca0b6ca2c1e52008b2e9f4742610d105d49a5`, tree `deac11fed8ee51e65b66cc7dd06b153a6217e4c5`, with direct parent `20986f737b2ee0ae14130434f7678dce5ba0c841`. Live main `bba4a28db59585c8eebb9ee4ab8c306666359428` and PR #140 head `e1c305608eec0e970f947f1315d7629bd6557df3` matched before and after the invocation.

The `elements (chromium)` project ran one file with one worker on Node 26.13.0 and Vitest 5.0.5. The process exited 0 after 6.20 seconds of reported Vitest duration, with 2 passes, 0 failures and 112 skipped cases. Both selected tests independently established the computed positive radius and `auto` on opposite axes, native clipping of one corner of the peer outline, measured full-outline containment and the corresponding inert states.

- `uses the specified SVG rectangle rx for the automatic ry`
- `uses the specified SVG rectangle ry for the automatic rx`

The raw JSON SHA-256 is `b3c305c0b275ad0227c0120a37653ff0f21f53b2e802f8964c331d16523b8bca`. The console SHA-256 is `a5c217474be5ebd4bf932743e107fb64b5afbd4a67cc52a3e1807f6b266f5c7d`. Stderr was empty. Existing pinned dependencies were reused, and the disposable checkout returned to its prior clean revision.

This receipt covers the two named stock browser cases on the exact candidate. Isolated physical substitutions, fresh ordinary Mutation, canonical evidence and required CI remain due.
