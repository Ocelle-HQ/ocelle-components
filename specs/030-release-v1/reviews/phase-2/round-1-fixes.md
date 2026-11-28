# Phase 2 review round 1 fixes

Review: `round-1.md` (changes_requested: R1-01 and R1-02 blocking, R1-03 to R1-05 notes).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | `040e393c` (see *Red evidence*): `gates/test/plant-repo-parts.test.ts` "parseCommits: the shallow header (030)", which reads `shallow: true` as `{ shallow: true }` on its record only and rejects `false`, `yes`, `True`, an empty value and `true ` with `record 2: shallow must be true`; `gates/test/integration/plant-repo.test.ts` "buildCommitRepo: the shallow header (030)", which builds a plant whose second of three records has `shallow: true` and checks that `git rev-parse --is-shallow-repository` is `true`, that `.git/shallow` holds that record's commit, and that `rev-list HEAD` reaches only the third and second commits; a second case builds the same plant without the header and checks a whole repository (not shallow, no `.git/shallow`, every commit and the base reachable). | The operator accepted the header as a plant-format addition beside `args` and `commit:<n>:<path>` (`operator-shallow-decision.md`, `6f310d77`). No behaviour change was needed. `gates/lib/plant-repo.ts`: the two `Stryker disable` records of the `.git/shallow` lines now name the two integration cases instead of the plant `break-shallow`. The `secret:` header's `rule` default (the NoCoverage mutant at line 227) is gone: a split gives at least one item, so the line now says so with a `[string, ...string[]]` assertion. |
| R1-02 | fixed | `040e393c`: tests that kill the survivors (listed below by file). | See *Mutation* below for each file. Every survivor is now either killed by a test or covered by a `Stryker disable` record that says why it is equivalent. The 100 NoCoverage lines of `gates/bin/release-readiness.ts` have process-boundary records that name the integration test or plant covering each line. |
| R1-03 | fixed | `040e393c`: `gates/test/integration/plant-repo.test.ts` "fails to build the unchanged readiness fixture without the repository: its second record deletes a configuration-set file the empty base does not hold" asserts the rejection `record 2: delete gates/release/pack-manifest.json: the tree holds no such path`. | The replacement test of the green commit stays as it is. Together with this case it is now strictly stronger than the red version. |
| R1-04 | note, no change | - | - |
| R1-05 | note, no change | - | `red-phase.log` stays uncommitted, as the caller asked. |

## Mutation (R1-02)

Line numbers below are those of the reviewed tree (`de775d26`). Survivors are killed with real tests. A `Stryker
disable` record with a reason is used only where no input tells the mutant apart: no `git log -p -m` output, and no
input the callers give. No code was weakened.

In two places an equivalent mutant shared a line with mutants that tests kill: `cells` and `listed` in gap-rows. Each
line was split so that its record disables only the equivalent mutant. Records name the mutator, so a record also
disables that mutator's other mutants on its line. That is the case for the ConditionalExpression records of
secret-scan lines 103, 112, 134 and 154. The other refactors leave behaviour unchanged:
- `isEnv` lost its redundant `name === ".env"` test, because `.env` also ends in `.env`;
- `reported` in plant-judge names its `located` test once instead of using a destructuring default;
- two `[string, ...string[]]` assertions replace defaults that could never apply.

