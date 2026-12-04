# Scoped Chromium mutation witnesses

The integrated tests at `508b9ddc8f4be9e6660cda4e6edb75d29b697eda` preserve the product files from `1033c921`. The three signed returns own separate test files. All seven selected cases passed in the ordinary source-browser `elements` project, including the prior Reveal and Follow cases and the narrow provisional control. Code lint and Test lint passed for all three files. Repository Typecheck passed. The positive receipt SHA-256 is `8aa26950c3b45c319c5ffae147560c729a8369b8555d643091aeffa5334857c1`. [Mutation recovery plan](round-3-mutation-plan.md) · [Phase 2 placement proof](../phase-2/mutation-placement-proof.md)

| Return | Physical replacement and reached assertion |
| --- | --- |
| T029 `6911928a` | In `workflow-canvas-custom-clip.ts:700`, use `ry <= 0` in the rounded rectangle test. The browser paint control still passed. The clip then accepted all three outlines and failed the expected `[true, false, true]` assertion. |
| T031 `c4d1bb89` | In `ocelle-workflow-canvas.ts:1881`, leave the queued refresh flag true during completion. The test reached the idle replacement and found `[false, false]` inert states instead of `[true, false]`. |

The two physical replacement receipts have SHA-256 `cac467f9c18e3862701f90f7e16d607817ca681a9d216347e1aed850be0f9ead` and `c2e895910dd26db859564508e9126560822c02de29ac6f8149d418549bbd0e41`. Both replaced product files were restored to their signed bytes.

The ordinary planner at `45d45b23e7f4b28efce3eddabe593957b79cf413` against main `7913a21c3ac49da8c07e4d90bf52d9529ae5ff97` returned 38 shards. It assigns the representative source lines to `workflow-canvas-custom-clip.ts:691-720`, `workflow-canvas-viewport.ts:478-507` and `ocelle-workflow-canvas.ts:1876-1905`. Its exact plan digest is `27a0cf84b450d5611d57743876ca0a3a80517866892bb120711125be8e83e607`. The current stock shard results, original initial-test diagnosis, both canonical replays and independent reviews remain due. The 490 historical surviving and 487 historical uncovered records remain bound to their original hosted revision.

## T028 current-base planning checkpoint

The archive resumes at signed `12a642259d81f6b70b8893213e091f29bcc8b7f2`. Published PR #140 is still at its ancestor `1782a1aea31867cbc80faee1ad31a57e6a0e8fd6`, with the prior hosted result. The detached preview `e1e872190595d12402de853ddc5cb1a6c39c26e2` integrates current main `4b43c8458872da0466ebadd47484501dcd4c0091` and the archive tip in that order. Its tree is `8755d5d11b350f2117d6b15e261849e751cf7050`. The only merge conflict was the adjacent insertions in the generated run catalog. The preview retains each original row exactly once and leaves the archive's package, workflow, lockfile, mutation project configuration and mission proof bytes intact. The shared Driver, browser commands and shared scenarios have no mission changes in this preview. [PR #140](https://github.com/Ocelle-HQ/ocelle-components/pull/140)

The integrated planner used the normal Mutation entry with `--base 4b43c8458872da0466ebadd47484501dcd4c0091 --plan`. It returned 38 shards and 37 cuts. The JSON digest `27a0cf84b450d5611d57743876ca0a3a80517866892bb120711125be8e83e607` matches the earlier plan byte-for-byte. The existing witnesses map to the same three stock selectors.

| Task | Current selector | Current status |
| --- | --- | --- |
| T029 | `packages/elements/src/workflow-canvas-custom-clip.ts:691-720` | Physical replacement reached the rounded-outline assertion. Stock report remains due. |
| T030 | `packages/elements/src/workflow-canvas-viewport.ts:478-507` | Physical replacement reached the full-fit center assertion. Stock report remains due. |
| T031 | `packages/elements/src/ocelle-workflow-canvas.ts:1876-1905` | Physical replacement reached the inert-state assertion after a definition replacement. Stock report remains due. |

The historical merge is available at exact `0462ab4c9a532ef7a2d8fcb3923502866ea977b3`, with ordered parents `3b61feff1b9fd686c0890a696f38a1bc7516bc38` and `1782a1aea31867cbc80faee1ad31a57e6a0e8fd6` and tree `8a61caf47318fce8646b7b109e9171ada1859db1`. The original job log independently confirms that checkout, base, and the `packages/elements/src/workflow-canvas-custom-clip.ts:331-360` selector. Its terminal line gives an initial test failure and no report, with no named test or hook. Applying the historical range selector and `mutateSpecs` to that checkout produces exactly the same one argument. That worktree has pinned Node 26.13.0, pnpm 12.16.1 and the unchanged stock element runner configuration, lockfile and mutation Vitest project configuration. [Original job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47301242728/job/144933254350)

T028's remaining diagnostic should use that historical worktree, the frozen lock and pinned Playwright Chromium, and the historical element configuration and environment from `strykerEnv`, with stock `--dryRunOnly` and the verified single mutation selector. This diagnostic and the three current representative stock judgments were held while the workspace had concurrent gates under memory pressure. The current planning result supplies no new mutation verdict. Keep T028 and T032 open, along with canonical T024, independent reviews and fresh required CI.
