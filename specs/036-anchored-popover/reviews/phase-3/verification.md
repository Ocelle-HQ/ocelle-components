# Phase 3 integration checks

[Hosted checks](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49122411013) used the phase base `d6f35067855928847ae7e00f2ad0f9e5e98e851e` and checked out `609d1411d4187b5adb88ad9180d13a1656200f1a`. The temporary workflow pins the candidate and passes the phase base to Mutation and Sign-off. The final pull request runs CI separately.

[Unit tests](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49122411013/job/151116786890) · [Accessibility](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49122411013/job/151106481849) · [Visual regression](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49122411013/job/151106482153) · [browser-floors](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49122411013/job/151106482117)

The strict fixture passed in Chromium 135.0.7049.114 and WebKit 17.4. The integration uses the same browser image and checksums as the pilot.

[Mutation testing](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49122411013/job/151108125539) passed all 2 planned shards. The local phase plan matches the hosted file ranges.

```text
storybook/stories/anchored-popover.ts:1-30
storybook/stories/anchored-popover.ts:31-55
```

The [unsharded host](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49123002790/job/151108334201) covered all 47 mutants with no survivors or timeouts and 12 compile errors. The preflight confirmed the exact shared host test in the storybook-browser project under both normal Vitest and Stryker. The four added stories brought the inventory to 452. Both engines matched all 904 captures and Axe reported zero serious or critical findings. The seeded token Plant includes the two additional open light variants. The original eight PNGs match the [pilot capture](https://github.com/Ocelle-HQ/ocelle-components/blob/ee6c3ae4c2e7cf9d816ed2211d91a1cb75b641db/specs/036-anchored-popover/reviews/phase-3/capture.md).

Unit plan 16679174481 and six passing shard receipts on the candidate accounted for 463 files and 15,878 tests. The four deferred gates-integration suites are count maintenance only.

| File | Shard | Tests | Result artifact |
| --- | ---: | ---: | ---: |
| `gates/test/integration/axe.test.ts` | 3 | 4 | 16680666545 |
| `gates/test/integration/visual.test.ts` | 1 | 1 | 16680297500 |
| `gates/test/integration/visual-capture.test.ts` | 2 | 4 | 16681420249 |
| `gates/test/integration/visual-findings.test.ts` | 0 | 1 | 16680732678 |
