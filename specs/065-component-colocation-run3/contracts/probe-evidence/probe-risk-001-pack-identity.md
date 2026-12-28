# Probe receipt — RISK-001 (published dist contract identity)

- **Assumption**: the post-build relayout with specifier rewriting preserves the published dist contract —
  flat `dist/<tag>.js` / `.d.ts` per element, the package exports map resolving, and the packed tarball
  byte-shape identical to the pre-move baseline (research R-1).
- **Mode**: ci (the local mode is impossible in the mission checkout: no node_modules, node v22.22.2 vs the
  repo's pinned 26.13.0).
- **Run**: https://github.com/Ocelle-HQ/ocelle-components/actions/runs/52254608362
- **PR**: https://github.com/Ocelle-HQ/ocelle-components/pull/177 (draft, isolated probe branch)
- **Base**: d59b3e4522d0992802f75085d20fd26534e5475f (branch head of
  `workflow/design-evidence-and-execution-review`, verified equal to the assurance base)
- **Tested head**: 075e2f6e79d8f3a1cb0f9811e3cdecc560182f28 (branch `probe/component-colocation-run3`;
  slice: ocelle-icon, ocelle-button, ocelle-tooltip, ocelle-copy-field nested under
  `src/components/{atoms,molecules}/<tag>/` + barrels + post-build relayout with specifier rewriting;
  commits 12ae3a1 … 075e2f6)
- **Command**: the run's `Unit tests` job — the `elements-build` vitest project runs `pnpm build` (tsc + vite
  + relayout) and the build/pack assertions over the produced dist.
- **Expected**: the build completes; the packed dist exposes the flat per-element entry points and the
  exports map resolves (build test exit 0).
- **Observed**: job `Unit tests: success` (the elements-build project's build + pack assertions pass over the
  relaid-out dist).
- **Exit**: 0 (job conclusion success).
- **Toolchain**: node 26.13.0, pnpm 12.16.1 (package.json engines; CI setup action restores the pins).
- **Isolation**: the probe branch is isolated from the mission branch; the probe commits are never
  cherry-picked into the mission; operator authorization 2026-12-28 (MOES-Media) for the probe branch +
  draft PR.
- **Limits**: the slice proves the relayout mechanism on 4 nested + 49 flat elements; the full 53-element
  migration re-runs the same build/pack assertions as mission evidence.