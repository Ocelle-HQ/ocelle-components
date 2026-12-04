# Scoped Chromium mutation witnesses

The integrated tests at `508b9ddc8f4be9e6660cda4e6edb75d29b697eda` preserve the product files from `1033c921`. The three signed returns own separate test files. All seven selected cases passed in the ordinary source-browser `elements` project, including the prior Reveal and Follow cases and the narrow provisional control. Code lint and Test lint passed for all three files. Repository Typecheck passed. The positive receipt SHA-256 is `8aa26950c3b45c319c5ffae147560c729a8369b8555d643091aeffa5334857c1`. [Mutation recovery plan](round-3-mutation-plan.md) · [Phase 2 placement proof](../phase-2/mutation-placement-proof.md)

| Return | Physical replacement and reached assertion |
| --- | --- |
| T029 `6911928a` | In `workflow-canvas-custom-clip.ts:700`, use `ry <= 0` in the rounded rectangle test. The browser paint control still passed. The clip then accepted all three outlines and failed the expected `[true, false, true]` assertion. |
| T031 `c4d1bb89` | In `ocelle-workflow-canvas.ts:1881`, leave the queued refresh flag true during completion. The test reached the idle replacement and found `[false, false]` inert states instead of `[true, false]`. |

The two physical replacement receipts have SHA-256 `cac467f9c18e3862701f90f7e16d607817ca681a9d216347e1aed850be0f9ead` and `c2e895910dd26db859564508e9126560822c02de29ac6f8149d418549bbd0e41`. Both replaced product files were restored to their signed bytes. The current stock shard results, original initial-test diagnosis, both canonical replays and independent reviews remain due. The 490 historical surviving and 487 historical uncovered records remain bound to their original hosted revision.
