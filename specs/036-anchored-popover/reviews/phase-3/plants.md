# Plants of Phase 3

- base: 1c57ea49e366c701ea7f1e72d8c44c4ce143b26d
- candidate: 828af9d81e2294ca19ea854c79b21f6e4545c549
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

The exact live sharded workflow judged all 326 Plants, including the 11 phase cases selected above. [Exact affected selection](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46474017506/job/142043198602) · [Live full Plants verdict](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608/job/142052060375)

- command: `pnpm run gate:plants -- --verdict storybook/.visual/plant-shards`
- exit: 0

```text
plants: 326 plants of 18 gates and the registry judged, every plant as expected
```
