# Required CI on the corrected candidate

Stock CI attempt 1 passed on PR #150 head `ee4976ed0df3c54281566e3a9b666237483a0fe5`. The tested GitHub merge was `65479d515baa884e2633f1e1aa2ad1a9adb94d30`, with parents `a67dcbe9ee18c51379820acb6bb32490f14ae07c` and `ee4976ed0df3c54281566e3a9b666237483a0fe5` and tree `53272edcdeb64e06a2fb0f1e42b268290a7fd86e`.

The independent verification matched the 18 branch-required checks and the repository's Sandbox paths check to successful jobs across all 107 paginated job records. An official, decoded per-job log independently anchored the exact tested checkout for each of the 19 jobs.

The aggregate passed 14,747 unit tests in 429 files across six shards. All 334 full Plants cases judged as expected. The stock Mutation shard evaluated eight mutants on changed lines in three files. It reported zero survivors, zero timeouts and one compile error, with no equivalent records.

[Exact stock CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47726526222)
