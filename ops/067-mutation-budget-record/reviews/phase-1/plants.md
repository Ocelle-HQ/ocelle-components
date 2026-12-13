# Plants of phase 1

- Base `068d342d331668ec943de64068011f24d23088e3`.
- `node gates/bin/plants.ts --affected 068d342d331668ec943de64068011f24d23088e3 --list` exited 0 and listed 8 of 326 plants. The only selection cause was `.github/workflows/ci.yml`.
- `node gates/bin/plants.ts --affected 068d342d331668ec943de64068011f24d23088e3` exited 0 and judged all eight selected registry cases as expected.

```text
plants/fail-affected-in-plant-check
plants/fail-gate-without-entry
plants/fail-gate-without-job
plants/fail-shard-in-plant-check
plants/fail-skip-container-in-ci
plants/fail-skip-container-in-shard
plants/pass-matching
plants/pass-split-plant-jobs
```
