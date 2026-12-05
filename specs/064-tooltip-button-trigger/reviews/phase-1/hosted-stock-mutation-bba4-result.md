# Hosted stock Mutation result on the published #56 candidate

The official Mutation job logs for [CI run 47466401713](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713), attempt 1, all pin checkout `5064ce6f549ef36e29ea5f91c2c60d332af3d34c`, tree `c1789bf58b59019381112d9e4240fa244085938d`. Its ordered parents are actual main `bba4a28db59585c8eebb9ee4ab8c306666359428` and the published #145 head `bbbec5e8de6f3f070056d8cd54b1d9108b22c1a6`.

| Selector under `packages/elements/src/` | Job | Observed outcome | Retained decoded log SHA-256 |
| --- | ---: | --- | --- |
| `ocelle-button.ts:45-608` | 145504382884 | Success. 30 changed-line mutants, 15 compile errors, zero survivors, timeouts, zero-mutant entries or equivalent records. | `b0f4baf8f94051f392e553dcde22bc4db13207ba7f3ff34529f23e0ada02e45e` |
| `ocelle-button.ts:609-700` | 145504382868 | Canceled at 03:31:09 UTC before a stock summary. | `ac51ab4062b0dd780c1aef0516a857e24f94139983c59ce67f8089f2240e5a18` |
| `ocelle-button.ts:701-726,ocelle-tooltip.ts:15-430` | 145504382838 | Canceled at 03:31:08 UTC before a stock summary. | `736b506d28e04e08260d4e5b5db8b8f5039e2e1c974d5182e335768b0d87d8cb` |
| `ocelle-tooltip.ts:431-460` | 145504382778 | Canceled at 03:31:11 UTC before a stock summary. | `b915bd3b4aa94ea7fedf57779972df9ec8fd1a6dcb3d6ec84bfd64eaa1a1073d` |
| `ocelle-tooltip.ts:461-515,tooltip-button.ts:1-30` | 145504382919 | Completed stock failure, exit 1. Three survivors, 25 changed-line mutants, 13 compile errors, zero timeouts and zero zero-mutant entries. | `965965dd4c0f5cffd36755caec17dc4209e6a0e8298f2324d7f1178389d74a8d` |
| `tooltip-button.ts:31-47` | 145504382851 | Canceled at 03:31:09 UTC before a stock summary. | `bf8c311e139f1ea78f9589ca43e305f4c01be1b589205128944397996dd857a2` |

The [completed failure](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713/job/145504382919) emitted exactly these three surviving changes in `ocelle-tooltip.ts` at 03:30:27 UTC.

- Line 479, `ConditionalExpression` replaced by `true`. The current managed span is appended even when already parented by this tooltip.
- Line 499, `BlockStatement` replaced by `{}`. The button-description release method clears neither its stored ownership pair nor the corresponding offer.
- Line 513, `CallExpression` replaced by `;`. The unlink path for an `ocelle-button` omits its call to release the description.

The [required Mutation aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47466401713/job/145528051382) confirmed `mutation-plan: success; mutation-shard: failure` and exited 1. Its decoded log SHA-256 is `17b3f73e4c4a86f42675014fa48bfa8319c20372b525d9d445120cc28853c273`. The plan job log SHA-256 is `4ed27680c35e0d25f0c8e12421d0bb8ed89f05dfe11963e7fe638a7e348604b3`. The four cancellations landed near the 75-minute Elements job allowance. Their logs supply no completed stock classifications, per-mutant timeouts or terminal run status. The paginated artifact inventory lists 85 artifacts and no named Mutation or Stryker report. Its retained formatted API response SHA-256 is `eceee71bf557e782667dcc224b64fad68004cd62154f67512c07d50103f0e6dc`.

The exact [canonical replay](published-bba4-independent-canonical.md), [hosted Plants](hosted-affected-plants-bba4-visual.md) and [independent source findings](published-bba4-t007-t008-behavioral-findings.md) remain applicable to their respective scope. This stock gate failed. Preserve the observed three outcomes, address them with independently proven behavioral controls and investigate the four resource-censored selectors separately. An unchanged retry would repeat a demonstrated red. T009 and Phase 2 remain open.
