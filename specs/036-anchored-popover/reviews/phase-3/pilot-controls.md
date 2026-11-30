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
- The full Visual control is an exact feature checkout using the approved gate workflow against the audited tooling base. This earlier isolated run lacked actual PR merge parents and was ineligible as an observer control.
- The full standard workflow concluded successfully, including the fail-closed ordinary Mutation aggregate. It ran the exact feature tree on a scratch workflow with the original audited pilot base. [Full verification](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222) · [Ordinary Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222/job/142022900289)

## Mixed Mutation advisory

The live ordinary plan supplied `packages/elements/src/ocelle-anchored-popover.ts:391-419,storybook/stories/anchored-popover.ts:1-30`. The mixed and two split arms used the exact head, audited base, tree and toolchain. The sanctioned comparator matched the 26 default and 47 element mutants and their outcomes, including NoCoverage, at exit 0. The observed slowest job was 3934.929 seconds for mixed and 3734.809 seconds for split. Total runner time was 65.58 and 64.96 minutes, respectively. The ordinary Mutation verdict remains the gate. [Comparator and receipts](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455911665/job/142023861571)

## Live PR verification

PR #108's actual CI run 46472373608, attempt 1, passed on exact signed head `828af9d81e2294ca19ea854c79b21f6e4545c549` and audited base `e7658048a82d24714f8e395d814a396d2db9e0d2`. GitHub tested merge `ebf604fadc775ab83ea24b22faf3a8441e5eb88b` with the same ordered base and head parents and the same tree `a1c4ea40db17d05d42ea34f48f4b7820a072548e` as the feature head. The live run took 3858 seconds through its last successful job. The optional full-suite Unit parity comparison was the only skipped job. [Full live CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608)

| Gate | Live result |
| --- | --- |
| Typecheck | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037374813) |
| Code lint | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037374144) |
| Style lint | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037374031) |
| Unit tests | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142053912818) |
| Test lint | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037373966) |
| Mutation testing | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142078801785) |
| Content security | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037375040) |
| Prefix | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037373616) |
| Story config copies | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037374922) |
| Install and pins | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037374587) |
| Sign-off | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037374473) |
| Plants | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142052060375) |
| Contrast | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037374107) |
| Brand rules | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037373921) |
| Custom-elements manifest | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037373858) |
| Storybook build | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037373738) |
| Visual regression | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037373964) |
| Accessibility | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037374467) |
| Sandbox paths | [Passed](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037373835) |

- The Unit aggregate passed 12,613 tests in 384 files across six shards. [Exact Unit plan](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46473006763/job/142039611016) · [Exact deferred file verdicts](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46477276630/job/142054706300)
- visual: 804 captures match their baselines (docker+podman). [Full Visual pin and runtime record](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/artifacts/15404897818)
- Axe passed 804 story-theme runs with zero serious or critical findings and 132 existing exceptions.
- plants: 326 plants of 18 gates and the registry judged, every plant as expected.
- All 16 ordinary Mutation shards passed. The slowest was the mixed shard at 3792 seconds. The original mixed advisory receipt is listed above. [Slowest shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037762705)
- Canonical Phase 3 replay at `828af9d81e2294ca19ea854c79b21f6e4545c549` preserved all seven red assertions, exited 1 on the phase base and 0 on the head. The initial scoped capture and the live 94-second two-engine PR capture are recorded in [capture.md](capture.md). [Exact replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472595279/job/142038168843)

| Deferred `gates-integration` file | Shard | Passed tests | Result artifact |
| --- | ---: | ---: | --- |
| `gates/test/integration/visual-findings.test.ts` | 0 | 1 | [Passed shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037808173), artifact `15404138905` |
| `gates/test/integration/visual.test.ts` | 1 | 1 | [Passed shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037808271), artifact `15405766072` |
| `gates/test/integration/visual-capture.test.ts` | 2 | 4 | [Passed shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037808474), artifact `15405297462` |
| `gates/test/integration/axe.test.ts` | 3 | 4 | [Passed shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142037807981), artifact `15403779750` |

## Full Visual control candidate

The successful run 46472373608/1 provides the first live same-PR control on the stable audited base and has an exact Visual pin record. A direct successor that updates the phase's task or evidence files would fail the observer’s review-path eligibility check. The observer requires a pair whose only tree delta is a supported authentic signed review record and whose CI, audited Visual input fingerprint and observed runtime match. No such successor was part of this verification. Both gate verdicts stay authoritative when a qualifying pair is run.
