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

## Landing benchmark for PR #140

The integrated benchmark exited 0 on `4603604819ec9888e23863cc1df77441b3c69f5e`, which incorporates main `3b61feff1b9fd686c0890a696f38a1bc7516bc38`. Upstream source and lockfile changes required a fresh frozen offline install and Vite browser build for the candidate. The original baseline artifact, driver and toolchain pins were reused. The before and after revision, lockfile and bundle checks matched for both clean worktrees.

| Build | Revision | Git tree | Browser bundle bytes | Browser bundle SHA-256 | Lockfile SHA-256 |
| --- | --- | --- | ---: | --- | --- |
| Baseline | `81f6b5ea41140459dbf8622bbf8c4b4e13372678` | `d12dbb23b467edc9de93057d83f2c87bbed2c523` | 389,477 | `6a4993dc46a495ec69f0fdc2aaf89ce784a6971dee50dbdc84dbe230d65b2f4d` | `844f5846b9d9baf66dc658c435cd7af0cf7e7e4b51bfacf9ce3fac5a02d012ab` |
| Candidate | `4603604819ec9888e23863cc1df77441b3c69f5e` | `ff3c35d23c02324764b5c60b8dad9c0b05772f61` | 417,367 | `3a112d69ab5abd6b8c61c1aea02e1b1e8829aaecb970bad88a529ad0a6bc2d09` | `4a321a83271ee06f40536fda029886640d5ecc89348857e5174957bbc98c3a9c` |

