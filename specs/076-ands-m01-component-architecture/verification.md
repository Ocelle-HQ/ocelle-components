# Verification — 076 ANDS M01 component architecture

Every GitHub-side check of the mission, with the CI evidence that proves each. The mission evidence run is
[50534852085](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/50534852085) on head `6c39143ed`;
the bound-proof run is [50664874957](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/50664874957)
on `a5eba5298`; the final candidate run is
[50678487444](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/50678487444) on `ad4789e76`, which
holds the records and the approved phase-8 verdict.

| Check | Proof |
|---|---|
| typecheck, lint, style-lint, test-lint | run 50534852085, green |
| unit-tests (sharded) | run 50534852085, green |
| csp, prefix, contrast, brand-rules | run 50534852085, green |
| storybook-build | run 50534852085, green |
| manifest, pins, config-copies | run 50534852085, green |
| sandbox-paths | run 50534852085 green; local `gate:sandbox-paths` exit 0 on the landing head (8951 tracked files, none holds a sandbox path) |
| Plants (plan + 77 shards) | run 50534852085 green; receipts `reviews/phase-{1..8}/plants.md` |
| mutation (sharded) | run 50534852085: 190/192 shards green, two gates-side groups cancelled at the old 10-min cap — folded under T037 (`reviews/phase-8/round-2.md`); bound proven by run 50664874957 (shards complete, none cancelled); the gates/bin group's residual findings recorded and proven green locally at `eda05f53b5` (exit 0, 177 mutants, none survived). Final candidate run 50678487444 on `ad4789e76`: green after rerunning two elements shards that stalled in their initial run on the timing-sensitive `minimum hold` plants test (355 s / 360 s between logger records; the reruns of both runs succeeded with no code change); every named check in `gates/gates.json` and the Plants plan/shards verified by name on this commit |
| signoff (range) | local `gate:signoff -- --range <pr-base>..HEAD` on the landing candidate; see the landing round |

## Open operator items

- Repository rulesets and permissions: unchanged by this mission; the operator's.
- The sign-off check and the merge itself: the operator merges PR #164; no agent merges.
- Constitutional amendment (Principle IX): proposed by this mission, ratified by the operator through the
  amendment process (spec priority note; not a precondition for the migration's verifiable outcomes).
- Known flake: the gates/bin mutation group's initial run flakes ~50% on
  `packages/elements/test/node/timing-setter.test.ts` under cold cache and 8-core contention (recorded as
  R4-01 in `reviews/phase-8/round-4.md`); a flake there is infrastructure, not this mission's code.