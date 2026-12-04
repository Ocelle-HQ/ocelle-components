---
scope: landing
phase: landing
round: 7
reviewer: reviewer-renata
verdict: approved
base: 7913a21c3ac49da8c07e4d90bf52d9529ae5ff97
head: 3e2acb6784782abbcc380a10d961ec12e9150043
tree: d545e0f8130a05366120150c73931b89282c849a
tdd_check: pass
---

# Limited landing review, round 7 (PR #127, mission 046)

I approve the local round 8 corrections and their recorded phase evidence. Hosted completion remains a landing condition. The prior landing rounds cover the retained diagnostic and advisory contract, including the seeded survivor and unresolved adoption criteria. [Phase 2 round 8 review](../phase-2/round-8.md) · [Prior landing review](round-6.md)

## Integrated scope and retained guarantees

The reviewed candidate includes the recorded current main. Relative to published `2806369ec67e18063329f8f5a81a2da1df5ad192`, its only executable change is the relocation of three exact Regex literals in `gates/lib/mutation/report.ts`. The stock entry remains blob `16ade84da958cd6ed59ab18631577307bde34aee` with the #33 owner. Required workflow, planner, Stryker configuration and test pool, PIDs and parsing policy, gate exit classification and thresholds match the published candidate. Report parsing still admits the same records and keeps failures or uncertain initial runs blocking through the existing gate. The measurement change creates no required compaction or reuse path. [Scope and pinned proof](../phase-2/round-8-stock-proof.md) · [Required workflow](../../../../.github/workflows/ci.yml) · [Diagnostic requirements](../../spec.md#functional-requirements)

Both raw canonical replays compare byte for byte to the committed records. Both exact eight-file head lanes passed without deferrals, and the producer and final-overlay receipts preserve all 59 signed assertion identities. The same 158 focused case names passed on both source pins. Each of the 16 historical timeout substitutions reached its intended assertion in a separate physical run. The matched 44-variant census attributes the hook placement change to the relocated expressions and retains the previously selected non-target variants. These observations establish the code and coverage conditions of the scoped correction. [Phase 1 replay](../phase-1/tdd-check.json) · [Phase 2 replay](../phase-2/tdd-check.json) · [Stock proof](../phase-2/round-8-stock-proof.md)

## Hosted completion required

Published run `47317877456` tested `2806369ec67e18063329f8f5a81a2da1df5ad192` through synthetic merge `5b7fa035f134bf6618f25e46f20925c20de85fca`. Its required Mutation plan passed. Twenty-five of 26 shards succeeded. The 41-line stock job was cancelled at the whole-job limit without a report, and the required aggregate failed. Unit tests, Plants and SonarCloud passed for that published pin. The earlier same-stock-selector job emitted one survivor, 16 individual timeouts and 17 compile errors before cancellation. Those rows remain separate from the later job's unobserved results. [Published run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47317877456) · [Cancelled stock job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47317877456/job/144989692022) · [Failed aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47317877456/job/144995129512) · [Earlier stock rows](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47307596027/job/144954767172) · [Published SonarCloud](https://github.com/Ocelle-HQ/ocelle-components/runs/144990135239)

The bounded local candidate run covered 63 changed lines including all relocated expressions and stopped under a memory watchdog at 141 seconds with exit 143 and no report. The scheduled stock work now spans two ordinary groups, and the wider local request prevents a direct time comparison with the previous hosted group. Timing benefit and the full candidate Mutation verdict remain unverified. Require fresh successful exact-head hosted CI, including all normal stock shards, Mutation and Unit aggregates, full Plants and clean SonarCloud. Reconcile their actual selectors and outcomes for T030 and T033 before closing verification. PR #127 closes #38 only when merged through the required gates. #40 and #55 stay open under their distinct timing criteria. [Stock proof](../phase-2/round-8-stock-proof.md) · [Round 8 operator scope](../phase-2/operator-round-8-stock.md) · [PR #127](https://github.com/Ocelle-HQ/ocelle-components/pull/127)
