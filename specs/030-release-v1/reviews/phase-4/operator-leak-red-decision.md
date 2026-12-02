# Phase 4: operator decision on R2-02 (leak fix without a red step)

Date: 2026-12-01

## Finding

Review round 2 (`reviews/phase-4/round-2.md`, R2-02): fix round 1 (c6b9fb92)
moved the Chromium launch in `gates/bin/install-check.ts` inside the `try`, so
the local server now closes when the launch fails; before, it leaked. The test
"closes the server when it cannot" was committed together with that fix, so it
has no red commit and `red-commits` has no `fix-` entry for it.

The reviewer ran the HEAD test file against the pre-fix bin in a temporary
worktree. The test fails there with
`expected [ 'TCPServerWrap' ] to deeply equal []`. A red step can no longer be
recorded without reverting code inside a test-only commit.

## Decision

Accepted and recorded. The reviewer's run against the pre-fix code, recorded in
`round-2.md`, stands as this test's red evidence. No history rewrite. Fix round
2 covers R2-01 only.
