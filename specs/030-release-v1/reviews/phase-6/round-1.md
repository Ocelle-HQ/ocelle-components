---
phase: 6
round: 1
verdict: changes_requested
base: bfda199cde57ca7a9c5757d3af1cd2a745110aa3
head: 487cdfe8f3d4a1e7dc384e54db580b3e19f27bcf
tdd_check: exempt
---

# Phase 6 review, round 1

The local work of the phase is sound: the RELEASING.md fold matches the operator decisions, `verification.md` records
only numbers it measured and labels them local, the plant run is covered by the phase 0 operator decision, and every
local check passes. The phase cannot be accepted yet because T067 and T068 are open and their CI parts have not been
done. That is the only blocking finding, and only the CI reads that `verification.md` lists can resolve it. No local
change is asked for.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | specs/030-release-v1/tasks.md:267-268; specs/030-release-v1/verification.md:62-85 | T067 and T068 are unticked, and their CI parts are absent: the three new required checks, the full Plants check and "Release dry run" have not been confirmed green on the pull request's latest commit, and the two gate-step durations (plus the build step) are not recorded against plan.md:49-53. No pull request exists and CI cannot be read in this session, so the work is pending, not wrong. `verification.md` names exactly what to read and where (check-run names and step names match `ci.yml:378-455`, `release-dry-run.yml:22-78` and `.github/actions/release-prepare/action.yml:31-33`) and records no CI number. | After the pull request exists, read items 1 to 5 of "Pending: needs the pull request's CI run" on its latest commit. Record the run link, the five results and the three durations in `verification.md`, judge both goals (and report a missed one), and tick T067 and T068. Then request round 2. |
| R1-02 | note | specs/030-release-v1/spec.md:271, 439-440, 461; data-model.md:116; research.md:560 | These still say the agents' identity "and any app it acts through ... holds no admin role". They do not mention the organisation-owner check (R2-02) or the "Administration" write-permission wording (R2-03). This does not block. `reviews/phase-5/operator-fold-decision.md` puts R2-02 and R2-03 on "O5 and O8" (RELEASING.md) and R2-01 on `tasks.md`, so the spec, data model and research are outside the decision's scope. Nothing contradicts them either: RELEASING.md's three checks are a stricter way to make the spec's statement true, and no test reads these lines. The wording is imprecise, because an app does not hold a "role". | Optional: the operator can decide whether the landing pass or a later amendment aligns spec O5/FR-043, data-model § tag ruleset and research R-16 with RELEASING.md:19-23 and :148-156. |
| R1-03 | note | specs/030-release-v1/reviews/phase-6/plants.md:3-5 | The recorded base is the mission base `7af6180b`, not phase 6's `base.sha` `bfda199c`. T067 asks for exactly this, and the selection is a superset: `--affected bfda199c --list` selects 0 of 408 plants, and `--affected 7af6180b --list` selects 408 of 408 (`note: affected: every plant, by .github/actions/release-prepare/action.yml (not mapped)`). That matches the record. Exit 2 comes only from the 46 visual plants left unrun for want of a container engine. 362 plant-time lines and 46 "not run" lines are present, and no other verdict line appears. The human operator decision `reviews/phase-0/operator-plants-decision.md` ("CI decides plants") covers this. That decision, not the orchestrator's acceptance quoted in plants.md, is what makes it acceptable. CI's Plants check is still owed (R1-01, item 2). | None. |
| R1-04 | note | specs/030-release-v1/verification.md:57 | "full history, 149 commits on `HEAD`": `011c4bba`, on which the runs are said to have been made, has 150 commits, 149 of them non-merge. The number is right if it counts non-merge commits, but the text does not say so. | Optional: say "149 non-merge commits" when the CI results are recorded. |

## Test quality

- `tdd-check.json`: `exempt`, head `18a862e5`. The only commit after it, `487cdfe8`, adds just `tdd-check.json`.
- Exemption judged and accepted. The phase changes no package source, gate source, workflow or test (`git diff
  --stat bfda199c..HEAD`: RELEASING.md, tasks.md, verification.md and the phase-6 review records only).
  `pnpm run gate:mutation -- --base bfda199c` reports "nothing to mutate: no package or gate source line changed".
  The only possible red test would assert the new RELEASING.md prose itself. The prose comes from review notes the
  operator folded in, not from a new spec requirement, so the exemption holds and there is no behaviour to test.
- The identity sentence T059 asserts (`gates/test/governance.test.ts:155`, RELEASING.md:17-18) is unchanged; it shows
  as unchanged context in the diff. O4 and O5 still contain "the agents' GitHub identity" (RELEASING.md:152).
  `governance.test.ts` passes: 18 tests.
- No test was added, changed, weakened or removed.

## Checks run

All on HEAD `487cdfe8` in this session, exit 0 unless stated:

- `gate:typecheck`, `gate:lint` (782 files), `gate:test-lint` (588), `gate:pins` (5), `gate:prefix` (876),
  `gate:sandbox-paths` (7259 tracked files; the 5 more than verification.md's 7254 are this phase's later records),
  `gate:pack-contents` (3 packages at 1.0.0), `gate:release-readiness` (ready, 17/17 rows, 0 secrets),
  `gate:release-workflow` (8 files, 28 rules), `gate:signoff -- --range bfda199c..HEAD` (4 commits, no finding).
- `vitest run gates/test/governance.test.ts`: 18 passed. The three package readme tests: 1391 passed.
- `gate:mutation -- --base bfda199c`: nothing to mutate.
- `gate:plants -- --affected <base> --list` for both bases: see R1-03.
- RELEASING.md against the operator decisions:
  - O5 (RELEASING.md:148-160): the bypass is the Repository admin role only, per `operator-o5-bypass-decision.md`.
    The three checks are the collaborators page (only admin, agents' two logins no admin role); the org People page
    filtered to Owner (R2-02); and every installed GitHub App with no write access to "Administration" (R2-03).
  - O8 step 3 (RELEASING.md:218-221) repeats all three.
  - The tasks.md T064 line and the O5/O8 rows (tasks.md:256, 284, 287) now say "Repository admin role", per R2-01.
    No "sole bypass" wording is left in tasks.md.
- T069: no sandbox path and no credential-shaped value in the new or changed files (gate result above, plus a grep of
  verification.md, the phase-6 records and RELEASING.md for home/tmp/root paths and npm/GitHub token prefixes: no
  hit). `tdd-check.json` uses the `<repo>` placeholder.
- The CI checks (required checks, Plants, Release dry run, durations) were not run or read: there is no pull request,
  and GitHub is out of bounds for this review. This is R1-01.

## Earlier findings

None: this is round 1 of phase 6. The phase 5 round 2 notes R2-01 to R2-03 that the operator folded into this phase
have all landed (see Checks run).
