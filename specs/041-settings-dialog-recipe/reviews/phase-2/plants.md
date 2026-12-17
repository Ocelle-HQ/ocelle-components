# Plants of phase 2

- base: 1b9c9be5e5cd07f05aa12fd30526c4d353e577f8
- command: `pnpm run gate:plants -- --affected adcf82cb820eba8717d45f6e3113420aadbf61b4`
- exit: 0

[Hosted proof](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49584743231) ran on the corrected source at `07d0bfba36c626c9866798c86727f94776ff8847`.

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
note: plant time: brand-rules/repository-values: 0.5 s
note: plant time: contrast/repository-values: 0.5 s
note: plant time: manifest/pass-repository: 1.5 s
note: plant time: storybook-build/fail-empty-index: 2.1 s
note: plant time: storybook-build/pass-repository: 1.6 s
note: plant time: visual/fail-missing-baseline: 914.8 s
note: plant time: visual/fail-one-pixel: 802.8 s
note: plant time: visual/fail-same-pixels-other-bytes: 825.5 s
note: plant time: visual/fail-token-changed: 1003.6 s
note: plant time: visual/pass-repository: 841.7 s
note: plant time: axe/pass-repository: 417.0 s
plants: affected since adcf82cb820eba8717d45f6e3113420aadbf61b4: 11 of 335 plants judged, every plant as expected; not the Plants check
```
