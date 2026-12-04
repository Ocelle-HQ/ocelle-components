# Workflow canvas host clipping verification

The matched benchmark exited 0 on `bdbeff70ebe51db33dbede96d2224d4184b6e966`. All 36 pages completed with zero incomplete or omitted trials and zero candidate witness misses. The 12 baseline pages with a custom CSS or local SVG clip recorded both a selection at a clipped target and local focus on that target. [Benchmark recipe](quickstart.md#matched-performance-check) · [Driver](../../packages/elements/test/browser/workflow-canvas-clipping-benchmark.ts)

## Builds and runtime

Each arm used a separate clean worktree, a frozen offline install and the standard Vite browser build. The driver verified each revision, tree and bundle digest, fetched the bundle through the shared strict-CSP harness, and checked the artifacts again after measurement. Both builds used Node 26.13.0, pnpm 12.16.1, Vite 8.3.5, Playwright 1.64.1 and Chromium 156.0.8078.4 (Playwright revision 1248) on Linux x64.

| Build | Revision | Git tree | Browser bundle bytes | Browser bundle SHA-256 |
| --- | --- | --- | ---: | --- |
| Baseline | `81f6b5ea41140459dbf8622bbf8c4b4e13372678` | `d12dbb23b467edc9de93057d83f2c87bbed2c523` | 389,477 | `6a4993dc46a495ec69f0fdc2aaf89ce784a6971dee50dbdc84dbe230d65b2f4d` |
| Candidate | `bdbeff70ebe51db33dbede96d2224d4184b6e966` | `aa26791c3f61f9cf311423278b92828e4c6057a4` | 415,405 | `7d1598caabec52b7d60774d141386ff8c34215f37a95083cf10d16739b07c9d4` |

Both arms share lockfile SHA-256 `844f5846b9d9baf66dc658c435cd7af0cf7e7e4b51bfacf9ce3fac5a02d012ab`. The measured driver SHA-256 is `9113cc7a9b319bd101a3af02c0e227830067984da1dcb9007f4b62a9be1ac803`. The raw benchmark JSON SHA-256 is `0ccbffbac99289d38c48c2b24226568818b4d8118fe659ec31e1de8e6a0b58f9`, and the build receipt SHA-256 is `b1eb0d8773e98de1f713f18151125281251eddd728e32f9ff5262df9d490045f`.

## Measured setup

The four-column graphs had 12 nodes and 14 edges or 96 nodes and 126 edges. Each build ran the polygon control, custom CSS `path()` and local SVG `clipPath` in a 980 × 660 CSS-pixel host at a 1060 × 780 viewport and DPR 1. Each size and clip had three paired repetitions using fresh pages. The candidate ran first in repetition two. Each page completed 10 warm-up and 40 measured samples, totaling 360 warm-up and 1,440 measured samples.

Each sample varied the host clip and supplied viewport, waited for eligibility to settle, and performed the same geometry read. The observed map bounds in screen pixels were `(20, 72, 980, 424)` on the baseline and `(20, 74, 980, 422)` on the candidate, expressed as left, top, width and height. Every sample matched the supplied viewport projection and emitted zero requests. Every page recorded zero CSP violations, outside requests, failed requests and console errors.

## Input and visible outcomes

Each page recorded three trusted inputs at their intended targets, for 108 observations. Every allowed keyboard selection emitted one `ocelle-workflow-node-select` for Step 1. Each captured click reached the original Step 2 action and lost its paint witness when the clip changed at fixed geometry. The table counts requests made by the input witnesses separately from the timed host updates.

| Build and clip cases | Pages | Allowed Step 1 selections | Intercepted captured clicks | Step 2 selection requests from capture | Reveal viewport proposals | Clipped local focus on Reveal | Available actions, clipped / open |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Baseline polygon | 6 | 6 | 6 | 0 | 6 | 0 | 9 / 12 |
| Baseline CSS and SVG | 12 | 12 | 0 | 12 | 0 | 12 | 12 / 12 |
| Candidate, all clips | 18 | 18 | 18 | 0 | 18 | 0 | 9 / 12 |

Each candidate Reveal sent exactly one `ocelle-workflow-canvas-viewport-request` for `{ x: 142, y: 150, scale: 1 }`. Focus stayed on Reveal and the original action remained unavailable while the proposal was held. The six baseline polygon pages had the same outcome with `{ x: 142, y: 151, scale: 1 }`. On the 12 baseline CSS and SVG pages, Reveal focused the original clipped Step 2 action locally and sent zero viewport requests. The input witnesses emitted zero position or connection requests. The approved behavioral suites separately cover host acceptance and original-action focus transfer. [Consumer contract](../029-workflow-canvas/contracts/workflow-canvas.md#keyboard-touch-and-host-inspector) · [Phase 2 review](reviews/phase-2/round-1.md)

## Per-page timing

Each timing cell gives the median and p95 in milliseconds, followed by the page wall time in seconds. Percentiles use the 40 measured samples per page. Wall time covers each whole page trial. The sum of page wall times was 151.166 s, and the entire benchmark took 152.124 s including setup and cleanup.

| Nodes | Clip | Repetition | Order | Baseline median / p95 / wall | Candidate median / p95 / wall |
| ---: | --- | ---: | --- | ---: | ---: |
| 12 | polygon | 1 | Baseline first | 31.20 / 31.60 / 2.431 | 31.10 / 32.50 / 2.165 |
| 12 | polygon | 2 | Candidate first | 31.45 / 34.60 / 2.149 | 31.10 / 31.60 / 2.168 |
| 12 | polygon | 3 | Baseline first | 31.35 / 34.70 / 2.201 | 31.40 / 36.40 / 2.214 |
| 12 | custom-css | 1 | Baseline first | 31.30 / 34.40 / 2.201 | 31.40 / 31.90 / 2.170 |
| 12 | custom-css | 2 | Candidate first | 31.30 / 33.20 / 2.138 | 31.70 / 35.30 / 2.217 |
| 12 | custom-css | 3 | Baseline first | 31.25 / 31.90 / 2.180 | 31.00 / 31.50 / 2.165 |
| 12 | local-svg | 1 | Baseline first | 31.20 / 31.80 / 2.216 | 31.45 / 32.60 / 2.195 |
| 12 | local-svg | 2 | Candidate first | 31.50 / 31.80 / 2.167 | 31.40 / 35.00 / 2.205 |
| 12 | local-svg | 3 | Baseline first | 31.40 / 47.30 / 2.274 | 31.50 / 34.90 / 2.364 |
| 96 | polygon | 1 | Baseline first | 123.20 / 237.40 / 8.391 | 119.95 / 224.30 / 8.068 |
| 96 | polygon | 2 | Candidate first | 119.10 / 255.80 / 7.915 | 127.30 / 248.00 / 8.348 |
| 96 | polygon | 3 | Baseline first | 123.95 / 273.80 / 8.747 | 112.90 / 207.60 / 7.182 |
| 96 | custom-css | 1 | Baseline first | 31.40 / 49.10 / 2.614 | 128.25 / 259.90 / 8.604 |
| 96 | custom-css | 2 | Candidate first | 28.85 / 36.30 / 2.432 | 117.90 / 231.80 / 8.388 |
| 96 | custom-css | 3 | Baseline first | 29.05 / 36.90 / 2.314 | 152.95 / 225.00 / 7.458 |
| 96 | local-svg | 1 | Baseline first | 31.10 / 40.70 / 2.431 | 125.70 / 238.70 / 7.828 |
| 96 | local-svg | 2 | Candidate first | 30.20 / 44.90 / 2.388 | 115.45 / 226.30 / 7.863 |
| 96 | local-svg | 3 | Baseline first | 29.60 / 38.10 / 2.425 | 142.10 / 240.10 / 7.949 |

For the 96-node CSS and SVG cases, baseline page medians ranged from 28.85 to 31.40 ms and candidate page medians from 115.45 to 152.95 ms. These intervals include host updates, frame settling and the final geometry read. The CSS and SVG arms produced different eligibility outcomes, as recorded above. The plan assigns no independent latency threshold. [Measurement plan](plan.md#matched-performance-verification)

## Landing evidence

The benchmark complements the canonical behavioral evidence. Phase 1 retained 40 signed assertions and its candidate suites passed. The folded Phase 2 replay retained 17 signed assertions and passed the candidate suites. Full hosted checks, including Mutation and Plants, remain due. Repeat the benchmark if landing changes the browser bundle or the benchmark driver. [Phase 1 replay](reviews/phase-1/tdd-check.json) · [Phase 2 post-fold replay](reviews/phase-2/tdd-check.json) · [Local checks](reviews/phase-2/checks.md)
