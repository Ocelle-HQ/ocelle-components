---
phase: 1
round: 3
verdict: changes_requested
base: 44fd04282f99f0395a4580b3a101ac527fdd3f9c
head: 39168069e89f762c4c3d25ccc190a244d4721da8
tdd_check: fail
---

# Phase 1 review, round 3

Change under review: `git diff 44fd0428..39168069`, with a focus on the round 2 fix: red `7df14c99` (`fix-2`) and
fix `fb711a53`, plus the fix note `round-2-fixes.md`. After `fb711a53`, the only change to a phase 1 file is in
`gates/lib/plant-repo.ts:232` (`secretRules()`), which is phase 2/3 work and outside this review. The uncommitted
changes are the regenerated `tdd-check.json` and its `check-*.log` files, which this commit adds.

`tdd_check` is `fail`, and it lists three problems. I checked each one against the operator decisions on record:

1. `final tests on base: no failing assertion`: **covered** by `operator-red-decision.md` and
   `operator-fold-decision.md`. This is the same cause round 1 accepted.
2. `final tests on scaffold: expected assertion failures did not match replayed failures`: **covered**, same cause.
3. `final tests on HEAD: non-assertion error in gates/test/integration/axe.test.ts`: **not covered** by any decision.
   It is an environment timeout, not a code defect, but it leaves the phase with no green head proof (R3-01).

Why 1 and 2 are covered. The phase's own red commit `1a24aa0b` was accepted by operator decision and never written
to `red-commits`. Phase 1 stays unfolded. So `red-commits` holds only `fix-2`. When there is no `phase` record,
`gates/bin/story-evidence.ts:524` and `:541` fall back to the `fix-2` assertions as the expected set for the phase-base
replay and the scaffold replay. Those are three readTarball assertions.

I checked the scaffold side myself. I made a temporary worktree of scaffold `cea2bea8`, put HEAD's
`gates/test/pack-contents.test.ts` in it, and ran the file. All 123 of its tests fail, because every stub throws or
returns nothing. The three expected assertions fail too, but the set of 123 cannot equal the set of 3, so the
classifier reports a mismatch (`gates/lib/test-evidence.ts:382-385`). The phase base has no `gates/lib/pack-contents.ts`,
so its replay is `missing-module` (exit 3). Exit 3 is accepted only when the scaffold replay is red
(`gates/bin/story-evidence.ts:554`), so problem 1 follows from problem 2.

Round 1 saw this same cause: no proven phase red assertions to replay on base or scaffold. The decision accepted it,
and round 1 approved on it. The fix-specific replay is green for the fix. On its own parent `47b1f859`,
`check-final-tests-on-fix-2-base.log` is `red` with exactly the three `fix-2` assertions.

Why 3 is not covered. The axe test passes when run alone at HEAD (see Checks run). The test's limit is 600 s
(`gates/test/integration/axe.test.ts:15`), and it needs about 550 s here when run alone. In the 59-file head replay
in this 4-CPU container, it runs past that limit. Phase 1 changes neither `gates/bin/axe.ts` nor the axe test, so
this is not a code finding. But the head replay is the only part of `tdd-check` that proves HEAD green, and no
operator decision accepts a failed head replay. The standing #111 acceptance in `phase-3/operator-red-decision.md`
covers only the `red.sh` shared-data rejection.

The verdict has no `deferred_ci` list, so step 3's same-candidate CI proof is not required for this phase. CI has not
run on these commits yet (see N3-04).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R3-01 | blocking | `specs/030-release-v1/reviews/phase-1/tdd-check.json` `problems[2]`; `check-head.log`; `gates/test/integration/axe.test.ts:15`, `:109` | The head replay of `tdd-check` is `invalid`: a non-assertion error, a timeout, in the axe test "audits the repository's 876 story-themes…". The test passes alone at HEAD in 550 s against its 600 s limit, so this is contention in this container, not a defect in phase 1's code. No recorded operator decision covers a head replay that is not green, so `tdd_check` stays `fail` for a reason no decision covers. This is a process and evidence finding, not a code finding. | Get a green head replay, by either route: (a) run `tdd-check.sh 1` again where the axe test fits its limit, for example on a machine with more cores or with nothing else running, and commit the new `tdd-check.json`; or (b) record an operator decision that accepts this environment timeout for the head replay. Route (b) could name CI's `Unit tests` and `Accessibility` checks on the pushed head as the proof that replaces it. No code change is asked. |
| N3-01 | note | `specs/030-release-v1/reviews/phase-1/plants.md`; `tasks.md:127` (T075) | `plants.md` is still the run on green `9a9b05d2`. The fix changes the gate: `readTarball` now rejects a cut-off last header and reads a pax path that holds `\r` or U+2028. T075 says that when a gate changes, `plants.md` is replaced with a new run. The fix's run was stopped at 7000 s with no verdict (fix note). On the plant record itself, the stale record is consistent with `phase-0/operator-plants-decision.md` ("CI decides plants"), and every record check passes. Base: equal to `base.sha`. Recorded exit: 2, from the container engine alone, which the decision accepts. `--list` selection: every plant, as the record says. The cause path is now `.github/actions/release-prepare/action.yml` instead of `.gitignore`, and the count is 408 instead of 344, because later phases changed unmapped files and added plants. The selection is the same, all plants. What this leaves: no local plant evidence covers `fb711a53`. CI's required Plants check on the pushed head is the only judge of the 18 pack-contents plants after this fix. | None in this phase. CI's Plants check must pass on the pushed head before merge, as the decision requires. |
| N3-02 | note | `gates/test/pack-contents.test.ts:444` | The fix commit, not a red commit, edited one test line: `denyPatterns` became `denyPatterns()` when the constant became a function (O2-03). The assertion is unchanged, the same exact ten-item list. It is not weaker. | none |
| N3-03 | note | `gates/lib/plant-judge.ts:75` | In the shard below, the eight StringLiteral mutants of `plantKeys()` end as Timeout (killed, R-08). This is a report, not a finding. The shard still finished in 381 s. | none |
| N3-04 | note | PR #121 | No CI has run on `7df14c99..39168069`, because the commits are not pushed. Four things are not shown yet: CI's shard times against the 10-minute limit (O2-03), CI's full mutation run, the Pack contents, Plants, Unit tests, Visual regression and Accessibility checks, and SonarCloud's duplication and S7773 status (O2-04, O2-05). The local evidence is below. | Must be green on the pushed head before merge. This does not block this phase under the skill, because there is no `deferred_ci`. |

