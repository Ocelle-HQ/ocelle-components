---
scope: landing
phase: landing
round: 2
verdict: approved
base: 715cfec2a5b5ba1508dd53a670e12daa6984867e
head: 85ed57dc4ecb6517982ea2c90897de283996e394
tree: fa95283c7d63714daa443cfa0a9ca3bd706e3a7a
---

# Landing second opinion on PR #131, round 2

## Findings

L1-01 is resolved. The same rendered duplicate now returns exit 1 in the real Plants verdict after a passing baseline with complete matching reports. Required inventory tables with neither outer pipe or only trailing pipes and the helper inventory with an aligned delimiter and mixed edges all produce exactly one duplicate-inventory finding. Both previously rejected outer-pipe forms still fail, and ordinary prose and mismatched-width delimiters retain their passing result. I checked the fixture variants with a GFM renderer and ran the seven scoped aggregate cases on the integrated executable tree. [Prior finding](round-1.md#findings) · [Aggregate cases](../../../../gates/test/integration/plants.test.ts#L551) · [Phase approval](../phase-1/round-7.md)

## Checks run

- The new check runs after the strict canonical table parser and uses the existing visible-section scan. The correction keeps the required and helper diagnostics distinct and retains the canonical malformed-row and hidden example controls. It changes only the contract reader and its tests. The workflow, live inventory, registry and Plant fixtures have the same bytes as at the first landing review. The underlying available verdict contract remains exit 0 for a passing aggregate, exit 1 for a malformed live contract and exit 2 for unavailable inputs, with the existing controls in the replay. [Contract reader](../../../../gates/lib/ci-checks-contract.ts#L172) · [Phase replay](../phase-1/tdd-check.json)
- The exact main pin is the ordinary merge parent for #128. Independent merge-tree comparisons showed that the local historical replay union and the actual merge resolution each alter only the generated run catalog. The actual catalog retains both entries. The signed reds remain immutable, and the canonical pass includes all six red checkpoints and a green integrated executable head. The difference between that head and this review input consists of evidence and review records. [Replay resolution](replay-catalog-resolution.md) · [Integrated receipt](../phase-1/tdd-check.json)
- The current parser bytes match the Stryker report with 67 of 67 targeted mutants killed. The seven aggregate checks and 111 parser, Plants job and registry tests passed. The affected list selected 331 cases and judged none. Full hosted Mutation, hosted Plants and the remaining required checks on the exact final candidate are still due before merge. This is the narrow second landing code review. [Phase checks](../phase-1/round-7.md#checks-run) · [PR checks](https://github.com/Ocelle-HQ/ocelle-components/pull/131/checks)
