# Focused stock refresh and release controls

The two new tests passed on private tests-only candidate `26d4deb1303a52d53b4e5ec8282e815dd97fe407`, tree `31ea29623bd8cbfe715da567c4ce09ce85a94e5d`. Its sole parent was published PR #145 head `bbbec5e8de6f3f070056d8cd54b1d9108b22c1a6`. That head and upstream `bba4a28db59585c8eebb9ee4ab8c306666359428` matched the live GitHub refs before and after the invocation.

Stock Vitest 5.0.5 on Node 26.13.0 used the pinned Chromium 156.0.8078.79, the packaged browser client assets and the existing in-process AX driver. The exact two-name filter selected only the following cases from `packages/elements/test/tooltip.test.ts` in `elements (chromium)`.

- `refreshes the mounted description without moving its exact node past author content`
- `keeps a released description unlinked when its exact node becomes eligible again`

Both tests passed. The other 121 were filtered out, and native and wrapper exits were 0. Vitest reported 2.59 seconds and three nonterminal Lit optimizeDeps messages. The launcher SHA-256 is `6c2b80924972ad31ca293d9172eb2338c32e1976e0988f4b84ca5c7ca62e69e7`. The combined native log SHA-256 is `d05ca937995cc852dd575144fbf81389192a30b5c6b14034a4536407546ccf02` and the JSON SHA-256 is `43bd22c1d6c39abc33b03c3ae9401aa7b501d130d68304cf2feabf1656464304`.

This receipt covers the two focused stock assertions only. The physical variants and their restored controls are pending, and the official Mutation aggregate remains failed. T009 and Phase 2 remain open. [Official Mutation shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713/job/145504382919)