## Test quality

- **Red `fix-2` (`7df14c99`).** The commit changes tests only: one file, `gates/test/pack-contents.test.ts`, with 32
  added lines. `check-red-fix-2.log` and `check-final-tests-on-fix-2-base.log` both show `red` with exactly three
  assertion failures, each on missing behaviour:
  - the pax path with `\r` and the pax path with U+2028 (`expected [ 'plain' ] to deeply equal [ 'a\rb' ]` and the
    same for U+2028): the old `$`-anchored regex without `s` skipped those records;
  - "rejects a last header cut off": `expected [Function] to throw`, because the old loop stopped silently.

  None of the three is a setup or import error. The other new tests pin code that was already right. The fix note
  lists, for each one, the mutant applied by hand that makes it fail. My mutation runs below kill those survivors.
- **Not weakened.** `git diff 7df14c99..HEAD -- gates/test/pack-contents.test.ts` changes only the one `denyPatterns()`
  line (N3-02). No test was skipped, deleted or loosened.
- **Non-vacuous.** Every new case asserts a value or an exact error: an `it.each` table through `paxNamed()`, two
  rows added to `rejects $name`, two rows added to the `parsePackManifest` table, and the cause check
  `toThrow(expect.objectContaining({ cause: expect.any(SyntaxError) }))`. `gate:test-lint` finds nothing in 600 files.
  The setup is shared and no block is copied (O2-05).
- **Fix behaviour.** `readTarball` now loops with `for (let at = 0; ; )` (`gates/lib/pack-contents.ts:198-217`). It
  stops at a zero block, or at the end of the bytes, because an empty `subarray` passes `every`. It throws
  `entry at byte <n> is cut off` for a short header that is not all zero. Every iteration advances `at` by at least
  512, so the loop cannot run forever.

  The two `.finally(() => rm(...))` rewrites (`gates/bin/pack-contents.ts:128-141`, `gates/lib/plant-repo.ts:897-918`)
  keep the old behaviour:
  - clean-up runs on success and on a throw;
  - a `--tarballs` directory that was given is never removed;
  - an error in `rm` still replaces the result, as it did in `finally`.

  The four constants that became functions return the same values.
- **Equivalent records.** Both records hold:
  - `gates/lib/pack-contents.ts:271`, the `json()` catch block. If the block is emptied, the function falls out and
    returns `undefined`, which is what the block returns now.
  - `gates/lib/pins-rules.ts:45`. `"Stryker was here!"` has no leading caret, so `/^\^(.*)/` gives `undefined`, the
    same result as `""`.
- **Mutation.** I ran `pnpm run gate:mutation -- --base 44fd0428… --files <shard>` on HEAD, one run at a time, using
  CI's own shard entries from `--plan`. No shard had a survivor or NoCoverage, and every run exited 0.

  | Shard (`--files`) | What it covers | Time | Result |
  |---|---|---|---|
  | `gates/lib/install-check.ts:571-588,gates/lib/pack-contents.ts:1-30` | O2-03 shard 1 | 415 s | 56 mutants, none survived; 15 compile errors; 1 equivalent record |
  | `gates/lib/pack-contents.ts:391-409,gates/lib/pins-rules.ts,gates/lib/plant-judge.ts,gates/lib/plant-repo.ts:5-123` | O2-03 shard 2 | 381 s | 121 mutants, none survived; 8 timeouts; 36 compile errors; 1 equivalent record |
  | `gates/lib/pack-contents.ts:181-210` | readTarball, O2-01 `:188`, `:196`, the cut-off check | 282 s | 50 mutants, none survived; 2 compile errors |
  | `gates/lib/pack-contents.ts:151-180` | paxPath, O2-01 `:172`, `:173` | 267 s | 33 mutants, none survived; 19 compile errors |

  Both shards that CI cancelled now finish here well under the 600 s job limit. Their CI times are still unknown
  (N3-04). I did not run the shards for `pack-contents.ts:61-150` and `:241-300`, `bin/pack-contents.ts` or
  `plant-repo.ts:897-920` again. For those, the fix note records whole-file runs that exit 0:
  - `pack-contents.ts`: 581 mutants;
  - `bin/pack-contents.ts`: 135 mutants;
  - `plant-repo.ts:878-923`: 47 mutants.

