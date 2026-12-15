---
scope: landing
phase: landing
round: 3
reviewer: reviewer-renata
verdict: approved
base: 65bf0c8745488d16d20ea98db3139517128da598
head: 35fe6957d73359871d55ac9c74371d5d4862d308
tree: 14f1a2bcb55eca75447ea948607e58436ca54b82
tdd_check: pass
---

# Landing review, round 3 (PR #134, op 063)

## Earlier finding

L1-01 remains resolved. The nearest field, attribute and event origin and the directly published override are preserved in the writer and configured raw analyzer. The ordinary Manifest gate continues to distinguish the correct and deeper-origin fixtures by their exact verdicts. The writer, raw configuration and gate blobs are unchanged from the approved correction. [Earlier landing review](round-2.md) · [Phase review](../phase-1/round-4.md)

## Coverage revisit

The required run reported four surviving and ten uncovered writer mutations. The nine appended ordinary tests preserve the two existing test-file prefixes and detect the behavior-changing source substitutions. The four-way publication-selector span check isolates the redundant type-only alternative, which fails strict TypeScript narrowing. The correction leaves the Mutation configuration and suppression rules untouched. [Hosted run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47278661308) · [Paired evidence](../phase-1/round-3-hosted-proof.md)

The integrated replay passes both registered manifest suites. The three historical snapshots each include main `65bf0c8745488d16d20ea98db3139517128da598`, and the overlays preserve all 18 red assertion identities across the 9, 3 and 6 groups. The reviewed head carries the replay receipts for exact test and source inputs at `c34c2473d9fee53d02610d8f8aeb524e327018c7`. Since the coverage baseline, the sole executable changes are the appended test cases. The main update contributes documentation. [Canonical replay](../phase-1/tdd-check.json)

The ordinary Manifest check passed with 52 elements. The recorded regeneration reproduced the exact checked manifest at 300,775 bytes. The coverage correction leaves the shipped bytes, analyzer configuration, package exports and #27's path and tag-definition scope intact. [Manifest coverage evidence](../phase-1/round-3-hosted-proof.md) · [Issue #27](https://github.com/Ocelle-HQ/ocelle-components/issues/27)

## Hosted handoff

The limited landing revisit found no regression or blocking coverage issue. Approval covers this reviewed diff and its exact local evidence. Full required CI on the final published candidate, including fresh typed Mutation and full Plants, remains outstanding before merge. [PR #134 checks](https://github.com/Ocelle-HQ/ocelle-components/pull/134/checks)
