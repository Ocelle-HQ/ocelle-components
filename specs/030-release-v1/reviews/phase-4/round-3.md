---
phase: 4
round: 3
verdict: approved
base: 4009aca211b9f5beae2d6c72ae6746de205c8641
head: 6d56c2747aed8522a93533ba40ed808f47fb9b21
tdd_check: fail
---

# Phase 4 review, round 3

Change under review: `git diff 4009aca2..6d56c274`. Since round 2 (`c2228737`), there are two commits:
- `8a86a9e0`: the operator decision on R2-02 (`operator-leak-red-decision.md`);
- `6d56c274`: fix round 2. It changes two comments in `gates/bin/install-check.ts`, adds 55 lines to
  `gates/test/install-check.test.ts` and adds `round-2-fixes.md`.

The only uncommitted files are the untracked `red-phase.log` files of phases 1 to 3. They do not belong to this phase,
and I left them alone. As instructed, this review commits only `round-3.md`.

The standing decisions still apply, and I do not reopen them:
- the Sigstore host;
- "CI decides the plants";
- the plant format;
- the accepted `tdd-check` `fail` (`operator-tdd-decision.md`);
- the accepted red evidence of the leak test (`operator-leak-red-decision.md`).

Both blocking findings of round 2 are resolved, and I find no new one.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R3-01 | note | `specs/030-release-v1/reviews/phase-4/round-2-fixes.md` § "Hand checks of the new tests" | The fixer applied the three hand mutations together and saw the three new tests fail. That does not show that each test kills its own mutant. I re-ran them one at a time (see *Test quality*), and each test fails on its own mutant. | None. |
| R3-02 | note | `specs/030-release-v1/tasks.md`, T057 | T057 stays open on purpose: its "Release dry run" step needs a pull request. This is as in round 2. | None for this phase. The step must be closed before the mission is accepted. |

## Test quality

- **No red step for fix round 2.** I accept this. The fix changes no behaviour: the only changes in
  `gates/bin/install-check.ts` are comments, one record removed and one reason rewritten
  (`git diff c2228737..6d56c274 -- gates/bin`). The three new tests pin behaviour that the reviewed code already had.
  They are stronger tests, which the skill accepts in the fix commit. To check that each one can fail, I made each hand
  mutation alone, ran only the matching test, and restored the file with `git checkout` before the next step:
  - `?? "application/octet-stream"` → `?? ""` (`gates/bin/install-check.ts:60`): "serves a file of a type it does not
    know…" fails (`expected { … } to deeply equal { defined: true, violations: [], … }`).
  - `route.abort()` → `route.continue()` (`:78`): "aborts a request off the page's origin…" fails
    (`expected 1 to be +0`; the second server got the hit).
  - The peer message back to `JSON.stringify(declared).replace(/^"|"$/g, "")` (`gates/lib/install-check.ts:347`):
    "names a declared peer that is a string as it is…" fails. The 16 other peer tests pass.
- **The new tests.**
  - The unknown-type test uses a `.css` control (`padding-top: 3px`), which must apply, and it reads the computed style,
    not the `load` event. So a page that refuses every stylesheet cannot pass it.
  - The test asserts the whole report.
  - The navigation test asserts the exact `requests` list and a hit count of 0, and it closes the second server in
    `cleanups`.
  - The peer test asserts the whole finding line.
  - None has a conditional assertion, `skip` or `only`.
- **No weakening.** `git diff c2228737..HEAD --numstat -- gates/test` gives 55 lines added and 0 removed.
- **Leak test (R2-02).** My run against the pre-fix bin in round 2 stands as its red evidence, by the operator decision.
  The test passes on HEAD.
