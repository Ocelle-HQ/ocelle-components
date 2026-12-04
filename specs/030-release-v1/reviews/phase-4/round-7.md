---
phase: 4
round: 7
verdict: approved
base: 4009aca211b9f5beae2d6c72ae6746de205c8641
head: 19784f7b4c406df980e10850e83a0c92074e3359
tdd_check: fail
---

# Phase 4 review, round 7

The change since round 5 (approved, head `b8d6e372`, code equal to `39168069`) is the fix of operator round 6
(`round-6.md`, O6-01 blocking, O6-02 note):
- `59fe3761`: T089 to T091, and the map design in `contracts/install-check.md` (Steps) and `research.md` R-11;
- `cc1c0762`: the red commit, recorded by `red.sh 4 fix-6` (`red-commits`, `red-fix-6.log`); test file only;
- `19784f7b`: the fix. `servedFile(root, path)` becomes `servedFiles(root): Map<string, string>`, the handler looks
  the path up in the map, the five `servedFile` unit cases are rewritten against it, five unit cases are added,
  T089 to T091 are ticked, and `round-6-fixes.md` is added.

`git diff 39168069..HEAD --stat` touches code only in `gates/bin/install-check.ts` and
`gates/test/install-check.test.ts`. Everything else is under `specs/030-release-v1/`. The only uncommitted files are
the regenerated `tdd-check.json` and its `check-*.log` files in this directory. I commit them with this review.

The standing decisions still apply, and I do not reopen them:
- the Sigstore host;
- "CI decides the plants";
- `operator-tdd-decision.md`;
- `operator-leak-red-decision.md`;
- `operator-fold-decision.md`;
- `operator-env-head-decision.md`.

