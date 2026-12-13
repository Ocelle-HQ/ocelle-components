---
phase: 1
round: 3
verdict: changes_requested
base: 98ed8a6abfd2d543958641118ea05e2fb027ec77
head: 0cd4d47806fb667bc9ff5b999a2b85a7edf3c917
tdd_check: pass
reviewer: "human:MOES-Media (operator round, recorded by the orchestrator)"
---

# Phase 1 operator round 3

The operator's advance authorization covers the test-first fixes for these independent landing findings.

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R3-01 | blocking | Advisory arm comparison | An exit-0 arm can contain a blocking mutant and still appear to match the control. | Validate the verdict independently for every arm before comparing parity. Retain a positive witness for matching blocking controls. |
| R3-02 | blocking | Historical button evidence | A prior advisory job can succeed despite a reported gate failure, and the earlier gate result is missing from the margin calculation. | Bind passing gate and job outcomes for each expected prior and current button sample. Preserve elapsed history and reject incomplete or contradictory evidence. |
| R3-03 | blocking | Exact PR SonarCloud gate | Six implicit string sorts, an inherited Git executable lookup and the invalid duration sentinel contributed annotations on the tested head. | Use a stable explicit total order and a trusted Git executable on the pinned advisory runner. Preserve invalid-timing semantics and recheck SonarCloud on the updated candidate. |

[Independent landing review](../landing/round-1.md) · [Exact-head quality gate](https://github.com/Ocelle-HQ/ocelle-components/runs/144774277804)
