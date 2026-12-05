# T004 hosted Code lint findings

[Code lint job 145546421479](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47479377014/job/145546421479) failed on draft #149 head `a2308b1878188b036289d8e19ed559542d8d1636`, synthetic checkout `5a083bcedae8905ea7c2ea36296d3d7d4b3b64e7`. Its two findings are `@typescript-eslint/no-unsafe-assignment` at fixture lines 212 and 358.

Signed candidate `1d1e62b3b6c5e877c559b3fe8441ce6c397e3a20` adds two `unknown` type assertions to those expected matcher values. Independent review verified the exact diff, unchanged assertion lines 200 and 354, and absence of emitted JavaScript changes. Scoped Code lint, Test lint and TypeScript passed. The retained official job log SHA-256 is `bbb1d1e045c2b0a340bcb84251dff81e056be977423cdc8e5a48ef0f98044f14`.

The correction is archived while the original hosted attempt supplies its remaining Mutation and other results. Fresh CI on an updated exact candidate and independent phase approval remain pending.