- **Mutation.** I ran `pnpm run gate:mutation -- --base 4009aca2 --files gates/lib/install-check.ts,gates/bin/install-check.ts`
  detached with `setsid nohup`.
  - The first attempt used the committed `concurrency` 8. The kernel killed a process for lack of memory, so I stopped
    that run and discarded it.
  - The second run used `concurrency` 4 in both Stryker configs, and I reverted that change afterwards. It is not
    committed, and `git status` shows neither config as changed.
  - It exited 0 and printed "mutation: 812 mutants on the changed lines of 2 files, none survived; 12 timeouts, 284
    compile errors, 0 zero-mutant entries; 49 equivalent records". This matches the fixer's run.
  - `reports/mutation/mutation.json`:
    - library: 393 killed, 8 timeouts, 273 compile errors, 17 ignored;
    - bin: 42 killed, 4 timeouts, 11 compile errors, 64 ignored.
  - On `gates/bin/install-check.ts:60`, the `StringLiteral ""`, `LogicalOperator` and `ObjectLiteral` mutants are
    **Killed**. The false record is gone.
  - On `:77`, the `route` pattern's `StringLiteral ""` is Ignored under the corrected record. Its reason is now the
    Playwright `urlMatches` reason, which I confirmed in round 2. I accept it.
  - The other 48 records are those I accepted in round 2.
  - Timeouts and compile errors are reports only.

## Checks run

Run locally on `6d56c274` (Node 22):

| Check | Result |
|---|---|
| `gate:typecheck` | no type error |
| `gate:lint` | 782 files, no finding |
| `gate:test-lint` | 588 files, no finding |
| `gate:signoff -- --range 4009aca2..HEAD` | 13 commits, no finding |
| `gate:sandbox-paths` | 7238 tracked files, none |
| `gate:release-workflow` | 8 files against 28 rules, no finding |
| `gate:release-readiness` | ready (17/17 rows, 0 secrets, version 1.0.0) |
| `gate:pins` | 5 manifests, no finding |
| `gate:config-copies` | identical |
| vitest (mutation config): `install-check.test.ts`, `governance.test.ts` | 2 files, 95 passed |
| vitest `gates-integration`: `integration/install-check.test.ts` | 1 file, 3 passed |
| `gate:mutation -- --base 4009aca2 --files gates/lib/install-check.ts,gates/bin/install-check.ts` | exit 0, see *Test quality* |
| Three hand mutations, one at a time | each new test fails on its own mutant, see *Test quality* |
| `gate:plants -- --affected 4009aca2… --list` | `note: affected: every plant, by THIRD_PARTY_NOTICES (not mapped)`; 408 of 408 selected, the same as `plants.md` |

- **Plants.**
  - `plants.md` has base `4009aca2…`, equal to `base.sha`, and records exit 2.
  - The orchestrator re-ran `gate:plants -- --affected 4009aca2` on `6d56c274`. It exited 2: 362 plants were judged
    with no problem line, and 46 visual plants were not run for want of a container engine.
  - The standing "CI decides the plants" decision accepts that, so it is not a finding. I did not judge the plants again.
- **TDD check.**
  - `tdd-check.json` (head `36825e62`) reports `fail`. Its only cause is the rewritten red provenance-order assertion,
    which the operator accepted. So it is not a finding.
  - Phases 1, 2 and 3 were approved with the same status under their operator decisions.
  - It has no `deferred_ci` entry.
  - I did not re-run it, because this review commits only its own file. Fix round 2 adds no red commit and changes no
    red evidence, so the outcome cannot change.
- **Not run locally.** The full unit suite, visual, axe, Storybook, pack and the "Release dry run" workflow. No CI run
  is cited, because this session cannot read GitHub.
- **Tasks.** T049 to T056 are ticked and present. T057 stays open on purpose (R3-02).
- **Constitution.**
  - No element changed.
  - The browser load keeps the strict CSP plus `font-src 'self'`.
  - The new tests use only `127.0.0.1` servers and local files; there is no network.
  - Every commit is signed off.

## Earlier findings

- **R2-01 (blocking): resolved.**
  - The false record on `?? "application/octet-stream"` is removed (`gates/bin/install-check.ts:60`).
  - The new Chromium test kills the `""` mutant. The gate reports it as Killed, and my hand mutation confirms it.
  - The gate on both files exits 0 with no survivor, so R1-01's requirement is met.
- **R2-02 (blocking): resolved by operator decision.**
  - `operator-leak-red-decision.md` (`8a86a9e0`) accepts my round 2 run against the pre-fix bin as the leak test's red
    evidence.
  - No history was rewritten, and `red-commits` is unchanged. This follows the decision.
- **R2-03 (note): done.**
  - The record now gives Playwright's reason (`:76`).
  - The optional navigation test was added, and it fails when the route lets the request through.
- **R2-04 (note): done.** The string-peer message is pinned, and the test fails on the old form.
- **R2-05 (note): no change, as asked.**
