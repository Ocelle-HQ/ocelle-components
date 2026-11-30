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
- The full standard workflow concluded successfully, including the fail-closed ordinary Mutation aggregate. It ran the exact feature tree on a scratch workflow with the original audited pilot base. [Full verification](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222) · [Ordinary Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222/job/142022900289)

## Mixed Mutation advisory

The live ordinary plan supplied `packages/elements/src/ocelle-anchored-popover.ts:391-419,storybook/stories/anchored-popover.ts:1-30`. The mixed and two split arms used the exact head, audited base, tree and toolchain. The sanctioned comparator matched the 26 default and 47 element mutants and their outcomes, including NoCoverage, at exit 0. The observed slowest job was 3934.929 seconds for mixed and 3734.809 seconds for split. Total runner time was 65.58 and 64.96 minutes, respectively. The ordinary Mutation verdict remains the gate. [Comparator and receipts](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455911665/job/142023861571)

## Live PR provenance

The draft's current stacked base is `e65bcd2727664849ce0d1cacc7c969edf2367f81`. GitHub reports merge conflicts. The verified source-equivalent capture and full control passed on isolated checkouts. Retarget approval remains open for the live PR capture and observer controls, so T026 and T028 remain open. [Draft PR](https://github.com/Ocelle-HQ/ocelle-components/pull/108)
