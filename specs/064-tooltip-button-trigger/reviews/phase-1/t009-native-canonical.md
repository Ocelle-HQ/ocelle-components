# T009 exact cold canonical replay

Stock Phase 1 replay on `70edd6cde1cdc9aab821b0015c5938f3d7e7b065`, tree `3c22d4c5d1724d8ca7df97a7264cbb22f733d325`, passed against upstream `bba4a28db59585c8eebb9ee4ab8c306666359428`. Independent review matched the 34 phase producer and two fix producer assertions including old physical lines, both final-test overlays, and the complete nine-file head selection. All five lanes were cold. The final base and head exits were 1 and 0, and the wrapper returned 0 with no problems. Raw stdout equals [the stock JSON](tdd-check.json) with SHA-256 `8475a7d63ac29ad028ce714982cadb852da30f2eabb3ba8b6c917fcaa58f0c64`.

The reviewer matched the head log and live refs, independently observed the checkout and process census clear after cleanup, and verified the detached-child probe and drain records. Outer and supervisor stderr were empty. The head log retains three Vite dependency optimization notices alongside the green result.

Required [hosted Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713/attempts/1) still failed on published PR #145 head `bbbec5e8de6f3f070056d8cd54b1d9108b22c1a6`. The two new tests' earlier physical controls and this canonical result are bound to their own candidates. Remaining T009 phase gates and independent approval stay open, and Phase 2 has not started.
