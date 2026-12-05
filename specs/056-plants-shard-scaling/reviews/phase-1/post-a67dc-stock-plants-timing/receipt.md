# Stock Plants timing on the landed Manifest tree

GitHub Actions run 47526992214 attempt 1 passed all 77 stock Plants shards. Each official shard log checked out `723d5c2f3e72fa9e5778688fe9f47d962958e9e6` with parents `bba4a28d` and PR #142 head `c5f593a1`. The tested tree `37d28b4da16f8eb4257473a5b2f88aa2605e5e32` is identical to the landed main commit `a67dcbe9ee18c51379820acb6bb32490f14ae07c`. [Official run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47526992214)

| Duration from provider timestamps | Minimum | Median | Maximum | Shards over 570 s |
| --- | ---: | ---: | ---: | ---: |
| Whole job | 82 s | 967 s | 1,310 s | 61 |
| Cleanup, step 3 | 48 s | 102 s | 223 s | 0 |
| Stock Plants gate, step 7 | 0 s | 863 s | 1,193 s | 43 |
| Whole job minus measured cleanup | 28 s | 886 s | 1,224 s | 43 |

Shard 41 was slowest at 1,310 seconds, with 86 seconds of cleanup and 1,193 seconds in the Plants gate. The provider reports whole-second timestamps. Subtracting the measured cleanup interval is arithmetic on the observed jobs. It does not model changes to allocation, disk availability, or gate execution. The measurements show that the observed gate interval alone exceeded 570 seconds for 43 jobs. [Slowest shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47526992214/job/145695749898)

The legacy disk sample used `df -h` before upload and post actions. These jobs do not establish terminal free bytes on a held work mount. The current stock timing evidence leaves the 570-second acceptance criteria for #34 and #48 unmet, and it supplies no new terminal reserve qualification. The inventory JSON records each authenticated job and its timing in seconds, with SHA-256 `8dc40c5dfdd41d1f836ef2478b128152902c6361f86ba039f85a04fa8718f2af`.
