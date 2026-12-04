---
phase: 2
round: 4
verdict: approved
base: 7bf0d39216d4ab83147c90352bec028555a6e1d6
head: 2028f9622188f0c971b9391c6f2b950398cbe84d
tdd_check: fail
---

# Phase 2 review, round 4

Change under review: `git diff 7bf0d392..2028f962`. This round focuses on the fix of operator round 3
(`round-3.md`, O3-01 to O3-04): red commit `c9e95022` (`fix-3`, recorded in `red-commits`), fix commit `6ca4404e`,
and fix note `round-3-fixes.md`. The fix touches `gates/bin/release-readiness.ts`, `gates/lib/release-readiness.ts`,
`gates/lib/secret-scan.ts`, `gates/lib/plant-repo.ts:232`, and two test files (`git diff fb711a53..6ca4404e --stat`).
Phase 3's later fix `2865de32` moved `byCodeUnit` from `gates/lib/release-readiness.ts` to `gates/lib/findings.ts:32`.
It also moved the bin and test imports with it. The function body and its test are unchanged. After `39168069`
(the head of `tdd-check.json`), the commits change only files under `specs/030-release-v1/reviews/`, so the code
under review is that of `39168069`.

The uncommitted changes are the regenerated `tdd-check.json` and its `check-*.log` files for this phase. They are
committed with this review.

`tdd_check` is `fail`, and it lists one problem: `final tests on HEAD: non-assertion error in
gates/test/integration/axe.test.ts`. The operator decision `operator-env-head-decision.md` (commit `34d75632`) covers
exactly this problem. It is an environment-only timeout under load in this container: the test passes alone in
522–550 s against its 600 s limit, and this phase does not touch the axe gate. The decision accepts it for this round,
and CI on the pushed head is the proof. I apply that decision. It is the only problem listed. The other parts of the
result are as expected:

- The `fix-3` red evidence is `red`. It fails on the right assertion: "finds an env value that holds a line
  separator", `expected [] to deeply equal [ { rule: 'env-assignment', … } ]`, which is the missing behaviour.
- The focused replay on the fix-3 base (`fb711a53`) is red on the same assertion.
- The phase-base replay is `missing-module`, as expected: the final tests import `byCodeUnit` from `findings.ts`,
  which the phase base does not have.

There is no `deferred_ci` list. With no blocking finding, the verdict is `approved` under the standing decision. The
same applied in round 2.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| N4-01 | note | `gates/bin/release-readiness.ts:71`; `round-3-fixes.md` O3-04 row | O3-04 (S4036) is disputed. I judge the reason sound. The gate runs `git` on the operator's own checkout. A fixed `PATH` would break git installs outside `/usr/bin` (Homebrew, Nix, Windows). It would also protect nothing: anyone who can write a directory on the operator's `PATH` already runs code as the operator, and the gate is read-only and offline. One wording detail is off. The note says the gate goes "through `runTool` with `io.env`". Line 71 actually calls `spawn` directly with no `env`, so the child inherits `process.env`. The effect is the same, because `io.env` is `process.env` in production. | None in code. The operator marks S4036 at `:71` as reviewed (safe) in SonarCloud, with the fix note's reason. |
| N4-02 | note | mutation shards `gates/lib/secret-scan.ts:31-60`, `:61-90` (O3-03) | Both formerly cancelled shards now run to the end locally: 278 s and 388 s, against 275 s and 362 s in the fix note. The cause is fixed in the code: `rules()` and `secretRules()` are now functions, so their mutants are no longer static. The slowest local shard of the touched code is `secret-scan.ts:91-120` at 440 s. That leaves about 27% headroom under CI's 10-minute limit, measured on this 4-CPU container. CI's runner speed for these shards is not known yet (CI cancelled them in both earlier runs). | None in this phase. CI's mutation shards on the pushed head must finish under the limit with no survivor. |
| N4-03 | note | `reviews/phase-2/plants.md`; `tasks.md` T080 | `plants.md` is still the run for round 1's fixes. T080 asks for a new plant run when a gate changes, and this fix changes the release-readiness gate: `secretRules()`, the env-assignment pattern, the npmrc-auth lookahead and the tag sort. The fix note leaves the judgment to CI under `phase-0/operator-plants-decision.md` ("CI decides plants"). The record checks pass. The base equals `base.sha`. The recorded exit is 2, caused by the container engine alone, which the decision accepts. The `--list` selection is every plant, as recorded. The cause path is now `.github/actions/release-prepare/action.yml (not mapped)`, a phase-3 file in the range, and the count is 408 instead of 375, because later phases added plants. The selection is the same as recorded: every plant. I did not judge the plants. | None in this phase. CI's required Plants check must pass on the pushed head. It covers the 31 release-readiness plants this fix reaches. |
| N4-04 | note | `gates/bin/release-readiness.ts:157-158` | This carries over R2-02. `.sort(byCodeUnit)` on the bin line is covered only by its process-boundary record, which names `fail-changelog-missing-element` ("the manifest's tags, sorted"). That plant has only one missing tag, so it does not pin the order. The comparator itself is now unit-tested (`gates/test/release-readiness.test.ts`, "byCodeUnit: the order of the element tags"), which is what O3-01 required. | Optional, as in round 2. |
| N4-05 | note | `gates/test/plant-repo.test.ts:97-101`; `tasks.md` T077 | T077 says "red first", but the O3-02 test is in the fix commit. That is justified: the survivor sits on code that is already right, so no test could fail on the unmutated code. The fix note records the test failing with each default mutated by hand. The local shard `plant-repo.ts:221-259` and line 30's exact-set assertion support it, and the test's equality to `configurationSet(dirs, [], [])` catches any stray default entry. | None. |
| N4-06 | note | PR #121 | No CI has run on `7df14c99..39168069` (not pushed). Still to be shown on the pushed head: the required Unit tests, Accessibility (it covers the axe test that `tdd_check` lists) and Visual regression checks, per `operator-env-head-decision.md`; the Plants check (N4-03); the mutation shards against the 10-minute limit (N4-02); SonarCloud with S2871 at `gates/bin/release-readiness.ts:158` closed and S4036 marked (N4-01). | Must be green on the pushed head before merge. A red check reopens the phase (operator decision). |

