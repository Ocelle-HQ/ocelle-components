# Probe receipt — RISK-002 (manifest regeneration identity)

- **Assumption**: recursive discovery plus nested-source→flat-dist mapping regenerates
  `packages/elements/custom-elements.json` byte-identical to the committed one (research R-2).
- **Mode**: ci (the local mode is impossible in the mission checkout: no node_modules, node v22.22.2 vs the
  repo's pinned 26.13.0).
- **Run**: https://github.com/Ocelle-HQ/ocelle-components/actions/runs/52225230349
- **PR**: https://github.com/Ocelle-HQ/ocelle-components/pull/177 (draft, isolated probe branch)
- **Base**: d59b3e4522d0992802f75085d20fd26534e5475f (branch head of
  `workflow/design-evidence-and-execution-review`, verified equal to the assurance base)
- **Tested head**: 34ce99c724a2d723b3e2df12df298d3432fa7f9d (branch `probe/component-colocation-run3`;
  slice: ocelle-icon, ocelle-button, ocelle-tooltip, ocelle-copy-field nested + barrels + dual-layout manifest
  discovery; commits 12ae3a1, 0bebdd6, 34ce99c)
- **Command**: the run's `Custom-elements manifest` job (`pnpm run gate:manifest` — regenerates the manifest
  with the package's own generator from the nested+flat tree and compares it against the committed file).
- **Expected**: the regenerated manifest matches the committed `custom-elements.json` (gate:manifest exit 0;
  the gate compares key order aside, the strongest contractual identity check available).
- **Observed**: job `Custom-elements manifest: success`.
- **Exit**: 0 (job conclusion success).
- **Toolchain**: node 26.13.0, pnpm 12.16.1 (package.json engines; CI setup action restores the pins).
- **Isolation**: the probe branch is isolated from the mission branch; the probe commits are never
  cherry-picked into the mission; operator authorization 2026-12-28 (MOES-Media) for the probe branch +
  draft PR.
- **Limits**: the slice proves the mechanism on 4 nested + 49 flat elements; the full 53-element migration
  re-runs the same gate as mission evidence.