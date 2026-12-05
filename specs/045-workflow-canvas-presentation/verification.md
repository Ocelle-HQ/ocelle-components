# Landing verification for #118

The approved triage is [mission 045](../../triage/045-workflow-canvas-presentation.md). All three phases are complete, approved and folded. Their test-first receipts passed on the recorded historical revisions. The landing merge preserves those commits and integrates `main` at `0275440b71e11ed0245c11ebb6404760f365aa60`.

| Plan coverage | Evidence |
| --- | --- |
| Directional routes, graph-anchored grid and named navigation | [Phase 1 verification](reviews/phase-1/verification.md) and [test-first receipt](reviews/phase-1/tdd-check.json) |
| Zoom and editing controls, narrow layout, focus, forced colors and reduced motion | [Phase 2 verification](reviews/phase-2/verification.md) and [test-first receipt](reviews/phase-2/tdd-check.json) |
| Compact Software delivery canvas, host acceptance and rejection, read-only inspection, strict packaged behavior and light/dark baselines | [Phase 3 verification](reviews/phase-3/verification.md), [test-first receipt](reviews/phase-3/tdd-check.json) and [capture inventory](reviews/phase-3/baseline-inventory.md) |
| Current-main Storybook inventory, accessibility, visual regression, mutation and Plants | [Integrated CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47163409358) ran the same source, tests, fixtures and baselines as the landing candidate. Storybook built 445 stories. Visual regression matched all 890 story-theme captures. The unit test aggregate, Accessibility, Mutation testing and Plants passed. |
| Landing candidate checks and review | [PR #120 checks](https://github.com/Ocelle-HQ/ocelle-components/pull/120/checks) and [independent landing review](reviews/landing/round-1.md) |

The earlier [Visual regression failure](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47145585708/job/144392588126) was on the phase 2 draft. The current-main integration includes the updated pinned captures for the existing authoring and run-inspection stories. The broader CI proof covers their combined behavior with the new canvas.
