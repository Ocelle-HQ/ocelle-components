---
phase: 1
round: 4
verdict: changes_requested
base: 16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b
head: d532999fb154bde35c8ee84dace104b1086ec0cf
tdd_check: pass
---

# Phase 1 review, round 4

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R4-01 | blocking | packages/elements/src/ocelle-workflow-canvas.ts:451 | Native keyboard scrolling can leave the bottom of a focused control and its outline outside the viewport. In the built fixture with 0.3 px host padding, set the viewport height eight pixels below the floored bottom coordinate of Follow Publish, focus Follow Revise without scrolling and press Shift+Tab. Follow Publish acquires visible focus but both the border and ring containment assertions fail at default and enlarged widths. This violates the full-outline requirement. | Sign both failing native cases before the fix. Reserve the tokenized outline outset plus rounding clearance during native scrolling. Keep managed focus scroll-free, prove zero requests and repeat the retained recovery tests. |
| R4-02 | blocking | packages/elements/src/workflow-canvas-custom-clip.ts:226 | The FIFO eviction loop always breaks on its first iteration. [SonarCloud](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49410353779/job/152083606685) reports typescript:S1751 and a new-code reliability rating of C against required A. | Read the oldest entry directly under the existing nonempty capacity guard. Preserve failure caching, the 32-entry bound and insertion order. Rerun the retained proof tests and verify the new analysis. |
| R4-03 | blocking | specs/053-workflow-canvas-host-clipping/tasks.md:52,64,70–73 | The historical blocker of 182 mutation findings has no completed replacement verdict in the reviewed evidence. T023, T032 and T033–T036 remain open. | Reconcile the current stock shards against their tested merge and resolve every covered and uncovered finding. Record the exact outcome and completed task evidence before the next approval. Keep both canonical checks current. |
| R4-04 | note | specs/053-workflow-canvas-host-clipping/tasks.md:55 | The [Visual job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49409401199/job/152080252785) still differs on 24 paths. These differences block landing. T026 is sequenced after Phase 1 approval. | Keep existing baselines until the corrected product passes phase review. Verify both engines, camera position after Follow, native viewport paint and every image disposition independently under T026. Require fresh Visual, Unit and Plants verdicts before landing. |

## Test quality

The original 40 assertions, four filter assertions and two dock paint assertions each reproduced on their own red revisions and corresponding final-test overlays. I compared their source statements with the producers and current files. All 46 are present. The built test file is unchanged since the signed fix-3 red. Native key presses and sampled stroke pixels expose neighboring controls covering the outline. The new scroll failure instead concerns the viewport edge. Its scratch reproduction needs a signed red.

The new geometry tests exercise subdivision, winding, contact and limits. The proof tests distinguish FIFO order, projected bounds and a foreign shadow root. The root guard correctly declines an unrecognized tree instead of looking up a document homonym. I found no added skipped or focused cases. The standalone benchmark has its own T027 execution. No new suppression was added by this refactor and I grant no new equivalence exception.

## Checks run

- Both replay reports name this head and pass. Phase 1 has 22 selected suites, no deferred suites and a green head. Phase 2 reproduced its 17 original assertions. The scope explicitly includes source, touch, built, package and Studio suites.
- The independent phase-base Plants listing exited 0 and matched the recorded reason and all 335 selections. It judged none. The phase-base Mutation plan contained 222 shards including intervening main changes. The integrated PR plan has 40. Under the CI-first decision, the plans establish selection only.
- [CI 49409401199](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49409401199) tested merge `82665e55c3e859bb1a4c1a29937dd52ab8cfaf02` over main `b843a430f7bac08aca55b9797c2560acf5ab153e`. The reviewed snapshot shows Typecheck, Code lint, Style lint, Test lint and Accessibility passing. Visual and multiple Plants shards failed. Unit and Mutation had no final pass in that snapshot. The Visual artifact has 24 candidate images. No baseline changed.
- The isolated scroll-margin experiment passed both additional keyboard cases and 14 retained controls. Those results support R4-01 and do not establish a corrected candidate.

## Earlier findings

O3-01 is partially resolved. The bounded geometry extraction, simpler parser, scoped subscriptions and new witnesses are present. R4-02 and R4-03 remain. O3-02 is partially resolved. The signed dock paint correction passed. Reverting the spacing broke 11 of 14 retained checks. The local comparison accounts for 22 images by spacing and the two ReducedMotion images by the resulting Follow camera. R4-01 and the separate T026 disposition remain.