- **`gates/lib/secret-scan.ts` (51).**
  - Killed by new tests in `gates/test/release-readiness.test.ts` "scanLog and logScanner: hunks, headers and commits":
    - context lines, an empty one too, count on both sides, so the next commit line is read as one (141-143, 139);
    - a new file's hunk ends at its last added line, so the next commit line is read (`?? 1`, 159);
    - a `\ No newline at end of file` marker counts no line (the context-branch condition → `true`);
    - hunk headers with numbers of more than one digit, and a side without its count (the six regex variants at 157);
    - a renamed file named `commit <hash>` or `@@ -1 +1 @@`, and a line that goes on past the hash (both anchors at 147,
      the `^` of 157);
    - a wholly C-quoted path, a path without `b/`, and a path quoted only in part (113, 115);
    - the commit count (150).
  - Killed by new parseAllowlist cases: `null` (175), a path that is not a string (195), a character before or after the
    hash (both anchors at 199), and the JSON error kept as the cause (186).
  - Killed by new plantedSecret cases: each rule's exact prefix and generated part, computed in the test at run time
    from SHA-256 (226, 230, 261).
  - Equivalent records, each with its reason in the source:
    - the marker shortcut (103): every match of a rule holds its marker;
    - `+++ /dev/null` (112): only a deleted file, whose hunks add no line;
    - the initial commit `""` (129): `--format=commit %H` writes a commit line before every diff;
    - `oldLeft > 0` (134): with no new line left, an open hunk holds only removed lines and `\` markers, which no header
      branch reads;
    - the `diff --git` path reset (154): git writes a `+++` header before the first hunk of every diff that has one;
    - `<=` and `round -= 1` in `body` (228): no generated part reaches 64 characters, the length of one round.
  - `name === ".env"` (48) is removed as redundant, as described above.
- **`gates/lib/gap-rows.ts` (42).**
  - Killed by new tests:
    - parseGapRows: `null` rows and items (52); items that are not objects (61); an extra key (72); one empty member
      field (`every`, 72); upstream items not all `#<n>`, a nested list, and text before or after `#<n>` (91); the
      cause (82).
    - parseGapTable: the header on the first or second line, without spaces, with trailing spaces, after a quoted copy,
      and with a fourth column; rows without a header (111, 113). Indented rows, rows without the closing bar, an
      empty upstream cell, and short rows (105 `trim`, 115, 116, 117 `filter`).
    - manifestElements: absent or non-list member lists, unnamed items and the cause (126, 135).
    - gapRowFindings: the plural count, a matching row of two upstream issues, and two spec items (207, 213, 222, 226).
  - Equivalent records:
    - the `^` of `cells`'s first `\|` (105): the caller passes only lines that start with `|`;
    - `\s+` → `\s` (117): `filter(Boolean)` drops the empty items;
    - the `[]` of a module without declarations (140): a placeholder item is no object and is skipped;
    - the join separator of a list of fewer than two words (195).
  - The `upstream` default (116) is gone: `cells` returns `[string, ...string[]]`.
- **`gates/lib/release-readiness.ts` (6).** Killed by new changelogFindings cases:
  - a body of spaces only (61);
  - `2026-02-30` (67);
  - a dated heading after the heading's own text, and text after the date (both anchors at 103);
  - a tagged changelog without an Unreleased section (107).

  Also killed by `readiness` with no package (125).
- **`gates/lib/plant-judge.ts:267` (2).** The anchor is killed by a new judgePlant case: a location of 80 hex digits and
  a colon is left as it is. The `[hash]` → `[]` mutant was equivalent through the destructuring default. It is gone with
  the rewrite into `located`, `commit` and `path`.
- **`gates/bin/release-readiness.ts` (100 NoCoverage).** There are 38 process-boundary records in the style of phase 1's
  `gates/bin/pack-contents.ts`. Each names the integration test of `gates/test/integration/release-readiness.test.ts`
  or the plant that covers its line. New integration cases cover the lines no test reached:
  - `--tag ""` and `--tag --root ...`;
  - a root inside a work tree that is not its top;
  - a tokens `package.json` that is not an object, or names no name and version (six forms);
  - a repository whose `git log` fails (it has no commit), named with git's first error line;
  - `readGapInputs`: only `*.css` sheets, in name order; only spec directories that hold a `verification.md`; none
    without either directory; and a missing manifest, a missing token source or an invalid manifest.

  The branch test now also checks the 17 row lines before the summary. Three lines are covered by plants:
  - the tag spread (`fail-tag-mismatch`);
  - the sorted element tags (`fail-changelog-missing-element`);
  - the token names (`fail-changelog-missing-token-group`).

### Runs

Each run used the scoped form, detached (`setsid nohup`), on the working tree with the fixes:

