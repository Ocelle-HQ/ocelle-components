# Phase 4 review round 1 fixes

Review: `round-1.md` (changes_requested: R1-01 and R1-02 blocking, R1-03 and R1-04 notes).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | Not applicable: Stryker's instrumentation in code that Chromium runs is not behaviour a test can show. The in-process Chromium tests of `gates/test/install-check.test.ts` already run every line that the records name. The fix commit adds four Chromium tests for the survivors on the file's other lines (*Tests* below). | `gates/bin/install-check.ts`: the functions given to `addInitScript` and the two `page.evaluate` calls carry `Stryker disable next-line all: process boundary, run in the page by Chromium …` records, one per line. Each record names the Chromium test that covers it. The gate's initial test run now passes on both files. The file's other lines: each mutant is killed by a new test, removed by an equivalent rewrite, or covered by a reasoned record (*Mutation* below). |
| R1-02 | fixed | `fcfad63f` (tests only) and the fix commit (see *Tests* below). | `gates/lib/install-check.ts`: each surviving or uncovered mutant the review lists is killed by a test, removed by an equivalent rewrite, or covered by a reasoned equivalent record (*Mutation* below). The check's behaviour is unchanged, except for one message: a declared peer that is a string is now printed as it is, not through `JSON.stringify` with the quotes cut off. The two forms differ only for a string that holds a quote, a backslash or a control character. |
| R1-03 | note, no change | - | The CSP console reports are not recorded. In Chromium every CSP block also raises `securitypolicyviolation`, so recording console reports too would only add duplicates. Dropping those duplicates would need a rule that the contract does not give. So this stays for the operator. |
| R1-04 | fixed (note) | - | `replaced-tests.md` lists the one replaced test of phase 4, in the form of phases 1 to 3. |

## Tests

These findings say that tests are missing. The code was right, so the new tests pin behaviour the code already has.

`red.sh 4 fix-1` on `fcfad63f` printed `"tests_only":true,"red":false,"recorded":false,"exit_code":0`. The commit is
tests-only, and its tests pass on the reviewed code, which is expected for tests that kill surviving mutants. So nothing
was appended to `red-commits`. The log is `red-fix-1.log`. History was not rewritten.

`fcfad63f`, tests only, `gates/test/install-check.test.ts`:
- **Options.**
  - An option followed by another option, or by an empty value, is "needs a value".
  - `--timeout 60s` and `--timeout x60` are refused.
- **Reference.**
  - An empty value is refused.
  - The JSON error is kept as the cause.
- **Provenance.**
  - A `git+https://github.com/<owner>/<repo>.git` repository URL.
  - A URL that is not on github.com is kept whole.
  - A `.git` inside a repository name is kept.
  - A statement of several subjects names the package when any of them does, and the finding lists them all,
    separated by `, `.
- **Signatures.** At most 200 characters of output that is not JSON.
- **Peer.**
  - `admits()`: a later minor, a later minor with a lower patch, a later patch, and two-digit major, minor and patch
    parts are all admitted.
  - An older minor, an older minor with a higher patch, an older patch, a pre-release and `v1.0.0` are refused.
  - A declared peer that is not a string is named as its JSON.
- **Registry mode with a fake npm** (it writes the fixture packages into the project and needs no registry):
  - The install and the peer install each run in a fresh project that holds only `{"private": true}`.
  - Every child has an empty HOME and empty npm user and global configs.
  - **Story 4 scenario 4 in registry mode:**
    - `peer-unresolved` when the lone elements install leaves tokens out;
    - `peer-unresolved` when it puts tokens 2.0.0 beside elements;
    - `install-failed` for elements alone when that install fails.
  - `install-failed` names exactly the packages that npm's stdout and stderr name.
  - A wildcard export, matched and unmatched (R-05).
  - `installCheck` refuses `--rehearse` before any child process.
  - Every failing result is asserted whole, `errors: []` included.
