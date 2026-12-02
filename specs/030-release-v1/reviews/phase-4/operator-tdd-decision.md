# Phase 4: operator decision on the tdd-check result

Date: 2026-11-30

## Finding

`tdd-check.sh 4` (output committed in dffd69bb) reports `fail`.

- The red commit 164fc3e2 replays red and is recorded by `red.sh`.
- The final tests on base, scaffold and HEAD come back `invalid`:
  "expected assertion test or source missing or ambiguous in the replay".
- Cause: the green commit fe66ed8c rewrote one red assertion in
  `gates/test/install-check.test.ts`, the test "reports each differing value,
  in the order repository, commit, workflow, ref". The red input compared
  semver@7.7.2 against an expectation whose workflow path is also
  `.github/workflows/release.yml`, so only three of the four values could
  differ and the red test could never pass. The green version changes the
  expected workflow so all four differ, and asserts each finding line in full.
  The reason is in fe66ed8c's commit body and in a comment above the test.
- Not the shared-data cause of #111; no registry data, `requiredJobs` or
  `ci.yml` changed in this phase.

## Decision

Accepted and recorded. No history rewrite. Phase 4 goes to review; the
reviewer judges the rewritten test on its own (is it stricter, and does it
cover the behaviour the red test aimed at). The tdd-check result stays
`fail` with this cause and is listed in the mission's known gaps.
