---
phase: 4
round: 2
verdict: changes_requested
base: 4009aca211b9f5beae2d6c72ae6746de205c8641
head: c6b9fb925c4de2af607db91c03055ba1865149f2
tdd_check: fail
---

# Phase 4 review, round 2

Change under review: `git diff 4009aca2..c6b9fb92`. Since round 1 (`3a1c1895`), the commits are:
- review round 1 `75744414`;
- tests `fcfad63f` (only `gates/test/install-check.test.ts`);
- fix `c6b9fb92` (both code files, the test file, `red-fix-1.log`, `replaced-tests.md`, `round-1-fixes.md`).

The only uncommitted files are the untracked `red-phase.log` files of phases 1 to 3. They do not belong to this phase,
and I left them alone. As instructed, this review commits only `round-2.md`.

The standing decisions still apply, and I do not reopen them:
- the Sigstore host;
- "CI decides the plants";
- the plant format;
- the accepted `tdd-check` `fail` (`operator-tdd-decision.md`).

The fix resolves almost all of round 1:
- the mutation gate runs on both files and exits 0;
- the new tests are strict and cover the gaps I listed.

Two problems remain, and each blocks:
- one equivalent-mutant record has a false reason, and its mutant can be killed;
- one behaviour fix (the server leak when the Chromium launch fails) came with no red step.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | `gates/bin/install-check.ts:60-61` | The record on `?? "application/octet-stream"` says: "Chromium refuses a module script or a stylesheet served as either type". For stylesheets that is false. The fix's own `.css` record (`:38-39`) says the opposite, and I checked both in Chromium. The probe is a page under the same CSP, with one stylesheet and one module script served with a given Content-Type. **Stylesheet:** served as `""`, it is applied (`margin-top: 7px`); served as `application/octet-stream`, it is refused (`0px`). **Module script:** refused with either type. **Page:** an empty type is sniffed as `text/html`. So the mutant `"application/octet-stream"` → `""` is not equivalent. A stylesheet whose path has no known extension is refused by the code and applied by the mutant. It can reach the page through an `@import` in `tokens.css`/`base.css` or a `<link>` the browser build adds (`style-src 'self'` allows both). A test built like "the token and base stylesheets apply before the browser build runs" would kill it. The gate reports it as `Ignored`, so this is a survivor hidden by a record that is not valid. This is R1-01's "every mutant left in the file's other lines must be killed or recorded as equivalent", not yet met. | Either kill the mutant with a test (for example: a stylesheet without a `.css` extension, loaded by `@import`, is refused), or change the fallback so that the claim becomes true (for example, answer 404 for an extension not in `types`). Then remove or correct the record and re-run the gate on both files. |
| R2-02 | blocking | `gates/bin/install-check.ts:66-67`, `:102-108`; `gates/test/install-check.test.ts` "launches the Chromium OCELLE_CHROMIUM_PATH names, and closes the server when it cannot" | Before the fix, the server leaked when `chromium.launch` threw. The fix moves the launch inside the `try`, so now the server closes. That is a behaviour change (`round-1-fixes.md` itself says "Before, it leaked"). Its test was committed in the same commit as the fix, and `red-commits` has no `fix-1` entry. I ran the HEAD test file against the pre-fix bin (`3a1c1895`'s `gates/bin/install-check.ts`, temporary worktree, since removed). The test fails there: `expected [ 'TCPServerWrap' ] to deeply equal []` at `:991`. So it was a red test, and it was never recorded as one. Principle VIII says "Every behaviour change is test-driven, red first"; the skill asks for "a behavioural fix came with a red test (`red-commits` has a `fix-<round>` entry)". The other new Chromium tests ("serves only the files…", stylesheets, late inline style) pass on the pre-fix code, and I accept them without a red step. | Give the leak fix its red step. One way: a commit that restores the launch before the `try`; then the test alone, recorded by `red.sh 4 fix-2`; then the fix again. The other way: an operator decision in this phase directory that accepts the missing red step, as in the earlier phases. |
| R2-03 | note | `gates/bin/install-check.ts:77-78` | The record on `route("**/*")` says Chromium "blocks every load off the origin itself" under `default-src 'none'`. That is false for navigations. I checked with a probe whose module script sets `location.href` to a second 127.0.0.1 server on another port. When the route matches nothing (`"http://never.invalid/**"`), the navigation reaches that server (1 hit). With `"**/*"` it is aborted (0 hits). The mutant is still equivalent, for another reason. Playwright 1.64.1's `urlMatches` returns `true` for an empty pattern (`node_modules/.pnpm/playwright-core@1.64.1/…/lib/coreBundle.js:5009-5011`, `if (match === void 0 \|\| match === "") return true`), and the probe gives 0 hits with `""` too. I record the equivalence with that reason, so this does not block. Separately, no test shows that an off-origin request is aborted rather than let through. The contract asks for "every off-origin request aborted and recorded". The one network test loads `https://example.invalid/…`, which fails either way. Stryker makes no mutant of the `? route.abort() : route.continue()` test, so the gate cannot catch this. | Correct the record's reason to the Playwright one. Optional: add a test where the browser build navigates to a second local server, which must get no request. |
| R2-04 | note | `gates/lib/install-check.ts:347` | A declared peer that is a string is now printed as it is. The old code printed it through `JSON.stringify` with the outer quotes cut off. The two differ only for a string that holds a quote, a backslash or a control character. The contract (§ Output) fixes the rule, not the message text, so this is within the contract. No test pins the changed case, so the change was not made red first. | None required. Optional: a test with such a range. |
| R2-05 | note | `gates/bin/install-check.ts:67` | `chromium.launch({ executablePath: OCELLE_CHROMIUM_PATH ?? "" })`. My probes launched this way with the variable unset, and Playwright started its own Chromium, as the fix note says. An empty value behaves as before (it was treated as unset), and a set value is tested. The contract does not name the variable. No behaviour change. | None. |

## Test quality

- **`fcfad63f` was not recorded as red** (`red-fix-1.log`: `"status":"green"`). Round 1 (R1-02) said that tests which
  kill survivors in code that already worked need no red step. I checked each group of tests against that.
  - Options, the reference, provenance URLs, several subjects, the 200-character slice, `admits()`, the non-string peer,
    the registry mode with the fake npm (Story 4 scenario 4 in registry mode, `install-failed` naming, wildcard
    exports, the `--rehearse` guard), and `--rehearse`'s `detail()`, per-package signature, wrong-commit and
    fresh-project tests:
    - all of them pin behaviour that `3a1c1895` already had;
    - none describes a change;
    - I accept them without a red step.
  - The fix commit's `decodeProvenance("null")` test and the empty-cache assertion pin existing behaviour too. I accept
    them.
  - The fix commit's Chromium tests:
    - "stylesheets apply", "late inline style" and "serves only the files…" pass on the pre-fix bin. The pre-fix code's
      throw-and-catch answered 404 for a directory too, through `EISDIR`. I accept them.
    - "closes the server when it cannot" fails on the pre-fix bin, so it needed a red step (R2-02).
- **No weakening.**
  - `git diff 164fc3e2..HEAD -- gates/test` removes only the accepted rewritten provenance-order assertion and three
    import lines, which were widened.
  - `git diff fcfad63f..HEAD -- gates/test` removes only the `calls.push` line, which was widened to record the cache.
  - There is no `skip` or `only`.
  - The `parseReference("[")` cause test catches the error only to assert its `cause`. If nothing is thrown, `error` is
    `undefined` and the assertion fails.
  - Every new test asserts the unit's whole result or finding lines. The handle comparisons assert the process's
    observable state.
- **Mutation.** I ran `pnpm run gate:mutation -- --base 4009aca2 --files gates/lib/install-check.ts,gates/bin/install-check.ts`
  detached, with `concurrency` set to 4 in both Stryker configs for the run. I reverted that after the run; it is not
  committed.
  - It printed "mutation: 812 mutants on the changed lines of 2 files, none survived; 12 timeouts, 284 compile errors,
    0 zero-mutant entries; 50 equivalent records".
  - Library: 393 killed, 8 timeouts, 273 compile errors, 17 ignored.
  - Bin: 41 killed, 4 timeouts, 11 compile errors, 65 ignored.
  - The timeouts and compile errors are reports only.
- **The 50 records** (14 in the library, 36 in the bin file).
  - **Library records:** I accept each of them:
    - `attestations` placeholder;
    - `namesPackage` anchor;
    - `detail()` `?? ""`;
    - the three `mkdirSync` options;
    - the empty catch;
    - the asset `./` anchor;
    - the five planted values;
    - the `answers` fallback.
  - **Content-Type records, checked in Chromium:**
    - `.html` → `""`: equivalent (sniffed).
    - `.css` → `""`: equivalent (applied).
    - `.woff2` → `""`: fonts are not type-checked, so I accept it.
    - The keys of `types` are not mutated (Stryker's `StringLiteral` mutator skips object keys), so these records cover
      only the values.
  - **`pagePath` → `""`:** equivalent. The server answers `/` and the browser opens `/`.
  - **The octet-stream fallback:** not equivalent (R2-01).
  - **`route("**/*")`:** equivalent for another reason than recorded (R2-03).
  - **The `all` process-boundary records:**
    - on the `addInitScript` and `page.evaluate` code: covered by the named Chromium tests, which pass;
    - on `referencePath` and `run()`'s cleanup: the integration tests run them;
    - they follow the existing style (`gates/lib/story-page.ts`).
- **Acceptance scenarios.** Story 4 scenario 4 in registry mode (round 1's gap) is now tested end to end. The rest is
  as in round 1.

## Checks run

Run locally on `c6b9fb92` (Node 22):

| Check | Result |
|---|---|
| `gate:typecheck` | no type error |
| `gate:lint` | 782 files, no finding |
| `gate:test-lint` | 588 files, no finding |
| `gate:signoff -- --range 4009aca2..HEAD` | 10 commits, no finding |
| `gate:sandbox-paths` | 7235 tracked files, none |
| `gate:release-workflow` | 8 files against 28 rules, no finding |
| `gate:release-readiness` | ready (17/17 rows, 0 secrets, version 1.0.0) |
| `gate:pins`, `gate:config-copies` | no finding / identical |
| vitest (mutation config): `install-check.test.ts`, `governance.test.ts` | 2 files, 92 passed |
| vitest `gates-integration`: `integration/install-check.test.ts` | 1 file, 3 passed |
| `gate:mutation -- --base 4009aca2 --files gates/lib/install-check.ts,gates/bin/install-check.ts` | exit 0, see *Test quality* |
| HEAD test file against the pre-fix bin (temporary worktree) | "closes the server when it cannot" fails, the other new Chromium tests pass (R2-02) |
| Chromium probes (scratch scripts, not committed) | the Content-Type and route results of R2-01 and R2-03 |
| `gate:plants -- --affected 4009aca2… --list` | `note: affected: every plant, by THIRD_PARTY_NOTICES (not mapped)`; 408 of 408 selected, the same as `plants.md` |

- **Plants.**
  - `plants.md` (base equal to `base.sha`, exit 2) was not rewritten for the fix.
  - The orchestrator re-ran `gate:plants -- --affected 4009aca2` on `c6b9fb92`. It exited 2: 362 plants were judged
    with no problem line, and 46 visual plants were not run for want of a container engine. The standing "CI decides
    the plants" decision accepts that.
  - I rely on that run and did not judge the plants again.
- **TDD check.** `tdd-check.json` is still the one for `36825e62`. I did not re-run it, because this review commits
  only its own file, and re-running would rewrite that evidence. Its `fail` comes from the accepted rewrite of the red
  provenance-order assertion. The fix does not touch that red commit or that test, so a re-run would give the same
  status.
- **Tasks.** T049 to T056 are ticked and present. T057 stays open on purpose: its "Release dry run" step needs a pull
  request. No CI run is cited, because this session cannot read GitHub.
- **Constitution.**
  - No element changed.
  - The browser load keeps the strict CSP plus `font-src 'self'`.
  - The new tests use only local servers and fakes; no network.
  - Every commit is signed off.

## Earlier findings

- **R1-01: resolved in part.**
  - Resolved:
    - The page-side functions carry process-boundary records.
    - The gate's initial test run passes on both files.
    - The gate exits 0.
  - Not resolved: the requirement that every other mutant of the file be killed or validly recorded as equivalent. The
    octet-stream fallback record is not valid (R2-01).
- **R1-02: resolved.**
  - Every gap listed in round 1 is killed by a test from `fcfad63f` or `c6b9fb92`, removed by an equivalent rewrite, or
    validly recorded. I checked the rewrites:
    - `failed()`;
    - the single `version`/`specs` expression;
    - `String()` in `ruleOf`;
    - the planted values on their own lines;
    - the catch moved to its own line.

    None changes behaviour.
  - The peer-message rewrite changes behaviour slightly (R2-04).
- **R1-03 (note): left as it is, with a reason.** I accept the reason: Chromium raises `securitypolicyviolation` for
  every CSP block.
- **R1-04 (note): done.** `replaced-tests.md` lists the one replaced test with its old and new assertions and the
  reason.
- **Red step of the fix.**
  - `red.sh 4 fix-1` found `fcfad63f` green, so `red-commits` has no `fix-1` entry. That is right for tests that kill
    survivors.
  - It is not right for the leak fix (R2-02).
