# Phase 3 pilot controls

- Code and test candidate `c38b66a5c53b4cff17085ed8d832ee256518f9ef`
- Original audited tooling base `e7658048a82d24714f8e395d814a396d2db9e0d2`
- Canonical replay passed against the Phase 3 base and exact candidate. [Replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455180546/job/141976096929)
- The normal Unit aggregate ran 12,613 tests in 384 files across six shards. The exact inventory assigned each deferred `gates-integration` file to a successful shard. [Unit inventory binding](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46457423257/job/141984103895) · [Unit verdict](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222/job/141997062653)

| Deferred file | Shard | Result |
| --- | --- | --- |
| `gates/test/integration/visual-findings.test.ts` | 0 | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222/job/141977678902) |
| `gates/test/integration/visual.test.ts` | 1 | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222/job/141977678971) |
| `gates/test/integration/visual-capture.test.ts` | 2 | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222/job/141977679003) |
| `gates/test/integration/axe.test.ts` | 3 | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222/job/141977678877) |

- axe: 804 story-theme runs, 0 serious or critical; 132 notes (0 incomplete, 132 excepted) [Accessibility](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222/job/141977284885)
- visual: 804 captures match their baselines (docker+podman) [Visual regression](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222/job/141977284946)
- The full Visual control is an exact feature checkout using the approved gate workflow against the audited tooling base. It cannot form the PR observer pair with the draft still conflicted against its advanced stacked base. A qualifying run must identify the actual PR merge parents.
- Ordinary Mutation and the mixed-selector comparison were running at this evidence checkpoint. [Ordinary run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222) · [Mixed advisory](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455911665)
