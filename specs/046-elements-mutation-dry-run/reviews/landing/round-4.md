---
scope: landing
phase: landing
round: 4
reviewer: reviewer-renata
verdict: changes_requested
base: 3b61feff1b9fd686c0890a696f38a1bc7516bc38
head: 89ad8bd7d26bf2e29bb4d955aa9191a0a31f650c
tree: 38bbba63f163c74dd28c8255593353d4aa7f2ef4
tdd_check: pass
---

# Limited landing review, round 4 (PR #127, mission 046)

## Blocking finding

L1-03 recurs. Commit `5381e30e` restores four implicit string sorts at the multiset and first-use comparisons. The first-use expression matches the previously rejected expression byte for byte. The multiset helper again performs the same implicit sorting used in the earlier parity checks. The authenticated SonarCloud check reported six failing annotations for that source pattern and required an explicit comparator that uses `String.localeCompare`. The local equality evidence establishes behavior with the default order. The current candidate reintroduces the independently observed lint condition. [Current multiset comparison](../../../../gates/bin/mutation-compact-shadow.ts#L89) · [Current first-use check](../../../../gates/bin/mutation-compact-shadow.ts#L222) · [Original landing finding](round-1.md#findings) · [Prior SonarCloud failure](https://github.com/Ocelle-HQ/ocelle-components/runs/144774277804)

Restore explicit ordering that distinguishes distinct exact strings, or compare counted exact strings without sorting. Retain the multiplicity, collation-tie and first-use controls. Record exact replacement outcomes for any revised behavior-neutral source, rerun both canonical phases and obtain the final hosted SonarCloud and required CI checks. The fixed Git executable and explicit invalid-time value from the earlier review remain in place. [Earlier accepted correction](round-2.md)

## Evidence retained

- The signed merge `2c15cb844e90ca94356d9e3bfead0fc986e1a1e3` matches the ordinary Git merge tree. Six historical snapshots also match default merge trees. Only the Phase 1 fix-3 predecessor uses the generated run catalog union. Its tree differs from the default conflict tree in that catalog alone and contains the unique entries from both parents. Phase 1 retains its expected pre-scaffold missing-module result and 15, 4 and 13 red assertions. Phase 2 retains 17, 8 and 2. All 59 identities match the signed records and prior replay. Both seven-file head runs passed at `f9c0dca5` in 99.759 and 107.187 seconds. The eight-file scoped run passed all 613 tests and full Typecheck exited zero at `51f9e73e`. [Phase 1 replay](../phase-1/tdd-check.json) · [Phase 2 replay](../phase-2/tdd-check.json) · [Phase 2 review](../phase-2/round-6.md)
- The report proof preserves all 696 instrumenter identities and changes four to ignored with their documented equivalences. The shard differential matches 441 admitted plans, 1,323 ordinary outputs and 16 invalid-path refusals, with all 11 revised variants enabled. The column-free L294 row remains open for the exact hosted judgment. Its separator substitution reaches a named failure and the appended-newline alternative retains the same parsed final file. All three compatible type-valid L345 substitutions reach their matching refusal assertions. The current stock entry retains its previously published bytes and the writer isolation remains assigned to #33. [Paired proof](../phase-2/round-6-hosted-proof.md) · [Disposition plan](../phase-2/round-6-hosted-plan.md)
- The third advisory result matches its measured revision. It reports first-use and promotion eligibility false. The slowest Button sample was 2,606 seconds, leaving 94 seconds against its raw cap and a 1,209-second shortfall under the 1.5× criterion. #40 first-use and #55 headroom stay open. The PR closes only #38 after landing, and full exact required hosted CI remains outstanding. [Advisory run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47287558938) · [PR #127](https://github.com/Ocelle-HQ/ocelle-components/pull/127)