The raw benchmark JSON SHA-256 is `380da9e8f84c71b394df7313f292c2bd17bedb2ccc0747ff712a852e64e7fb78`. The integrated build receipt SHA-256 is `3a3b170b3dda6b4d0202bdc7bb8a6fa19a746884ad42dede6dff00a4ff87842c`. The driver SHA-256 remains `9113cc7a9b319bd101a3af02c0e227830067984da1dcb9007f4b62a9be1ac803`. [Benchmark recipe](quickstart.md#matched-performance-check)

All 36 pages completed 10 warm-up and 40 measured samples each, with zero omissions, incomplete pages, candidate misses or cleanup errors. All 1,800 sample records matched the earlier run on geometry, viewport projection, action count and zero emitted requests. All pages recorded zero CSP, network and console diagnostics. The 108 trusted input records matched the earlier run, including target, focus, paint and request details. All 36 allowed Step 1 inputs emitted one selection. All 18 candidate pages intercepted the captured Step 2 click and sent exactly one Reveal viewport proposal while retaining focus on Reveal. The six baseline polygon pages behaved the same way, with the original baseline proposal geometry. The 12 baseline CSS and local SVG pages each emitted a selection from the clipped Step 2 click and focused the clipped action locally on Reveal. The candidate kept the original action unavailable while each proposal was held.

The integrated run took 149.693 s including setup and cleanup. Page wall times summed to 149.198 s. For the 96-node CSS and local SVG pages, baseline medians ranged from 29.30 to 30.65 ms and candidate medians from 115.45 to 141.15 ms. The two builds produced the eligibility outcomes above, and the plan sets no independent latency threshold. Each timing cell gives the median and p95 in milliseconds, followed by the page wall time in seconds. [Measurement plan](plan.md#matched-performance-verification)

| Nodes | Clip | Repetition | Order | Baseline median / p95 / wall | Candidate median / p95 / wall |
| ---: | --- | ---: | --- | ---: | ---: |
| 12 | polygon | 1 | Baseline first | 31.25 / 31.60 / 2.255 | 31.30 / 31.80 / 2.163 |
| 12 | polygon | 2 | Candidate first | 31.50 / 31.70 / 2.101 | 31.25 / 31.90 / 2.133 |
| 12 | polygon | 3 | Baseline first | 31.35 / 31.80 / 2.134 | 31.40 / 31.70 / 2.303 |
| 12 | custom-css | 1 | Baseline first | 31.45 / 31.80 / 2.215 | 31.05 / 31.60 / 2.197 |
| 12 | custom-css | 2 | Candidate first | 31.40 / 31.70 / 2.186 | 31.50 / 31.90 / 2.166 |
| 12 | custom-css | 3 | Baseline first | 31.50 / 31.80 / 2.185 | 31.45 / 31.80 / 2.182 |
| 12 | local-svg | 1 | Baseline first | 31.50 / 31.80 / 2.214 | 31.60 / 31.90 / 2.182 |
| 12 | local-svg | 2 | Candidate first | 31.60 / 31.80 / 2.152 | 31.60 / 31.90 / 2.248 |
| 12 | local-svg | 3 | Baseline first | 31.40 / 31.80 / 2.120 | 31.50 / 31.80 / 2.147 |
| 96 | polygon | 1 | Baseline first | 115.10 / 215.20 / 7.204 | 119.70 / 218.60 / 7.841 |
| 96 | polygon | 2 | Candidate first | 117.35 / 226.90 / 7.371 | 112.30 / 229.70 / 7.531 |
| 96 | polygon | 3 | Baseline first | 114.85 / 222.80 / 7.582 | 117.50 / 243.20 / 7.978 |
| 96 | custom-css | 1 | Baseline first | 29.60 / 56.70 / 2.565 | 116.10 / 229.50 / 7.692 |
| 96 | custom-css | 2 | Candidate first | 30.50 / 38.50 / 2.676 | 115.45 / 225.70 / 7.861 |
| 96 | custom-css | 3 | Baseline first | 29.30 / 36.30 / 2.679 | 119.40 / 232.10 / 7.645 |
| 96 | local-svg | 1 | Baseline first | 30.65 / 37.70 / 2.562 | 116.40 / 253.00 / 8.250 |
| 96 | local-svg | 2 | Candidate first | 30.35 / 46.40 / 2.747 | 141.15 / 285.70 / 9.121 |
| 96 | local-svg | 3 | Baseline first | 29.90 / 36.80 / 2.420 | 127.55 / 253.60 / 8.190 |

### Benchmark applicability after the pixel-text merge

Merge `fd8f8dc9766562155027f3d7f9c324e11298bf38` incorporated main `7913a21c3ac49da8c07e4d90bf52d9529ae5ff97`. The upstream changes add the Unit text-rasterization observation and its documentation. The build still uses the explicit `vite.browser.config.ts` library entry, its unchanged source tree and unchanged dependency pins. The build recipe has no Git revision input. The standalone benchmark still uses the same driver, strict-CSP server, page helpers, fixtures, token sources and styles. The measured candidate remains `4603604819ec9888e23863cc1df77441b3c69f5e` for the bundle and driver digests above. [Browser build recipe](../../packages/elements/vite.browser.config.ts) · [Benchmark driver](../../packages/elements/test/browser/workflow-canvas-clipping-benchmark.ts)

Both phase replay pins now use the integrated main revision. The original Phase 1 base and red remain `16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b` and `d094ffd8d69034698e1d5a12d235e97c583925e8`. The original Phase 2 base and red remain `63f6e1c80333be85bfba443d02bdaf6700cf9388` and `ba940a0693b12ff3e284a2b7e60824d3d1ad31fb`. The upstream Vitest configuration and browser command additions are inputs to the canonical phase checks. Both integrated replays and the required hosted checks remain due. [Phase 1 replay pin](reviews/phase-1/replay-upstream.sha) · [Phase 2 replay pin](reviews/phase-2/replay-upstream.sha)

## T027 matched run after visual review

The [standard driver](quickstart.md) exited 0 after 156.60 s. All 36 trials completed with no missing samples, omitted pages, candidate misses or diagnostic errors. Each trial used ten warmups and 40 measurements. Both clean worktrees used frozen installs and Vite browser builds on Linux x64, Node 26.13.0, pnpm 12.16.1, Playwright 1.64.1, Chromium 156.0.8078.4 and Vite 8.3.5. Raw result SHA-256 `b86d353d79ab8ca75be6fd903d39eb4f75314b18dcca84d959e0f17c3900c02f`.

Baseline `81f6b5ea41140459dbf8622bbf8c4b4e13372678`, tree `d12dbb23b467edc9de93057d83f2c87bbed2c523`, lockfile SHA-256 `844f5846b9d9baf66dc658c435cd7af0cf7e7e4b51bfacf9ce3fac5a02d012ab`, 389,477 bytes, served bundle SHA-256 `6a4993dc46a495ec69f0fdc2aaf89ce784a6971dee50dbdc84dbe230d65b2f4d`.

Candidate `d52cf206d8cedfbc8cabc9a28396e41ed84de2d8`, tree `ed04ef0582eb487d27ad6ce7fd358f4fd71bdce0`, lockfile SHA-256 `e2b5615b2626c9083bff05e23957c66f585f63f7edcf599e5382fa75f516ec2b`, 431,849 bytes, served bundle SHA-256 `9c0cdfaa269a77ee260303555065b2d70ab60fa2c857f8c57ed0610bae403726`.

All 18 candidate trials intercepted the clipped target and issued a named viewport proposal. Six polygon baseline trials did the same. The other 12 baseline trials emitted requests and focused a clipped target. For 96-node CSS and SVG clips the candidate median ranged from 134.25 to 152.15 ms versus 30.30 to 37.30 ms on the baseline. These end-to-end timings include the cost of verifying clipping and updating action eligibility. The baseline missed both behaviors on these cases.

| Nodes | Clip | Trial | First | Baseline median / p95 (ms) | Candidate median / p95 (ms) |
| ---: | --- | ---: | --- | ---: | ---: |
| 12 | polygon | 1 | baseline | 31.25 / 36.40 | 30.70 / 40.00 |
| 12 | polygon | 2 | candidate | 30.15 / 36.70 | 31.10 / 40.60 |
| 12 | polygon | 3 | baseline | 31.50 / 36.70 | 29.95 / 40.40 |
| 12 | custom-css | 1 | baseline | 31.10 / 37.70 | 31.05 / 39.40 |
| 12 | custom-css | 2 | candidate | 31.50 / 32.70 | 31.65 / 37.60 |
| 12 | custom-css | 3 | baseline | 31.55 / 33.50 | 31.60 / 32.30 |
| 12 | local-svg | 1 | baseline | 31.85 / 32.20 | 32.00 / 32.50 |
| 12 | local-svg | 2 | candidate | 31.60 / 32.10 | 31.80 / 32.20 |
| 12 | local-svg | 3 | baseline | 31.90 / 32.80 | 31.70 / 32.20 |
| 96 | polygon | 1 | baseline | 145.15 / 290.40 | 132.05 / 268.70 |
| 96 | polygon | 2 | candidate | 136.55 / 259.60 | 151.05 / 283.60 |
| 96 | polygon | 3 | baseline | 136.75 / 254.70 | 133.15 / 257.20 |
| 96 | custom-css | 1 | baseline | 37.30 / 47.90 | 135.10 / 247.20 |
| 96 | custom-css | 2 | candidate | 30.30 / 36.00 | 135.80 / 275.10 |
| 96 | custom-css | 3 | baseline | 31.05 / 40.50 | 134.25 / 250.50 |
| 96 | local-svg | 1 | baseline | 34.25 / 42.10 | 135.65 / 274.60 |
| 96 | local-svg | 2 | candidate | 30.90 / 36.40 | 152.15 / 259.20 |
| 96 | local-svg | 3 | baseline | 33.25 / 37.50 | 134.25 / 265.80 |
