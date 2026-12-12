---
phase: 1
round: 2
reviewer: human:MOES-Media (operator round, recorded by the orchestrator)
verdict: changes_requested
base: 16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b
head: 78f8b159d03845b339ff117abe6617e9dc298f22
tdd_check: pending
---

# Phase 1 landing corrections

The standing operator approval applies to in-scope rounds: “I preapprove all gates and folds so we can keep driving these missions and ops”. The integrated candidate keeps the same relevant source and test bytes as the first hosted run. [PR #140](https://github.com/Ocelle-HQ/ocelle-components/pull/140) · [Initial CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47301242728)

| ID | Finding | Required change |
| --- | --- | --- |
| O2-01 | The initial Code lint failed with 34 numeric interpolation findings and one unsafe matcher assignment in the geometry test. | Convert those exact interpolation values explicitly and correct the matcher at its existing type boundary. Preserve all signed assertion texts and occurrences, case identities and generated CSS or SVG strings. Re-run the same lint entry point on the corrected file. [Code lint job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47301242728/job/144933032563) |
| O2-02 | The integrated paint guard marks every non-default filter on an ordinary rectangular ancestor unverified before it considers containment. A filter that provably preserves geometry and alpha, such as `grayscale(1)` or `opacity(1)`, can make every visible map action inert. The legacy rectangular path admitted the same fully visible actions. | Confirm the discrepancy with signed native test evidence before changing the product. Require the original action, keyboard route and painted full outline for the verified benign cases. Retain conservative treatment when the color or silhouette effect cannot be established, and for genuinely clipped actions. [FR-002](../../spec.md#functional-requirements) · [Paint guard](../../../../packages/elements/src/workflow-canvas-viewport.ts#L171) |
| O2-03 | Sonar flags the numeric CSS length patterns used for control outline and SVG geometry parsing. Their accepted grammar should stay stable. | Compare the existing and replacement grammars, then run the relevant retained checks. Keep the browser-derived safety and finite-value checks. [Sonar analysis](https://sonarcloud.io/dashboard?id=Ocelle-HQ_ocelle-components&pullRequest=140) |

The benchmark-driver findings belong to the mission verification owner. The Visual artifact contains 24 genuine changes against tracked baselines in the default light and dark themes of the canvas and its workflows. The artifact's proposed baseline files are the candidate captures. Compare them with the tracked originals and account for the focus-reservation spacing in a separate baseline disposition. The first Unit shard's `visual-findings` assertion had 26 findings where its fixture expected two. Classify each affected Plants receipt against the same source evidence and require fresh hosted verdicts. [Visual job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47301242728/job/144933032880) · [Unit shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47301242728/job/144933342177)
