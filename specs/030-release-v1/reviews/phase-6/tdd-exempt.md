# Phase 6 is exempt from the red/green check

Phase 6 of 030 (Polish, T067 to T069) runs the plants and the fast gates on the whole branch, walks
`quickstart.md` § 1 to § 4, checks for sandbox paths and credential-shaped values, and folds in the phase 5 round 2
notes R2-01 to R2-03 (`reviews/phase-5/operator-fold-decision.md`). It adds no behaviour: it changes no package
source, gate source, workflow or test, only the wording of `RELEASING.md` (O5's confirmation and O8's
re-confirmation gain the organisation-owner and GitHub App "Administration" checks, and "Who does what" follows), the
R2-01 rewording and the T069 tick in `tasks.md`, the new `verification.md`, and records under
`specs/030-release-v1/reviews/phase-6/` (`base.sha`, `plants.md`, this file).

The only test that reads `RELEASING.md`, `gates/test/governance.test.ts` (T059), asserts none of the changed
wording: the identity sentence it asserts is kept, and O4 and O5 still name "the agents' GitHub identity". It passes
unchanged (18 tests). No test can be written that fails before this phase and passes after it without asserting the
new prose itself, so there is no red commit.

Checks run on the phase's commits, all exit 0: `gate:typecheck`, `gate:lint`, `gate:test-lint`, `gate:pins`,
`gate:prefix`, `gate:sandbox-paths`, `gate:pack-contents`, `gate:release-readiness` (with and without
`--tag v1.0.0`), `gate:release-workflow`, `gate:signoff -- --range bfda199c..HEAD`, `gates/test/governance.test.ts`
and the three package readme tests. The plant run against the mission base is recorded in `plants.md` (exit 2: the
46 visual plants not run for want of a container engine, the other 362 judged as expected).
