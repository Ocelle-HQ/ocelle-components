# Phase 1 affected Plants

- base: `a71681895a15b788b7b8e1df75839f2b0fcc76d2`

## Current judgment on 14 December

The phase base is unchanged. At head `846468892cd43731702e9d499b120ebfc579991a`, the affected list exited 0 and selected every case.

```text
$ node gates/bin/plants.ts -- --affected a71681895a15b788b7b8e1df75839f2b0fcc76d2 --list
note: affected: every plant, by .github/workflows/mutation-compact-shadow.yml (not mapped)
plants: affected since a71681895a15b788b7b8e1df75839f2b0fcc76d2: 335 of 335 plants selected, none judged (--list)
```

[Hosted Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49184872154/job/151314989089) ran that entire inventory including the container cases on merge `7a4fb0cf366be3abfdff18b9d6c6fb8562d68153` with main `7d2285ad070a8eb1aed64b80191d077f3ec2ba3f`. Exit 0. The aggregate reported “335 plants of 18 gates and the registry judged, every plant as expected.”

## Historical runs before integration

`pnpm run gate:plants -- --affected a71681895a15b788b7b8e1df75839f2b0fcc76d2 --list` selected 21 of 326 at the signed Phase 1 receipt. The candidate `92aedf2dff6cac88dad85f0963d5a64ff27d9701` then ran the same affected scope with `--skip-container`. It exited zero after all 16 non-container cases returned their expected result, including the built Storybook and Axe plants. The selection reported five skipped Visual plants.

- `visual/fail-missing-baseline`
- `visual/fail-one-pixel`
- `visual/fail-same-pixels-other-bytes`
- `visual/fail-token-changed`
- `visual/pass-repository`

The required hosted Plants aggregate remains due for the complete registry and its Visual verdicts. [Phase checks](t009-ownership-observer-evidence.md)

## Phase 1 post-#132 complement

The stock affected run used reviewed candidate `cc9c4cdb0667f812714fc596da00f26e310690ad` (tree `de445eb1e6cb3dc2c422dfff7fdd121ac7fbb042`) and upstream base `aa99e4b8b1266857a267cdef6d0448330a6eb6c4`. Its command was `pnpm --silent run gate:plants -- --affected aa99e4b8b1266857a267cdef6d0448330a6eb6c4 --skip-container`. The lockfile-frozen offline install reused all 503 packages. The run used Node 26.13.0, pnpm 12.16.1 and Chromium 156.0.8078.79 on two CPUs.

On the same candidate, `--affected a71681895a15b788b7b8e1df75839f2b0fcc76d2 --list` selected all 331 plants because the intervening `.github/workflows/mutation-compact-shadow.yml` is unmapped. That historical-base selection judged no cases. The narrower actual-main run complements the earlier signed phase-base receipt above.

The exact [canonical replay](post-132-independent-replay.md) passed the built fixture on this candidate using `elements-browser` global setup and the element package's Vite browser configuration. The upgrade tests compared the served aggregate bytes with the build output and observed `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'` on the actual document response. They checked the exact request set for each scenario, including the upgrade document, tokens and delay stylesheets, the Schibsted Grotesk font and the applicable entry modules and aggregate. They asserted zero CSP violations, out-of-list requests, failed requests and console or page errors. This is the canonical built fixture evidence for the tested revision. Five container Visual plants, the full hosted Plants aggregate, scoped Mutation and independent behavioral review remain outstanding.

The actual-main run selected 21 of 331 cases and hit its 15-minute limit (exit 124) during `axe/pass-repository`. The timing log records completed invocations for 15 cases (contrast, brand rules, 12 manifest cases and Storybook build). The process wrote no final verdict, so those timings establish execution only. The five Visual cases listed above were excluded by `--skip-container`. No local Axe or aggregate Plants judgment is available from this run. GitHub main resolved to the pinned base before and after the run.

The retained run stderr SHA-256 is `1b4ca0c1c45e8e3fa4bed82ed906532d25665d7b06fa73ffa10aafa3bc2cb9ba`. Its stdout was empty. The historical list stdout SHA-256 is `6b847a056c692d46476964016bb8abff1126cab370080cd8e11fcaa343eb5f5c` and stderr SHA-256 is `37f95d8aa9e8e7409cc40e5feb30c3810f9d87a9c61716b753e9c4b3080b305c`.

## Round 2 after R1-01

The affected list at `f772887d6a047901d087162374bc38901514b281` exited 0 with the same phase base, unmapped workflow note and 335 of 335 selection above. [Hosted Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49190884281/job/151334679453) checked out `57ac26269ec87a58441817e4b1d370c5ac09e148` and exited 0. All 335 cases across 18 gates and the registry returned the expected judgments.
