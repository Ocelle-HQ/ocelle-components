# TDD exemption — phase 1 (Setup)

Phase 1 contains no behaviour-bearing unit: T001 captures the pre-migration evidence baseline (read-only probes writing evidence artifacts under `reviews/baseline/`) and T002 runs the affected plants gate. There is no new behaviour to prove red-first; `red.sh` has no test selection to evaluate. Per `speckit-story-implement` step 5, the red step is skipped with this record.

Evidence artifacts: `reviews/baseline/{packed-files.txt,exports-map.json,test-inventory.md,story-index.json,visual-baselines.txt,forced-colors.md}`; plants: `reviews/phase-1/plants.md`.