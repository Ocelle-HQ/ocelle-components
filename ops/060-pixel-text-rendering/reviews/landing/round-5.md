---
scope: landing
phase: landing
round: 5
reviewer: reviewer-renata
verdict: approved
base: 3b61feff1b9fd686c0890a696f38a1bc7516bc38
head: 561582f223e63176072452209f81dd7c396b9582
tree: 396e640a66f29d3593fb5a2f2abe7409a49f2b86
tdd_check: pass
---

# Limited landing review, round 5 (PR #130, op 060)

The signed live integration `3d7ccaa1` joins the previous approved branch and current main `3b61feff`. I reproduced the ordinary Git merge preflights for the live head, phase base, scaffold and fix predecessor. Only the live and fix-predecessor merges conflict, each solely in the generated run index. Both resolutions contain the exact sorted union of 45 unique parent entries. Every other path in both resolutions matches the ordinary merge tree. The phase base and scaffold merge cleanly. [Manifest base-chain landing](https://github.com/Ocelle-HQ/ocelle-components/pull/134) · [Previous review](round-4.md)

The exact candidate `867eefa6` passed all 15 registered files in a fresh 194.954-second run. The historical ledgers retain the four phase and one launcher-fix assertion identities. The fresh base and scaffold overlays reproduced all four phase assertions, and the fresh fix overlay reproduced the launcher assertion. Each recorded overlay tree has the expected historical commit and current main as parents. [Canonical replay](../phase-1/tdd-check.json) · [Signed red ledger](../phase-1/red-commits)

The selected test files, observer, workflow, browser launch inputs, glyph sample and font match the previous approved commit. The authenticated RGB reference records both scoped routes on Chromium `156.0.8078.4`, Playwright revision `1248`, and its font and sample digests match the current files. I also verified the digest of the earlier successful local reference run covering 14 tests in 11 files. The earlier SonarCloud success applies to its recorded revision `df6a3598`. [Hosted observer](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47262878553/job/144806577402) · [Local reference evidence](../phase-1/round-4-fixes.md#local-replay-of-the-recorded-hosted-rgb-profile) · [SonarCloud check](https://github.com/Ocelle-HQ/ocelle-components/runs/144878365871)

Approved for fresh exact hosted validation. The final published revision still requires green required CI and SonarCloud. [PR checks](https://github.com/Ocelle-HQ/ocelle-components/pull/130/checks)
