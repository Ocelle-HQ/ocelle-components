# T029 physical browser controls

The matched Chromium controls used the test-only integration `13a9d2fa43fa9fec289188848bac7b7e28995fd3`, tree `9bd26a97b089a83ad261af479eacc7ace1134bc5`, with the [independently reviewed stock candidate](t029-aa99-stock-browser-review.md). The only per-run edit was one line of `packages/elements/src/workflow-canvas-custom-clip.ts`, whose stock Git blob was `1119289a52fe14b573870beee405f640d84a2142`. The two explicit zero-axis cases and the carried positive rounded-corner case ran in the stock `elements` Vitest browser project with one worker and Chromium at `/usr/bin/chromium`. Offline setup used Node 26.13.0 and pnpm 12.16.1.

The table reports each raw `result.json` in execution order. Each run selected the same three cases and skipped the other 109. Source columns are one-based with exclusive ends.

| Substitution | Exit | Passed / failed | Raw result SHA-256 |
| --- | ---: | ---: | --- |
| Stock | 0 | 3 / 0 | `e757a26abd9fec41b05d32dcabc0c06abda885f8e531615405f3b683ff1e2706` |
| L700 cols 9–25, `rx > 0 && ry > 0` to `false` (local 1350) | 1 | 2 / 1 | `d15ecdaaf44b25406bed28516a6d6e94ae4fe078288f2d18b09a2859a575d3a0` |
| L700 cols 9–25, `rx > 0 && ry > 0` to `rx > 0 \|\| ry > 0` (local 1351) | 0 | 3 / 0 | `2176a1b8a2cff8caf550eeb797992d9d3c8b5cb76bf4231364013044f148ffb7` |
| L700 cols 7–26, `!(rx > 0 && ry > 0)` to `false` (local 1348) | 0 | 3 / 0 | `f52ea18170c1337b4f448ae1a51b6999188c7f136636022800ec92a043fa4049` |
| L700 cols 35–84, `["M", x, y, "H", right, "V", bottom, "H", x, "Z"]` to `[]`, retaining `.join(" ")` | 1 | 1 / 2 | `f48778afb217b84312e60c6fe0951b27dedb56208424b94825ebebfa409741a4` |
| L700 cols 80–83, final `"Z"` to `""` | 0 | 3 / 0 | `7691e1fea618f9982caa0853273e5a942364f5087f526cb8616dee6b5b432274` |
| Reverted stock | 0 | 3 / 0 | `06ce06328032eb3c3dc9e33ab9046653c1f747f3d96a1e36f1a4551acb761539` |

The forced-rectangle case failed the carried positive case's public `containsCustomOutline` assertion. It admitted the corner-crossing outline, producing `[true, true, true]` where the native hit checks supported `[true, false, true]`. The empty fallback failed the public containment assertion in both new zero-axis cases. It rejected all outlines, producing `[false, false, false]` where the native interior and exterior hit checks supported `[true, true, true]` for the outlines. The other selected cases passed in each run, and the preceding geometry and native hit assertions passed in the failing cases.

The OR and always-arc substitutions remained indistinguishable in these three fixtures. The production arc normalizer turns zero-radius arcs into straight segments along the same edges. The missing close token also remained indistinguishable in these fixtures, consistent with the production path normalizer closing the contour at end of input. Broader equivalence and ordinary mutation classifications remain open. The local predicate numbers identify source substitutions from the [tranche](t029-rounded-box-tranche.md). Current ordinary-shard classification and association with historical hosted rows require their own exact report.

The raw reports, source diffs, source checksums and terminal exit codes were retained under `/workspace/scratch/pr95-t029-physical.Io0Uhg85`. Each substitution was restored before the next run. Stock and reverted stock had the same product SHA-256, `1b5384cb5befda2815356d1275142b78c3f0b2aeaebb12a78f1b8eec5788aa32`, and the disposable checkout was removed. This receipt adds no production or test changes.
