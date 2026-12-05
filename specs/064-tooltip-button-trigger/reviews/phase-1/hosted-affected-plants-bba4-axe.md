# Independent hosted affected Axe checkpoint

The exact PR #145 run 47466401713, attempt 1, now has 16 of 21 affected cases independently verified on synthetic merge `5064ce6f549ef36e29ea5f91c2c60d332af3d34c`. This adds one named outcome to the [first four shards](hosted-affected-plants-bba4-checkpoint.md).

Plants shard 76 of 77 completed successfully, including the stock judge and artifact upload. Original artifact `15909822403` was 261 bytes and matched GitHub's SHA-256 `da86730fa3e9b2c8383ed39b2b77c65dcdd0a4ee9f7aa573300d110fe70258b5`. It contained only `76.json`, with no skipped or not-run cases. Its only row was `axe/pass-repository`, which reported `asExpected: true`, no diagnostic lines, and 454.2 seconds. [Shard job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713/job/145504378346)

The exact stock partition places the five remaining cases on shards 23 (`visual/fail-missing-baseline`), 25 (`visual/fail-one-pixel`), 35 (`visual/fail-same-pixels-other-bytes`), 41 (`visual/fail-token-changed`) and 50 (`visual/pass-repository`). All five jobs were still in progress at review. This receipt retains the affected Axe outcome. The remaining affected Visual cases and the required Plants aggregate remain due.