## Test quality

- **Red evidence.** `fix-3` `c9e95022` changes only `gates/test/release-readiness.test.ts` (+18). It fails on one
  assertion for the right reason. The old pattern ended in `\S.*$` without the `s` flag, so `.` did not take U+2028,
  and a literal env value holding a line separator was not a hit. That contradicts R-08's "a non-empty literal". The
  fix ends the pattern with `\S.*` and the `gs` flags (`gates/lib/secret-scan.ts:77`). The bin reads the log with
  readline, which strips `\n` and `\r`, so the new `s` flag changes nothing for ordinary lines. The other rows of the
  new `it.each` table pass on the red commit. They pin survivors on code that was already right, as the fix note says.
- **No weakening.** `git diff c9e95022..HEAD -- gates/test/release-readiness.test.ts gates/test/plant-repo.test.ts`
  only adds tests (O3-01, O3-02), changes `secretRules` to `secretRules()`, and moves the `byCodeUnit` import to
  `findings.ts`. No test was removed, skipped or loosened.
- **Assertions.** Each new test asserts exact values with `toEqual`. None is conditional, swallows an error, or
  asserts on a mock. The `text === undefined ? [] : [...]` in the `it.each` builds the expected value, not a
  conditional assertion. `byCodeUnit`'s test pins both the sorted order (code-unit order, not the locale's) and the
  three signs.
- **The npmrc-auth lookahead removal.** I checked that the lookahead was dead code. After `\s*=\s*["']?`, the class
  `[^\s"'$]` already refuses `$`, with or without a quote, and backtracking cannot help: a space or a quote is
  excluded from the class too. So `(?!["']?\$\{)` changed no match. The "variable" case still pins R-08's
  "not `${...}`".
- **Equivalent records.** The eight new `StringLiteral` records on the rule markers are correct.
  `line.includes("")` is always true, so an empty marker only removes a shortcut, and the patterns find the same hits.
  This matches the existing `ConditionalExpression` record at `:120`. The records also cover the rule-name
  literal on the same line, whose `""` mutant is a compile error (`name: SecretRule`).
