---
phase: 3
round: 2
verdict: changes_requested
base: 3b4a8528fad7385d6ca61644182fcd71bca0fc65
head: 02c4d4b9d45320a3b95b3a88634836ae1fa043d4
tdd_check: fail
---

# Phase 3 review, round 2

Change under review: `git diff 3b4a8528..02c4d4b9`. There is no uncommitted change apart from the three untracked
`red-phase.log` files, which stay uncommitted as asked. This round reviews the fixes for round 1: test commit
`52d8af4a`, fix commit `02c4d4b9` and `round-1-fixes.md`. I re-read the rest of the phase only where the fixes touch
it. The standing decisions still apply, and I do not reopen them: the accepted red evidence (#111,
`operator-red-decision.md`), the ci.yml pin (#112, phase-1 `operator-ci-pin-decision.md`), and "CI decides the
plants" (phase-0 `operator-plants-decision.md`).

The fixes are good. Every security rule I weakened by hand makes a test fail. The new records hold, and the scoped
mutation of `release-steps.ts` and `bin/release-step.ts` finds nothing. One claim in the fix does not hold: the
`} else return at;` branch of `line()` is not equivalent. The rewrite and its comment hide a mutant that changes a
finding's line, and no test kills it (R2-01). The gate's behaviour is unchanged from the reviewed tree, and only that
one point blocks.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | `gates/lib/release-workflow-rules.ts:113-116` (the `else` of `line()`), with `:439` (dry-run-graph step path) | The comment says the branch is equivalent to going on with the next key, "as a mutation run showed", and that "every path the rules build that holds a list index reaches that list through maps". Neither is true. A surviving mutant shows that no test kills it, not that it is equivalent. Also, the rules do build a path where a list is read by a name before an index. If a dry-run graph job is written as a YAML list (`prepare:` followed by `- runs-on: ...`), `ours.steps` is `[]`, and the rule adds `["jobs", "prepare", "steps", 0]`. The current code stops at the list read by `"steps"` and names the job's line (43 in the repository's file). With the branch made to fall through, the next key `0` finds item 0 of that list and names line 44. I checked this by running the verdict on that input both ways. I also replaced `} else return at;` with `}` and ran `release-workflow.test.ts`: all 118 tests pass. The round-1 fix made this case depend on the branch when it dropped the `ours.steps[at] === undefined ? [..."steps"] : [..."steps", at]` ternary. Before, the path ended at `"steps"`, and either form gave line 43. Writing the branch as one statement with no block means Stryker no longer makes that mutant, so the mutation gate cannot see the gap. Nothing the gate returns has changed: it gives line 43 before and after the fix, and exit 1 either way. | Add a case that pins the line: a dry-run graph job written as a YAML list gives each finding on the job's line, including the "step 1 differs" finding. It must fail when the `else` falls through. Correct the comment so it gives the real reason the branch exists: a list read by a name ends the path. The current behaviour is right, so no fix to the code is needed and the case passes on it, as in round 1. |
| R2-02 | note | `gates/lib/release-workflow-rules.ts:109-110` | The `ConditionalExpression` record on `if (item === undefined) return at;` is right for the `→ false` mutant. A mutator-level record also turns off the `→ true` mutant, which is not equivalent: by hand it fails 40 of the 118 tests. Nothing is lost today, because those tests stay. The record just covers more than its reason does. | None required. Optionally say in the reason that it covers only `→ false`. |
| R2-03 | note | R1-04 and R1-05 | I agree with the deferral (see *Earlier findings*). Neither is a gap on the publish path that this phase must close. | Optional: the operator could open a follow-up issue for an "only publish may write" rule and a "no expression inside `run:`" rule. |

## Test quality

- **New tests are additions only.** `git diff 6169a77b..02c4d4b9 -- gates/test` removes no line. `52d8af4a` adds 53
  cases to `release-workflow.test.ts` and 9 to `release-steps.test.ts`. `02c4d4b9` adds two more cases to the same
  `edges` table. Every case compares whole results or exact finding lines (`<file>:<line>: release-workflow: <rule>:
  <message>`). None is conditional, skipped or focused, and `gate:test-lint` passes.
- **No red step for these tests.** The code was correct and the findings were about missing tests, so there is no
  red run. This is the same reasoning as speckit-story-fix step 3 and as phase 2. I accept it. No gate behaviour
  changed, so no behavioural fix needed a red test. R2-01 also fits that pattern.
