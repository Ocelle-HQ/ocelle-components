# Plants of phase 1

- base: 70cff30301c59c15f7a05e454f86aaa705e5af02
- command: pnpm run gate:plants -- --verdict storybook/.visual/plant-shards
- source: ci
- run: https://github.com/Ocelle-HQ/ocelle-components/actions/runs/52866679883
- candidate: aa3cc50652dd6f6bda8bcddea185c14441ac7f99
- exit: 0

```text
##[group]Run pnpm run gate:plants -- --verdict storybook/.visual/plant-shards
pnpm run gate:plants -- --verdict storybook/.visual/plant-shards
shell: /usr/bin/bash -e {0}
env:
  PNPM_HOME: /home/runner/setup-pnpm/node_modules/.bin
##[endgroup]
$ node gates/bin/plants.ts -- --verdict storybook/.visual/plant-shards
plants: 335 plants of 18 gates and the registry judged, every plant as expected
```
