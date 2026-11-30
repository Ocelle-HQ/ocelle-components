---
phase: 1
round: 1
verdict: changes_requested
base: c2c485e4de87e1a3d615b33999bc77b4b5d53bd4
head: f25101b6258bb5231e053188bfb4f8808e68889c
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | `spec.md:67`, `plan.md:28`, `storybook/test/integration/workflow-studio.test.ts:274`, `storybook/test/integration/workflow-studio.test.ts:280`, `storybook/test/unit/browser/workflow-studio.test.ts:731` | FR-003 requires the named Remove action to work by keyboard and tap. The built 320 px test tabs to Remove and measures its bounds. Its actual taps operate the palette entry and the finding. The in-process removal cases activate Remove with Enter or a mouse click. They leave the touch-specific state and focus outcome unproved. | Deliver a real, observed tap to Remove Security review and verify the semantic deletion, surviving unrelated edge, and deep focus on the operable Publish decision control. Preserve the existing keyboard, alternate fallback and unaffected-focus cases. |
| R1-02 | blocking | `spec.md:25`, `plan.md:26`, `storybook/test/unit/browser/workflow-studio.test.ts:809`, `storybook/test/unit/browser/workflow-studio.test.ts:826` | US1 scenario 5 requires keyboard and tap paths to the inspection controls. The read-only test uses Enter and a mouse click for navigation and a delivered pointer drag for the negative edit. The demonstrated taps all occur in author mode. | Add a trusted touch delivery to a visible inspection control and assert the resulting selection or viewport change, including the delivered composed request and zero edit requests. Keep the existing keyboard navigation and delivered drag proof. |

## Test quality

The original tests-only red and three tests-only regression reds are recorded at `223c7803`, `7a00b753`, `121d1fec` and `94ea6cea`. The neutral scaffold `424b8ad5` supplies named, runnable controls and static initial state without the tested transitions or test files. The base records the exact missing scaffold imports and independent missing built Storybook ID. The scaffold replay reaches 18 named failing assertions, including real in-process authoring actions and the packaged strict-CSP reviewer case. The three fix-base replays still fail on native reviewer enablement, stale reviewer status, and a delivered reviewer selection respectively. All five focused head suites pass. I found no removed or weakened recorded assertions. The changed drawer locator still checks visibility, deep focus, and composed ancestry inside the open native dialog.

The tests assert actual graph and layout state, live notice delivery, keyboard focus, and rendered behavior. They preserve the independent visual and accessibility checks. The findings concern missing physical-input paths in the acceptance evidence.

## Checks run

- The reviewed checkout is `f25101b6258bb5231e053188bfb4f8808e68889c`. Both commits after `ee0afcd4c60e2322c0c9c794faf2f8e1b6cff7cf` are record-only. The implementation, test assertions, assets, and `test-scope.txt` are unchanged. The hosted workflows explicitly check out `ee0afcd4c60e2322c0c9c794faf2f8e1b6cff7cf`. The workflow dispatch branches have separate workflow commits and this is evidence for the checked-out implementation, rather than a future PR merge revision. [Standard checks](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46518858611) · [Focused replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46518557599/job/142200742966)
- The standard run passed the applicable typecheck, lint, test lint, Storybook build, content security, UI tokens, manifest, pins, and sign-off checks. Unit tests passed with 13,055 tests in 394 files across six shards. Both theme captures remain in scope. Visual regression passed with both engines and Accessibility passed on the same checked-out candidate. [Unit tests](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46518858611/job/142218286903) · [Visual regression](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46518858611/job/142201812453) · [Accessibility](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46518858611/job/142201812745)
- The four deferred files all belong to `gates-integration`. Each diff updates the story-theme inventory or baseline count while preserving the previous assertions. The hosted binding verified the plan revision, unique project/file entries, matching shard revision and all verdicts. The passing receipts are `axe.test.ts` in shard 3 (4 tests), `visual.test.ts` in shard 1 (1 test), `visual-capture.test.ts` in shard 2 (4 tests), and `visual-findings.test.ts` in shard 0 (1 test). Storybook build and Plant repository inventory remain in the focused selection alongside the in-process, built iframe, and package-runtime behavioral cases. [Unit artifact binding](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46538192771/job/142269616921)
- The ordinary changed-source Mutation was based on `c2c485e4de87e1a3d615b33999bc77b4b5d53bd4`. It reported 648 mutants, zero survivors, 16 timeouts and 148 compile errors under the existing policy. All 16 focused Mutation matrix jobs and the aggregate passed. [Ordinary Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46518557599/job/142200743412) · [Mutation verdict](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46518557599/job/142204167254)
- The affected Plants record names the phase base and exit 0. I checked the separate hosted list against its recorded 11 entries. The affected and full Plants runs both passed. The review uses hosted run evidence because of limited workspace disk. Local full checks were not rerun. [Affected](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46519832280/job/142205279431) · [Independent listing](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46538192771/job/142269616921) · [Full Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46518858611/job/142215420615)

## Earlier findings

First review round.