O6-01 is resolved in the code. Whether SonarCloud agrees can only be shown by its next analysis (see *Still to show*).
I find no blocking finding.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R7-01 | note | `gates/bin/install-check.ts:90` | A file in the map that is removed or made unreadable after the server starts now makes `readFileSync(file)` throw inside the request listener. Node reports that as an uncaught exception, so the check process fails instead of answering 404. Before, a removal before the request gave 404, and only the check-then-read window threw. The fix note lists this change (item 2). It cannot happen during a check: the tree is a fresh install that the gate owns, nothing writes to it while the server runs (R-11), and the page cannot write files. A read error (item 3) already threw before this change. So this is not a defect of this phase. | None for this phase. For later hardening: wrap the read in `try`/`catch` and answer 404 on error. That does not bring the request path back to the filesystem. |
| R7-02 | note | `gates/bin/install-check.ts:58-67` | The walk stops cycles: a directory already on `chain` is not entered again. It does not stop aliases that are not cycles, so each acyclic directory symlink inside `@ocelle/` adds a copy of its subtree under a new key. A chain of such links could make the map grow combinatorially. I probed two directories that link to each other, plus a link to `@ocelle` itself. The result was finite and right: `@ocelle/a/f.js`, `@ocelle/a/x/g.js`, `@ocelle/b/g.js`, `@ocelle/b/y/f.js`, and the link to `@ocelle` was left out because its real path is `base` itself. An npm install has no directory symlinks inside a package, so this is not reachable in practice. | None. |
| R7-03 | note | `gates/bin/install-check.ts:55-56` | `base` is `realpath(root)/@ocelle`, and `@ocelle` itself is not resolved. If `<root>/@ocelle` were a symlink (an install layout like pnpm's, which npm does not use), every entry's real path would lie outside `base`, and the map would be empty. I probed this: `[]`. Round 4's `servedFile` used the same prefix, so this is unchanged. The release job runs `npm` in a fresh project on `ubuntu-24.04` (`.github/workflows/release.yml:107`). | None. |
| R7-04 | note | `gates/bin/install-check.ts:85`, `:65` | Keys are `/`-separated. The lookup key is `normalize(...)` of the URL path, which uses `\` on Windows, so on Windows every lookup would miss and every asset would answer 404. The server ran on Linux only before this change as well (the release job). | None, unless the install check is ever run on Windows. |
| R7-05 | note | `gate:signoff -- --range 4009aca2..HEAD` | 1 finding in 60 commits: `f44991a3`, a commit from main, as round 5 R5-05 records. | None. |
| R7-06 | note | `specs/030-release-v1/tasks.md` T057 | Still open on purpose: it needs the Release dry run on the pull request (R5-06). | Close it from CI on the pull request. |

## Security of the O6-01 fix

**(1) No request-derived string reaches the filesystem.** I traced `path` through the handler at `:83-91`:
- `:85`: `path` is built from `request.url` by `new URL`, `normalize` and `slice`. All of these work on strings only.
- `:87`: `files.get(path)` is a lookup in a `Map` that was built before the server listened (`:82`). It returns a
  value that the walk produced, or `undefined`.
- `:88`: `path === pagePath` is a string comparison. The page is answered from memory.
- `:89`: a missing key answers 404 with the policy header.
- `:90`: `extname(path)` is a string function and only chooses the Content-Type. `readFileSync(file)` receives the map
  value only.

The request path reaches no `join`, `resolve`, `existsSync`, `realpathSync`, `statSync` or `readFileSync`. The only
`resolve` left in the file is at `:185`, for `--from-tarballs`, which is not request data. This removes round 5's
existence oracle and its check-then-read race (R5-01). The read-after-start case is R7-01.

**(2) Confinement and loops in the walk (`:52-71`).**
- **Root without `@ocelle/`, or no root at all.** `existsSync(join(root, "@ocelle"))` comes before `realpathSync(root)`,
  so the result is an empty map, not a throw. A unit test checks the exact map. The browser test "closes the server
  when it cannot" still passes.
- **Symlinked root.** `base` uses `realpathSync(root)`. A unit test checks that a symlinked root gives the same real
  path.
- **Links out of `@ocelle/`, and the sibling `@ocelle-other`.** Every entry's real path must start with
  `${base}${sep}`, with the trailing separator, so `@ocelle-other` and a link to `@ocelle` itself (`base`) are left
  out. A unit test covers a file link out, a directory link out and a link into the sibling. The T086 browser test
  covers the case end to end.
- **Dangling symlink, and a symlink to itself.** `existsSync` follows links and is false for both (ENOENT, ELOOP),
  so the entry is skipped before `realpathSync`. Each has a unit test that checks the exact key list.
- **Directory loop.** `chain` holds the real directories on the current descent. A directory whose real path is
  already on it is not entered. The loop back to the parent has a unit test (exact key list) and the red browser
  test. Walking `real` instead of `entry` keeps `readdirSync` on resolved paths.
- **FIFOs and devices.** `statSync` does not open the file. An entry that is neither a file nor a directory is
  skipped, and a device link would lie outside `base` anyway. The named-pipe case has a unit test.
- **Files under an in-tree directory symlink** are keyed by the link path, with the real target as the value. The
  contract (`contracts/install-check.md`, Steps) maps "each request path `@ocelle/<package>/<file>`" to "the real path
  of each regular file whose real path lies inside it". It forbids only links that lead out, dangling links and loops.
  Round 5 accepted the same aliasing for a file symlink, and `servedFile` served this case before. So it is intended
  and unchanged. A unit test pins it.
- **What reaches `readdirSync`/`realpathSync`/`statSync`.** Only `root` (an argument of `browserCheck`, the gate's own
  install directory) and names that `readdirSync` returned, all at start. None of them is request data.

**(6) SonarCloud.** The value read at `:90` is created by the server at start, and the request only selects among
those values through `Map.get`. Taint analysers, Sonar's included, normally do not carry taint from a `Map` key to
the value it returns. So S2083 at the read and S6549 should both close: no `existsSync` receives request data now.
Two things stay uncertain until the next analysis of a pushed head:
- whether Sonar's engine models `Map.get` as returning data tainted by its key. If it does, it would still report
  the flow to `readFileSync`, and that would go back to the operator, since no code can then avoid it short of
  serving from memory;
- whether the open issues close as "fixed", or need a reviewer's status once their lines have moved.

O6-02 (S4790, S4036) is the operator's to mark (T091). The code is unchanged: `install-check-fixtures.ts:141`,
`release-readiness.ts:71`.

## Test quality

- **Red for the right reason.** I put `cc1c0762` in a temporary worktree (now removed) and ran only the new test. It
  fails with expected `http://report.invalid/refused-refused-loaded`, received `…/loaded-loaded-loaded`. Both loop
  paths were served, and the file by its own path was served too, which is the positive control. That is missing
  behaviour, not a setup error, and it matches `round-6-fixes.md`. `tdd-check.json` replays it: the fix-6 red is red
  on this assertion, and the final tests on the fix-6 base `59fe3761` are red on the same assertion (`:1112`).
- **No weakening.**
  - `git diff cc1c0762..HEAD -- gates/test` touches only the `servedFiles` block and the imports. The red browser
    test is unchanged.
  - `git diff 39168069..HEAD -- gates/test/install-check.test.ts` shows each of the five round-5 cases (symlinked
    root; missing, directory, outside and sibling; `..`; links out and to the sibling; alias) with the same paths
    and the same expected values. Only the call changed, from `servedFile(root, p)` to `servedFiles(root).get(p)`.
  - The `..` cases can no longer fail on their own, because no key holds `..`. The new exact-map case
    (`[["@ocelle/elements/ok.js", <real>]]` on the same fixture) makes the key set strict, so a wrongly added key
    still fails.
  - The T086 browser test is unchanged since `39168069`.
- **The new cases** assert exact values or exact key lists:
  - the exact map, and an empty map for a root without `@ocelle/` and for a root that does not exist;
  - a file under a directory symlink;
  - a dangling symlink;
  - a self-link plus a parent loop;
  - a FIFO.

  None has `skip`, `only`, a conditional assertion or an assertion on a mock. The `mkfifo` call in the FIFO case is
  a Linux/macOS tool, the same as the CI runners.
- **Mutation.** I ran `pnpm run gate:mutation -- --base 4009aca211b9f5beae2d6c72ae6746de205c8641 --files <entry>`, one
  shard at a time, after the tdd-check, with nothing else running. `OCELLE_CHROMIUM_PATH` was unset, and a scratch
  `PLAYWRIGHT_BROWSERS_PATH` mapped revision 1248 onto the installed 1243, as in `round-4-fixes.md`.
  - `gates/bin/install-check.ts:31-60`: **exit 0, 366 s** (CI limit 600 s). "11 mutants on the changed lines of 1
    file, none survived; 0 timeouts, 0 compile errors, 0 zero-mutant entries; 3 equivalent records". The records at
    `:35`, `:38` and `:40` (Content-Type literals) are unchanged and were accepted earlier.
  - `gates/bin/install-check.ts:61-90`: **exit 0, 303 s** (CI limit 600 s). "34 mutants on the changed lines of 1
    file, none survived; 5 timeouts, 5 compile errors, 0 zero-mutant entries; 0 equivalent records".
    - Three of the timeouts are the loop guard at `:66` (`true`, `||`, `[]` for the chain). Without the guard the
      walk does not end on the loop fixtures, so the timeout is the detection.
    - The other two timeouts (`:85`, `:88` string literals) and the five compile errors (`:88-89`, TypeScript
      narrowing on `file`, as R5-03) are reports.
    - The Playwright `urlMatches` record moved to `:105`, outside this shard.
  - The fix note's times were 371 s and 325 s. Both shards stay well under CI's 10-minute limit.

## Checks run

Run locally at HEAD `19784f7b` (Node 22):

| Check | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 4` | status `fail`, 26 min 49 s; problems decided below |
| vitest `gates`: `gates/test/install-check.test.ts` | 98 passed, 98 s |
| vitest `gates-integration`: `gates/test/integration/install-check.test.ts` | 3 passed, 4 s |
| red test at `cc1c0762` (temporary worktree) | fails as described in *Test quality* |
| `servedFiles` probe (mutual directory links, link to `@ocelle`, symlinked `@ocelle`) | finite and confined (R7-02, R7-03) |
| `gate:typecheck` | exit 0, 21 s |
| `gate:lint` | 797 files, no finding, 78 s |
| `gate:test-lint` | 600 files, no finding, 11 s |
| `gate:sandbox-paths` | 7721 tracked files, none holds a sandbox path |
| `gate:signoff -- --range 4009aca2..HEAD` | 1 finding in 60 commits, `f44991a3` from main (R7-05) |
| `gate:mutation`, shard `:31-60` | exit 0, 366 s |
| `gate:mutation`, shard `:61-90` | exit 0, 303 s |
| `gate:plants -- --affected 4009aca2… --list` | exit 0; `note: affected: every plant, by .github/workflows/visual-capture.yml (not mapped)`, the same selection (every plant) as `plants.md` and round 5 R5-04 |

- **Plants.** `plants.md` has base `4009aca2…`, equal to `base.sha`. Its exit 2 has the standing cause, the visual
  plants that cannot run without a container engine, accepted by "CI decides the plants". This fix adds no plant
  and changes no selection. I did not judge the plants.
- **TDD check** (`tdd-check.json`, head `19784f7b`, no `deferred_ci`). I decided each problem:
  1. *"final tests on base: expected assertion failures did not match replayed failures."* The problem string is the
     same as in rounds 3 and 5. The cause is structural. At base, the final file fails on tests outside the expected
     red set: the leak test (`operator-leak-red-decision.md`), the rewritten provenance assertion
     (`operator-tdd-decision.md`), the `servedFile`/`servedFiles` unit cases (R5-02 and O6-01, which no browser test
     can make red), and the import of `servedFiles`, which does not exist at base. The fix-6 red adds one assertion to
     the expected set, and its focused replay is red and consistent. The class of the problem does not change.
     **Covered.**
  2. *"final tests on scaffold: expected assertion test or source missing or ambiguous in the replay."* Unchanged
     since `operator-tdd-decision.md`: its cause is the rewritten red assertion of `fe66ed8c`. **Covered.**
  3. *"final tests on HEAD: non-assertion error in gates/test/integration/axe.test.ts …"*
     - This is the axe test's 600 s timeout under the load of the full selection, the first failure that
       `operator-env-head-decision.md` names.
     - The check reports the first problem only. The other failure the decision names (`visual-capture.test.ts:53`,
       no container engine) has the same environment cause.
     - Since `39168069`, whose HEAD run had no other failure, the only code change is in
       `gates/bin/install-check.ts` and its unit test file. Both of those pass here (98 and 3).
     - **Covered**: CI on the pushed head is the proof.
- **Tasks.** T089 to T091 are ticked, and their work is present:
  - T089: the list of behaviour changes in the fix note, and the single red;
  - T090: `servedFiles`, the lookup, and the rewritten and new cases. No `Stryker disable` record was needed or
    removed;
  - T091: no code change for O6-02; the mutation times are recorded.

  T057 stays open (R7-06). Nothing outside this phase changed.
- **Constitution.**
  - No element, CSP or token changed. The strict policy header is still on every response, the 404 included.
  - The tests use only a 127.0.0.1 server and local files.
  - The commits are signed off.
- **Not run locally.** The full unit suite, Visual regression, Accessibility, Storybook, the plants and the Release
  dry run. No CI has run on these commits.

### Still to show in CI and SonarCloud once the pull request runs

PR #121 conflicts with main, and the operator holds the merge of main. Once CI runs on the pushed head:
- The required **Unit tests** check is green. It must include `gates/test/install-check.test.ts` (98 tests,
  including the fix-6 red test) and `gates/test/integration/visual-capture.test.ts`, as `operator-env-head-decision.md`
  requires.
- **Accessibility** is green (the axe test that times out here) and **Visual regression** is green
  (`operator-env-head-decision.md`).
- The **Mutation** shards `gates/bin/install-check.ts:31-60` and `:61-90` are green, each within the 10-minute limit
  (here 366 s and 303 s). This includes the `:1-30` shard of the import change at `:11`, which the fix note ran (322 s).
- **Plants** are green ("CI decides the plants"), **Sign-off** is green over the PR range, and the **Release dry run**
  is green, which closes T057.
- **SonarCloud:**
  - tssecurity:S2083 (formerly `:73`) and tssecurity:S6549 (formerly `:52`) in `gates/bin/install-check.ts` are
    closed, and no new tssecurity issue opens at `:87` or `:90`;
  - the operator has marked typescript:S4790 (`install-check-fixtures.ts:141`) and typescript:S4036
    (`release-readiness.ts:71`) (O6-02);
  - the Security Rating on New Code is A, and the quality gate passes.

  If Sonar still reports a flow from the request into `readFileSync` through `Map.get`, the issue goes back to the
  operator (see *(6) SonarCloud*).

## Earlier findings

Round 6 is an operator round:
- **O6-01 (blocking): resolved in the code.**
  - The map is built once in `browserCheck` before `listen` (`:82`), and each request is a `Map` lookup (`:87`). The
    server reads only map values (`:90`). The walk leaves out links that lead out, dangling links, self-links,
    directory loops and non-regular files (`:58-67`).
  - The behaviour change that is observable (loop paths, which are now 404) came with a red commit, `fix-6`
    (`cc1c0762`, in `red-commits`). It replays red for the right reason and is green on HEAD.
  - The change that is not observable (a snapshot taken at start) is stated and argued in the fix note (R7-01).
  - Every `servedFile` case is kept with the same expectations, and the T086 browser test is unchanged.
  - The contract and R-11 describe the design.
  - That SonarCloud accepts the fix remains to be shown by its next analysis (above).
- **O6-02 (note): recorded.** No code change (T091). The operator marks S4790 and S4036 in SonarCloud.
