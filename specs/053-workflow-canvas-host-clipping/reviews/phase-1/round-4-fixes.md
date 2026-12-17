# Phase 1 follow-up

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R4-01 | Reserve the tokenized outline and one border width of rounding clearance for native scrolling. Keep managed focus on preventScroll. | Both Shift+Tab sizes failed on 34acf88e9 and passed on the rebuilt package alongside both dock cases. | [Signed red](red-fix-4.log) and the Canvas control style |
| R4-02 | Read the first insertion-ordered key directly when the map contains 32 entries. This removes the single-pass loop reported by [Sonar S1751](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49410353779/job/152083606685). | The cache contract is unchanged. Existing FIFO and failed-lookup tests still apply. | CanvasPathCache.read |
| R4-03 | Strengthened the SVG proof suite with a transform whose diagonal and cross products sum to zero and separate unsupported clip and path witnesses. Both reported substitutions and four related variants failed in isolation. | Coverage witnesses pass on unmutated source. | workflow-canvas-clip-proof.test.ts |
| R4-04 | Keep the stock baseline inventory for T026. | The old and new Visual archives have 72 matching files. | [Current archive](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49409401199/artifacts/16817064976) |

[CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49409401199) tested d532999fb as 82665e55c3e859bb1a4c1a29937dd52ab8cfaf02. Of 40 Mutation shards, 37 passed and two reported one survivor each. The [viewport job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49409401199/job/152080549832) lost runner communication during the command. Its log blob was unavailable and its verdict remains outstanding. The 468-file Unit inventory recorded 16,288 passes and three visual integration failures. All 43 failing Plants jobs were Visual cases. Full hosted checks remain required.

## R4-01 integration correction

[The next run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49419713560) passed Sonar on feab40c2d. The full extra border width moved the narrow pane by one pixel. All 40 Mutation shards stopped during their initial test run. The Unit artifacts showed the same narrow-panel assertion as the local element run, three built scroll-position assertions and the three existing Visual cases. Phase 2 also reproduced the built compact-card failure. The Phase 1 Studio reduced-motion case passed alone, then in its full ten-test suite and hosted Unit.

The original signed no-scroll assertions are the regression witnesses. Both a full and a half border width rounded up on a flush dock. Keeping the allowance just below half a default border preserved the original position and brought fractional outlines into view. The corrected local runs passed all 675 Canvas source and touch cases, all 119 strict-CSP cases including all four keyboard witnesses, and the ten software-delivery tests. Local observation of 52 focused controls on tall Studio pages found no viewport misses. T026 still requires hosted attribution.
