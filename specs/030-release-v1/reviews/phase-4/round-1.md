---
phase: 4
round: 1
verdict: changes_requested
base: 4009aca211b9f5beae2d6c72ae6746de205c8641
head: 3a1c1895b87fcef0e2197d287142df74278f6faa
tdd_check: fail
---

# Phase 4 review, round 1

Change under review: `git diff 4009aca2..3a1c1895`. The commits are:
- scaffold `5e0c5073`;
- red `164fc3e2`, recorded by `red.sh` in `red-commits`;
- green `fe66ed8c`;
- plants `36825e62`;
- tdd-check output `dffd69bb`;
- operator decision `3a1c1895`.

The only uncommitted files are the untracked `reviews/phase-4/red-commits` and `reviews/phase-4/red-phase.log`, written
by `red.sh`. They are this phase's evidence, so they are committed with this review. I checked both: no sandbox path and
no e-mail address. The untracked `red-phase.log` files of phases 1 to 3 are not this phase's, and I left them alone.

The standing decisions apply, and I do not reopen them:
- the Sigstore host (`operator-sigstore-decision.md`);
- "CI decides the plants" (phase-0 `operator-plants-decision.md`), which covers the 46 visual plants that exit 2 for
  want of a container engine;
- the plant format (phase-2 `operator-plant-format-decision.md`);
- the #111 standing acceptance (phase-3 `operator-red-decision.md`). It does not apply here, because no shared data
  changed in this phase.

The behaviour, the tests and the fixtures are sound. The rewritten red test is stricter, and I accept it (see *Test
quality*). The phase fails on mutation testing. The process-boundary file cannot be mutation-tested at all, and the
library file has 81 surviving or uncovered mutants with no equivalent-mutant record.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | `gates/bin/install-check.ts:78-87` | The mutation gate cannot run on this file. `pnpm run gate:mutation -- --base 4009aca2 --files gates/lib/install-check.ts,gates/bin/install-check.ts` exits 2: "Stryker wrote no report (There were failed tests in the initial test run.)". It does so on two runs. Running Stryker directly with `--mutate gates/bin/install-check.ts` names the cause. The initial test run fails "a good browser build defines ocelle-button with no violation and no request off the origin" with `page.evaluate: ReferenceError: stryMutAct_9fa48 is not defined`. The functions given to `addInitScript` (`:78-84`) and `page.evaluate` (`:86`, `:87`) are serialised into Chromium, and Stryker's instrumentation inside them does not exist there. The contract (`contracts/install-check.md`, R-11) puts this file in the mutation gate's scope, so CI's mutation job on this diff would also fail to run. | Keep Stryker's instrumentation out of the browser-side functions. The repository's pattern is in `gates/lib/story-page.ts:266-513`: a `Stryker disable next-line all: process boundary, covered by …` record naming the test that covers each line. Then re-run the gate on both files. Every mutant left in the file's other lines must be killed or recorded as equivalent. |
| R1-02 | blocking | `gates/lib/install-check.ts` (lines below) | `pnpm run gate:mutation -- --base 4009aca2 --files gates/lib/install-check.ts` exits 1 with "81 findings in 1 changed file (699 mutants on changed lines; 12 timeouts, 277 compile errors, 0 zero-mutant entries)": 66 Survived and 15 NoCoverage. The file has no equivalent-mutant record. Most are real test gaps: <br>• `:418-419`: wildcard export patterns (R-05 entry points) have no coverage at all; <br>• `:508-509`: the registry-mode peer step after a failed lone install, and its resolution half. `false` → `true` survives, so no test covers tokens missing or installed at a version the range does not admit in registry mode (Story 4 scenario 4); <br>• `:317`, `:326`: version parsing and `admits`. The minor and patch comparison is untested; for example, the mutant `have[1] === want[1] \|\| have[2] >= want[2]` accepts tokens 1.0.0 for `^1.2.0`; <br>• `:557`: in `--rehearse`, `signatures.filter(…)` → `signatures` survives, so attributing signature findings to their package is untested; <br>• `:439-441`: which packages an `install-failed` line names (the test accepts any of the three); <br>• `:374-376`: `detail()`'s stdout fallback, trimming and bare `exit N` form; <br>• `:160`, `:165`: an option followed by another option or by an empty value; `--timeout` anchors (`60s`, `x60`); <br>• `:231`, `:236`, `:259`: `git+https://…` and `.git` repository URLs, the purl `%40` anchor, a statement with several subjects (`some` → `every`); <br>• `:144`: `text("")`; `:300`: the non-JSON message slice; `:345`: the anchors of the quote-stripping regex; `:464`: `errors: []` on exit 1; `:482`: the `--rehearse` guard of `installCheck`; `:549`: the wrong-commit choice for an all-zero reference commit. <br>Some look equivalent, but none is recorded as such: <br>• `:381-385`, `:392`: directory names, the `recursive` flags and the empty npmrc content; <br>• `:401`: the catch block returns undefined either way; <br>• `:432`; <br>• `:486`, `:489`, `:493`, `:506`, `:537`: unused summary strings and project names; <br>• `:548`, `:550`, `:551`: a planted value replaced by `""` still mismatches. | Add tests that kill the real gaps (they need no red step: the code is already there, as in phase 3 rounds 1 to 3). Record each truly equivalent mutant in the repository's form, with its reason. Then re-run the gate on `gates/lib/install-check.ts` and `gates/bin/install-check.ts` until it reports no finding. |
| R1-03 | note | `gates/bin/install-check.ts:81-83` | R-11 says "every `securitypolicyviolation` event **and CSP console report** is recorded". Only the DOM events are recorded. In Chromium, every CSP block raises the event, so I see no behaviour gap. | None required. Either record console reports too, or leave it as is. |
| R1-04 | note | `specs/030-release-v1/reviews/phase-4/` | Phases 1 to 3 recorded each replaced test in `replaced-tests.md`. Phase 4 records its one replacement in the green commit body, the comment at `gates/test/install-check.test.ts:271-273` and `operator-tdd-decision.md`. That meets Principle VIII ("with the reason recorded"). | Optional: add a `replaced-tests.md` for consistency. |