- **The new tests are not vacuous.** In a temporary worktree at `02c4d4b9` (since removed), I weakened each security
  rule by hand, one at a time, and ran `release-workflow.test.ts` after each. Every change below made at least one
  test fail:
  - M01: workflow-level `id-token` in release.yml/ci.yml;
  - M02: a job with `write-all` counted as granting id-token;
  - M03: a dry-run job with `write-all`;
  - M04: a job-level `uses:` of a reusable workflow checked for pinning;
  - M05: a publish job with no `permissions`;
  - M06: a publish job lacking `contents: read`/`id-token: write`;
  - M21: an extra permission key on publish;
  - M23: `environment: { name }`;
  - M07: the sparse-checkout check of `publish-node-pin`;
  - M08: the anchors of the registry-url;
  - M09: the publish-only `setup-node` exception of `node-pin`;
  - M10: the verdict `if`;
  - M11: a verdict step with `uses:`;
  - M20: a missing graph job;
  - M13: the Sign-off `if`;
  - M12: the Sign-off HEAD;
  - M14: the release-input caller's path regex;
  - M15: a non-gates caller passing `release`;
  - M16: an extra trigger on the dry run;
  - M17: `secrets . KEY`;
  - M18: `npm  unpublish`;
  - M19: an environment on a dry-run job;
  - M24: the gates job's exact `needs`.

  The one change no test caught was M22, the `else` of `line()`. That is R2-01.
- **The equivalent records in `release-workflow-rules.ts` (7).**
  - `:109` `item === undefined`: equivalent for `→ false`. A missing item gives `lineAt(undefined) ?? at` and an
    undefined node, which every later key leaves at `at` (see R2-02 for `→ true`).
  - `:145` the `actionSteps` `[]`: equivalent. A string placeholder step reads as `{}` through `object(step) ?? {}`,
    and no action rule matches an empty step.
  - `runText`: equivalent. I checked each caller's pattern against `"Stryker was here!"`: `npmPublish`,
    `publishStep`, `runsNode`, the publish-builds regex, `pnpm\s+pack`, `release-step.ts\s+digest|dry-run|check-tag`,
    `includes("success")` and `includes("gate:signoff")`. It matches none of them, so it acts as `""`.
  - `usesText`: equivalent. Its callers are `startsWith("actions/checkout@")`, `startsWith("actions/setup-node@")`
    and the ci.yml path regex.
  - The sparse-checkout text: equivalent. A placeholder gives a one-item list, which is never the two paths.
  - The registry-url text: equivalent. A placeholder fails the anchored npm address.
  - The comparator `<` → `<=` on paths that differ: equivalent.
- **The equivalent records in `release-steps.ts` (2).**
  - `atLeast` (`:248`): equivalent. `versionParts` returns numbers, and the line runs only after the
    `have[index] === need[index]` `continue`, so `>` and `>=` agree.
  - The `?? ""` of a missing digest (`:269`): equivalent. `"Stryker was here!"` fails `^[0-9a-f]{64}$` just as `""`
    does.
- **The process-boundary records in `bin/release-step.ts` (6).** They sit on `usage` (`:17`) and on the
  `case "base"` / `"check-tag"` / `"digest"` / `"dry-run"` / `"publish"` labels (`:86`, `:90`, `:94`, `:98`, `:105`).
  Each named case exists exactly once in `gates/test/integration/release-step.test.ts`, and each one runs its
  subcommand through the entry:
  - `:152` runs `unpublish` and asserts the full usage text;
  - `:137` runs `publish` and asserts the `digest-mismatch` output with no npm call;
  - base, check-tag `--no-tag`, digest and dry-run each run their subcommand.

  The mutation run lists all six records.
- **The refactors change no gate behaviour.** Each path ternary that was dropped (`:237` id-token, `:246` publish
  environment, `:324` needs, `:423` dry-run-graph key, `:439` dry-run-graph step, `:449`/`:450` verdict needs/if,
  `:473` Sign-off `if`) resolves to the same line. `line()` returns the line of the last key the file has, and an
  index of -1 or past the end is `undefined`. For `id-token` under `permissions: write-all`, the scalar ends the
  path at `permissions`, as before.

  The other rewrites are also equivalent:
  - the dropped `object(dryOn) !== undefined &&`: a list or a scalar gives `[]`, which is not `["pull_request"]`;
  - the dropped job-level `uses !== undefined` filter: the loop does `continue` on `name === undefined`;
  - `checkout === -1 ||` and `node === -1 ? ... :`: -1 gives an empty sparse list or `nodeWith = {}`, so the finding
    is made and `steps[-1]` names the `steps` line;
  - `check-tag` through `runText`: `""` never matches;
  - `JSON.stringify(verdict.steps)`: no `needs.<id>.result` substring can span the `},{` between two steps;
  - the dropped `verdict.steps.length === 0 ||`: `some` on `[]` is false, so `reads` is false;
  - `value !== want` equals the old ternary when `want === undefined`;
  - the file count: `add()` always gives a location with a path;
  - the split in `detail()` and in the parse cause: a split always returns at least one item;
  - `atLeast`: it compares numbers.

  The `} else return at;` form is the only exception, and it is R2-01. It too returns exactly what the old block
  returned.
