# Phase 2 integration checks

[Hosted checks](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49117772525) used the phase base `a0fdb367912b3be63066e34902d373a39354ebd1` and checked out `f42466963ffbf7171bff1e736cda375963cc488c`. The temporary workflow pins the candidate and passes the phase base to Mutation and Sign-off. The final pull request runs CI separately.

[Unit tests](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49117772525/job/151100577053) · [Accessibility](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49117772525/job/151091892755) · [Visual regression](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49117772525/job/151091892795) · [browser-floors](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49117772525/job/151091892930)

The strict fixture passed in Chromium 135.0.7049.114 and WebKit 17.4. The integration uses the same browser image and checksums as the pilot.

[Mutation testing](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49117772525/job/151105053894) passed all 5 planned shards. The local phase plan matches the hosted file ranges.

```text
packages/elements/src/anchored-popover-placement.ts:1-30
packages/elements/src/anchored-popover-placement.ts:31-50,packages/elements/src/ocelle-anchored-popover.ts:3-119
packages/elements/src/ocelle-anchored-popover.ts:122-308
packages/elements/src/ocelle-anchored-popover.ts:309-338
packages/elements/src/ocelle-anchored-popover.ts:339-339
```

The five shards reported 156 mutants with no survivors or timeouts, 57 compile errors, one zero-mutant entry and one declared equivalent. The unchanged reasoning for the equivalent is backed by the [native CSSOM check](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46162164109/job/141031659342). The six Unit shards covered 460 files and 15,871 tests.
