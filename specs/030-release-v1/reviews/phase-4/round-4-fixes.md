# Phase 4 review round 4 fixes (operator round, SonarCloud findings of PR #121)

Review: `round-4.md` (changes_requested: O4-01 blocking, O4-02 note).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| O4-01 | fixed | `fix-4` 0f0025f4 (`red-commits`, `red-fix-4.log`): "serves nothing from outside <root>/@ocelle/: an encoded or doubled separator, an encoded .. and a symlink file or directory that points out of it are answered 404 (operator round O4-01)". It is red only on the two symlink cases: a symlink file `@ocelle/elements/leak.js` and a symlink directory `@ocelle/escape`, both pointing outside `node_modules`, were served. The other five cases already answered 404 and passed at once (T086). The encoded separator `..%2f` reaches the server undecoded, so it names a file that does not exist. The doubled separator and the encoded `%2e%2e` are resolved by the URL parser before the `@ocelle/` check. | `gates/bin/install-check.ts`: new exported `servedFile(root, path)` (Steps of `contracts/install-check.md`). It takes the `realpathSync` of the requested file and answers it only when that real path starts with `realpath(root)` + `/@ocelle/`, with the separator appended so a sibling such as `@ocelle-other/` does not match, and when it is a file. Otherwise it answers undefined and the server sends 404 with the policy header. The server reads the confined real path. This replaces the bare `path.startsWith("@ocelle/")` check. The page path and legitimate files are served as before. The fix commit adds five unit tests of `servedFile` with raw paths, which the browser never sends: a `..` left in the path after normalisation, a sibling `@ocelle-other/`, symlinks out of `@ocelle/` and into the sibling, a symlink inside `@ocelle/`, and a root reached through a symlink. |
| O4-02 | deferred: noted, the operator marks typescript:S4790 Safe in SonarCloud. The SHA-1 builds npm's `shasum` field, which the packument format requires next to `integrity`. No code or test change (T088). | none: not a behaviour defect | `gates/test/install-check-fixtures.ts:141` (unchanged) |

## Mutation

The `gate:mutation` runs use `--base 4009aca211b9f5beae2d6c72ae6746de205c8641`. `--files` refuses one file named twice, so
the changed regions (`install-check.ts:44-56`, `servedFile`, and `:70-73`, the server) were run as the two shards that
CI's `--plan` gives them. Each run is one CI shard, and each must finish within CI's 10-minute limit.

- `gates/bin/install-check.ts:31-60`: **exit 0**, 377 s (384 s in the earlier run with `OCELLE_CHROMIUM_PATH` set). It printed: "15 mutants on the changed lines of 1 file,
  none survived; 0 timeouts, 1 compile error, 0 zero-mutant entries; 3 equivalent records".
- `gates/bin/install-check.ts:61-90`: **exit 0**, 288 s. It printed: "34 mutants on the changed lines of 1 file, none
  survived; 4 timeouts, 9 compile errors, 0 zero-mutant entries; 1 equivalent record".

`servedFile` is a function, not a module-level constant, so its mutants run only the tests that call it, and the
shards stay small. No equivalent record was added. The `Stryker disable` records of the file are unchanged and still
accurate.

The first local run of shard 61-90 had `OCELLE_CHROMIUM_PATH` set, as this container needs it. That run exited 1 on one
NoCoverage mutant, at `:78` (`process.env.OCELLE_CHROMIUM_PATH ?? ""`), on a line this fix does not change. With the
variable set, the `""` fallback never runs. CI does not set the variable, so CI takes the fallback. The run above
reproduces CI: the variable is unset, and Playwright finds its own headless shell through a scratch
`PLAYWRIGHT_BROWSERS_PATH` that maps the expected revision 1248 onto the installed 1243. On that run the mutant is
killed. Neither the repository nor the configuration was changed for this.

## Checks run

| Check | Result |
|---|---|
| `gate:typecheck` | exit 0, 21 s |
| `gate:lint` | 797 files, no finding, 86 s |
| `gate:test-lint` | 600 files, no finding, 13 s |
| `gate:sandbox-paths` | exit 0, under 1 s |
| vitest `gates/test/install-check.test.ts` | 92 passed, 99 s |
| vitest gates-integration `gates/test/integration/install-check.test.ts` | 3 passed, 5 s |
| `gate:mutation`, two shards | exit 0 (above) |

Plants: not run. The selection is still every plant, and a run takes over 7000 s here. The phase 0 operator decision
(`reviews/phase-0/operator-plants-decision.md`, "CI decides plants") applies, as in
`reviews/phase-1/round-2-fixes.md`. CI's required Plants check judges every plant on the pull request. No plant judges
the install check. `plants.md` is unchanged.
