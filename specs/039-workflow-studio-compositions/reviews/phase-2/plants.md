# Plants of phase 2

- base: a65a4b1dc2416b088cf861e5bcf4b08273bc7013
- command: pnpm run gate:plants -- --affected a65a4b1dc2416b088cf861e5bcf4b08273bc7013
- exit: 0

```text
$ node gates/bin/plants.ts -- --affected a65a4b1dc2416b088cf861e5bcf4b08273bc7013
note: affected: contrast/repository-values, by storybook/baselines/workflow-studio-run-inspection--journey.dark.png
note: affected: brand-rules/repository-values, by storybook/baselines/workflow-studio-run-inspection--journey.dark.png
note: affected: manifest/pass-repository, by storybook/baselines/workflow-studio-run-inspection--journey.dark.png
note: affected: storybook-build/fail-empty-index, by gates/plants/storybook-build/fail-empty-index/tree/storybook/stories/workflow-studio-run-inspection.stories.ts
note: affected: storybook-build/pass-repository, by storybook/baselines/workflow-studio-run-inspection--journey.dark.png
note: affected: visual/fail-missing-baseline, by storybook/baselines/workflow-studio-run-inspection--journey.dark.png
note: affected: visual/fail-one-pixel, by storybook/baselines/workflow-studio-run-inspection--journey.dark.png
note: affected: visual/fail-same-pixels-other-bytes, by storybook/baselines/workflow-studio-run-inspection--journey.dark.png
note: affected: visual/fail-token-changed, by gates/plants/visual/fail-token-changed/plant.json
note: affected: visual/pass-repository, by storybook/baselines/workflow-studio-run-inspection--journey.dark.png
note: affected: axe/pass-repository, by storybook/baselines/workflow-studio-run-inspection--journey.dark.png
note: plant time: contrast/repository-values: 0.4 s
note: plant time: brand-rules/repository-values: 0.4 s
note: plant time: manifest/pass-repository: 1.3 s
note: plant time: storybook-build/fail-empty-index: 2.0 s
note: plant time: storybook-build/pass-repository: 1.9 s
note: plant time: visual/fail-missing-baseline: 987.3 s
note: plant time: visual/fail-one-pixel: 901.6 s
note: plant time: visual/fail-same-pixels-other-bytes: 899.6 s
note: plant time: visual/fail-token-changed: 1207.5 s
note: plant time: visual/pass-repository: 898.2 s
note: plant time: axe/pass-repository: 481.0 s
plants: affected since a65a4b1dc2416b088cf861e5bcf4b08273bc7013: 11 of 326 plants judged, every plant as expected; not the Plants check
```

The hosted job checked out `a8029be04d804e623c78eecb6b7497a86c038809` and judged all 11 selected Plants. The independent list reports the same 11 selection lines. [Affected run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46624485935/job/142562497527) · [Independent list](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46624485935/job/142562496950)
