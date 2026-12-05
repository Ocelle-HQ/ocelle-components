# T009 exact affected Plants selection

The stock command `pnpm --silent run gate:plants -- --affected a71681895a15b788b7b8e1df75839f2b0fcc76d2 --list` ran on exact PR #145 synthetic merge `09dd69701fceecfce656c2dfb39c93ad50b09748`, tree `7f328c90868237a11392a23257eb1ef4cfc43f38`. The selection base `a71681895a15b788b7b8e1df75839f2b0fcc76d2` is the candidate's committed Phase 1 base and an ancestor. The synthetic merge retains ordered parents main `bba4a28db59585c8eebb9ee4ab8c306666359428` and PR head `3d5cb2edf03a760dd177d7b56967af18cc13562d`.

Native stdout reported 331 of 331 Plants selected and none judged. Native stderr recorded the full-selection reason `note: affected: every plant, by .github/workflows/mutation-compact-shadow.yml (not mapped)`. The named workflow is added in the exact phase-base-to-candidate diff. Stdout SHA-256 `6b847a056c692d46476964016bb8abff1126cab370080cd8e11fcaa343eb5f5c`. Launcher SHA-256 `8da12d90163abb7f3992e6624d1c97ae567d74045ab08d2d2c718efab88bbd3f`. Warm frozen offline setup, list command and supervisor each exited zero.

The candidate identity, live refs and warm package exemplar matched before and after. Tracked status was clean throughout the recorded boundary. The supervisor verified its adopted detached-child probe and final drain. The exact sole private detached worktree was recorded, and the private checkout and runtime were removed. Both retained checksum manifests verified.

The local result is selection-only. The separately signed parent `9c69eb388d60a738828635405e4e1787cbf69e85` records the hosted sharded Plants verdict for the same synthetic merge. This list command gives no local affected gate verdict, Mutation result, or landing credit.
