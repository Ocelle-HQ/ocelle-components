# Phase 2 verification

The hosted checks use `df33aac7340ec12506072b754767915f0c5ed5e4` with Phase 2 base `68a89d7550243abaae079166cbbf7bebb87e53f7`. The seven focused suites passed and preserved all 22 original red assertions and six separately recorded regression assertions. Those regressions cover native tooltip eligibility for deferred rendering, title and external reference changes, authored image names, and nested labels in naming references. [Exact replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627926328/job/142574474805)

The in-process Chromium suite passed 114 cases locally. The hosted replay also exercised strict package browser and built Storybook tests. Typecheck, code lint, CSP and the manifest gate passed. [Static checks](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627926328/job/142574475160)

Accessibility exercised 870 story and theme combinations, with zero serious or critical findings, zero incomplete results and all 132 existing exceptions. [Accessibility](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627926964/job/142574476505)

All 870 Visual captures matched in Docker and Podman. The Unit gate passed 13,239 tests across 394 files and six shards. Each of the four deferred count fixtures is bound to the exact project, passing report digest and applicable Accessibility or Visual result in `deferred-ci.json`. The full Plants check passed all 326 cases. [Visual](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627926964/job/142574476563) · [Unit](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627926964/job/142592121661) · [Count fixture receipts](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627926964/job/142592418916) · [Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627926964/job/142590344058)

Ordinary Mutation checked 175 changed-line mutants with zero survivors. It reported one timeout and 39 compile errors under the existing gate rules, with zero equivalent records. [Ordinary Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627926328/job/142574475320)

All ten Mutation shards and the full CI aggregate passed. [Full Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627926964/job/142608648415) · [Full CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627926964)

The exact Phase 2 affected command judged all 21 selected Plants successfully. Its selections matched the independent list and the full CI binding. [Affected run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627931926/job/142574492047) · [Independent list](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627931926/job/142574491398)