- **Mutation.**
  - I ran `pnpm run gate:mutation -- --base 3b4a8528fad7385d6ca61644182fcd71bca0fc65 --files
    gates/lib/release-steps.ts,gates/bin/release-step.ts`, detached. It exited 0 with "521 mutants on the changed lines
    of 2 files, none survived; 12 timeouts, 111 compile errors, 0 zero-mutant entries; 51 equivalent records". These
    are 49 process-boundary records in the entry and the 2 records above. I read each of the 51.
  - The timeouts (`release-steps.ts:21-22`, `:73`, `:200-202`, `:285`, `:292-293`) and the compile errors are
    reports only.
  - I did not re-run `release-workflow-rules.ts` with Stryker. Ivan's run 2 reports it clean, and my hand mutations
    above cover its security rules. That run cannot see R2-01, because the rewrite leaves Stryker no mutant to make
    there.

## Checks run

Run locally on `02c4d4b9`, under the CI-first rule (the local Node is 22; CI uses the pinned 26.13.0):

| Check | Result |
|---|---|
| `gate:typecheck` | exit 0, "no type error" |
| `gate:lint` | exit 0, 777 files, no finding |
| `gate:test-lint` | exit 0, 585 files, no finding |
| `gate:sandbox-paths` | exit 0, 7201 files, none |
| `gate:release-workflow` | exit 0, "8 files checked against 28 rules, no finding" |
| `gate:signoff -- --range 3b4a8528..HEAD` | "9 commits checked, no finding" |
| vitest `gates` + `gates-integration` on the 15 files of `test-scope.txt` | 15 files, 629 passed |
| `gate:plants -- --affected 3b4a8528... --list` | exit 0; `note: affected: every plant, by .github/actions/release-prepare/action.yml (not mapped)`; 408 of 408 selected. This matches `plants.md`, whose base equals `base.sha` |
| `gate:mutation -- --base 3b4a8528... --files gates/lib/release-steps.ts,gates/bin/release-step.ts` | exit 0, none survived (above) |
| Hand mutations M01-M24 of `release-workflow-rules.ts` against `release-workflow.test.ts` | 23 killed, M22 survives (R2-01) |

- **TDD check.** `tdd-check.json` (head `3e41b7b7`) reports `fail`, and its only cause is the missing `red.sh` record
  of #111. The operator accepted that red evidence, so I do not count it as a finding. Per the caller's instruction to
  run only the fast gates and the scoped mutation locally, I did not re-run it for the new head. The fix commits add
  no red commit and change no red evidence, so the outcome cannot change.
- **Not run.** These were not run locally: the full unit suite, visual, axe, the plant job, Storybook, pack and the
  "Release dry run" workflow. No workflow file changed after round 1, so the ci.yml pin (#112) still holds. Per the
  caller's instruction I did not consult GitHub, so I cite no CI run.
- **The kernel killed a process for memory once.** It happened while the gates ran beside the detached mutation
  run. The mutation result has no surviving or uncovered mutant, and the kill can only add timeouts, so I treat the
  result as valid.

## Earlier findings

- **R1-01: resolved, with R2-01 left open.** Of the 220 mutants, the scoped run and my hand mutations leave none
  alive. Each is killed (the 53 + 2 cases), removed by an equivalent rewrite, or covered by one of the 7 records,
  which hold. The only exception is the `line()` `else`, which the rewrite removed from the mutation run on an
  equivalence reason that is false (R2-01).
- **R1-02: resolved.** The 9 cases kill the `detail()`, trim, digest anchor, `versionParts`, tag/version and
  `npm --version` mutants. The two records are equivalent. The scoped run finds nothing in `release-steps.ts`.
- **R1-03: resolved.** Six process-boundary records were added, each naming an existing integration case that runs
  that subcommand. The scoped run finds nothing in `bin/release-step.ts`.
- **R1-04 (note): deferral agreed.**
  - `contracts/release-workflow.md` § release-workflow gate lists 28 rules, and R-13 defines them. A 29th rule would
    change the contract, the rule count and the plant set.
  - It is not a gap on the publish path. Publishing needs `id-token`, and `id-token-outside-publish`,
    `dry-run-can-publish` and `publish-extra-write` keep `id-token` on the publish job alone. No job uses a token or
    a secret (`secret-read`, `token-env`).
  - A non-publish job given `contents: write` could change the repository, but it could not publish to npm. Today
    every job inherits or sets `contents: read` (`release.yml:18`, `:78`, `:108`; `release-dry-run.yml:14`).
- **R1-05 (note): deferral agreed.**
  - `contracts/release-workflow.md:34` ("Values ... reach `run:` scripts through `env:`") states the design. It is
    not one of the 28 rules.
  - I re-checked at `02c4d4b9`. No `run:` in the four files holds a `${{ }}`. The only expressions outside `env:`,
    `if:` and `outputs` are `with:` values (`release.yml:68`, `:96`) and the dry run's concurrency group.
  - The one attacker-chosen value on the publish path is the tag name. Only someone with push rights can choose it,
    and it reaches the action's script through `env: TAG`.
  - A rule would be good hardening for later edits, but it does not block this phase.
- **R1-06, R1-07 (notes):** no change, as the round-1 note allowed.