1. `pnpm run gate:mutation -- --base 7bf0d392... --files gates/lib/secret-scan.ts,gates/lib/gap-rows.ts,gates/lib/release-readiness.ts,gates/lib/plant-judge.ts,gates/lib/plant-repo.ts,gates/bin/release-readiness.ts`:
   - exit 1, `2 findings in 6 changed files (1424 mutants on changed lines; 9 timeouts, 321 compile errors, 0 zero-mutant entries)`;
   - the two findings were both in `secret-scan.ts`: the context-branch condition → `true` (line 146 of that tree) and
     `?? 1` → `&& 1` (165);
   - by file: bin 157 ignored and 31 compile errors; gap-rows 268 killed; release-readiness 157 killed; plant-judge 35
     killed and 1 timeout; plant-repo 77 killed; secret-scan 304 killed, 8 timeouts and 2 survived;
   - the kernel killed a process for memory once during this run. The 9 timeouts most likely come from that pressure,
     and a timeout passes the gate.
   - Both survivors were then shown killed by hand: each mutation applied to the source makes a test fail. Two tests of
     the red commit were strengthened for them, by amending the red commit before the fix commit, as `red.sh` allows:
     the new-file case gained a second commit, and the `\ No newline` case was added.
2. `pnpm run gate:mutation -- --base 7bf0d392... --files gates/lib/secret-scan.ts`, after the amend:
   - exit 0, `435 mutants on the changed lines of 1 file, none survived; 21 timeouts, 103 compile errors, 0 zero-mutant entries; 6 equivalent records`;
   - all 21 timeouts are rule-table mutants (the gate and path names and the rule patterns, lines 29-64). They are not
     findings: a timeout passes the gate. Run 1 killed 19 of the 21 and timed out on the other 2, so they come from
     load, not from a gap in the tests.

CI's required Mutation testing check decides the full suite.

## Red evidence

`red.sh 2 fix-1` ran on the red commit `d9a863b9`, then on `040e393c`, its amend. Both reports were
`tests_only: true`, `red: false`, `recorded: false`, exit 0. `red-fix-1.log` is the log of the `040e393c` run: 20 test
files selected, the two integration files among them, and all green. The cause is not the shared-data one of #111. These tests
pin behaviour the code already has. R1-01 asked for tests of the existing `shallow:` header, R1-02 for tests that
kill surviving mutants, and R1-03 for one more assertion. So there is no failing state of the code for them to be red
against. That makes them, in the fix command's words, findings that a test is missing or weak: "the stronger test can
pass at once". The mutation runs above prove the in-process tests are not vacuous. Every mutant they were written for is
killed: each one fails on the mutated code. The integration tests cover process-boundary lines that Stryker does not
run, because `vitest.mutation.config.ts` leaves out gates-integration. Their non-vacuity rests on their own assertions,
and on the automatic check that runs the final tests against the code from before the phase. The fix commit changes no
test and no behaviour. It holds:
- the records;
- the two line splits;
- the `isEnv` and `located` rewrites;
- the two type assertions.

## Checks run

- `gate:typecheck`, `gate:lint`, `gate:test-lint` and `gate:sandbox-paths`: exit 0.
- vitest `gates` project on the fix tree: all 82 files, 3509 tests, pass. This includes `release-readiness.test.ts`,
  `plant-repo-parts.test.ts` and `plant-judge.test.ts` (347 tests).
- vitest `gates-integration` project on the fix tree: `integration/release-readiness.test.ts` and
  `integration/plant-repo.test.ts` pass (59 tests). The rest of that project was not run locally; CI decides it.
- `gate:release-readiness` on the red commit: exit 0, `ready (17/17 rows, 0 secrets, version 1.0.0)`. No new test line
  is a secret-scan hit (FR-045). Every credential-shaped value is assembled at run time.
- `pnpm run gate:plants -- --affected 7bf0d392...` (detached): exit 2 for the cause recorded since phase 0, the 46
  visual plants not run for want of a container engine (`operator-plants-decision.md`).
  - 329 plants were judged, all 31 `release-readiness` plants among them.
  - One plant, `unit-tests/fail-elements-chromium`, failed to start its test under the job's load. A re-run of its
    shard (`--shard 1`, 76 plants) judged every plant as expected.
  - `plants.md` is replaced with this run.
