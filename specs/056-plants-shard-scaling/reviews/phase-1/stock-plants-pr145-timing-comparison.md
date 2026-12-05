# Stock Plants timing on PR #145

[CI run 47466401713, attempt 1](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713/attempts/1) tested PR #145 head `bbbec5e8de6f3f070056d8cd54b1d9108b22c1a6` and synthetic merge `5064ce6f549ef36e29ea5f91c2c60d332af3d34c`. The latter has ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and the PR head, and tree `c1789bf58b59019381112d9e4240fa244085938d`. The checked-in CI and setup blobs still match the [archived #132 baseline](stock-cleanup-shard77-calibration.md). All 77 stock Plants shard jobs and the stock aggregate completed successfully on each attempt.

The official job and step timestamps yield the following elapsed whole seconds. A zero is an interval below the API's observed timestamp resolution or identical start and completion timestamps. The skipped diagnostic upload is outside the standard upload column.

| Shard 77 interval | #132 job 145366253871 | #145 job 145504378326 |
| --- | ---: | ---: |
| Whole job | 572 | 584 |
| Before deletion, job start to step 3 start | 1 | 1 |
| Stock deletion, step 3 | 129 | 112 |
| After deletion to gate start, steps 4–6 and intervening time | 23 | 18 |
| Shared setup alone, step 6 | 21 | 16 |
| Plants gate, step 7 | 416 | 450 |
| Legacy rounded disk sample, step 8 | 0 | 0 |
| Standard result upload, step 9 | 1 | 1 |
| Post-setup plus post-checkout, steps 19–20 | 0 | 1 |
| Standard upload completion to job completion | 2 | 2 |

The current shard was 14 seconds over the proposed 570-second bound. Its gate grew by 34 seconds while unconditional deletion shrank by 17 seconds and shared setup shrank by five. That cleanup interval still exceeded 45 seconds. The provider lists original artifact `15910415242` for current shard 77. This comparison checks the stock job timings; the current receipt contents and exact workload assignment were not independently read for this record.

| Matrix and aggregate timing | #132 | #145 |
| --- | ---: | ---: |
| Cleanup step minimum / median / maximum across 77 jobs | 37 / 97 / 285 | 37 / 95 / 177 |
| Gate step minimum / median / maximum across 77 jobs | 0 / 879 / 1362 | 0 / 846 / 1088 |
| Last completing shard, shard 41, whole job | 1482 | 1225 |
| Last completing shard, step 7 gate | 1362 | 1082 |
| Last completing shard, step 3 cleanup | 90 | 116 |
| Last shard completion to aggregate start | 2 | 2 |
| Aggregate job, start to completion | 25 | 36 |
| Aggregate checkout / shared setup / download / verdict | 3 / 16 / 1 / 0 | 3 / 25 / 2 / 0 |

The ordinary gate dominated the observed Plants critical path in both runs. The last shard's gate shortened by 280 seconds despite its cleanup increasing by 26 seconds. This is a timing comparison across two different exact candidates and runner samples. It provides no attribution to a code or runner change.

The current [shard 77 job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713/job/145504378326) sampled rounded `df -h /` at 02:25:33 UTC, before artifact upload and post actions. Neither attempt determines exact available bytes on a held work mount or bounds subsequent writes. The observed legacy deletion also lacks admission checks, verified writer termination, and a matched recovered-capacity measurement. #34 still requires the separate sufficient-reserve and recoverable low-reserve calibration on reviewed disposable storage. #48 still requires the held-out scaling qualification.