## Test quality

- **Red evidence.** `tdd-check.json` replays red commit `164fc3e2` as `red` (exit 1) with 60 failing assertions in the
  three selected files. Each fails on the missing behaviour, not on setup:
  - "not implemented" thrown by the scaffold, caught by `returns()`'s `not.toThrow`;
  - `exit: 2, lines: []` where findings were expected;
  - the governance assertion on the missing THIRD_PARTY_NOTICES section;
  - the absent `gates/release/provenance-reference.json`.

  The red commit changes only `test_pathspec` paths and `specs/`.
- **Scaffold.** `5e0c5073` adds only signatures: every body throws "not implemented" or returns exit 2. It adds no
  test file. I put HEAD's `gates/test` and `gates/release` over the scaffold in a temporary worktree (since removed).
  59 of the 60 new tests fail there. The one that passes is the production-copy test, only because my overlay brought
  in the production file.
- **The rewritten red test** (`gates/test/install-check.test.ts:271-281`, "reports each differing value, in the order
  repository, commit, workflow, ref"). It is the only test change since red: `git diff 164fc3e2..HEAD -- gates/test`
  is that one hunk.
  - **The red version could never pass.** I decoded the recorded SLSA statement in
    `semver-7.7.2.attestations.json`. Its workflow path is `.github/workflows/release.yml`, the same as `ocelle.workflow`
    (`:50`). So comparing it with `ocelle` gives three mismatches, never four, and the red expectation was wrong.
  - **The new version is stricter.**
    - The input changes only the workflow (`{ ...ocelle, workflow: ".github/workflows/publish.yml" }`), so all four
      values differ.
    - It asserts the four complete finding lines with `toEqual`: package, rule, actual value and expected value.
      The red version asserted only the rule names, through `split(": ")[2]`.
    - It still pins the order repository, commit, workflow, ref, which is what the red test aimed at.
  - **It fails against the old code.** Run alone against the scaffold, it fails with "expected [Function] to not throw
    an error but 'Error: not implemented' was thrown".
  - **The reason is recorded** in the comment above it and in `fe66ed8c`'s body.
  - **Verdict on the rewrite.** It meets Principle VIII's "replaced by a stricter one with the reason recorded". It
    accounts for the `tdd-check` `fail`: the replay cannot find the red source line in the final tests. The operator
    accepted that (`operator-tdd-decision.md`), so it is not a finding, as with the accepted `fail` results of
    phases 1 to 3.
- **No weakened test.** No skip, no only, and no assertion inside a conditional.
  - `:697-701` reads the production file only if it exists, so that its absence fails as an assertion rather than an
    error. The assertion itself always runs.
  - The fakes record calls, but every test also asserts the unit's output: finding lines, exit codes and the summary.
    Call assertions are extra.
- **Acceptance scenarios.**
  - Scenario 1 (install, entry points, browser load under the strict CSP, no off-origin request): the stub-registry
    tests, plus the real-Chromium tests at `:633-678`.
  - Scenario 2 (signature and provenance):
    - one test per provenance rule on the recorded responses;
    - `signature-invalid` from the recorded tampered audit;
    - the injected-verifier test at `:519-536`;
    - `--rehearse`'s six cases at `:703-722`.
  - Scenario 3 (bounded retry): the 30 s interval, the default 600 s bound and a version that shows after one retry,
    at `:438-477`.
  - Scenario 4 (peer): `peerFindings` unit tests, plus registry mode with no declared peer. The registry-mode
    resolution half, that tokens is installed beside it at an admitted version, has no end-to-end test (R1-02,
    `:509`).
  - The allow-list environment with the planted upper-case auth-token variable: `:189-240` and `:424-436`.
- **Fixtures.** No fixture under `gates/test/fixtures/install-check/` holds an e-mail address or a sandbox path.
  - The `npm view` fixtures are cut to `name`, `version`, `license` and `dist`, which leaves out the maintainers'
    e-mail addresses.
  - I base64-decoded every DSSE payload, the Fulcio certificate and the Rekor bodies in
    `semver-7.7.2.attestations.json`. They name only GitHub workflow URIs, the repository, the commit and run IDs.
    There is no e-mail address.
  - `audit-signatures-fail.json` names only the loopback stub (`127.0.0.1:47913`) and `node_modules/lodash`.
  - `THIRD_PARTY_NOTICES` lists all six recorded files with their package, version, licence, source and date.
- **Mutation.** See R1-01 and R1-02. The 12 timeouts and 277 compile errors are reports only.
  - The kernel killed one process for lack of memory during the library run. That cannot turn a mutant into a false
    `Survived`: a killed worker gives a runtime error or a timeout.
  - I ran the bin file with Stryker directly only to find the cause of the exit 2. That run is not a substitute for
    the gate's run.

## Checks run

Run locally on `3a1c1895` (Node 22; CI uses the pinned Node):

| Check | Result |
|---|---|
| `gate:typecheck` | exit 0, no type error |
| `gate:lint` | exit 0, 782 files, no finding |
| `gate:test-lint` | exit 0, 588 files, no finding |
| `gate:sandbox-paths` | exit 0, 7229 tracked files, none |
| `gate:release-workflow` | exit 0, 8 files against 28 rules, no finding |
| `gate:release-readiness` | exit 0, ready (17/17 rows, 0 secrets) |
| `gate:config-copies`, `gate:pins` | exit 0 |
| `gate:signoff -- --range 4009aca2..HEAD` | 7 commits, no finding |
| vitest `gates` (mutation config): `install-check.test.ts`, `governance.test.ts` | 2 files, 65 passed |
| vitest `gates-integration`: `integration/install-check.test.ts` | 1 file, 3 passed |
| Final phase tests on the scaffold (HEAD tests over `5e0c5073`, temporary worktree) | 59 of the 60 new tests fail; the one pass comes from my overlay (see *Test quality*) |
| `gate:mutation -- --base 4009aca2 --files gates/lib/install-check.ts,gates/bin/install-check.ts` (twice) | exit 2, initial test run failed (R1-01) |
| `gate:mutation -- --base 4009aca2 --files gates/lib/install-check.ts` | exit 1, 81 findings (R1-02) |
| Stryker directly, `--mutate gates/bin/install-check.ts` | initial run fails: `ReferenceError: stryMutAct_9fa48 is not defined` in `page.evaluate` |
| `gate:plants -- --affected 4009aca2… --list` | `note: affected: every plant, by THIRD_PARTY_NOTICES (not mapped)`; 408 of 408 selected |

- **Plants.**
  - **The record matches.** `plants.md`'s base equals `base.sha`, and its `note: affected:` line and selection match
    my `--list` run.
  - **The exit is 2.** 362 plants were judged with no problem line, all 18 `pack-contents` plants among them, which
    meets T057's C2 check. The 46 visual plants exit 2 for want of a container engine, which the standing decision
    accepts.
- **TDD check.** `tdd-check.json` (head `36825e62`) reports `fail` on base, scaffold and HEAD. The cause is the one
  accepted rewrite (above). There is no `deferred_ci` entry. Commit `3a1c1895` changes only the operator decision, so
  re-running the check would not change the outcome.
- **Tasks.**
  - T049 to T056 are ticked, and their work is present:
    - the recorded fixtures and `fixtures.md`;
    - the unit, integration and governance tests;
    - `gates/release/provenance-reference.json`, equal to the test copy;
    - `gates/lib/install-check.ts` and `gates/bin/install-check.ts`;
    - the THIRD_PARTY_NOTICES section;
    - the release workflows' install-check command lines, which already match the contract
      (`.github/actions/release-prepare/action.yml:79,82`, `.github/workflows/release.yml:120`).
  - T057 is open on purpose, waiting for "Release dry run" on a pull request. Its other steps are done: the fast
    gates, the new unit tests, the governance test, the plant run with every `pack-contents` plant, and the signed-off
    green commit.
  - Outside the phase, `gates/lib/pack-contents.ts:300` only exports `patternMatch`, for reuse.
- **Constitution.**
  - No I/O in elements; no element changed.
  - The browser load uses the strict CSP plus `font-src 'self'` (FR-030).
  - No secrets or personal data in the fixtures.
  - The third-party treatment is in place (A1).
  - Every commit is signed off.
- **Not run.** The full unit suite, visual, axe, Storybook and the "Release dry run". No CI run is cited: this session
  cannot read GitHub.

## Earlier findings

None: this is round 1.
