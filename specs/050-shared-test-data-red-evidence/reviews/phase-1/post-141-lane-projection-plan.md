# Actual-main historical lane projection plan

This signed planning checkpoint follows bounded tip integration and the mixed-red guard `f51fe56d9a7eedc19bc250122e9a7ef773de0a18`. Actual main is `0988cf03f0e9a2967c7e7bc9982fa30510989749`, tree `49b2e843fabe9bbf65dc206bbe1cf45587e5913c`. The checked-in `base.sha`, `red-commits`, existing replay pin and receipts belong to their original evidence and remain byte-identical. Independent review is due before generating any resolved historical projection. [Tip reconciliation inventory](post-141-actual-main-reconciliation-plan.md) · [Retained #111 identity receipt](tdd-check.json)

## Exact #111 lane pins

| Lane | Original Git object | Read-only merge preview on actual main |
| --- | --- | --- |
| Phase base | `b8afb1dd604c7ae3d5db9d18e76ff8d0187738de` | Clean tree `736a5328820ff514a6cb186d33b642e9b8b7eb15`. The tree alone supplies no passed assertion. |
| Phase producer | `dcc62483e2ffec37b8ec9181a355251febad3407` | Conflicts in phase and replay tests. Keep the 34 original producer assertions. |
| Fix 1 producer | `5d0c3e599dab66feecdf6cf68c6c3e9f02c6378f` | Four-file conflict below. Keep four original assertions. |
| Fix 2 producer | `40b4649086753991ed2971b206eab1627ba74092` | Four-file conflict below. Keep three original assertions. |
| Fix 3 producer | `bbe734c0f54e95b07aecd3960e3f4ce1e80164df` | Four-file conflict below. Keep one original assertion. |
| Fix 1 parent | `e60ffdadf76a2ac672c9fac74bd10f884b8ae406` | Conflicted preview `8b739b0c1fb1925d4b04fa5f0c05526cbe84215f`. The selected integration file checks setup working directory and generated input, consumer and helper refusals. |
| Fix 2 parent | `4282f47047416055714e90a2514428cc3e21099f` | Conflicted preview `5b482b2ae791b77cb16baf0bd7c778a4b0d55b24`. The selected integration file checks generated timestamp and held timestamp on each arm. |
| Fix 3 parent | `9b0d24eaec5dfeb5b1243372b1813358e80c4027` | Conflicted preview `9e034cb45963f00d56930d1f2a957177dc37c8a9`. The selected setup integration file checks the cold head and both causal dependency imports. |

Each fix-parent conflict has the same exact four paths. The following column hashes are ordered Git stage inputs. Shared base and actual-main blobs apply to all three rows for each path. The preview trees retain conflict marker blobs and cannot run as resolved checkpoints.

| File | Common-base blob | Fix 1 parent blob | Fix 2 parent blob | Fix 3 parent blob | Actual-main blob |
| --- | --- | --- | --- | --- | --- | --- |
| `gates/bin/story-evidence.ts` | `4e21355e2753b269cb7562ce1f7ddb793ecaca6d` | `f74afce6c653270f763c6a1a55ee5f98961aa743` | `494d9eea3c2213a8d5dd53568a6f8bc026cf6964` | `9f31a55669d35cdfbf1952ceaa7a6da625c4bda1` | `864a9514d8b9e87bb1f8e05613a4f947ca0792f1` |
| `gates/test/story-phase.test.ts` | `caadbe0f1bee21bd78756ab1ddb28174122d2d70` | `15a46c8c2b3bb1d4c723ff2645b61ecaf16fb258` | `15a46c8c2b3bb1d4c723ff2645b61ecaf16fb258` | `15a46c8c2b3bb1d4c723ff2645b61ecaf16fb258` | `684d02e41627e9c47b5db6d29b23b3c223418b7a` |
| `gates/test/story-replay.test.ts` | `5e800123c9ee21756518c923795fb335ae79efea` | `267229ada65dfc87db5eb24370caa18a8f23f9b2` | `196e4b1b7ae5b42e912b73119e911944b8b43a23` | `196e4b1b7ae5b42e912b73119e911944b8b43a23` | `e7cb339ed6acf5c27d067d5fa48730a7d8ae9979` |
| `tooling/speckit/README.md` | `bef412f0b96704753e5458842aae6482743b97e8` | `b8e7190d95822e3e70a76da567df86157234d8cf` | `b8e7190d95822e3e70a76da567df86157234d8cf` | `b8e7190d95822e3e70a76da567df86157234d8cf` | `0d197c15159b41f6d842a0aebf44b8202989f5c8` |

## Safe review boundary

The existing runner executes original producer commits directly. It projects the phase base and each fix parent through `replayRevision` and overlays the relevant current tests before observations. A current pin would reach the clean phase base and then reject the three fix-parent conflicts. A conflicted producer preview is useful for source inventory, but replacing the original producer is outside the canonical runner route. Do not edit the historical ledger, introduce a broad conflict strategy, or cache a failed lane as valid. For every fix parent, a narrow proposal must bind original parent, actual main, each three-stage blob, reviewed resolved blob, and complete effective file list. Preserve the pre-fix causal implementation per parent. The historical native tests copy their tested runner into fixtures, so substituting the current tip or choosing the whole landed runner can change the negative control. Fix 1 and 2 have materially different historical runner and replay-test blobs. Fix 3 retains the previous replay-test blob while changing the historical runner. Resolve shared tests and README by retaining both compatible contracts, and review whether current ordinary helper cases remain executable under the resulting pre-fix lane. Treat any additional file or changed scope as outside the four-file proposal.

The `test-workflow-evidence.test.ts` effective overlay comes from integrated tip blob `a305ceee1f401febc190d56862a1fa3d267a8637`, which retains both parents' native test additions. The separate `story-replay-setup.test.ts` blob is `10b9398c4ab2b7a6ee977aaeb5e3494baeb782ce`, byte-identical to both reviewed tips. Those facts bound effective-file review and do not establish native results. Independently validate the immutable red identities, actual observations and full head before counting any lane. The prevailing source integration can be reviewed and held separately while the historical snapshots remain unresolved.

## Landed #141 descendant caveat

#141's stored replay pin is `89d8a68f1b65cf6f854c0aa493ab87db6bac94c9`. Raw merge of its original phase base `7c81cbca36db05030974b2923b3dbf228aae7b10` into now-descendant main reports the op task ledger conflict. Raw merge of fix-one parent `7e45d02da4642eaefa00dcb49c17357d868305ca` reports 11 conflicts across the runner, overlay module, two shared tests, and op task/evidence records. Do not use a raw descendant projection or rewrite its pin to claim a fresh canonical result. Keep its verified helper descriptor and producer materialization proof intact. A future combined native check must state the exact projection and independently preserve the 17 plus two signed helper identities and complete head selection. [Signed #141 phase review](../../../../ops/068-story-replay-test-helper/reviews/phase-1/round-11.md)

The raw read-only matrix is retained privately at SHA-256 `57177bdfe98a31fbb22f34bb84a0a72ce698a965bdb55bc3597960ca2cea4475`. No resolved tree, replay or new CI result is asserted here. #61 source and the private hosted drift diagnostic were outside the checkpoint.
