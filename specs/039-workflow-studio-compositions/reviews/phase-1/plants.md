# Plants of phase 1

- base: c2c485e4de87e1a3d615b33999bc77b4b5d53bd4
- command: pnpm run gate:plants -- --affected c2c485e4de87e1a3d615b33999bc77b4b5d53bd4
- exit: 0

```text
$ node gates/bin/plants.ts -- --affected c2c485e4de87e1a3d615b33999bc77b4b5d53bd4
note: affected: contrast/repository-values, by storybook/baselines/workflow-studio-authoring--journey.dark.png
note: affected: brand-rules/repository-values, by storybook/baselines/workflow-studio-authoring--journey.dark.png
note: affected: manifest/pass-repository, by storybook/baselines/workflow-studio-authoring--journey.dark.png
note: affected: storybook-build/fail-empty-index, by gates/plants/storybook-build/fail-empty-index/tree/storybook/stories/workflow-studio-authoring.stories.ts
note: affected: storybook-build/pass-repository, by storybook/baselines/workflow-studio-authoring--journey.dark.png
note: affected: visual/fail-missing-baseline, by storybook/baselines/workflow-studio-authoring--journey.dark.png
note: affected: visual/fail-one-pixel, by storybook/baselines/workflow-studio-authoring--journey.dark.png
note: affected: visual/fail-same-pixels-other-bytes, by storybook/baselines/workflow-studio-authoring--journey.dark.png
note: affected: visual/fail-token-changed, by gates/plants/visual/fail-token-changed/plant.json
note: affected: visual/pass-repository, by storybook/baselines/workflow-studio-authoring--journey.dark.png
note: affected: axe/pass-repository, by storybook/baselines/workflow-studio-authoring--journey.dark.png
note: plant time: contrast/repository-values: 0.3 s
note: plant time: brand-rules/repository-values: 0.3 s
note: plant time: manifest/pass-repository: 1.1 s
note: plant time: storybook-build/fail-empty-index: 2.3 s
note: plant time: storybook-build/pass-repository: 2.0 s
note: plant time: visual/fail-missing-baseline: 982.3 s
note: plant time: visual/fail-one-pixel: 916.7 s
note: plant time: visual/fail-same-pixels-other-bytes: 932.0 s
note: plant time: visual/fail-token-changed: 1232.9 s
note: plant time: visual/pass-repository: 929.6 s
note: plant time: axe/pass-repository: 500.5 s
plants: affected since c2c485e4de87e1a3d615b33999bc77b4b5d53bd4: 11 of 326 plants judged, every plant as expected; not the Plants check
```

The hosted job checked out `ee0afcd4c60e2322c0c9c794faf2f8e1b6cff7cf` and selected 11 Plants. The independent list reports the same set. [Affected run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46519832280/job/142205279431) · [Independent list](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46519832280/job/142205279033)

The touch-coverage update `f8b63d17e1824cc5870b3c693ffbc21dbeb99c12` changes only two test files and review records. An independent list on that exact head matched all eleven output lines above, and all 326 Plants passed in its standard CI. [Latest selection](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46539103489/job/142287826565) · [Latest standard Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46539103489/job/142284872057)
