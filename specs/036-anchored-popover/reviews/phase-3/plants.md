# Plants of Phase 3

- base: 1c57ea49e366c701ea7f1e72d8c44c4ce143b26d
- candidate: c38b66a5c53b4cff17085ed8d832ee256518f9ef
- selector: `pnpm run gate:plants -- --affected 1c57ea49e366c701ea7f1e72d8c44c4ce143b26d --list`
- selector exit: 0

```text
note: affected: contrast/repository-values, by storybook/baselines/elements-ocelle-anchored-popover--appearance-closed.dark.png
note: affected: brand-rules/repository-values, by storybook/baselines/elements-ocelle-anchored-popover--appearance-closed.dark.png
note: affected: manifest/pass-repository, by storybook/baselines/elements-ocelle-anchored-popover--appearance-closed.dark.png
note: affected: storybook-build/fail-empty-index, by gates/plants/storybook-build/fail-empty-index/tree/storybook/stories/anchored-popover.stories.ts
note: affected: storybook-build/pass-repository, by storybook/baselines/elements-ocelle-anchored-popover--appearance-closed.dark.png
note: affected: visual/fail-missing-baseline, by storybook/baselines/elements-ocelle-anchored-popover--appearance-closed.dark.png
note: affected: visual/fail-one-pixel, by storybook/baselines/elements-ocelle-anchored-popover--appearance-closed.dark.png
note: affected: visual/fail-same-pixels-other-bytes, by storybook/baselines/elements-ocelle-anchored-popover--appearance-closed.dark.png
note: affected: visual/fail-token-changed, by gates/plants/visual/fail-token-changed/plant.json
note: affected: visual/pass-repository, by storybook/baselines/elements-ocelle-anchored-popover--appearance-closed.dark.png
note: affected: axe/pass-repository, by storybook/baselines/elements-ocelle-anchored-popover--appearance-closed.dark.png
plants: affected since 1c57ea49e366c701ea7f1e72d8c44c4ce143b26d: 11 of 326 plants selected, none judged (--list)
```

The standard sharded workflow judged the complete inventory and passed all 326 Plants, including all 11 selected cases, at the same candidate. [Selection](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46456092869/job/141979369278) · [Full Plants verdict](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46455510222/job/141991355378)

- command: `pnpm run gate:plants -- --verdict storybook/.visual/plant-shards`
- exit: 0

```text
plants: 326 plants of 18 gates and the registry judged, every plant as expected
```
