# Phase 3 affected Plants

- base: d6f35067855928847ae7e00f2ad0f9e5e98e851e
- candidate: 609d1411d4187b5adb88ad9180d13a1656200f1a
- command: `pnpm run gate:plants -- --affected d6f35067855928847ae7e00f2ad0f9e5e98e851e --list`
- exit: 0

The full [Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49122411013/job/151114227969) run on this candidate covered the selected cases. The local selector only lists cases.

```text
$ node gates/bin/plants.ts -- --affected d6f35067855928847ae7e00f2ad0f9e5e98e851e --list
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
plants: affected since d6f35067855928847ae7e00f2ad0f9e5e98e851e: 11 of 335 plants selected, none judged (--list)
```