- **`--rehearse`.**
  - `detail()`:
    - the stderr first line, else stdout's;
    - a whitespace-only stderr;
    - a leading blank line;
    - the bare `exit N`;
    - the 200-character slice.
  - A signature finding counts only in its own package's cases. All seven lines are asserted.
  - The wrong-commit plant is right for an all-zero and an all-one reference commit.
  - The reference packages install in a fresh project.

Added in the fix commit, for the survivors of mutation run 1 (below):
- `decodeProvenance` on a body that is JSON `null` (`isObject`'s null check).
- npm's cache starts as an empty directory of its own. The fresh-project test gains this assertion; none is removed.
- Chromium:
  - "the token and base stylesheets apply before the browser build runs";
  - "csp-violation for an inline style added after the page's load event" (the `networkidle` wait);
  - "serves only the files of the @ocelle packages: anything else, a missing file and a directory are answered 404;
    Chromium and the server are closed after";
  - "launches the Chromium OCELLE_CHROMIUM_PATH names, and closes the server when it cannot".

  The last two compare the process's server and child-process handles before and after.

No existing test or assertion was weakened, skipped or removed.

## Code changes

**`gates/bin/install-check.ts`:**
- Records on the code that runs in the page (R1-01).
- `browserCheck`:
  - The request path comes from `.slice(1)` of the normalised pathname. This replaces a regex whose anchor and `+`
    mutants were equivalent: a URL pathname starts with one `/`, and `normalize()` keeps it single.
  - Only an existing file under `@ocelle/` is served, and everything else is answered 404. This replaces a throw and
    catch, whose message was dead.
  - The unused `.json` type is gone.
  - `host` is one constant for both the listen and the origin.
  - `chromium.launch({ executablePath: OCELLE_CHROMIUM_PATH ?? "" })`: Playwright launches its own Chromium for an
    empty path, which I checked here.
  - Chromium is launched inside the `try`, so the server is also closed when the launch fails. Before, it leaked.
- `run()`: the cleanup is `check().finally(…)` on a recorded line. The old `finally` block's mutant could not carry a
  record, because Stryker reads a record only as a leading comment of a node that starts on the mutated line.
- `referencePath` gets a process-boundary record, like the verifier lines.

**`gates/lib/install-check.ts`:**
- `failed()` takes the place of `result(findings, "")`. The unused summary strings were equivalent mutants.
- `version` and `specs` come from one expression, so there is no dead `""` branch.
- `ruleOf` uses `String(…)`, so there is no dead `?? ""`.
- The planted values of `--rehearse` are on lines of their own, so each equivalent record covers only that plant.
- The peer message no longer uses the quote-stripping regex.
- The `catch` of `installedManifest` is on its own line, so its record applies.

## Mutation

`pnpm run gate:mutation -- --base 4009aca2 --files gates/lib/install-check.ts,gates/bin/install-check.ts`, run
detached:
- **Concurrency.** The first run at the configured concurrency of 8 ran out of memory. A later run was lost when the
  machine restarted. So `concurrency` was set to 2 in `stryker.config.json` and `stryker.elements.config.json` for these
  runs only. `vitest-config.test.ts` requires the two to match. The change is not committed. No file was skipped.
- **Run 1** (after `fcfad63f` and the first records): exit 1, 29 findings (821 mutants on changed lines; 12 timeouts,
  291 compile errors).
  - The library had 5: `isObject`'s null check, the cache directory name, the home and cache `mkdir` options, and the
    catch record, which did not apply above `} catch {`.
  - The bin file had 24, from the server, the launch and the cleanup.
  - All of them are dealt with above.
- **Run 2:** exit 1, 1 finding: `".css"` → `""`. Chromium applies a same-origin stylesheet served with an empty
  Content-Type, so the stylesheet test cannot kill it, and it is now recorded. Counts: 812 mutants on changed lines;
  18 timeouts, 284 compile errors. Library: 393 killed, 8 timeouts, 17 ignored. Bin: 35 killed, 10 timeouts.
- **Run 3** (final, on this fix commit's tree): **exit 0**. It printed: "mutation: 812 mutants on the changed lines of 2
  files, none survived; 13 timeouts, 284 compile errors, 0 zero-mutant entries; 50 equivalent records".
  - Library: 393 killed, 8 timeouts, 273 compile errors, 17 ignored.
  - Bin: 40 killed, 5 timeouts, 11 compile errors, 65 ignored.
  - The 13 timeouts are reports, not findings:
    - an argument loop that never ends (`i -= 1`);
    - the retry loop;
    - the visibility `npm view` arguments;
    - a 404 or a server close that never answers.

Equivalent records added to `gates/lib/install-check.ts` (mutator: reason):

| Line (code) | Mutator | Reason |
|---|---|---|
| `attestations = … : []` | ArrayDeclaration | a placeholder item in place of no attestations is no object, so `find()` finds no statement either way |
| `namesPackage` regex | Regex | an npm name and a version hold no `:` or `%`, so a subject that can equal `pkg:npm/<name>@<version>` holds `pkg:npm/%40` only at its start, anchored or not |
| `detail()` `?? ""` | StringLiteral | `split()` returns at least one item, so the fallback is never taken |
| home and cache `mkdirSync` | BooleanLiteral, ObjectLiteral | a new directory directly under the existing work directory, which a non-recursive `mkdir` makes as well |
| project `mkdirSync` | BooleanLiteral, ObjectLiteral | the same |
| `installedManifest` catch | BlockStatement | an empty catch block returns undefined as the catch's own return does |
| page asset `replace(/^\.\//, "")` | Regex | Node accepts only an exports target that starts with `./` (ERR_INVALID_PACKAGE_TARGET), so its first `./` is at its start |
| `zeros`, `wrongRepository`, `wrongCommit`, `wrongWorkflow`, `wrongRef` | StringLiteral | an empty planted value differs from the reference's own as the planted one does, and no case's line prints it |
| `answers.get(label) ?? { …, body: "" }` | StringLiteral | the loop above sets an answer for both packages, so the fallback is never taken |

Equivalent records added to `gates/bin/install-check.ts`:

| Line (code) | Mutator | Reason |
|---|---|---|
| `pagePath` | StringLiteral | the server answers the page at this path and the browser opens the same path |
| `".html"` type | StringLiteral | Chromium sniffs a response with an empty Content-Type and finds the page's HTML |
| `".css"` type | StringLiteral | Chromium applies a stylesheet with an empty Content-Type as it does text/css (run 2) |
| `".woff2"` type | StringLiteral | Chromium loads a font whatever its Content-Type |
| `?? "application/octet-stream"` | StringLiteral | Chromium refuses a module script or a stylesheet served as either type, and no other load of the page reads it |
| `opened.route("**/*", …)` | StringLiteral | under `default-src 'none'` Chromium blocks every off-origin load itself, and the request event records it either way |

The process-boundary records (`all`) are the ones in the page code (R1-01), `referencePath`, and the two lines of
`run()`'s new cleanup. They follow the file's existing style.

## Checks run

On the fix commit's tree (Node 22):

| Check | Result |
|---|---|
| `gate:typecheck` | no type error |
| `gate:lint` | 782 files, no finding |
| `gate:test-lint` | 588 files, no finding |
| `gate:sandbox-paths`, `gate:pins`, `gate:config-copies`, `gate:style-lint`, `gate:csp`, `gate:prefix` | exit 0 |
| `gate:release-workflow` | 8 files against 28 rules, no finding |
| `gate:release-readiness` | ready (17/17 rows, 0 secrets) |
| vitest (mutation config): `gates/test/install-check.test.ts`, `gates/test/governance.test.ts` | 2 files, 92 passed |
| vitest gates-integration: `gates/test/integration/install-check.test.ts` | 1 file, 3 passed |
| `gate:mutation -- --base 4009aca2 --files gates/lib/install-check.ts,gates/bin/install-check.ts` | exit 0 (run 3 above) |

The plant run was not repeated. Its selection is still every plant, because of `THIRD_PARTY_NOTICES`, and the round-1
`plants.md` records a run of several hours that exits 2 under the standing "CI decides the plants" decision. No plant
judges the install check, and this fix changes only `gates/lib/install-check.ts`, `gates/bin/install-check.ts` and their
test. `plants.md` is unchanged.
