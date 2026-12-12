# Verification for reviewed fix-parent replay

The [phase reviewer](reviews/phase-1/round-1.md) approved all four tasks. The [archive](https://github.com/Ocelle-HQ/ocelle-components/commit/95ca22f8bb0284c1af2579400d9bda9b7d304236) preserves the original review and signed red commits. The [history map](reviews/history-map.txt) records seven pairs with identical trees. The eighth commit remaps the evidence. Both red commits still change only the native fixture.

Cold replay passed on the folded head `d85111d5` and again on `1186fd3a` with [main pinned](reviews/phase-1/replay-upstream.sha) to `f13d1024`. The [integrated receipt](reviews/phase-1/tdd-check.json) records two historical failures, their checks against the earlier implementations and seven passing files at the head. All five steps ran without cache reuse.

[Pre-fold CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/48973897785) passed all 19 named checks on `2dc2e0aa`. The optional full-suite comparison was skipped. The [SonarCloud check](https://github.com/Ocelle-HQ/ocelle-components/runs/150631075720) reported zero new issues. The nine gate and test files are unchanged through the fold. The [PR](https://github.com/Ocelle-HQ/ocelle-components/pull/149) tracks the independent landing decision, final head and merge SHA, fresh required checks and SonarCloud result.

This tooling change leaves [issue #111](https://github.com/Ocelle-HQ/ocelle-components/issues/111) open. Its owner must reconstruct the three conflict pairs against the actual merged main before replaying that work.
