# Plants of phase 3

- base: f1d8ebbcfeea5a440f62b7c650c4e2252834d096
- command: pnpm run gate:plants -- --affected b11caa3e089edda94896b30014c112947297a57b
- exit: 0

```text
$ node gates/bin/plants.ts -- --affected b11caa3e089edda94896b30014c112947297a57b
note: affected: contrast/repository-values, by storybook/baselines/workflow-studio-catalog-upgrades--journey.dark.png
note: affected: brand-rules/repository-values, by storybook/baselines/workflow-studio-catalog-upgrades--journey.dark.png
note: affected: manifest/pass-repository, by storybook/baselines/workflow-studio-catalog-upgrades--journey.dark.png
note: affected: storybook-build/fail-empty-index, by gates/plants/storybook-build/fail-empty-index/tree/storybook/stories/workflow-studio-catalog-upgrades.stories.ts
note: affected: storybook-build/pass-repository, by storybook/baselines/workflow-studio-catalog-upgrades--journey.dark.png
note: affected: visual/fail-missing-baseline, by storybook/baselines/workflow-studio-catalog-upgrades--journey.dark.png
note: affected: visual/fail-one-pixel, by storybook/baselines/workflow-studio-catalog-upgrades--journey.dark.png
note: affected: visual/fail-same-pixels-other-bytes, by storybook/baselines/workflow-studio-catalog-upgrades--journey.dark.png
note: affected: visual/fail-token-changed, by gates/plants/visual/fail-token-changed/plant.json
note: affected: visual/pass-repository, by storybook/baselines/workflow-studio-catalog-upgrades--journey.dark.png
note: affected: axe/pass-repository, by storybook/baselines/workflow-studio-catalog-upgrades--journey.dark.png
note: plant time: contrast/repository-values: 0.4 s
note: plant time: brand-rules/repository-values: 0.4 s
note: plant time: manifest/pass-repository: 1.6 s
note: plant time: storybook-build/fail-empty-index: 2.5 s
note: plant time: storybook-build/pass-repository: 2.2 s
note: plant time: visual/fail-missing-baseline: 1018.3 s
note: plant time: visual/fail-one-pixel: 961.1 s
note: plant time: visual/fail-same-pixels-other-bytes: 971.6 s
note: plant time: visual/fail-token-changed: 1272.1 s
note: plant time: visual/pass-repository: 965.1 s
note: plant time: axe/pass-repository: 513.7 s
plants: affected since b11caa3e089edda94896b30014c112947297a57b: 11 of 326 plants judged, every plant as expected; not the Plants check
```

The hosted job checked out `8327475f3fd90f8c28c09e85780eea3eab39638e` and judged all 11 selected Plants. The independent list reports the same 11 selection lines. [Affected run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46656539478/job/142674435131) · [Independent list](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46656539478/job/142674434704)
