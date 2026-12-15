# Plants of phase 2

- base: adcf82cb820eba8717d45f6e3113420aadbf61b4
- command: `pnpm run gate:plants -- --affected adcf82cb820eba8717d45f6e3113420aadbf61b4`
- exit: 0

[Hosted proof](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49561629069) ran on `4baff2cbb8d989067c1621c9c5992ab2b153307a`. The only later change through `5e504e2e1fccd34231e656761e0a7e4a33317e45` updated the expected story count in the build integration test. A fresh affected list matched all eleven selection lines.

```text
$ node gates/bin/plants.ts -- --affected adcf82cb820eba8717d45f6e3113420aadbf61b4
note: affected: contrast/repository-values, by storybook/baselines/recipes-settings-dialog--open-detail.dark.png
note: affected: brand-rules/repository-values, by storybook/baselines/recipes-settings-dialog--open-detail.dark.png
note: affected: manifest/pass-repository, by storybook/baselines/recipes-settings-dialog--open-detail.dark.png
note: affected: storybook-build/fail-empty-index, by gates/plants/storybook-build/fail-empty-index/tree/storybook/stories/settings-dialog.stories.ts
note: affected: storybook-build/pass-repository, by storybook/baselines/recipes-settings-dialog--open-detail.dark.png
note: affected: visual/fail-missing-baseline, by storybook/baselines/recipes-settings-dialog--open-detail.dark.png
note: affected: visual/fail-one-pixel, by storybook/baselines/recipes-settings-dialog--open-detail.dark.png
note: affected: visual/fail-same-pixels-other-bytes, by storybook/baselines/recipes-settings-dialog--open-detail.dark.png
note: affected: visual/fail-token-changed, by gates/plants/visual/fail-token-changed/plant.json
note: affected: visual/pass-repository, by storybook/baselines/recipes-settings-dialog--open-detail.dark.png
note: affected: axe/pass-repository, by storybook/baselines/recipes-settings-dialog--open-detail.dark.png
note: plant time: contrast/repository-values: 0.2 s
note: plant time: brand-rules/repository-values: 0.2 s
note: plant time: manifest/pass-repository: 0.9 s
note: plant time: storybook-build/fail-empty-index: 1.9 s
note: plant time: storybook-build/pass-repository: 1.5 s
note: plant time: visual/fail-missing-baseline: 890.6 s
note: plant time: visual/fail-one-pixel: 809.3 s
note: plant time: visual/fail-same-pixels-other-bytes: 823.3 s
note: plant time: visual/fail-token-changed: 982.6 s
note: plant time: visual/pass-repository: 800.1 s
note: plant time: axe/pass-repository: 422.4 s
plants: affected since adcf82cb820eba8717d45f6e3113420aadbf61b4: 11 of 335 plants judged, every plant as expected; not the Plants check
```
