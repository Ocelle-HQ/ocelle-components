# Phase 6 review round 1 fixes

Review: `round-1.md` (changes_requested: R1-01 blocking; R1-02 to R1-04 notes). The operator's decisions on it are in
`operator-ci-pending-decision.md`: R1-01 waits for the pull request's CI, and R1-02 and R1-04 are fixed now.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | pending CI (operator decision `operator-ci-pending-decision.md`), not resolved in this round | None: no local change is asked for. | Nothing changed. T067 and T068 (and T057's dry-run step) stay unticked, and `verification.md`'s "Pending: needs the pull request's CI run" items 1 to 5 are untouched. Once the pull request exists, its CI run is read against those items, the tasks are ticked and a round 2 review is run, in a later session or the landing pass. The finding stays open until then. |
| R1-02 | fixed (operator decision) | None: spec, data model and research text, not behaviour (see "No red step"). | For apps, the "holds no admin role" wording now uses RELEASING.md's (`RELEASING.md:19-23`, O5 **Confirm** check 3): no GitHub App installed on the repository has write access to the "Administration" permission. The text still says that the agents' identity holds no admin role, and it adds the organisation-owner check (R2-02). Changed: `spec.md` edge case "Someone other than the operator pushes a `v*` tag" (old line 271), FR-043 (old lines 439-440) and the O5 row (line 461); `data-model.md` § Release tag (old line 116); `research.md` R-15 "O5 settings" (old lines 559-561). Each place cites `reviews/phase-5/operator-fold-decision.md` and `reviews/phase-6/operator-ci-pending-decision.md`, alongside the existing `operator-o5-bypass-decision.md`. |
| R1-03 | note, no change | - | The review asks for none. `plants.md` keeps T067's mission-base record. |
| R1-04 | fixed | None: docs. | `verification.md:57` now says "149 non-merge commits". Counted with `git rev-list --count --no-merges 011c4bba` (149); `git rev-list --count 011c4bba` gives 150, including the one merge commit. |

## No red step

Every change is to documentation, so no red commit was made and `red.sh 6 fix-1` was not run. No test reads the edited
lines. A grep of `gates`, `packages`, `scripts` and `.github` for `030-release-v1`, "holds no admin role", "any app it
acts through", "\"Administration\"", "non-merge commits" and "149 commits" finds only:
- path lists that name `verification.md` or the gap table (`gates/test/plant-repo.test.ts`, `gates/lib/plant-repo.ts`,
  `gates/test/integration/workspace.ts`, `gates/lib/gap-rows.ts`, `gates/test/release-readiness.test.ts`,
  `gates/test/integration/release-readiness.test.ts`, `gates/test/integration/plant-repo.test.ts`);
- one `research.md` line search, `gates/test/release-readiness.test.ts:139`. It looks for a line about a token-named
  variable, which this round did not touch.

No test was added, changed or removed.

## Plants

`pnpm run gate:plants -- --affected bfda199cde57ca7a9c5757d3af1cd2a745110aa3 --list` selects 0 of 408 plants (exit 0),
so this round's documentation change affects no plant. `plants.md` is not replaced: it is T067's record of the
mission-base run (`--affected 7af6180b`), and R1-03 accepts it with no change. Overwriting it with an empty run would
lose that evidence.

## Checks run on the fix

All exit 0, run in this session on the fix's working tree:
- `gate:sandbox-paths`: 7262 tracked files (with this note staged), no sandbox path.
- `gate:typecheck`: no finding.
- `gate:lint`: 782 files, no finding.
- `gate:test-lint`: 588 files, no finding.
- `gate:pins`: 5 manifests, no finding.
- `gate:prefix`: 876 files, no finding.
- `gate:release-readiness`: ready, 17/17 rows, 0 secrets, version 1.0.0.
- `gate:release-workflow`: 8 files, 28 rules, no finding.
- `vitest run gates/test/governance.test.ts`: 18 passed.
