---
phase: 4
round: 5
verdict: approved
base: 4009aca211b9f5beae2d6c72ae6746de205c8641
head: b8d6e3722b4e498a72bb81af803e175ff8578042
tdd_check: fail
---

# Phase 4 review, round 5

The change since round 3 is fix round 4 for the operator round on PR #121 (`round-4.md`):
- `0f0025f4`: the red commit, recorded by `red.sh 4 fix-4`;
- `39168069`: the fix. It adds `servedFile(root, path)` in `gates/bin/install-check.ts`, five unit tests, ticks T086
  to T088, and adds `round-4-fixes.md`.

The commits after `39168069` (`32c9d7f8`, `34d75632`, `2028f962`, `a01bcfba`, `b8d6e372`) touch only
`specs/030-release-v1/reviews/` (`git diff 39168069..HEAD --name-only`). The only uncommitted files are the regenerated
`tdd-check.json` and its `check-*.log` files in this directory. I commit them with this review.

The standing decisions still apply, and I do not reopen them:
- the Sigstore host;
- "CI decides the plants";
- the accepted rewritten red assertion (`operator-tdd-decision.md`);
- the leak test's red evidence (`operator-leak-red-decision.md`);
- no fold (`operator-fold-decision.md`);
- the HEAD run in the landing container (`operator-env-head-decision.md`, `34d75632`).

