# Private Phase 1 current-main canonical replay

The ordinary `.specify/extensions/story/scripts/tdd-check.sh 1` run passed at exact private head `e3e9031d163db397cc74ea4a6721a1384fd6bb39` and upstream `89d8a68f1b65cf6f854c0aa493ab87db6bac94c9`. Its clean preflight verified the live upstream and the unchanged draft source `4220196aa1d7252a5470d9b0dd647d244a3ccbbb`. It used pinned Node 26.13.0 and pnpm 12.16.1 with the workspace Chromium. The phase base is `a71681895a15b788b7b8e1df75839f2b0fcc76d2`.

Both signed checkpoints retained their exact project, path, case and source assertion identities, including 34 red assertions from `4c6fa239c74a1195828882c143d8340702f77538` and two from `831750de93b668aa661335f5b9a3255e8edda4a2`. The two final-on-base replays retained the same corresponding identities. The same nine retained head project/file pairs ran green in 268.568 seconds with no reported problems. The tracked `tdd-check.json` is byte-identical to stdout of the successful run and has SHA-256 `c8d7cd7dc64bbefdaad20df69fc8f7ad288ac08f78cdf36c5705ced1f2019b4c`.

This receipt covers the tested private head. The [historical hosted stock Mutation failure](stock-mutation-failure-47398254929.md), scoped T007 sensitivity draft and its future exact CI remain separate. T009 and independent phase review remain open before Phase 2.
