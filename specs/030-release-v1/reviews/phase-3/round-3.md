---
phase: 3
round: 3
verdict: approved
base: 3b4a8528fad7385d6ca61644182fcd71bca0fc65
head: 4133d1a9aa3f9b78f5efad3f4d9eab44791afb49
tdd_check: fail
---

# Phase 3 review, round 3

Change under review: `git diff 3b4a8528..4133d1a9`. There is no uncommitted change apart from the three untracked
`red-phase.log` files, which stay uncommitted as asked. This round reviews the fixes for round 2: commit `4133d1a9`
and `round-2-fixes.md`. Since round 2's head `02c4d4b9`, the commit changes only these files:
- `gates/lib/release-workflow-rules.ts` (`line()` only);
- `gates/test/release-workflow.test.ts` (one added case);
- `round-2-fixes.md`.

Commit `8df257fc` adds `round-2.md`. Nothing else changed.

The standing decisions still apply, and I do not reopen them:
- the accepted red evidence (#111, `operator-red-decision.md`);
- the ci.yml pin (#112, phase-1 `operator-ci-pin-decision.md`);
- "CI decides the plants" (phase-0 `operator-plants-decision.md`).

R2-01 is resolved, and the R2-02 rewrite changes no behaviour. I found nothing new.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| - | - | - | No finding. | - |

## Test quality

- **The new case kills the fall-through mutant.** The case is at `gates/test/release-workflow.test.ts:1060-1073`
  ("the dry run's prepare is a list, not a mapping: every finding names the job's line"). I tested it in a temporary
  worktree at `4133d1a9` (since removed):
  - On the unchanged tree, `release-workflow.test.ts` passes: 119 of 119.
  - I deleted `return at;` from the `else` block of `line()` (`release-workflow-rules.ts:112-117`), which leaves an
    empty block that falls through, the BlockStatement mutant. Only this case then fails, 1 of 119.
  - It fails for the right reason, an `AssertionError` on the "step 1 differs" finding. The expected line is
    `release-dry-run.yml:29` (`  prepare:`), and the received line is `:30` (the list's first item).
  - The other four findings stay on line 29, as the fix note says.
- **The case is sound.** It asserts five exact finding lines with `toEqual`, so nothing is conditional, skipped or
  focused. `swap()` (`:236`) asserts that the fixture holds the replaced text, so the case cannot pass on an
  unchanged input.
- **No red run for the new case.** The finding was a missing test, and the code was already right. As in rounds 1
  and 2, I accept that, so no `fix-2` red entry is needed.
- **No test was weakened.** `git diff 52d8af4a..4133d1a9 -- gates/test` removes no line. The fix only adds the one
  case.
- **The R2-02 removal changes no behaviour.**
  - **By reasoning.** In the old code, a missing item returned `at` at once. In the new code, it sets
    `at = lineAt(undefined) ?? at`, which is still `at`, and `node = undefined`. A later key finds neither a map nor
    a list, so the `else` returns `at`. With no later key, the loop ends and returns `at`. Both give the same result.
  - **By the tests.** I put the old `if (item === undefined) return at;` back into the head tree, and all 119 tests
    still pass.
  - **By a differential check.** I wrote a scratch script that copies the old and new `line()`. It compared both
    versions on every path of the repository's workflow and action files. For each path it also tried two extra
    keys from `steps`, `x`, `0`, `1`, `99`, `-1`, `name` and `with`. Of 80640 paths, none differ.
  - **The record.** The record that went with the removed line was the `ConditionalExpression` record that R2-02
    said was too broad. With the line gone, nothing hides the `→ true` mutant any more. The file now has 6
    `Stryker disable` records, the 6 that round 2 confirmed.
- **The comments are now accurate.**
  - **The `else` comment** (`:113-115`) says that a scalar, an undefined node, or a list read by a name ends the path.
    It also says that the last of these is not the same as going on with the next key, and names the dry-run-graph
    path `jobs.<id>.steps.<n>` as the case. The mutant run above confirms all of this, and the comment no longer
    claims a mutation run proved the branch equivalent.
  - **The list-branch comment** (`:108`) says that a missing item keeps the line, and that its undefined node ends
    the path at the next key. That matches the reasoning above.
- **Mutation.** I did not re-run Stryker. Ivan's scoped run on `release-workflow-rules.ts` from base `3b4a8528`
  reports 1228 mutants and none survived, with 6 equivalent records. It also reports the `else` BlockStatement mutant
  as Killed. My hand mutation reproduces that kill, so I have no reason to doubt the run. In round 2, the scoped run
  of `release-steps.ts` and `bin/release-step.ts` found nothing, and this fix does not touch either file.

## Checks run

Run locally on `4133d1a9`, under the CI-first rule (the local Node is 22; CI uses the pinned 26.13.0):

| Check | Result |
|---|---|
| `gate:typecheck` | exit 0, "no type error" |
| `gate:lint` | exit 0, 777 files, no finding |
| `gate:test-lint` | exit 0, 585 files, no finding |
| `gate:sandbox-paths` | exit 0, 7203 files, none |
| `gate:release-workflow` | exit 0, "8 files checked against 28 rules, no finding" |
| `gate:signoff -- --range 3b4a8528..HEAD` | "11 commits checked, no finding" |
| vitest `gates` + `gates-integration` on the 15 files of `test-scope.txt` | 15 files, 630 passed |
| `gate:plants -- --affected 3b4a8528... --list` | `note: affected: every plant, by .github/actions/release-prepare/action.yml (not mapped)`; 408 of 408 selected. This matches `plants.md`, whose base equals `base.sha` |
| Hand mutation: the `else` of `line()` falls through | killed by the new case only (1 of 119 fails) |
| Hand reversal: the R2-02 guard put back | 119 of 119 pass |
| Old vs new `line()` differential, repository workflow and action files | 80640 paths, 0 differ |

- **TDD check.**
  - `tdd-check.json` (head `3e41b7b7`) reports `fail`. Its only cause is the missing `red.sh` record of #111.
  - The operator accepted that red evidence, so it is not a finding. This follows phase 1 round 1 and phase 2
    round 2, which were approved with the same status.
  - The verdict has no `deferred_ci` entry.
  - I did not re-run the check for the new head, per the caller's instruction to run only the fast gates. The fix
    commits add no red commit and change no red evidence, so the outcome cannot change.
- **Not run locally.** The full unit suite, visual, axe, the plant job, Storybook, pack and the "Release dry run"
  workflow. No workflow file changed after round 1, so the ci.yml pin (#112) still holds. Per the caller's
  instruction I did not consult GitHub, so I cite no CI run.
- **Tasks.** `tasks.md` has not changed since round 1, when every task of Phase 3 was ticked and present.

## Earlier findings

- **R2-01 (blocking): resolved.**
  - The new case pins the job's line for a dry-run graph job written as a YAML list, including the "step 1 differs"
    finding, and it fails when the `else` falls through (see *Test quality*).
  - The `else` is a block again (`} else { return at; }`), so Stryker can make its BlockStatement mutant. The comment
    gives the real reason the branch exists.
  - The code behaves the same as before, as round 2 asked.
- **R2-02 (note): addressed.** The guard and its over-broad record are gone, by an equivalent rewrite (shown above).
- **R2-03 (note): no change**, left to the operator as allowed.