O4-01 is resolved, O4-02 is recorded, and I find no new blocking finding.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R5-01 | note | `gates/bin/install-check.ts:50-55`, `:73` | `servedFile` checks the real path and then reads it again by path: `realpathSync`, then `statSync(real)`, then `readFileSync(real)` in the handler. Two gaps remain. First, a process that could swap a directory component of `real` for a symlink between the check and the read could still redirect the read (TOCTOU). Second, a file removed between `existsSync` and `realpathSync`/`statSync` throws inside the request listener. The second gap existed before the fix, with `existsSync`/`statSync`/`readFileSync`. Neither is reachable by the page: the tree is a fresh `mkdtemp` install owned by the gate, and the server listens on 127.0.0.1 only for one check. | None for this phase. If it is hardened later, open the real path once and `fstat`/read through that descriptor, and answer 404 on any error. |
| R5-02 | note | `gates/test/install-check.test.ts:886-931` | The five `servedFile` unit tests came with the fix commit, not the red commit. They test the new seam with raw paths: a `..` left after normalisation, the sibling `@ocelle-other/`, a symlinked root, symlinks out of `@ocelle/` and into the sibling, and an alias inside `@ocelle/`. The HTTP path cannot send these paths, so no browser test could make them red. The reachable defect, a symlink out of `@ocelle/`, has its own red commit (`fix-4`). The mutation gate kills every `servedFile` mutant (see *Test quality*). These tests add coverage; they do not weaken any test. | None. |
| R5-03 | note | `gates/bin/install-check.ts:72` | Every mutant of the 404 branch (`file === undefined`) is a compile error. TypeScript narrowing rejects reading `file` when it may be `undefined`, so Stryker discards these mutants instead of running them. The confinement itself is in `servedFile`, whose mutants are all killed, and the red browser test pins the 404 end to end. | None. |
| R5-04 | note | `reviews/phase-4/plants.md` | `--list` now prints `note: affected: every plant, by .github/workflows/visual-capture.yml (not mapped)`. `plants.md` and round 3 recorded `by THIRD_PARTY_NOTICES`. The first unmapped path changed because main's #107 (`34c2fe11`) came in through the merge. The selection is the same: every plant, 408 of 408. | None. |
| R5-05 | note | `gate:signoff -- --range 4009aca2..HEAD` | The gate finds one problem, in `f44991a3` (main's #110, brought in by the merge): its sign-off email differs from its author's. This is as phase 3 round 5 N5-03 records. It is not a commit of this phase. CI's Sign-off range is the PR's base to head. | None. |
| R5-06 | note | `specs/030-release-v1/tasks.md` T057 | T057 is still open on purpose: its "Release dry run" step needs CI on the pull request. This is as R3-02. | Close it from the PR's Release dry run before the mission is accepted. |

## Security of the O4-01 fix

I judged `servedFile` (`gates/bin/install-check.ts:50-55`) and its use at `:70-73` against each route out of
`<root>/@ocelle/`:

- **Symlinked root.** The prefix is `realpathSync(root)`, so a root reached through a symlink still matches its own
  files. Unit test "…also when root itself is reached through a symlink".
- **`..` after normalisation.** The server path cannot keep a `..`: `new URL` removes dot segments, `%2e%2e`
  included, and `normalize` keeps a rooted path rooted. Even so, `servedFile` judges the `realpath` of `join(root, path)`,
  so a raw `@ocelle/../inside-root.js` or `@ocelle/elements/../../../secret.js` gets `undefined` (unit test).
- **Sibling `@ocelle-other/`.** The prefix ends in `${sep}@ocelle${sep}`, so `@ocelle-other/x.js` and a symlink
  `@ocelle/other` pointing to `@ocelle-other` get `undefined` (unit tests).
- **Symlink out.** A symlink file or a symlink directory inside `@ocelle/` that points outside `node_modules` gets
  `undefined`, in the unit tests and in the browser test. A symlink inside `@ocelle/` to a file inside it is served by
  its real path.
- **Directories.** `statSync(real).isFile()`: `@ocelle`, `@ocelle/elements/dist` get `undefined`.
- **Encoded input.** The path is never percent-decoded. So `..%2f` names a file that does not exist. `%2e%2e` and
  `//..//` are resolved by the URL parsers before the check. A protocol-relative request target such as `//host/x`
  becomes a path outside `@ocelle/` and gets 404.
- **Dangling symlink or a symlink loop.** `existsSync` is false, so the request gets 404 and nothing is read.
- **What is read.** The handler reads `file`, which is the confined real path, not the request path. The page path is
  answered from memory.
- **TOCTOU.** See R5-01. It is not reachable in this design, so it is a note.

The fix meets `contracts/install-check.md` (Steps, lines 31-34) and `research.md` R-11 (lines 390-393). SonarCloud must
still confirm that it recognises this as a sanitiser (see *Still to show in CI*).

## Test quality

- **Red for the right reason.** I put the red commit `0f0025f4` in a temporary worktree (now removed) and ran only the
  new browser test. It fails with
  `expected "…/refused-refused-refused-refused-refused-refused-refused-loaded"`, received
  `"…/refused-refused-refused-refused-refused-loaded-loaded-loaded"`. The two symlink cases (6 and 7) loaded, and the
  other five were already refused. This is exactly what `round-4-fixes.md` and the commit body state. The last URL,
  `@ocelle/elements/dist/ok.js`, must load, which is the positive control. So a server that refuses everything, or a
  probe that fails to run, cannot pass the test. The secret files hold valid modules (`export {};`), so "refused" can
  only mean the server refused them.
- **The focused fix-4 replay** in `tdd-check.json` (the tests of `39168069` on the fix-4 base `2865de32`) is red with
  this same assertion (`:1060`, the line on HEAD), and `check-red-fix-4.log` replays the recorded red.
- **No weakening.** `git diff 0f0025f4..HEAD -- gates/test` gives 49 lines added and 2 removed. The 2 removed lines
  are the two import lines, each widened to import `realpathSync` and `servedFile`. The red browser test is unchanged.
- **No vacuous assertions.** The new tests assert whole arrays or exact values. None has `skip`, `only`, a conditional
  assertion or an assertion on a mock.
- **Mutation.** I ran `pnpm run gate:mutation -- --base 4009aca211b9f5beae2d6c72ae6746de205c8641 --files <entry>`
  on the two CI shards that cover the changed lines (`--plan`: `gates/bin/install-check.ts:31-60` and `:61-90`). I
  ran one shard at a time, with nothing else running. As in the fix note, `OCELLE_CHROMIUM_PATH` was unset and
  `PLAYWRIGHT_BROWSERS_PATH` pointed to a scratch directory that maps revision 1248 to the installed 1243:
  - `:31-60`: **exit 0, 396 s** (CI limit 600 s). "15 mutants on the changed lines of 1 file, none survived; 0
    timeouts, 1 compile error, 0 zero-mutant entries; 3 equivalent records". The three records (`:35`, `:38`, `:40`,
    Content-Type literals) were accepted in earlier rounds and are unchanged.
  - `:61-90`: **exit 0, 304 s** (CI limit 600 s). "34 mutants on the changed lines of 1 file, none survived; 4
    timeouts, 9 compile errors, 0 zero-mutant entries; 1 equivalent record". The record at `:88` is the Playwright
    `urlMatches` record accepted in round 3. The `:78` `?? ""` mutant did not appear as NoCoverage. The timeouts and
    compile errors are reports only (R5-03).
  - The shard `:1-30` holds only the import changes at `:11` and `:15`, so I did not run it.

## Checks run

Run locally at HEAD `b8d6e372`, whose code equals `39168069` (Node 22):

| Check | Result |
|---|---|
| vitest `gates`: `gates/test/install-check.test.ts` | 92 passed, 98 s |
| vitest `gates-integration`: `gates/test/integration/install-check.test.ts` | 3 passed, 4 s |
| red test at `0f0025f4` (temporary worktree) | fails as described in *Test quality* |
| `gate:typecheck` | exit 0, 23 s |
| `gate:lint` | 797 files, no finding, 92 s |
| `gate:test-lint` | 600 files, no finding, 13 s |
| `gate:sandbox-paths` | 7715 tracked files, none holds a sandbox path |
| `gate:signoff -- --range 4009aca2..HEAD` | 1 finding in 55 commits, `f44991a3` from main (R5-05) |
| `gate:mutation`, shard `:31-60` | exit 0, 396 s |
| `gate:mutation`, shard `:61-90` | exit 0, 304 s |
| `gate:plants -- --affected 4009aca2… --list` | exit 0; `note: affected: every plant, by .github/workflows/visual-capture.yml (not mapped)`; 408 of 408 selected, the same selection as `plants.md` (R5-04) |
| vitest `gates-integration`: `visual-capture.test.ts` "writes nothing on an unchanged tree" | fails with `baselines: could not run: no container engine (docker or podman) is available`. There is a docker client but no daemon socket. This is an environment fact. |

