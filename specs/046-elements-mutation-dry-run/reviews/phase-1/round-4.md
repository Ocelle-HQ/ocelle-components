---
phase: 1
round: 4
verdict: approved
base: 98ed8a6abfd2d543958641118ea05e2fb027ec77
head: a085b8eb315d3c9fb7019c04abc18936bf2d8b81
tdd_check: pass
---

# Phase 1 review, round 4

## Findings

None.

## Test quality

The canonical replay on `09a9cf53cbbb2a2edf1b00d3f7f953eef5258ad0` passed with no deferred cases. The signed test-only fix commit `3413738deaf2bd4ed8c64582db9383fc50ea1405` produced all 13 intended assertion failures. Its tests have no diff to the tested fix or review head. The red assertions include contradictory exit-0 and exit-1 arms, earlier-attempt defects despite good current receipts, and the executable observed by the real compare command at its Git process boundary. Existing passing and genuinely blocking parity cases remain. The review head adds replay evidence to the executable candidate. [Canonical replay](tdd-check.json) · [Fix red receipt](red-fix-3.log)

## Checks run

- All 23 comparator tests passed independently in the normal `gates` project. A narrow CLI probe accepted the exact 1.5× timing equality, reported no headroom one second above it and rejected a job ID reused across attempts. The implementation record also includes 255 passing focused tests and three passing pinned Stryker integration witnesses. [Implementation checks](round-3-fixes.md)
- Ran the exact workflow metadata shell block with an independent offline archive fixture. The valid prior and current button receipts passed the immutable-ID and SHA-256 checks. The block withheld a bad digest, wrong ZIP member, duplicate name, unrelated prior arm and foreign run. The real API exposed run, head, artifact ID and digest for an existing CI artifact. Its redirected storage download was forbidden in this environment. The exact hosted advisory comparison still needs its own current and prior receipts.
- Verified SonarCloud conclusion `success` and zero annotations on exact source head `09a9cf53`. The required CI workflow, standard mutation selection and configs, and phase 2 diagnostic source have no diff in this fix. The local affected Plants listing matched its receipt and selected 326 cases with zero judgments. Full hosted Mutation, Plants and the required exact integrated checks remain part of landing. [Exact-head Sonar result](https://github.com/Ocelle-HQ/ocelle-components/runs/144782000797) · [Plants selection](plants.md)

## Earlier findings

- **R3-01 / L1-01 resolved.** Each arm derives its verdict from validated mutant statuses and must match both the reported and plan-expected verdict. A passing claim containing `Survived` or `NoCoverage` and a blocking claim without a blocking mutant fail before identity and status parity. Matching blocking controls still report their blocking verdict.
- **R3-02 / L1-02 resolved.** Each expected button job and receipt is bound to its own attempt, with independent run identity, completion and success, immutable artifact ID and digest, exact input pins and a verified passing mutation verdict. Missing and conflicting evidence prevents headroom and retains available historical timing. The actual per-attempt pair must match and a positive margin conclusion requires two complete attempts. First-use measurement and promotion eligibility remain false.
- **R3-03 / L1-03 resolved.** The sort comparator uses an explicit locale and exact tie-breaker, preserving distinct identities even when collation considers them equal. Git uses the fixed executable path on the documented Ubuntu workflow, and invalid timestamps still yield null elapsed evidence. The exact source head's Sonar check passed.
