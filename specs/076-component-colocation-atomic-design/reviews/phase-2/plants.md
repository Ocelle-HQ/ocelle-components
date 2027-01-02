# Plants of phase 2

- base: 7776840c061b523ab04eca491e090513186987f1
- command: pnpm run gate:plants -- --verdict storybook/.visual/plant-shards
- source: ci
- run: https://github.com/Ocelle-HQ/ocelle-components/actions/runs/53044698119
- candidate: 6601e7013287e7e458abc0b4bf636901a1d973db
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