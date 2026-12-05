# T004 original PR #149 Mutation result

GitHub Actions run 47479377014 attempt 1 tested PR head `a2308b1878188b036289d8e19ed559542d8d1636`. Independent review matched all 14 stock Mutation shards to synthetic checkout `5a083bcedae8905ea7c2ea36296d3d7d4b3b64e7`, ordered parents `bba4a28db59585c8eebb9ee4ab8c306666359428` and the PR head, and tree `cf624e52`. All 14 failed. The [Mutation aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47479377014/job/145548712577) failed with retained decoded log SHA-256 `d8099cfb318d0036a491a3733b1e1cf45f29bbd2146720bb0f327110a114fcbe`.

Of 1,046 changed-line mutant entries, the official logs show 818 explicit `NoCoverage` and 11 `Survived` findings. They separately report 14 timeouts and 159 compile errors, with no zero-mutant entries or unclassified findings. The [shard census](pr149-mutation-census.json) records every exact log hash and line count.

The stock Mutation configuration excludes the `gates-integration` project, which contains the native replay fixture. The next scoped work exercises production replay decisions in the stock `gates` project. Individual Mutation outcomes and required CI remain pending for a successor. The two hosted Code lint findings are recorded separately with their reviewed correction.
