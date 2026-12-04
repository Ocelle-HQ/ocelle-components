---
phase: 3
round: 5
verdict: approved
base: 3b4a8528fad7385d6ca61644182fcd71bca0fc65
head: a01bcfba00059476b74bc39b3dd75eccbefef8bc
tdd_check: fail
---

# Phase 3 review, round 5

## Scope

Change under review: `git diff 3b4a8528..a01bcfba`, plus the regenerated tdd-check output, which is uncommitted and
committed with this review. This round reviews the fixes for operator round 4 (O4-01 to O4-04, SonarCloud on PR #121)
and `round-4-fixes.md`.

The phase-3 code commits since round 3 are:
- `1a9c6ace`, a refactor of `gates/test/release-workflow.test.ts` and `gates/test/gates-readme.test.ts`;
- `2865de32`, the fix.

Commits after `39168069` touch only `specs/030-release-v1/reviews/`.

These standing decisions still apply, and I do not reopen them:
- the #111 red evidence (`operator-red-decision.md`);
- the HEAD-run environment decision (`operator-env-head-decision.md`);
- "CI decides plants" (`reviews/phase-0/operator-plants-decision.md`).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| N5-01 | note | `gates/bin/release-workflow.ts:34`, `gates/bin/release-step.ts:50` | Two phase-3 `sort()` calls still have no compare function. Both sort file paths and names (strings), so the order is the code-unit order, as before. SonarCloud's round-4 list (O4-01) named only the six calls in `release-workflow-rules.ts`, so these are outside the round. | None now. If SonarCloud reports S2871 on these lines on the pushed head, treat it as a new operator round. |
| N5-02 | note | `reviews/phase-3/plants.md`; `tasks.md` T085 | T085 asks for `plants.md` to be replaced with a new run, but it is still the run on green `9781c30e`. The record checks pass: <ul><li>the base equals `base.sha`;</li><li>exit 2 for the container engine only, which "CI decides plants" accepts;</li><li>`--list` selects every plant, as recorded.</li></ul>The fix reaches the release-workflow and release-readiness gates (comparators, pattern functions). Phases 1 and 2 recorded the same note in round 4. | None in this phase. CI's required Plants check must pass on the pushed head. |
| N5-03 | note | `gate:signoff -- --range 3b4a8528..HEAD` | The range finds `f44991a3` (#110, a main commit brought in by merge `b5729a13`). Its sign-off email differs from its author's. That is main's history, not this phase. `--range b5729a13..HEAD` reports 17 commits and no finding. CI's Sign-off range is the PR's base to head, which excludes main's commits. | None. |
| N5-04 | note | PR #121 | No CI or SonarCloud run exists on `1a9c6ace..a01bcfba` (not pushed). See *Still to be shown by CI*. | Must be green on the pushed head before merge. A red check reopens the phase (operator decision). |

No blocking finding.

## Test quality

### O4-02 and O4-03: the refactor keeps every test and every assertion (`1a9c6ace`)

I checked this independently on exported trees of `6ca4404e` (the parent) and `1a9c6ace`.

**Test names.** Using vitest `--reporter=json`:
- `release-workflow.test.ts` has 119 tests at both commits, and the sorted full names are identical.
- `gates-readme.test.ts` has 21 tests at both commits, and the sorted full names are identical.
- There are no duplicate names, and every test passes.
- At `2865de32` the counts are 126 and 21. The only new tests are the seven cases the fix note lists, and none was
  removed.

**Asserted data.** I instrumented both versions of the two `it.each` tables (`cases` and `edges`). Each test wrote
`[rule, name, change(), expected lines]` to a file. Old: `item.change()` and `item.expected(changed)`. New: `change()`
and `wanted` from `outcome()`.
- The 106 records are byte-identical between the two versions (321061 bytes each, same md5 after sorting).
- The assertion is still an exact `expect(actual).toEqual(wanted)` on the gate's full finding list, so it is no weaker.
- `swap()` still asserts that the fixture holds the old text.
- Outside the tables, the only changed `expect` is the rule-coverage line, which now reads tuples (`([rule]) => rule`)
  instead of `item.rule`, with the same assertion.

**`gates-readme.test.ts`.** `gateRow(id)` is the old inline block made into a function, with the same reads:
- the first three cells;
- the sorted directory;
- the `unlisted` filter.

Each of the four tests still asserts the full `{ cells, plants, unlisted: [] }` object with `toEqual`. The quoted
literals the diff removed and added differ only by the four `../plants/<id>/` paths, which became the `<id>` argument.
All 118 plant names and cells are kept.

### O4-01 and the pattern functions: no red was needed (`2865de32`)

**The comparator changes no behaviour.**
- `byCodeUnit` (`gates/lib/findings.ts:32`) is `a < b ? -1 : Number(a > b)`.
- All six sorted arrays are strings (`Object.keys`, `names()` at `release-workflow-rules.ts:80`, trimmed lines).
- A bare `sort()` compares strings by UTF-16 code units, so the order is the same.

A test that fails before the fix is impossible, so no `fix-4` red entry is needed. This matches round 3's handling of
R2-01.

**The pattern functions change no behaviour.** `remote`, `runsNode`, `npmPublish`, `publishStep` and `checkTagStep` now
return the same regex literal, and none has the `g` or `y` flag, so `test()` keeps no state between calls. This is a
change to make mutation testing work, not a behaviour change.

**The seven new cases pass on the pre-fix code.** I ran `2865de32`'s `release-workflow.test.ts` against `1a9c6ace`'s
library: 126 of 126 pass. That confirms the claim that the cases pin existing behaviour and kill mutants. Red was not
possible for them either.

**Hand mutations on `2865de32`.** Each one fails exactly the case the fix note names (1 of 126):
- `:437` key sort to `localeCompare` fails "dry-run-graph: … in code-unit order".
- `npmPublish` `\s+` to `\s` fails "dry-run-can-publish: the dry run runs npm publish with two blanks".
- `publishStep` `\s+` to `\s` fails "publish-order: … may hold two blanks".
- `remote` without `^` fails "unpinned-action: a reference with a scheme …".

**The new cases are sound.** They are exact `toEqual` lists (some empty, asserting no finding), with no conditionals,
`skip` or `only`.

### Mutation

I ran `pnpm run gate:mutation -- --base 3b4a8528… --files gates/lib/release-workflow-rules.ts:<range>`, one shard at a
time, with nothing else running. The container has 4 CPUs. CI's limit is 600 s per shard.

| Shard | Seconds | Exit | Result |
|---|---|---|---|
| `:181-210` (was 667 s, exit 1) | 301 | 0 | 34 mutants, none survived; 11 compile errors; 1 equivalent record |
| `:211-240` (the pattern functions) | 306 | 0 | 48 mutants, none survived; 9 compile errors |
| `:361-390` (`:375` sort) | 434 | 0 | 117 mutants, none survived; 2 timeouts; 14 compile errors; 2 equivalent records |
| `:421-450` (`:425`, `:437` sorts) | 286 | 0 | 42 mutants, none survived; 3 compile errors |
| `:451-480` (`:464` sorts) | 376 | 0 | 116 mutants, none survived; 13 compile errors |

- **All five shards are under 600 s.** The slowest, `:361-390` at 434 s, leaves about 28% headroom.
- **The two timeouts** are both at `:368`, on the env check of the sha256 output. They count as killed, and they are
  reports, not findings.
- **The three equivalent records** are `:184`, `:373` and `:379`. All three are among the six that round 2 confirmed, and
  each reason still holds for the current code.

## Checks run

All checks ran locally on the working tree at `a01bcfba`, whose code equals `39168069`.

| Check | Result |
|---|---|
| `gate:typecheck` | exit 0, 22 s |
| `gate:lint` | exit 0, 797 files, no finding |
| `gate:test-lint` | exit 0, 600 files, no finding |
| `gate:sandbox-paths` | exit 0, 7714 tracked files, none |
| `gate:pins` | exit 0, 5 manifests |
| `gate:release-workflow` | exit 0, "9 files checked against 28 rules, no finding" |
| `gate:signoff -- --range b5729a13..HEAD` | 17 commits, no finding (N5-03 for the full range) |
| vitest `gates` + `gates-integration`: the 15 files of `test-scope.txt`, plus `release-readiness`, `findings` and `integration/release-readiness` (where the `byCodeUnit` move reaches) | 18 files, 850 passed |
| `gate:plants -- --affected 3b4a8528… --list` | exit 0, `note: affected: every plant, by .github/actions/release-prepare/action.yml (not mapped)`, 408 of 408 selected. The selection matches `plants.md` (every plant), and its base equals `base.sha`. I did not judge the plants (N5-02). |
| Refactor equivalence (names and asserted data), new cases on the pre-fix library, four hand mutations | see *Test quality* |
| Mutation shards | see *Test quality* |

### TDD check

`tdd-check.json` was regenerated at `39168069` and reports `fail`, with four problems. I checked each against the
recorded decisions:
1. **"no red commit recorded (red.sh) and no tdd-exempt.md".** This is the #111 shared-data rejection. The operator
   accepted the red evidence in `operator-red-decision.md` (Decision 1), and rounds 1 to 3 judged it the same way.
   Covered.
2. **and 3. "final tests on base/scaffold: no independently proven red assertions are available for replay".** This
   follows from problem 1: with no `red.sh` record, nothing can be replayed. It was already present in the `3e41b7b7`
   check that round 3 approved under the same decision. Covered.
3. **"final tests on HEAD: non-assertion error in gates/test/integration/axe.test.ts".** This is the 600 s timeout
   under load in the full selected run (1586 s here). `operator-env-head-decision.md` records it: environment-only,
   the test passes alone in 522 to 550 s, and CI on the pushed head is the proof. No phase-3 change touches the axe
   gate or its test. Covered.

No problem is left uncovered. The verdict has no `deferred_ci` entry.

### Tasks

T081 to T085 are ticked, and their work is present:
- **`.sonarcloud.properties`** holds `sonar.exclusions=gates/plants/**` and a comment citing round 4 O4-04 and plan.md.
  It matches plan.md's operator-decision row "phase 3 O4-04".
- **T081's red-first clause** applies only "where the order shows". No test can be red before the fix (see above), and
  the order-pinning case was added.
- **T085** is complete except for `plants.md` (N5-02).

Phase 2's `byCodeUnit` import moved with no behaviour change, and its test is still present and passing.

### Not run locally

The following were not run, per the caller's instructions and the operator decisions:
- the full unit suite;
- the axe, visual and plant runs;
- Storybook;
- pack;
- the Release dry run;
- SonarCloud;
- the full mutation of the phase.

### Still to be shown by CI and SonarCloud on the pushed head

- **Unit tests, Accessibility and Visual regression.** These are the required checks. Accessibility covers the axe test
  that `tdd_check` lists, per `operator-env-head-decision.md`.
- **Plants.** CI must judge every plant, including the 33 release-workflow and 31 release-readiness plants (N5-02).
- **Mutation.** The shards of `gates/lib/release-workflow-rules.ts` must each stay under 10 minutes, with none
  surviving. Locally the maximum was 434 s.
- **Release dry run.**
- **SonarCloud:**
  - the six typescript:S2871 findings at `release-workflow-rules.ts:197, 375, 425, 437, 464 (x2)` (round-4 numbering
    `:197, 361, 411, 423, 450 x2`) are closed;
  - no new S2871 appears, including on N5-01's lines;
  - duplication on new code is at or under 3%. The large blocks of `release-workflow.test.ts` (304 lines) and
    `gates-readme.test.ts` (131 lines) are gone; the fix note's local estimate is 0 and under the 10-line window;
  - githubactions:S6505 and S8233 on `gates/plants/release-workflow/**` are gone through the exclusion.

## Earlier findings

- **O4-01 (blocking): resolved.** All six calls use `sort(byCodeUnit)` (`:197`, `:375`, `:425`, `:437`, `:464` x2).
  The order is unchanged, and the one observable order is pinned by a case that fails under `localeCompare`. SonarCloud
  must confirm the closure (N5-04).
- **O4-02 (blocking): resolved.** The refactor is its own commit (`1a9c6ace`). It keeps the same 119 names and
  byte-identical change and expected data, the same exact assertions, and no red, as the round allows. The
  duplication figure is CI's to show.
- **O4-03 (blocking): resolved.** The 21 names are unchanged, and the four plant-list tests assert the same full objects
  through `gateRow()`.
- **O4-04 (blocking): resolved.** `.sonarcloud.properties` matches the operator decision, and `gate:sandbox-paths` and
  `gate:pins` stay green.
- **Also checked: the T085 survivors.** The pattern functions remove the static-mutant slowdown (`:181-210`: 667 s, exit
  1 before; 301 s, exit 0 now). The six new cases kill the nine survivors the fix note lists (three of them by my hand check above).
  No behaviour changed, so no red was needed.
