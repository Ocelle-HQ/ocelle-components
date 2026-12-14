# Phase 1 integration checks

[Hosted checks](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49109837668) used the phase base `3322719fb5823b161695f1d048e12526d78acafa` and checked out `d06b26443f860247499158fdf26af39a5da99cfd`. The temporary workflow pins the candidate and passes the phase base to Mutation and Sign-off. The final pull request runs CI separately.

[Unit tests](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49109837668/job/151075504123) · [Accessibility](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49109837668/job/151066800964) · [Visual regression](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49109837668/job/151066800968) · [browser-floors](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49109837668/job/151066800962)

The strict fixture passed in Chromium 135.0.7049.114 and WebKit 17.4. The integration uses the same browser image and checksums as the pilot.

[Mutation testing](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49109837668/job/151089452765) passed all 12 planned shards. The local phase plan matches the hosted file ranges.

```text
packages/elements/src/index.ts,packages/elements/src/ocelle-anchored-popover.ts:1-30
packages/elements/src/ocelle-anchored-popover.ts:31-60
packages/elements/src/ocelle-anchored-popover.ts:61-90
packages/elements/src/ocelle-anchored-popover.ts:91-120
packages/elements/src/ocelle-anchored-popover.ts:121-150
packages/elements/src/ocelle-anchored-popover.ts:151-180
packages/elements/src/ocelle-anchored-popover.ts:181-210
packages/elements/src/ocelle-anchored-popover.ts:211-240
packages/elements/src/ocelle-anchored-popover.ts:241-270
packages/elements/src/ocelle-anchored-popover.ts:271-300
packages/elements/src/ocelle-anchored-popover.ts:301-330
packages/elements/src/ocelle-anchored-popover.ts:331-332
```

All twelve shards checked 4,272 baseline tests and reported 287 mutants in total with no survivors. The six Unit shards covered 459 files and 15,846 tests. The original pilot comparison remains in the archived [advisory results](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46092128875).
