# Probe receipt — RISK-004 (test inventory and touch-run identity)

- **Assumption**: co-locating tests under `src/components/<layer>/<tag>/` preserves the vitest project and
  file identities the repo's path-classified projects and touch-run rely on, and the `elements-touch`
  project still executes the moved tests (research R-14, R-17).
- **Mode**: ci (the local mode is impossible in the mission checkout: no node_modules, node v22.22.2 vs the
  repo's pinned 26.13.0).
- **Run**: https://github.com/Ocelle-HQ/ocelle-components/actions/runs/52254608362
- **PR**: https://github.com/Ocelle-HQ/ocelle-components/pull/177 (draft, isolated probe branch)
- **Base**: d59b3e4522d0992802f75085d20fd26534e5475f (branch head of
  `workflow/design-evidence-and-execution-review`, verified equal to the assurance base)
- **Tested head**: 075e2f6e79d8f3a1cb0f9811e3cdecc560182f28 (branch `probe/component-colocation-run3`;
  commits 12ae3a1 … 075e2f6; moved tests: button, icon, tooltip.touch, copy-field)
- **Command**: the run's `Unit test inventory` job (project/file identity over the moved tests) plus the
  `Unit tests` job (the `elements` and `elements-touch` projects execute the co-located tests).
- **Expected**: the inventory reports the same project/file identities as the baseline; the elements and
  elements-touch projects run the moved tests green (exit 0).
- **Observed**: jobs `Unit test inventory: success` and `Unit tests: success`.
- **Exit**: 0 (job conclusions success).
- **Toolchain**: node 26.13.0, pnpm 12.16.1 (package.json engines; CI setup action restores the pins).
- **Isolation**: the probe branch is isolated from the mission branch; the probe commits are never
  cherry-picked into the mission; operator authorization 2026-12-28 (MOES-Media) for the probe branch +
  draft PR.
- **Limits**: the slice proves the mechanism on 4 moved test files; the full 53-element migration re-runs
  the same inventory + projects as mission evidence.