- **Plants.** `plants.md` has base `4009aca2…`, equal to `base.sha`. Its recorded exit 2 has the standing cause, 46
  visual plants not run for want of a container engine, accepted by "CI decides the plants". I did not judge the
  plants.
- **TDD check.** `tdd-check.json` (head `39168069`) is `fail`. I decided each problem:
  1. *"final tests on base: expected assertion failures did not match replayed failures."* This is the same problem
     string as the round 3 check, which round 3 accepted (`check-final-tests-on-base.log`, head `36825e62`). The
     cause is structural. At base the final file fails on tests that are not in the expected red set: fix round 1's
     leak test, accepted without a red commit by `operator-leak-red-decision.md`, the rewritten provenance assertion
     (`operator-tdd-decision.md`), and now the five `servedFile` unit tests (R5-02). The fix-4 red adds its own
     assertion to the expected set, and its focused replay is red and consistent. It does not change the class of this
     problem. Covered by the recorded decisions.
  2. *"final tests on scaffold: expected assertion test or source missing or ambiguous in the replay."* The problem
     string is unchanged since `operator-tdd-decision.md`. Its cause is the rewritten red assertion of `fe66ed8c`,
     whose source text no longer matches the red one. The fix-4 red does not touch it. Covered.
  3. *"final tests on HEAD: unchanged assertion in gates/test/integration/visual-capture.test.ts:53 … code: 2."* I
     reproduced it: the only cause is the missing container engine. `operator-env-head-decision.md` accepts exactly
     this failure, with CI on the pushed head as the proof. Covered. The HEAD run selected no other failing test.
  - The check has no `deferred_ci` entry.
- **Tasks.** T086 to T088 are ticked, and their work is present. T057 stays open (R5-06).
- **Constitution.**
  - No element changed, and the strict CSP is unchanged.
  - The new tests use only a 127.0.0.1 server and local files, with no network.
  - The new commits are signed off.
- **Not run locally.** The full unit suite, Visual regression, Accessibility, Storybook, the plants run and the
  Release dry run. No CI has run on these commits: they are pushed only on the operator's go.

### Still to show in CI and SonarCloud on the pushed head

- The required **Unit tests** check is green, including `gates/test/install-check.test.ts` and
  `gates/test/integration/visual-capture.test.ts`. This is the proof that `operator-env-head-decision.md` names.
- **Visual regression** and **Accessibility** are green (`operator-env-head-decision.md`).
- The **Mutation** shards `gates/bin/install-check.ts:31-60` and `:61-90` are green, each within the 10-minute limit
  (here 396 s and 304 s).
- **Plants** are green ("CI decides the plants"), and **Sign-off** is green over the PR range.
- **SonarCloud:**
  - the two tssecurity:S2083 Path Traversal issues and the S6549 Filesystem Oracle issue at
    `gates/bin/install-check.ts` (formerly `:59-60`) are closed, or are reported fixed by the new `servedFile` check;
  - the operator has marked typescript:S4790 at `gates/test/install-check-fixtures.ts:141` Safe (O4-02);
  - the quality gate of the pull request passes.

  If Sonar's taint analysis does not accept the `realpath` + `startsWith` sanitiser across the function boundary,
  the issue goes back to the operator.
- **Release dry run** is green, which closes T057 (R5-06).

## Earlier findings

- **O4-01 (blocking): resolved.**
  - `servedFile` serves only a regular file whose real path lies inside `realpath(root)/@ocelle/`, with the trailing
    separator. Everything else gets 404 with the policy header, and nothing is read
    (`gates/bin/install-check.ts:50-55`, `:70-73`).
  - The red commit `0f0025f4` is recorded as `fix-4` in `red-commits` and replays red for the right reason: only the
    two symlink cases were served. It is green on HEAD.
  - The case list of T086 is covered:
    - an encoded separator and a doubled separator: browser test, already 404 at red, as the fix note states;
    - a `..` after normalisation: the browser test for the reachable forms and the unit tests for raw paths;
    - a symlink inside `@ocelle/` pointing outside it: browser test (red) and unit tests.
  - The mutation gate is green on both shards.
- **O4-02 (note): recorded.** There is no code change, as T088 says: `install-check-fixtures.ts:141` is unchanged.
  The operator marks S4790 Safe in SonarCloud, which is listed above.
