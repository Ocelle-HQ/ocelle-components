---
phase: 2
round: 2
verdict: approved
base: 7bf0d39216d4ab83147c90352bec028555a6e1d6
head: 3de9ab9ea198553e0580dc9df4e38ff529050612
tdd_check: fail
---

# Phase 2 review, round 2

Change under review: `git diff 7bf0d392..3de9ab9e`. Since round 1 (`de775d26`) the commits are:

- round-1 review `c4c908f3`;
- operator decision `6f310d77` (`operator-shallow-decision.md`);
- tests-only commit `040e393c` (the amend of `d9a863b9`);
- fix commit `3de9ab9e`.

The only uncommitted changes are the untracked `reviews/phase-1/red-phase.log` and `reviews/phase-2/red-phase.log`. They
stay that way, as in round 1 (R1-05).

`tdd_check` is `fail`, the same cause as round 1. `red.sh` recorded no red commit for the phase (#111), and
`operator-red-decision.md` accepts that. Phase 1 was approved on the same standing decision. `tdd-check.json` is from
`05873d9d`, so it is older than HEAD. I did not rerun `tdd-check.sh`, because the caller limits local runs to the fast
gates and the scoped mutation. The fix round adds tests to test files and changes no behaviour (see below), so a rerun
would hit the same accepted cause. There is no `deferred_ci` list. This verdict counts the accepted `tdd_check` cause
as no finding, by the standing decision, as in phase 1.

The verdict is `approved`: no blocking finding, and both round-1 blocking findings are resolved.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | note | `gates/lib/secret-scan.ts:104`, `:114`, `:132`, `:138`, `:159`; `gates/lib/gap-rows.ts:119` | Each record names a mutator, so it also turns off that mutator's non-equivalent mutants on the same line. Tests kill those mutants today. I applied each by hand in a scratch worktree and ran `gates/test/release-readiness.test.ts`. **Killed:** `marker !== undefined`→`true` (14 failures); `!line.includes`→`true` (44); `rest === "/dev/null"`→`true` (21); the hunk condition →`true`/`false` (22/21); `oldLeft > 0`→`true`; `newLeft > 0`→`true`/`false`; `startsWith("diff --git ")`→`true` (21); `/\s+/`→`/\S+/` (4). **Survived, and so equivalent as recorded:** marker test →`false`; `/dev/null` test →`false`; `oldLeft > 0`→`false`; `diff --git` test →`false` and →`endsWith`; `/\s+/`→`/\s/`; and the unanchored `\|` at gap-rows 106. As long as these tests stay, nothing is lost. If a later change weakened one of them, the mutation gate would no longer notice. | Optional: split these lines as was done for `cells` and `listed`, so that each record turns off only the equivalent mutant. |
| R2-02 | note | `gates/bin/release-readiness.ts:157-158`; `gates/plants/release-readiness/fail-changelog-missing-element` | The record says the line is covered by `fail-changelog-missing-element`, "the manifest's tags, sorted, reach the changelog check". The plant runs the line, but it does not pin the sort. Its manifest lists `ocelle-planted` and then `ocelle-later`, and only `ocelle-later` is missing, so the `does not name ...` message is the same with or without `.sort()`. No integration test has two missing tags. The contract does not specify the order, so this is an untested detail of a message, not a missing behaviour. The same holds, as usual for process-boundary records, for `child.on("error", reject)` at line 79: no test makes `spawn` fail. These records follow phase 1's `pack-contents.ts` style ("the line is run by the named test"), which was accepted. | Optional: give the plant a second missing tag that comes before `ocelle-later` in the manifest but after it in name order, or drop "sorted" from the reason. |
| R2-03 | note | `reviews/phase-2/round-1-fixes.md` (*Red evidence*); commits `040e393c`, `3de9ab9e` | No `fix-1` red commit is recorded: `red.sh 2 fix-1` reported `red: false`, `recorded: false`, and `red-fix-1.log` shows evidence `green`. That is correct here. speckit-story-fix step 3 lets a fix round strengthen the tests for a finding that a test is weak or missing, because the code may already be right. Both findings were of that kind: R1-01 was an untested header that the operator then accepted, and R1-02 was a set of surviving mutants of correct code. No behaviour changed (see Test quality). The procedure puts the stronger tests in the fix commit. Here they are in a separate tests-only commit just before it. That separation makes the round easier to check and costs nothing. | None. |
| R2-04 | note | `reviews/phase-2/plants.md:14-17`, `:354` | The plant run has one `not-caught` line: `unit-tests/fail-elements-chromium` exited 2 with "Failed to run the test" while the job ran other plants in parallel. A rerun of its shard judged it as expected. Its gate and builder are untouched by this round. The run's exit 2 comes from the 46 visual plants that cannot run without a container engine (phase-0 operator decision). CI decides the plants. | None. CI's Plants check must be green on the candidate. |
| R2-05 | note | `gates/lib/gap-rows.ts:44-47`; `gates/lib/release-readiness.ts:34` | My scoped run had 4 timeouts, all `StringLiteral → ""` on the path and gate-name constants. A timeout passes the gate. It is a report to read, not a finding. | None. |

No blocking finding. Five notes.

## Test quality

- **Tests-only commit.** `040e393c` touches only test files: `gates/test/integration/plant-repo.test.ts`,
  `integration/release-readiness.test.ts`, `plant-judge.test.ts`, `plant-repo-parts.test.ts` and
  `release-readiness.test.ts`. It also carries the round-1 review and the operator decision.
  `git diff 040e393c..3de9ab9e -- gates/test packages` is empty, so the fix commit changes no test.
- **Nothing weakened.** Since `de775d26`, exactly two lines were removed:
  - the readiness branch test's `expect`, rewritten with the same assertion plus a new one: 17 row lines, in order,
    before the summary;
  - the `secret-scan` import line, which gained `logScanner`.
- **Why the new tests passed at once** (see R2-03). The fix commit's source changes are records, two line splits and
  refactors. I checked each refactor against the old code:
  - `isEnv` (`secret-scan.ts:48-50`): `.env` ends in `.env`, so the dropped `name === ".env"` test was redundant;
  - `cells` (`gap-rows.ts:104-108`): splitting the line in two changes no value. The new `[string, ...string[]]` type
    holds, because `split` always gives at least one item, so the dropped `upstream = ""` default could never apply;
  - `listed` (`gap-rows.ts:198-202`): `words.length < 2 ? join("") : ...` and the new `if (length > 1)` give the same
    result for every length;
  - `reported` (`plant-judge.ts:267-269`): the old destructuring default `commit = hash` applied only on the
    `[hash]` branch, and `path` was `undefined` there. The three new statements give the same `commit` and `path` on
    both branches;
  - `secret:` header (`plant-repo.ts:227-228`): the same tuple argument as `cells`, so `rule` was never `undefined`.

  No code was weakened to dodge a mutant. No check was removed or loosened, and no message or exit changed.
- **The new tests are not vacuous.**
  - Every new unit case asserts an exact value or an exact error message.
  - `causeOf` returns `undefined` when nothing throws, and `toBeInstanceOf(SyntaxError)` then fails.
  - The `plantedSecret` cases compare with `=== ... toBe(true)`, so a failure never prints a value of a rule (FR-045).
    That is deliberate and can still fail.
  - The integration cases assert exit, stdout and stderr exactly:
    - the shallow, inside-the-tree, `--tag` and package.json forms;
    - the unborn repository (`git log failed (exit 128): fatal: ...`);
    - `readGapInputs`: the order is checked with sheets written `b` then `a`, and `notes.md` and `README.md` are
      excluded;
    - `buildCommitRepo` shallow: `.git/shallow` is read and compared with the second commit, `rev-list HEAD` reaches
      only the third and second commits, and the whole case is not shallow and has no `.git/shallow`.

  `gate:test-lint` passes.
- **R1-01 tests.** In `plant-repo-parts.test.ts:232-245`, `shallow: true` parses to `{ shallow: true }` on its own
  record only. `false`, `yes`, `True`, an empty value and `true ` are each rejected with exactly
  `record 2: shallow must be true`. These tests kill `key === "shallow"`→`false` (the key would become unknown), the
  rejection and its message, `shallow = true`, and the spread at `plant-repo.ts:251`, which were the round-1
  survivors. `integration/plant-repo.test.ts:592-633` covers the two `.git/shallow` lines (`plant-repo.ts:779-782`),
  and their records now name those two cases.
- **Mutation.** Scoped run, detached, on HEAD:
  `pnpm run gate:mutation -- --base 7bf0d392... --files gates/lib/gap-rows.ts,gates/lib/release-readiness.ts,gates/bin/release-readiness.ts`.
  Result: `776 mutants on the changed lines of 3 files, none survived; 4 timeouts, 189 compile errors, 0 zero-mutant
  entries; 42 equivalent records`. By file:
  - bin: 38 records and 31 compile errors;
  - gap-rows: 4 records, 109 compile errors and 3 timeouts;
  - release-readiness: 49 compile errors and 1 timeout.

  The kernel killed one process for memory once during the run, while I ran the fast gates beside it. No survivor
  came of it. For `secret-scan.ts` I rely on Ivan's final scoped run on this tree: 435 mutants, none survived,
  6 equivalent records. I backed it up with the hand-applied mutants of R2-01. For `plant-judge.ts` and
  `plant-repo.ts` I rely on Ivan's run 1: 0 survivors in both.
- **Equivalent-mutant records** (13 mutator records on 10 lines). I read each one and checked its reason.
  - **`secret-scan.ts`:**
    - 104: every rule's pattern contains its marker as a literal, so a match always holds it;
    - 114: `+++ /dev/null` occurs only for a deleted file, whose hunk is `+0,0`. With the test turned to `false`,
      the path would be `"/dev/null"`, but no added line ever reads it;
    - 132: `--format=commit %H` writes a commit line before every diff;
    - 138: with `newLeft` at 0, the open hunk holds only `-` lines and `\` markers, and none of them starts a header;
    - 159: every diff with hunks has a `+++` header first;
    - 234: the longest generated part is 40 characters and one round gives 64, so the loop never runs a second
      round.

    All six are equivalent.
  - **`gap-rows.ts`:**
    - 105: `cells` has one caller (`:118`), and it checks `startsWith("|")` after `trim`;
    - 119: with `filter(Boolean)`, a split at `\s` gives the same items as a split at `\s+`;
    - 143: the placeholder is a string, which `object()` rejects;
    - 200: the separator of a join over fewer than two items does not appear in the result.

    All four are equivalent.
- **Process-boundary records** in `gates/bin/release-readiness.ts` (38). Each cites an existing test. I listed the
  quoted names and matched each against the `describe` and `it` titles of `integration/release-readiness.test.ts`.
  The three plant citations name existing plants: `fail-tag-mismatch` with `args` `--tag v0.0.0`, and the two
  changelog plants. Each cited test runs its line and asserts the outcome the line produces, with the exceptions in
  R2-02. Some records turn off mutants that the cited test kills. That is how this record style works, as in phase 1,
  and Stryker does not run gates-integration in any case.

## Checks run

Run locally on `3de9ab9e`, per tasks.md's CI-first rule and the caller's limit:

| Check | Result |
|---|---|
| `gate:typecheck`, `gate:lint`, `gate:style-lint`, `gate:test-lint`, `gate:csp`, `gate:prefix`, `gate:config-copies`, `gate:pins`, `gate:contrast`, `gate:brand-rules`, `gate:manifest`, `gate:sandbox-paths` | exit 0 each |
| `gate:signoff -- --range 7bf0d392..HEAD` | "11 commits checked, no finding" |
| vitest `gates`: `release-readiness.test.ts`, `plant-repo-parts.test.ts`, `plant-judge.test.ts` | 347 passed |
| `gate:release-readiness` | exit 0, `ready (17/17 rows, 0 secrets, version 1.0.0)`; the clone is not shallow |
| `gate:plants -- --affected 7bf0d392... --list` | `note: affected: every plant, by gates/bin/evidence-reuse-shadow.ts (shared gate source)`, 375 of 375 selected |
| `gate:mutation -- --base 7bf0d392... --files` gap-rows, release-readiness, bin/release-readiness | none survived (see Test quality) |
| Hand-applied mutants of the R2-01 records, in a temporary worktree, since removed | as listed in R2-01 |

- **Plants record.** `plants.md` has base `7bf0d392...` (equal to `base.sha`), the same `note: affected:` line and
  selection, and exit 2. That exit is accepted by `reviews/phase-0/operator-plants-decision.md`, and CI decides the
  plants. See R2-04.
- **Tasks:** every task under `## Phase 2:` is ticked. This round touched no task file, spec or plan. The spec 001
  `contracts/plants.md:56-57` amendment documents the `shallow:` header, which the operator accepted.
- **Not run locally:** the gates-integration suite (including the new integration cases), the full unit suite, visual,
  axe, the full plant job and `tdd-check.sh`. Under the caller's instruction I did not consult GitHub, so no CI run is
  cited. CI's required checks decide them on the candidate.

## Earlier findings

- **R1-01 (blocking): resolved.**
  - The operator accepted the header as a plant-format addition (`operator-shallow-decision.md`, `6f310d77`).
  - Unit tests for the parse and the rejection: `plant-repo-parts.test.ts:232-245`.
  - Integration tests for the shallow and the whole repository: `integration/plant-repo.test.ts:592-633`.
  - The two `.git/shallow` records now cite those cases.
  - No behaviour change was needed, so these are stronger tests under fix step 3 (R2-03).
- **R1-02 (blocking): resolved.**
  - The survivors in `secret-scan.ts`, `gap-rows.ts`, `release-readiness.ts` and `plant-judge.ts:267` are killed by
    tests of `040e393c` or carry equivalent records that I checked.
  - `gates/bin/release-readiness.ts` has 38 process-boundary records, backed by new integration cases for the lines no
    test reached.
  - My scoped run and Ivan's runs show no survivor in the phase's changed code. CI's Mutation testing check decides the
    full suite.
- **R1-03 (note): done.** `integration/plant-repo.test.ts` now also asserts the rejection
  `record 2: delete gates/release/pack-manifest.json: the tree holds no such path`. The replacement is now stricter
  than the red version.
- **R1-04 (note):** no change, as expected. The R-15 re-dating step remains with US5.
- **R1-05 (note):** `red-phase.log` stays uncommitted, as the caller asked.
