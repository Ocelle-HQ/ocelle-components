---
phase: 1
round: 1
verdict: changes_requested
base: 4582d16e11fff0e7b7395e341cd09c165d51f25c
head: bfdb61108e286a02fb1722e6819a290c9afe197b
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | [manifest.ts:226](../../../../packages/elements/scripts/manifest.ts#L226) | The analyzer attributes an overridden inherited field to the deeper class even though the visible field is declared on the nearer class. This violates acceptance scenario 1 and FR-002. The normal gate accepts the wrongly attributed row and rejects the correct row as stale. | Add test-first coverage for an override between two reachable internal bases. Preserve the actual declaring module and class of the emitted field and its effective metadata. Prove that the ordinary gate accepts the independently expected origin and diagnoses the wrong origin. Keep the existing disjoint-field proofs and current manifest byte parity. |

I generated a temporary package with `Review extends Middle` and `Middle extends Grand`. The near base in `src/form-control.ts` declared `override label: string = "near"` with the description “The nearest declaration.” The deep base in `src/helpers/grand.ts` declared `label: string = "far"` with its own description. The emitted `Review.label` retained the near value and description but reported `inheritedFrom: { module: "src/helpers/grand.ts", name: "Grand" }`. The pinned analyzer's package-link inheritance pass revisits same-name rows as it walks deeper and overwrites `inheritedFrom` on each match. With the normal CLI invoked from outside the fixture, the generated wrong origin exited 0. The independently specified expected manifest using `{ module: "src/form-control.ts", name: "Middle" }` exited 1 with the single finding `ocelle-review.property.label differs from the generated manifest`.

The source selection follows supported relative named superclass imports from each declaring module, tracks visited declarations and normalized real module paths, and gives the pinned analyzer the selected modules before filtering published roots. The raw CLI uses that same source selection. The diff leaves package exports, packaging, dependencies, release and committed manifest bytes unchanged. The separate #27 branch owns shipped module paths and tag definitions. Its exact integrated contract and same-baseline byte comparison remain applicable at landing.

## Test quality

The signed tests-only checkpoint and the canonical final-tests-on-base replay agree on all nine intended assertion sites. The canonical base exited 1 and the implementation head exited 0. Only task and verification records changed between behavioral head `197076c038fd6a5c178deb3b761b082fc3dac712` and the reviewed head, and both test files match the red checkpoint. The strengthened overlay and form cases retain existing ordered publication, normalization, public focus and origin assertions. The new tests assert exact generator rows for the shared chain, real CLI outcomes for the complete, single-omission and legacy fixtures, and raw CLI transitive provenance. The transitive rows have distinct names, so those tests do not observe R1-01.

Recorded Mutation evidence selects the changed generator in the ordinary four shards. The full required Mutation judgment remains for hosted CI under the approved CI-first decision.

## Checks run

- The targeted real gate and raw CLI suite independently passed all four selected cases. The separate override control reproduced R1-01 with the normal generator and stale gate.
- The in-memory writer output independently matched the phase-base manifest bytes with all 52 modules and 52 element tags. SHA-256 is `db0e44fe240eb0d3deeb65c6f58a73d3907ee53577ec2512dba5ed6dce8e4c3d`. The manifest gate checked 52 elements with no finding.
- The exact affected Plants listing matched the phase record. The raw CLI config selects 326 of 326 cases and listing judged zero. The preserved targeted receipt judged 12 Manifest Plants with every expected outcome. Full required Plants and Mutation remain for hosted CI.
- The canonical verification records three focused manifest suites with 102 passing tests, typecheck, changed-file Code and Test ESLint, and the eight-overlay manifest preflight. [Canonical replay](tdd-check.json) [Verification](verification.md) [Plants](plants.md)

## Earlier findings

First round.
