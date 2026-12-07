---
issue: 66
pr: 135
review_scope: integrated source and replay admission
verdict: approved for fresh required CI
base: 2960e21623555391c151d3d39ec382b2e0da8580
head: 936d4750cb1c1a5ddf7695b49760351421d613ba
tree: 598e2965abc832000c92abb11d84eca8e2d656b2
---

# PR 135 replay rebind review

I verified the signed merge `7681952327e5f61b04a4de7f85e80c14bdb2e721` has the published PR tip `523e7566bb899828056b1479cb8d2b9bc43f33ac` and current main as ordered parents. The signed successor changes only `ops/059-affected-plants-selection/reviews/phase-1/replay-upstream.sha`. The ordinary automatic merge tree differs from the signed merge only in `gates/test/plant-runner.test.ts`. I enumerated all `plant.json` entries in both parents and the successor. The successor contains 48 Visual, 25 Axe and 262 other cases, and its test retains the manifest inventory additions from GitHub PR #142. The same test pins those case identities in the exact merged tree. The diff against current main passed `git diff --check`.

## Historical replay admission

I independently projected the recorded phase base and phase-red parent against the pinned main with ordinary Git. The resulting trees were `0e3dc3965c09b1cbedbe8e7aa61fab62a023320e` and `4a722a610183c6f3f3642f9893e97cc7a100304c`. The fix-red parent is exactly `8d9f15e2d96ba5e8738012e361fc206649af369a`. A fresh merge of that parent reproduced exactly four conflicts and all twelve recorded stage objects. The first three conflict entries match the prior local resolution manifest. The fourth retains the manifest pins and the combined inventory count of 262 other cases in the historical fix-parent projection.

In a separate bare Git scratch directory, the scoped merge driver resolved all four admitted tuples, producing exactly `4879ad5d4f319ed485d50a62c31936e9cbc900f4`. The applied roster matched its admitted roster exactly. Changing a single pinned blob for `gates/bin/plants.ts` caused the driver to refuse that path. Ordinary Git kept the corresponding content conflict, and only the other three rows appeared in the applied roster.

The wrapper is limited to the exact fix-parent `merge-tree --write-tree` call in the dedicated replay checkout. It checks the signed head, local tracking ref, live refs, protected config, data hashes, complete applied roster and exact resolved tree. The checkout must be prepared and an actual stock cold invocation must exercise that wrapper. The quoted tree consists of historical base inputs for that invocation. It does not supply a result for the historical base or current head tests.

## Landing requirements

Proceed with fresh required CI on the exact signed candidate. Keep the current main and PR refs pinned through the replay. Run `tdd-check.sh 1` with an empty replay cache and the pinned inputs, and independently compare all eight phase and three fix assertion identities on the appropriate historical inputs. Require green results across the complete selected head scope, scoped checks, affected Plants, all required GitHub checks including Mutation and Plants, and fresh SonarCloud. Complete independent phase and landing review on those exact results before merging. Existing phase approval and landing round 7 describe historical candidates. The prior mixed Mutation job was cancelled and provides no successful gate result. [PR](https://github.com/Ocelle-HQ/ocelle-components/pull/135) · [Earlier required CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47422788603)
