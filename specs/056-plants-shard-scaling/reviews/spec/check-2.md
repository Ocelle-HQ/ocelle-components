---
check: 2
verdict: clean
---

# Spec check 2

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|

## Prior findings verified

- **SPEC-1-01.** Story 1 scenarios 1 and 3, FR-001, FR-003, FR-006 and SC-001/003 make success depend on the actual hosted job and conclusion for every expected shard, bound to its assigned work, exact tested revision, workflow run and attempt. FR-001 explicitly uses the tested merge revision where applicable. Identical inventory from a stale attempt and a plausible report from a failed or cancelled current job are explicit negative controls. The distinction matters because the current workflow uploads reports and starts the aggregate under `always()` (`.github/workflows/ci.yml:394–423`). The spec preserves the distinction between a verified unexpected case outcome and execution that cannot be verified.
- **SPEC-1-02.** Story 3 scenarios 1–3, FR-007 and SC-004 retain the normal integration entry point, full-input workloads and existing budgets. The required witnesses are the full two-capture Docker Visual comparison and empty output directory (`gates/test/integration/visual.test.ts:9–17`), the full Axe story-theme count and exact exceptions and findings in both positive and negative runs plus malformed exceptions and missing-browser errors (`gates/test/integration/axe.test.ts:107–151`), and all three synthetic robustness variants with exact omitted-gate findings and evidence for every included plant (`gates/test/integration/plants-robustness.test.ts:152–200`). Equivalent-input comparison and separate timing preserve the distinction between these integration proofs and the independent required gates.
- **SPEC-1-03.** Story 2 scenario 3, FR-005/006 and SC-003 set an inclusive whole-job cap of 570 seconds and a floor of 4,294,967,296 available bytes on the work filesystem at job end. The sampling point and later disk use must be accounted for. Rounded or missing evidence cannot establish the floor. SC-003 requires the equality and one-byte-below cases, as well as elapsed time above the time limit. The integer boundary is 4,294,967,296 bytes accepted and 4,294,967,295 rejected.

The three stories have priorities, independent tests and observable outcomes for the requirements in approved triage 056. The separate affected-selection policy stays with #66. The evidence requirements are testable under Constitution VIII. No operator decision is needed before planning.
