---
scope: landing
phase: landing
round: 1
verdict: changes_requested
base: 96a1afba97592c857e0cbe2e22403d976ef1088c
head: a9ab17ff8453c2eafbaa2ab290af41c901220869
tdd_check: pass
---

# Landing review, round 1 (PR #127, mission 046)

Reviewed the integrated preview at `8247f130d322589b1a23782c423801f082a366df`, tree `2c16661a426f3d8e413c7720dcc3a7f37ca6c315`. The runs index contains both the main and mission entries after the mechanical merge. Both phases have approved round-two reviews and passing post-fold TDD receipts. The units script reports no remaining units. [PR #127](https://github.com/Ocelle-HQ/ocelle-components/pull/127)

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| L1-01 | blocking | [Arm verdict check](../../../../gates/bin/mutation-compact-shadow.ts#L155) and [comparison](../../../../gates/bin/mutation-compact-shadow.ts#L203) | The comparator checks the claimed exit against the expected exit and checks for a blocking mutant when the paired candidate claims exit 1. It accepts exit 0 with a blocking mutant. With matching full inventories and valid synthetic provenance and timing, a survivor in the first control and compacted arm returned `matched: true, verdict: 0`. The same fixture returned the expected matches for consistent exit-0 and exit-1 controls. Contradictory receipts can therefore look like verified passing parity. | Validate each arm's reported verdict against its mutant statuses in addition to the expected exit. Add a red case for matching contradictory exit-0 receipts and keep the legitimate blocking-parity witness. |
| L1-02 | blocking | [Sample collection](../../../../gates/bin/mutation-compact-shadow.ts#L366), [button history](../../../../gates/bin/mutation-compact-shadow.ts#L466) and [current-attempt artifact download](../../../../.github/workflows/mutation-compact-shadow.yml#L136) | Collection can finish successfully after mutation exit 1. The button headroom calculation validates gate verdicts only from current-attempt receipts and relies on hosted job success for prior attempts. The real comparator CLI on a two-attempt fixture returned exit 0, `matched: true` and `headroom: true` when an earlier button receipt contained exit 1 and that hosted job had succeeded. Changing the earlier hosted conclusion to failure returned exit 2. The earlier required gate result never reached the comparison. | Require independently bound passing mutation and job outcomes for every button attempt used in the margin, including prior attempts. Treat a missing or blocking gate outcome as incomplete or failed evidence. Retain the earlier job and timing in the diagnostic history. |
| L1-03 | blocking | [Explicit comparison ordering](../../../../gates/bin/mutation-compact-shadow.ts#L203), [Git execution](../../../../gates/bin/mutation-compact-shadow.ts#L277), [invalid timing](../../../../gates/bin/mutation-compact-shadow.ts#L393) and [button ordering](../../../../gates/bin/mutation-compact-shadow.ts#L470) | The exact PR head has a failing SonarCloud Quality Gate. Its eight annotations identify six implicit string sorts at lines 206, 218 and 475, Git resolution through inherited `PATH` at line 278, and the `NaN` sentinel at line 403. Those sites are unchanged in the integrated preview. [Sonar check](https://github.com/Ocelle-HQ/ocelle-components/runs/144774277804) | Make the comparison order explicit and keep it a stable total order on exact identity strings. If using locale collation, break ties by exact string order so distinct strings remain distinguishable across different input orders. Use a trustworthy fixed Git executable on the documented Ubuntu runner and preserve fixture isolation. Make the invalid timing sentinel explicit and preserve null elapsed evidence for invalid jobs. Verify the Quality Gate on the resulting exact head. |

## Integrated checks

- Pinned Node 26.13.0 and pnpm 12.16.1 installed the frozen lockfile from cache. Four focused suites passed 242 tests. Three selected Stryker integration cases passed, covering seeded-survivor parity, baseline-test failure, and a configured 600 ms baseline deadline. Failure and deadline retained exit 2 and absent report as expected.
- Standard mutation planning produced 23 shards with the existing cuts. The integrated required workflow, shared setup, lockfile, package source and default Stryker configurations match main. The standard 10-minute and 75-minute job caps and 45-minute elements initial-run cap are preserved. All three historical sample pins resolve and declare the expected Node, pnpm, Playwright and Stryker versions. The historical button cap is 45 minutes.
- Diagnostic attribution uses the launched process ID and requires the start and terminal record in one stream. The report still decides the ordinary verdict, and the untouched standard job receives the same plan JSON and selectors. The retained tests cover wrong PID, conflicting output, malformed timing and the existing unread-entry cause.
- Typecheck passed. Sign-off passed for all 37 integrated commits. The runtime and workflow diff passed the whitespace check.

The advisory comparison records first-use measurement and promotion eligibility as false. The PR closes only #38 and leaves #40 and #55 open. No required hosted checks were reported on the conflicting PR head, and the exact integrated preview has no hosted result yet. Full hosted CI, including Plants and Mutation, and the separate hosted advisory comparison remain pending.