## Checks run

All runs are local, on HEAD `39168069`, in this container (4 CPUs, no container engine).

| Command | Exit | Result |
|---|---|---|
| `pnpm run gate:typecheck` | 0 | no type error |
| `pnpm run gate:lint` | 0 | 797 files, no finding |
| `pnpm run gate:test-lint` | 0 | 600 files, no finding |
| `pnpm run gate:pins` | 0 | 5 manifests, no finding |
| `pnpm run gate:csp` | 0 | 93 files, no finding |
| `pnpm run gate:sandbox-paths` | 0 | 7703 tracked files, none holds a sandbox path |
| `pnpm run gate:config-copies` | 0 | copies identical |
| `pnpm run gate:pack-contents` | 0 | tokens 22 files / 4 entry points, styles 9 / 2, elements 264 / 56; "3 packages at 1.0.0, each tarball exactly as declared" |
| `pnpm exec vitest run` (gates, tokens, styles, elements-node), the 16 phase 1 unit test files plus `plant-judge.test.ts` | 0 | 2219 tests passed |
| `pnpm exec vitest run --project gates-integration gates/test/integration/pack-contents.test.ts gates/test/integration/plant-repo.test.ts` | 0 | 51 tests passed, 48 s |
| `pnpm exec vitest run --project gates-integration gates/test/integration/axe.test.ts -t "audits the repository"` | 0 | 1 passed, 550 s (R3-01) |
| `pnpm run gate:plants -- --affected 44fd0428… --list` | 0 | `note: affected: every plant, by .github/actions/release-prepare/action.yml (not mapped)`; 408 of 408 selected (N3-01) |
| scaffold replay by hand (`cea2bea8` with HEAD's `pack-contents.test.ts`) | 1 | 123 of 123 tests fail, the three `fix-2` tests among them (problems 1 and 2) |
| four mutation shards | 0 | see Test quality |

- **Tasks.** T070 to T075 are ticked, and their work is present (see Earlier findings). One part of T075 is not done
  as written: `plants.md` was not replaced (N3-01). Outside the phase's files, the fix changes only `tasks.md`'s
  ticks and the review evidence.
- **Constitution.**
  - VIII: the red step comes first, and every test is non-vacuous.
  - Supply chain: no dependency changed.
  - No secret or sandbox path is in the added lines: I scanned for home-directory, root and temp paths, token
    shapes and private-key headers.
  - Both commits carry `Signed-off-by`.
  - The element principles do not apply: the fix changes no element, story or style.
- **Plan.** The fix keeps plan D2 (pins-rules peer caret) and R-17 (`releaseFiles()` holds the same inputs).
  `contracts/pack-contents-gate.md`'s deny list is unchanged in content. `denyPatterns` is now a function, and its
  only importer is the unit test.

## Earlier findings

Round 2 was an operator round. Its findings:

- **O2-01: resolved.**
  - The red tests are in `fix-2`, and the two behaviour defects behind them were fixed after the red commit:
    - a pax path with `\r` or U+2028 (regex `/^\d+ path=(.*)/s`, `pack-contents.ts:181`);
    - a cut-off last header (`:201`).
  - The `:262` catch block is recorded as equivalent at `:271`.
  - Survivors:
    - `:172` and `:173`: killed in the 151-180 shard;
    - `:188` and `:196`: killed in the 181-210 shard;
    - `:64`, `:95` and `:139`: killed in the fix note's whole-file run.
  - `fix-2` is in `red-commits`, and its replay on its parent is red.
- **O2-02: resolved.**
  - `bin/pack-contents.ts:18-21` carry `Stryker disable next-line all` records, each naming the integration test that
    reads it. Both integration tests pass.
  - The two `finally` blocks now use the `.finally()` form, with the record on the line. The behaviour is unchanged:
    the integration tests pass.
  - No red step is needed, because this covers process boundaries only.
- **O2-03: resolved locally.** The cause was static mutants of module constants. Both cancelled shards now take
  415 s and 381 s here, against 600 s. CI's own times are still outstanding (N3-04).
- **O2-04: resolved.** The call is now `Number.parseInt(size, 8)` (`pack-contents.ts:208`).
- **O2-05: resolved for this phase.** The new tests share `paxNamed()` and the existing tables. SonarCloud's
  measurement is still outstanding (N3-04). The `gates-readme.test.ts` refactor belongs to phase 3.
