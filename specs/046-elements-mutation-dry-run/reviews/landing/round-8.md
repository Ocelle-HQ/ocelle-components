---
scope: landing
phase: landing
round: 8
reviewer: reviewer-renata
verdict: approved
base: 7913a21c3ac49da8c07e4d90bf52d9529ae5ff97
head: 24f6be50d3622007377b0f562c9c4d34a050afc0
tree: d40dc95404d37147ff1cc2df50d43d540850ddfc
tdd_check: pass
---

# Limited landing review, round 8 (PR #127, mission 046)

I approve the local R9 coverage change for fresh required CI. This review resolves the five reported survivors at the test boundary and leaves merge readiness subject to the current hosted result. [Phase 2 round 9](../phase-2/round-9.md) · [Prior landing review](round-7.md)

## Integrated scope and retained guarantees

The reviewed tree includes the exact main above. Compared with `4f43f85f1d546be599f97a0e8c1b69d09b6c90c6`, the only non-documentation change is the five appended report tests. The production report, shared #33 stock executable, planner, lock, required workflow and configured runner and test settings have identical bytes. The coverage change retains required stock selection, diagnostic and exit semantics, the opt-in advisory separation and the independent #40 and #55 conditions. [Approved scope](../phase-2/round-9-stock-plan.md) · [Required workflow](../../../../.github/workflows/ci.yml)

The raw normal report-suite receipt shows 163 passes. Each exact L57 or L83 replacement reached one named failing assertion in its physical case with the remaining cases filtered. The tests distinguish the logger's terminal anchor, the successful outcome anchors and both one-digit exponent replacements with exact ordinary results. Scoped Code and Test lint are green on their recorded pin. The two new canonical JSON files match the raw replay, keep all 59 historical identities and pass both fresh complete eight-file checks. The reviewed tree differs from the replay candidate only by the recorded evidence. [Recognizer proof](../phase-2/round-9-stock-proof.md) · [Phase 1 canonical replay](../phase-1/tdd-check.json) · [Phase 2 canonical replay](../phase-2/tdd-check.json)

## Hosted completion required

Published R8 run `47326365243` tested `4f43f85f1d546be599f97a0e8c1b69d09b6c90c6` through synthetic merge `6b7253a72c587fd86507addd8500ae3dfff84274`, whose tree is `8d96213f1561a37958b688e0312c8817fb9ae4d9`. The former cap group reached a terminal result in 229 seconds with one survivor, 72 mutants and 32 compile diagnostics. The next report group reached its result in 217 seconds with four survivors, 104 mutants and 29 compile diagnostics. Both had zero mutant timeouts and exited 1 on the five recorded findings. All 24 sibling shards passed. The required Mutation aggregate failed and SonarCloud passed with zero annotations on that exact published pin. The measured times and outcomes apply to that revision. [Grouped stock job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47326365243/job/145018647873) · [Successor report job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47326365243/job/145018647924) · [Required aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47326365243/job/145022051923) · [SonarCloud](https://github.com/Ocelle-HQ/ocelle-components/runs/145019101513)

Require successful exact current hosted CI, including every stock shard, the Mutation and Unit aggregates, Typecheck, full Plants and fresh clean SonarCloud, before marking verification complete or merging. Reconcile any additional finding on its own tested revision. PR #127 closes #38 on merge. #40 and #55 remain open under their distinct adoption and headroom criteria. [Round 9 operator record](../phase-2/operator-round-9-stock.md) · [PR #127](https://github.com/Ocelle-HQ/ocelle-components/pull/127)
