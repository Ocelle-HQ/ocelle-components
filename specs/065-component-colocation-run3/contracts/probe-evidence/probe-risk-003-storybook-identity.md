# Probe receipt — RISK-003 (Storybook id pinning under layer titles)

- **Assumption**: Storybook 10.6.5 prioritizes an explicit meta `id` over the title for id generation, so
  pinned ids reproduce today's auto ids exactly under regrouped layer titles (research R-4).
- **Mode**: ci.
- **Run**: https://github.com/Ocelle-HQ/ocelle-components/actions/runs/52225230349
- **PR**: https://github.com/Ocelle-HQ/ocelle-components/pull/177 (draft, isolated probe branch)
- **Base**: d59b3e4522d0992802f75085d20fd26534e5475f
- **Tested head**: 34ce99c724a2d723b3e2df12df298d3432fa7f9d (`probe/component-colocation-run3`; slice stories
  retitled `Atoms/ocelle-icon`, `Atoms/ocelle-button`, `Atoms/ocelle-tooltip`,
  `Molecules/ocelle-copy-field` with pinned meta ids `elements-ocelle-icon`, `elements-ocelle-button`,
  `elements-ocelle-tooltip`, `elements-ocelle-copy-field` — the Storybook-10 auto ids of the old
  `Elements/<tag>` titles, confirmed against integration-test ids such as `elements-ocelle-icon--close`).
- **Command**: the run's `Storybook build` job (`pnpm --dir storybook run build`) and `Visual regression`
  job (every story of the built index captured in light+dark in the pinned linux/amd64 container and compared
  byte for byte with the 904 committed baselines keyed by story id).
- **Expected**: the build succeeds under the existing constraints; the story-id set equals the baseline key
  set exactly (a missing or changed id fails the visual capture/comparison); titles regroup by layer.
- **Observed**: `Storybook build: success`; `Visual regression: success` — all 904 baselines matched byte for
  byte under the regrouped titles with pinned ids, which is only possible if every story id resolved to its
  baseline key.
- **Exit**: 0 (both job conclusions success).
- **Toolchain**: node 26.13.0, pnpm 12.16.1, Storybook 10.6.5 (package.json pins; CI setup action).
- **Isolation**: probe branch isolated; commits never cherry-picked; operator authorization 2026-12-28
  (MOES-Media).
- **Limits**: the slice pins 4 story files; the full migration pins all 45 element-titled story files and
  re-runs gate:visual as mission evidence. The identity argument (ids derive from title unless a meta id is
  present; the visual gate compares by id) is the mechanism the probe exercised.