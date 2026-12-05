# Op071 exact affected Plants selection

Stock selection used `pnpm --silent run gate:plants -- --affected 83cc294991d90013517966ae59a42c777e1c53dc --list` on exact PR #149 head `24c45a96faf28400a5589772d3ce84fa8b9ccaaa`, tree `152177742716e416709afe8b9db0a9e8a42bea0c`. The selection base is the committed Phase 1 base and an ancestor. The pinned ordered synthetic commit `9dfba0a8d96a5c61fa9d078751d016a0677e0e6b` had that same tree with ordered parents main `bba4a28db59585c8eebb9ee4ab8c306666359428` and that PR head. Those are local immutable object pins recorded before and after the operation.

Stock stdout reported 331 of 331 Plants selected and none judged. Its SHA-256 is `0b41d81864f9ec93dd6adc5ce6ae73c0d8f7e14e89f691657fd4d9ab62c65359`. Stderr recorded `note: affected: every plant, by gates/bin/story-evidence.ts (shared gate source)`. The admitted launcher had SHA-256 `03d06a9956595cf50d1abbeb59063ad92f72deab3f67c94bd55d9e801ac39fa6`.

The frozen offline setup, stock list command and supervisor each exited zero. The head/tree, object pins and warm package exemplar matched before and after. Tracked status was clean at both recorded boundaries. The supervisor verified its adopted detached-child probe and final drain, the exact sole detached worktree was recorded, and its checkout and runtime were removed. Both retained checksum manifests verified.

This is exact local selection evidence only. It carries no affected Plants verdict, hosted gate transfer, Mutation result, or landing credit.