- **Mutation.** I ran `pnpm run gate:mutation -- --base 7bf0d392… --files <entry>` on the plan's shard entries that
  hold the round-3 changes, one at a time, on this 4-CPU container with nothing else running. Every run exited 0, and
  no mutant survived or had no coverage:

  | `--files` entry | time | mutants | timeouts | compile errors | equivalent records |
  |-----------------|------|---------|----------|----------------|--------------------|
  | `gates/lib/secret-scan.ts:31-60` | 278 s | 31 | 0 | 5 | 1 |
  | `gates/lib/secret-scan.ts:61-90` | 388 s | 86 | 2 (killed; `openai-key` regex) | 11 | 7 |
  | `gates/lib/secret-scan.ts:91-120` | 440 s | 21 | 0 | 7 | 1 |
  | `gates/lib/secret-scan.ts:121-150` | 265 s | 23 | 0 | 8 | 2 |
  | `gates/lib/secret-scan.ts:151-180` | 304 s | 52 | 0 | 11 | 2 |
  | `gates/lib/secret-scan.ts:211-240` | 320 s | 62 | 0 | 17 | 0 |
  | `gates/lib/plant-repo.ts:221-259` | 323 s | 73 | 0 | 14 | 0 |
  | `gates/bin/release-readiness.ts:151-180` | 231 s | 21 | 0 | 9 | 6 (process boundary) |
  | `gates/lib/findings.ts` | 243 s | 10 | 0 | 1 | 0 |

  I read every equivalent record the runs listed. The new marker records are covered above. The others are
  unchanged records from earlier rounds: the `headerPath` `/dev/null` path, the initial `commit`, the open-hunk test,
  and the bin's process-boundary records.

## Checks run

| Command | Result |
|---------|--------|
| `pnpm run gate:typecheck` | exit 0, 21 s |
| `pnpm run gate:lint` | exit 0, 797 files, 84 s |
| `pnpm run gate:test-lint` | exit 0, 600 files, 13 s |
| `pnpm run gate:sandbox-paths` | exit 0 |
| `pnpm exec vitest run --project gates` on `release-readiness`, `plant-repo`, `plant-repo-parts`, `plants` and `registry` tests | 521 passed |
| `pnpm exec vitest run --project gates-integration` on `integration/release-readiness.test.ts` and `integration/plant-repo.test.ts` (full clone, not shallow) | 59 passed, 56 s |
| `pnpm run gate:release-readiness` | exit 0: `ready (17/17 rows, 0 secrets, version 1.0.0)` |
| `pnpm run gate:plants -- --affected 7bf0d392… --list` | `note: affected: every plant, by .github/actions/release-prepare/action.yml (not mapped)`, 408 of 408 selected (N4-03) |
| `pnpm run gate:mutation -- --base 7bf0d392… --files …` | nine shard runs, all exit 0 (table above) |
| `tdd-check.json` (regenerated at `39168069`) | `fail`: only the axe timeout, accepted by `operator-env-head-decision.md` |

I did not run the full unit, axe, visual or plants suites. The operator decision makes CI on the pushed head their
proof (N4-06). This container has no container engine, and the axe test needs about 9 minutes alone.

**Tasks.** T076 to T080 are ticked, and their work is present. T077 is covered by N4-05 and T080's plant run by N4-03.
The fix changes nothing outside the phase's files except `tasks.md` (the ticks) and the review records.

**Constitution and plan.** The gate stays read-only and offline. It never prints a matched secret: hits are still
`valueSha256` only. The rule set and the order of R-08 are unchanged (`secretRules()` test). The change follows
plan.md's structure, with the rules in `gates/lib/secret-scan.ts` and the process boundary in
`gates/bin/release-readiness.ts`.

## Earlier findings

Round 3 (operator round):

- **O3-01 (blocking): resolved.** `gates/bin/release-readiness.ts:158` now sorts with `byCodeUnit`
  (`gates/lib/findings.ts:32`, moved there by phase 3's `2865de32`). The comparator states code-unit order, which is
  the order the bare `sort()` gave. It is unit-tested with names whose locale order differs. No red commit was needed:
  the output does not change. Sonar must confirm on the pushed head (N4-06).
- **O3-02 (blocking): resolved.** The default-param survivors of `configurationSet` (`gates/lib/plant-repo.ts:137`)
  are killed by "adds no spec verification.md and no stylesheet when none is given" (N4-05). Line 30 already pins
  the exact set for explicit arguments.
- **O3-03 (blocking): resolved.** The cause was static mutants from the module constants, and it is fixed in the
  code. Both shards finish locally in 278 s and 388 s with no survivor. The survivors they exposed are killed by the
  new table rows and the red `fix-3`, or recorded as equivalent with a correct reason. CI's shard times are still to
  be shown (N4-02).
- **O3-04 (non-blocking): disputed, and the reason holds (N4-01).**

Round 2 was approved with no blocking finding. Its notes R2-02 and R2-04 are carried as N4-04 and N4-03.
