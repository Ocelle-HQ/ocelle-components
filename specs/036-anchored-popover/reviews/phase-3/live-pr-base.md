# Live PR verification base

- Pull request [#108](https://github.com/Ocelle-HQ/ocelle-components/pull/108)
- Original audited tooling commit `e7658048a82d24714f8e395d814a396d2db9e0d2`, pinned at `pilot/036-audited-tooling-base`
- Reviewed feature checkpoint `dc552a395d361883370970394363ac168309d0fa`
- The operator approved retargeting the draft and requesting the scoped capture.
- The previous stacked base had conflicts in four existing test files. The audited base is an ancestor of the feature head. The CI, shared setup, and scoped capture files are byte-identical at the base and feature head.
- The previous isolated workflow established a passing comparison at the audited base. The live runs use GitHub's PR merge checkout and record its ordered parents.

[Original audit](../pilot-base.md) · [Isolated full checks](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222)
