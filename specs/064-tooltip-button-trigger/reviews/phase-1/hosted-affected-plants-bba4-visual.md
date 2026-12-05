# Hosted Visual Plants on the published #56 candidate

PR #145 head `bbbec5e8de6f3f070056d8cd54b1d9108b22c1a6` was evaluated against main `bba4a28db59585c8eebb9ee4ab8c306666359428`. The synthetic merge commit was `5064ce6f549ef36e29ea5f91c2c60d332af3d34c`, with main as first parent and the candidate as second parent.

In [CI run 47466401713](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713), attempt 1, GitHub reported success for all five stock Visual Plants jobs, including the gate and result upload steps. Each original ZIP matched the artifact API byte count and SHA-256, contained only the JSON matching its shard number, and reported one expected case with `asExpected: true`, empty `lines`, and no skipped or unrun cases. All five receipts identified the 77-shard plan.

| Shard | Case | Job ID | Artifact ID | ZIP bytes | ZIP SHA-256 | Case seconds |
| --- | --- | --- | --- | --- | --- | --- |
| 23 | `visual/fail-missing-baseline` | 145504374485 | 15910805357 | 269 | `8f95be319d6a4c0741ef7792efccafb926ae5d8ec7e964e602d36e4c266dd97a` | 957.7 |
| 25 | `visual/fail-one-pixel` | 145504374408 | 15910407361 | 266 | `f002c113c3883dd1b5fa347e57ad00bc0ad7ee78d3d8867dcb5f1545c7c4a845` | 1049.4 |
| 35 | `visual/fail-same-pixels-other-bytes` | 145504374565 | 15909049945 | 275 | `1945c3993e6ae8accfca2ef1ca6b916111c6c7a7d4d69386b7906db41ba30c64` | 815.8 |
| 41 | `visual/fail-token-changed` | 145504374568 | 15910886247 | 270 | `f31ad0cf22a835ec9e75a5cea6c016d09f0be66814c91c3af77e5fd638f20e33` | 1082.6 |
| 50 | `visual/pass-repository` | 145504374564 | 15909737973 | 266 | `0569d2c62955019df8f768d2d8b1cdb0e32000eeea13f833a2f875d512398184` | 829.5 |

The five Visual cases, the one [Axe case](hosted-affected-plants-bba4-axe.md), and the fifteen [previously recorded cases](hosted-affected-plants-bba4-checkpoint.md) account for all 21 cases in the current-main affected selection. The stock [Plants aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713/job/145511173748) reported completed success for the same attempt. Overall CI was still in progress at verification. Mutation and independent behavioral review remain required before landing.
