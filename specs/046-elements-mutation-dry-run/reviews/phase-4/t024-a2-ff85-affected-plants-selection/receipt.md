# T024 A2 exact affected Plants selection

The stock command `pnpm --silent run gate:plants -- --affected 34efb2d00d2a9ce5e9f6c6ac5081b4d3e58d8346 --list` ran on exact PR #148 head `ff85c561dcadc90aaa6da6cfc3d3cda8c63e882e`, tree `a18ce00ec7140a3475ead9f08a32aa87acec829b`. The selection base is the committed Phase 4 base and an ancestor. The live synthetic `31b668366bfc56c9176a405650c2a1e123a3d764` had the same tree and ordered parents main `bba4a28db59585c8eebb9ee4ab8c306666359428` and that PR head.

Native stdout reported 331 of 331 Plants selected and none judged. Native stderr recorded `note: affected: every plant, by gates/lib/mutation/first-use-actions.ts (shared gate source)`. Stdout SHA-256 `0e330e0b60b350fc2f9f55f98dee909c1e9ac2af8ef58fe49d6f4e9e13b894de`. Launcher SHA-256 `5fc60b1e8225b9b49616329ca8e6be71ebb5e705a96f40996bc0aa5b77c36850`. Frozen offline setup, selection command and supervisor each exited zero.

The candidate identity, live refs and warm package exemplar matched before and after the operation. Tracked status was clean at both recorded boundaries. The supervisor verified its adopted detached-child probe and final drain. The exact sole private detached worktree was recorded, and the private checkout and runtime were removed. Both retained checksum manifests verified.

This is local selection evidence only. It gives no local affected gate verdict, Mutation result, or landing credit.
