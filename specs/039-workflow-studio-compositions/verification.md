# Landing verification for PR #116

Decision **LAND** for issue #76. The approved mission supplies three executable Storybook compositions for workflow authoring, run inspection and catalog upgrades.

## Integrated candidate

The Storybook implementation at `6c33c12b36650c5afcef4831acc2df8231f5d9e1` includes `main` at `f44991a3c626614aa9ff20adc5128c7112a4e699`. The merge preserved the six independently captured Studio PNGs and reconciled the tracked inventory to 434 stories and 868 theme captures. The seed retains all 352 existing Visual findings and adds the three measured Studio light-theme findings. The seeded Accessibility fixture retains both intentional critical findings across 870 story-theme runs.

The Authoring drawer and Run interview return focus to visible Step when a later public close listener makes the opener unavailable. An available opener can take focus again. Independent trusted Chromium checks verified both paths, focus intentionally left on another control, and focus in an overlay reopened during the same close event. The built Storybook and strict package browser jobs passed for the integrated source. [Built and packaged browsers](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46689711915/job/142793416323)

## Evidence

| Phase | Assertion-level replay | New landing assertions |
| --- | --- | --- |
| Authoring | [23 verified](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46691054890/job/142798258354) | [Two tests-only red assertions](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46686592266) |
| Run inspection | [16 verified](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46689711915/job/142793416299) | [Hidden opener](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46685901152) and [disabled or inert opener](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46689145966/job/142791381474) |
| Catalog upgrades | [10 verified](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46689711915/job/142793416212) | See [Phase 3 verification](reviews/phase-3/verification.md) |

The first current-main replay stopped during collection on historical revisions, where the final shared browser files import story hosts from later phases. The verified replay merges the generated inventory conflicts and supplies the later modules and the shared stylesheet solely to let those historical suites collect. It preserves the phase implementation, assertion files and registration under test. The original signed phase evidence remains in the folded history and archives. [Replay configuration](https://github.com/Ocelle-HQ/ocelle-components/blob/3de0d4aeac9df0dc9e557dd16430a38df53148f7/.github/workflows/ocelle-studio-landing-verification.yml)

The focused Run Mutation check found that always trusting the focus attempt could suppress the fallback. The follow-up test hides the native action through its public CSS part while the opener host remains visible. The exact mutant fails on the actual Step focus assertion. The test-only commit `6b4401d623dd253feac0c0a9b568c3554c468d51` passes all 54 focused Chromium cases. [Mutation finding](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46689711915/job/142793415754)

The Authoring PR Mutation shard found a second coverage gap. Removing the reopen guard briefly placed real focus on the background Step selector while the reopened native drawer was still closed. The test-only commit `02d007c04caf56cf8d5c5918f870a9112b866852` observed that intermediate focus event on the exact mutant. The healthy code passed all 55 Chromium cases with the new test. [Authoring Mutation finding](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46693173643/job/142806264443)

[Required CI for the published candidate](https://github.com/Ocelle-HQ/ocelle-components/pull/116/checks) verifies type checks, lint, packaging, strict CSP, Storybook build, full Unit and Mutation, Visual, Accessibility, Plants, sign-off and repository contracts. The signed independent [landing review](reviews/landing/round-2.md) records the disposition of both behavioral findings. The [coverage follow-up review](reviews/landing/round-3.md) verifies the Authoring reopening assertion.
