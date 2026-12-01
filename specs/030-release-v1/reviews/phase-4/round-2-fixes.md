# Phase 4 review round 2 fixes

Review: `round-2.md` (changes_requested: R2-01 and R2-02 blocking, R2-03 to R2-05 notes).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R2-01 | fixed | None recorded: the finding is a survivor hidden by a false equivalent record, in code that already behaves as the contract asks. The new test is a stronger test, so it passes on the reviewed code. It fails on the mutant (checked by hand, below). | `gates/test/install-check.test.ts`: new Chromium test "serves a file of a type it does not know as application/octet-stream, which Chromium refuses as a stylesheet or a module script". `gates/bin/install-check.ts`: the false record on `?? "application/octet-stream"` is removed. |
| R2-02 | settled by operator decision, no work | - | `operator-leak-red-decision.md` accepts the reviewer's run against the pre-fix bin as this test's red evidence. No history rewrite, no code change. |
| R2-03 | fixed (note) | None: the record's reason is a comment. The new test pins behaviour the code already has. It fails when the route lets off-origin requests through (checked by hand, below). | `gates/bin/install-check.ts`: the `route("**/*")` record now gives Playwright's reason. `gates/test/install-check.test.ts`: new Chromium test "aborts a request off the page's origin, so a navigation to another local server never reaches it, and records it". |
| R2-04 | fixed (note) | None: it pins the message the code already prints. It fails on the old `JSON.stringify` form (checked by hand, below). | `gates/test/install-check.test.ts`: "names a declared peer that is a string as it is, quotes, backslashes and control characters included". |
| R2-05 | note, no change | - | The review asks for none. |

## R2-01

I chose approach (a): a test, and no change to the server. The contract (§ Steps) says to serve the installed `@ocelle`
packages. It says nothing about files of other types, so answering 404 for them would be a new rule that the contract
does not give.

The test serves a `node_modules` directory whose `probe.js` is the page's only module. The probe:
- appends two `<link rel="stylesheet">` elements, as a browser build can (`style-src 'self'` allows them):
  - `dist/known.css` sets `body { padding-top: 3px }`;
  - `dist/unknown.style` sets `body { margin-top: 7px }`;
- imports `dist/unknown.mjs`.

It defines `ocelle-button` only if all three hold:
- the import is refused;
- the padding is `3px` (the `.css` control applies);
- the margin is still the default `8px` (the unknown-type stylesheet is refused).

The test asserts the whole report: `{ defined: true, violations: [], requests: [] }`.

Chromium fires `load` on a `<link>` whose stylesheet it refused for its type. So the probe reads the computed style, not
the event. I checked this with a scratch probe, not committed: the refused stylesheet's `<link>` fired `load`, and the
margin stayed at `8px`.

**The mutant is killed.** With `?? "application/octet-stream"` → `?? ""` by hand, the test fails, because Chromium
applies the stylesheet, as the review found. With the code restored, it passes.

The record is removed, not corrected, because the mutant is no longer equivalent.

## R2-03

The record now says: Playwright 1.64.1's `urlMatches` matches every URL for an empty pattern as it does for `"**/*"`
(`playwright-core/lib/coreBundle.js:5010`). So the route still sees every request.

The new test is the optional one from the review:
- A second `127.0.0.1` server counts its hits.
- The browser build defines `ocelle-button`, then sets `location.href` to that server.
- The test asserts that `requests` is exactly that URL, and that the second server got 0 hits.
- Chromium shows its error page after the aborted navigation, so `defined` is not asserted.

With `route.abort()` → `route.continue()` by hand, the test fails: the server gets the hit.

## R2-04

The test declares the peer `^1.0.0 "x" \<TAB>` and asserts the whole finding line, which prints the string as it is. It
fails on the old form, `JSON.stringify(declared)` with its outer quotes cut off.

## Hand checks of the new tests

These were temporary edits of `gates/bin/install-check.ts` and `gates/lib/install-check.ts`, restored with
`git checkout` before any further step:
- `?? "application/octet-stream"` → `?? ""`;
- `route.abort()` → `route.continue()`;
- the peer message back to `JSON.stringify(declared).replace(/^"|"$/g, "")`.

With all three edits in place, the three new tests failed. On the restored code, they pass.

## Red step

`red.sh 4 fix-2` was not run, and `red-commits` gains no entry:
- No finding of this round is a behaviour defect.
- The code was right in each case. The findings were a false record (R2-01), a wrong reason (R2-03) and a missing pin
  (R2-04).
- So the new tests are stronger tests, which the skill puts in the fix commit.

No existing test or assertion was weakened, skipped or removed.

## Mutation

`pnpm run gate:mutation -- --base 4009aca2 --files gates/lib/install-check.ts,gates/bin/install-check.ts`, run
detached with `setsid nohup` on this fix's tree.

`concurrency` was 4 in `stryker.config.json` and `stryker.elements.config.json` for the run only. The change was
reverted after the run and is not committed. No file was skipped.

**Result: exit 0.** It printed: "mutation: 812 mutants on the changed lines of 2 files, none survived; 12 timeouts, 284
compile errors, 0 zero-mutant entries; 49 equivalent records".
- Library: 393 killed, 8 timeouts, 273 compile errors, 17 ignored. This is as in round 2.
- Bin: 42 killed, 4 timeouts, 11 compile errors, 64 ignored.
  - The `""` mutant of the octet-stream fallback is now **Killed**.
  - The line's `ObjectLiteral` and `LogicalOperator` mutants are killed too.
  - There is one equivalent record fewer: 49, down from 50.
- The timeouts and compile errors are reports only, as before.

## Checks run

On the fix commit's tree (Node 22):

| Check | Result |
|---|---|
| `gate:typecheck` | no type error |
| `gate:lint` | 782 files, no finding |
| `gate:test-lint` | 588 files, no finding |
| `gate:sandbox-paths` | 7237 tracked files, none |
| `gate:pins` | 5 manifests, no finding |
| `gate:config-copies` | identical |
| `gate:release-workflow` | 8 files against 28 rules, no finding |
| `gate:release-readiness` | ready (17/17 rows, 0 secrets, version 1.0.0) |
| vitest (mutation config): `gates/test/install-check.test.ts`, `gates/test/governance.test.ts` | 2 files, 95 passed |
| vitest gates-integration: `gates/test/integration/install-check.test.ts` | 1 file, 3 passed |

The plants were not re-run. This fix changes only `gates/bin/install-check.ts` (two comments) and
`gates/test/install-check.test.ts`, and the orchestrator handles the plants. `plants.md` is unchanged.
