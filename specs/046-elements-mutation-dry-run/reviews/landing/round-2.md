---
scope: landing
phase: landing
round: 2
verdict: approved
base: b8969c59182468be74687eb2b03e1aecba5a164a
head: d46c025448eada35d4174618c1fac52614965d50
tdd_check: pass
---

# Landing review, round 2 (PR #127, mission 046)

Rechecked only the three round-one findings and their regressions on integrated preview `f8d4da2b6d4c6a01d64035c3c1383c5292693255`, tree `12cf3e1c4bf156a75463ef85d0bd02dff181a273`. Its recorded parents are the reviewed PR head and the current main named above. The correction and its retained proof files are byte-identical to the approved branch. [Earlier landing review](round-1.md) · [Phase 1 fix review](../phase-1/round-4.md)

## Findings

None.

## Earlier findings

- **L1-01 resolved.** The integrated compare command retained valid matched results and rejected matched current arms whose exit-0 receipts contained a survivor. It derives each arm's gate verdict from the inventory before comparing parity. Retained tests include genuine blocking parity and contradictory `NoCoverage` claims.
- **L1-02 resolved.** An earlier exact-attempt hosted success with a blocking gate receipt produced exit 2 and ineligible button evidence on the integrated command even when the current attempt passed. The published history keeps the earlier elapsed value. The workflow uses read-only metadata access in the comparison job. It selects exact current arm names and earlier button-only names, fetches immutable artifact IDs, verifies the authoritative digest, and reads the single expected receipt without extracting arbitrary files. The comparator then verifies the relevant job, run, attempt, report scope and gate outcome. A positive margin needs two complete attempts. A prior receipt cannot fill a missing current slot, and the result keeps both first-use and promotion eligibility false.
- **L1-03 resolved.** The integrated advisory comparisons preserve exact identity ordering with the explicit tie-breaker, use the fixed `/usr/bin/git` path, and retain null elapsed evidence for invalid timing. The focused integrated command used only the fixed executable. The successful Sonar check has zero annotations on the exact behavioral head `09a9cf53`, whose correction sources match this preview. [Exact-head Sonar result](https://github.com/Ocelle-HQ/ocelle-components/runs/144782000797)

## Checks run

The phase replay passed with 13 intended fix-red assertions and no deferred cases. The integrated compare CLI probe tested the passing and rejected receipts above without repeating the full suites. An independent read-only connector download of a small existing hosted ZIP matched its API SHA-256 digest using the downloaded bytes. That transport check supplements the offline workflow rehearsal for prior and current Mutation receipts. [Canonical replay](../phase-1/tdd-check.json) · [Hosted transport sample](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47235399789/artifacts/15790465462)

The integrated required CI workflow, setup action, lockfile and Stryker configurations match current main. The fix does not alter required Mutation selection, the timeout budgets, or phase 2 classification. The runs index keeps both entries after the mechanical merge.

The PR still has no hosted result for this integrated preview. Full required CI and the exact hosted advisory comparison remain pending. The PR closes #38 after landing. #40 and #55 retain their separate proof requirements. [PR #127](https://github.com/Ocelle-HQ/ocelle-components/pull/127)
