---
scope: landing
phase: landing
round: 2
verdict: approved
base: f44991a3c626614aa9ff20adc5128c7112a4e699
head: 6b4401d623dd253feac0c0a9b568c3554c468d51
tree: 64f23016880971ebe360c8106dfd84b9b2ca55af
tdd_check: pass
---

# Landing review, round 2 — PR #116, issue #76

**Approved.** Both blocking findings are resolved. Fourteen independent Chromium probes exercised the actual Authoring and Run overlays on the integrated implementation at `b4ca5f2b386748f6be5805eee75d7dcdc1c1542e`. Trusted Escape delivered the public close. In each journey the actual Step selector took focus when a later close listener hid, disabled, made inert or removed the opener. An operable opener received focus, an unrelated control kept deliberate focus, and an immediate reopen kept focus on the actual editor. The signed phase rounds record the review of each fix. [Authoring](../phase-1/round-3.md) · [Run inspection](../phase-2/round-2.md)

## Replay and merge evidence

The three hosted replay receipts bind `6c33c12b36650c5afcef4831acc2df8231f5d9e1` to integrated main `f44991a3c626614aa9ff20adc5128c7112a4e699`. I independently regenerated their snapshot maps in a scratch object store and matched the base, scaffold and fix-base revisions in every receipt. The replay shows the expected missing phase host at each original base, 18, ten and nine original assertion failures on the respective neutral scaffolds, and green focused suites at the shared head. All nine fix bases reproduced their recorded assertion identities. [Authoring replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46691054890/job/142798258354) · [Run replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46689711915/job/142793416299) · [Catalog replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46689711915/job/142793416212)

The first current-main replay encountered mechanical historical inventory conflicts and later imports during test collection. The successful replay resolves only the generated inventory conflicts, supplies the exact missing later host modules, and loads the shared stylesheet on the Phase 1 pre-host base. I independently checked those path boundaries and blob identities. Phase 1 already contains its stylesheet on the scaffold and fix parents, and those historical styles are preserved. The historical adjustments do not change the phase host, registration, package code or any assertion file. The replay runner applies the normal final-test overlays and checks the recorded assertion identities. Candidate tests and sources run directly at the exact head. [Replay configuration](https://github.com/Ocelle-HQ/ocelle-components/blob/3de0d4aeac9df0dc9e557dd16430a38df53148f7/.github/workflows/ocelle-studio-landing-verification.yml)

The real merge contains main as its second parent and preserves the six captured Studio PNG blobs. I checked the reconciled inventory of 434 stories and 868 tracked theme captures, the 352 prior seeded Visual findings plus exactly three Studio lights, and the unchanged two seeded Axe diagnostics with 870 runs. All 132 existing Axe exceptions remain. The merge leaves package source, gate logic and required check names unchanged from main. The integrated Storybook and strict package browser jobs passed at the replay pin. [Built and packaged browsers](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46689711915/job/142793416323)

## Mutation follow-up and publication

The integrated Run Mutation job was red because one change could skip checking whether the opener actually took focus. This was an assertion coverage gap. The reviewed test-only commit `6b4401d623dd253feac0c0a9b568c3554c468d51` uses the public `control` CSS part to keep the host visible while its native control cannot receive focus. It observes trusted Escape, native closure, the public close and deep focus. An isolated run of the exact surviving mutation failed only the Step focus assertion. The healthy integrated implementation passed all 54 focused Chromium cases with the new test. The three historical replay receipts and the hosted built and packaged results are from the preceding source-identical pin. [Original Mutation job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46689711915/job/142793415754)

Required hosted CI and a fresh ordinary Mutation result on the final published candidate are pending at signing. Merge remains conditional on green required checks against current main. [PR checks](https://github.com/Ocelle-HQ/ocelle-components/pull/116/checks)
