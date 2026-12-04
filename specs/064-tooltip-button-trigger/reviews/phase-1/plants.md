# Phase 1 affected Plants

- base: `a71681895a15b788b7b8e1df75839f2b0fcc76d2`

`pnpm run gate:plants -- --affected a71681895a15b788b7b8e1df75839f2b0fcc76d2 --list` selected 21 of 326 at the signed Phase 1 receipt. The candidate `92aedf2dff6cac88dad85f0963d5a64ff27d9701` then ran the same affected scope with `--skip-container`. It exited zero after all 16 non-container cases returned their expected result, including the built Storybook and Axe plants. The selection reported five skipped Visual plants.

- `visual/fail-missing-baseline`
- `visual/fail-one-pixel`
- `visual/fail-same-pixels-other-bytes`
- `visual/fail-token-changed`
- `visual/pass-repository`

The required hosted Plants aggregate remains due for the complete registry and its Visual verdicts. [Phase checks](t009-ownership-observer-evidence.md)
