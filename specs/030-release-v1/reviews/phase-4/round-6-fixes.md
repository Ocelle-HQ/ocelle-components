# Phase 4 review round 6 fixes (operator round, SonarCloud on the pushed head of PR #121)

Review: `round-6.md` (changes_requested: O6-01 blocking, O6-02 note).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| O6-01 | fixed | `fix-6` cc1c0762 (`red-commits`, `red-fix-6.log`): "answers 404 for a path through a directory symlink loop inside <root>/@ocelle/, and still serves the file by its own path (operator round O6-01)". Red on the current code for the right reason: it received `loaded-loaded-loaded` for `@ocelle/elements/loop/dist/ok.js`, `…/loop/loop/dist/ok.js` and `@ocelle/elements/dist/ok.js`, expected `refused-refused-loaded`. See *Behaviours the map changes* for why this is the only red. | `gates/bin/install-check.ts`: `servedFile(root, path)` is replaced by the exported `servedFiles(root): Map<string, string>`, built once in `browserCheck` before the server starts. It walks the real `<root>/@ocelle/` and maps each request path (`@ocelle/<package>/<file>`, `/`-separated) to the real path of each regular file whose real path starts with `realpath(root)/@ocelle/`. A symlink that leads out, a dangling symlink (`existsSync` false), a symlink to itself (ELOOP, `existsSync` false) and a directory symlink back into a directory being walked are left out. The handler does `files.get(path)` and reads only that value; the request path no longer reaches `join`, `resolve`, `existsSync`, `realpathSync`, `statSync` or `readFileSync`. The page path, the 404 and the headers are unchanged. `gates/test/install-check.test.ts`: the five `servedFile` cases are rewritten as lookups in `servedFiles(root)` with the same paths and the same expectations; new cases: the exact map of the tree and an empty map for a root without `@ocelle/` or without any root, a file under a directory symlink inside `@ocelle/`, a dangling symlink, a symlink loop (to itself and a directory back to its parent), and a named pipe. The T086 browser test is unchanged. |
| O6-02 | noted: operator marks both in SonarCloud | none: not a behaviour defect | `gates/test/install-check-fixtures.ts:141` (S4790), `gates/bin/release-readiness.ts:71` (S4036), both unchanged (T091) |

## Behaviours the map changes (T089)

Listed before the code change, against `servedFile` at `11b6918e`:

1. **A path through a directory symlink loop inside `@ocelle/`** (`@ocelle/elements/loop -> @ocelle/elements`). Before, the
   server resolved `@ocelle/elements/loop/dist/ok.js` per request, found its real path inside `@ocelle/` and served it,
   at any depth of `loop/`. The walk leaves loops out (contract, Steps), so these paths answer 404. Observable through
   `browserCheck`: the red test above.
2. **A file created or removed under `@ocelle/` after the server starts.** Before, a new file was served and a removed
   one answered 404; now the map is a snapshot. Not observable: `browserCheck` installs nothing while it runs, the page
   cannot write files, and research R-11 states the installed tree does not change while the server runs. No test
   can make this red through the check, and the unit function is a snapshot by definition. A file removed after the
   start would now throw in the listener when read; the same holds for the check-then-read race the map removes (R5-01).
3. **A read error** (for example a file the process cannot read): unchanged, `readFileSync` throws in the listener as
   before.

Unchanged, already pinned by the T086 browser test and the rewritten unit cases, which pass on the old and the new code:
a `..` left after normalisation, the sibling `@ocelle-other/`, a symlinked root, symlinks out of `@ocelle/` and into the
sibling, an alias inside `@ocelle/`, a missing file, a directory, a dangling symlink and a symlink to itself (both
`existsSync` false before), and a root that does not exist (the "closes the server when it cannot" test: the walk
checks `<root>/@ocelle` exists before taking the real path of `root`, so this stays a Chromium launch failure).

## Mutation

`gate:mutation -- --base 4009aca211b9f5beae2d6c72ae6746de205c8641 --files <entry>`, one CI shard at a time, nothing else
running, `OCELLE_CHROMIUM_PATH` unset and a scratch `PLAYWRIGHT_BROWSERS_PATH` mapping the expected headless shell
revision 1248 onto the installed 1243, as in `round-4-fixes.md`, so the `?? ""` line is covered as in CI. The changed
lines are `:11` (import), `:44-71` (`servedFiles`) and `:82`, `:87` (the map and the lookup); `--plan` puts them in
three entries:

- `gates/bin/baselines.ts:164-164,gates/bin/install-check.ts:1-30`: **exit 0, 322 s**. "2 mutants on the changed lines
  of 2 files, none survived; 0 timeouts, 0 compile errors, 1 zero-mutant entry; 1 equivalent record" (`:27`, unchanged).
- `gates/bin/install-check.ts:31-60`: **exit 0, 371 s**. "11 mutants on the changed lines of 1 file, none survived; 0
  timeouts, 0 compile errors, 0 zero-mutant entries; 3 equivalent records" (`:35`, `:38`, `:40`, unchanged).
- `gates/bin/install-check.ts:61-90`: **exit 0, 325 s**. "34 mutants on the changed lines of 1 file, none survived; 5
  timeouts, 5 compile errors, 0 zero-mutant entries; 0 equivalent records" (the Playwright `urlMatches` record moved
  to `:103`, outside this shard).

Every shard is under CI's 10-minute limit. `servedFiles` is a function called from `browserCheck`, so it adds no
module-level constant. No `Stryker disable` record was added or removed: `servedFile` had none, and the records of the
file are unchanged and accurate. The initial walk chain is `new Set<string>()`, not an array literal, so no equivalent
`ArrayDeclaration` mutant arises.

## Checks run

| Check | Result |
|---|---|
| `gate:typecheck` | exit 0, 23 s |
| `gate:lint` | 797 files, no finding, 87 s |
| `gate:test-lint` | 600 files, no finding, 12 s |
| `gate:sandbox-paths` | exit 0, 3 s |
| vitest `gates/test/install-check.test.ts` | 98 passed, 99 s |
| vitest gates-integration `gates/test/integration/install-check.test.ts` | 3 passed, 5 s |
| `gate:mutation`, three shards | exit 0 (above) |

Plants: not run. "CI decides plants" (`reviews/phase-0/operator-plants-decision.md`) applies, as in `round-4-fixes.md`.
No plant judges the install check. `plants.md` is unchanged.
