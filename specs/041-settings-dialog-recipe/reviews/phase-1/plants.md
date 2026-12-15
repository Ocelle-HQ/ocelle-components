# Plants of phase 1

- base: a3c0b349bda7d3a3a0c88fb155e4041074cbafac
- command: `pnpm run gate:plants -- --affected a3c0b349bda7d3a3a0c88fb155e4041074cbafac`
- exit: 0

[Hosted proof](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49539599080) ran on `f137bc85d821537a232008c9f7a73ff6df9ea012`. Only the two settings test suites changed through `0eeb785e5877f8e3ea492b1fde990d3e04b06560`, to share the fixture mount and exercise pre-scaffold replay. A fresh affected list matched all ten selection lines.

```text
$ node gates/bin/plants.ts -- --affected a3c0b349bda7d3a3a0c88fb155e4041074cbafac
note: affected: contrast/repository-values, by storybook/stories/settings-dialog.css
note: affected: brand-rules/repository-values, by storybook/stories/settings-dialog.css
note: affected: manifest/pass-repository, by storybook/stories/settings-dialog.css
note: affected: storybook-build/pass-repository, by storybook/stories/settings-dialog.css
note: affected: visual/fail-missing-baseline, by storybook/stories/settings-dialog.css
note: affected: visual/fail-one-pixel, by storybook/stories/settings-dialog.css
note: affected: visual/fail-same-pixels-other-bytes, by storybook/stories/settings-dialog.css
note: affected: visual/fail-token-changed, by storybook/stories/settings-dialog.css
note: affected: visual/pass-repository, by storybook/stories/settings-dialog.css
note: affected: axe/pass-repository, by storybook/stories/settings-dialog.css
note: plant time: contrast/repository-values: 0.2 s
note: plant time: brand-rules/repository-values: 0.3 s
note: plant time: manifest/pass-repository: 1.0 s
note: plant time: storybook-build/pass-repository: 2.6 s
note: plant time: visual/fail-missing-baseline: 964.1 s
note: plant time: visual/fail-one-pixel: 867.3 s
note: plant time: visual/fail-same-pixels-other-bytes: 868.8 s
note: plant time: visual/fail-token-changed: 1107.2 s
note: plant time: visual/pass-repository: 863.6 s
note: plant time: axe/pass-repository: 459.2 s
plants: affected since a3c0b349bda7d3a3a0c88fb155e4041074cbafac: 10 of 335 plants judged, every plant as expected; not the Plants check
```
