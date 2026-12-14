---
phase: 1
round: 3
reviewer: human:MOES-Media (operator round, recorded by the orchestrator)
verdict: changes_requested
base: 16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b
head: 7bd176d2fc7086898893c81c0fecdb1b29a8593f
tdd_check: pending
---

# Resolve the remaining Canvas checks

> then refactor it, fix the visual regressions and get 140 merged

[Required run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49284830173) on merge f280700069988936a86f0b4d99b22601f3f5fd47 against b843a430f7bac08aca55b9797c2560acf5ab153e.

| ID | Finding | Required change |
| --- | --- | --- |
| O3-01 | After the test-only campaign, 175 survivors and seven uncovered mutations remain across the clip proof, viewport and component. | Simplify the implementation and strengthen tests. Preserve conservative containment, bounded work, historical tests and required checks. Document and independently review any equivalence claims. |
| O3-02 | The 24 changed images also break Unit and Plants. | Verify causality and restore layout wherever compatible with full keyboard focus. Retain T026 for any intentional change and require approval before adopting images. |
