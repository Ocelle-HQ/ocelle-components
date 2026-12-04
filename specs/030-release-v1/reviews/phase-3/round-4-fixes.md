# Phase 3, review round 4 (operator round): fixes

Review: `round-4.md` (changes_requested: O4-01 to O4-04, all blocking; operator round recording the SonarCloud findings
of PR #121). Fix label `fix-4`.

No red commit, so `red.sh 3 fix-4` was not run and `red-commits` is unchanged. None of the four findings is a
behaviour defect: O4-01 gives six sorts an explicit comparator that keeps the order a bare `sort()` already gave (UTF-16
code units), so no test can fail on the code from before the fix; O4-02 and O4-03 are behaviour-neutral refactors of
test files (the round's "Required change" says "No red commit"); O4-04 is a configuration file with no runtime
behaviour (T084: "it has no red step"). The ordering test O4-01 adds passes on the reviewed code and was shown failing
on the mutants applied by hand (below), as the round 2 fix note does for R2-01.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| O4-01 | fixed. The six `sort()` calls (`:197`, `:361`, `:411`, `:423`, `:450` twice at the reviewed head; `:197`, `:375`, `:425`, `:437`, `:464` after the pattern functions below) are `sort(byCodeUnit)`. `byCodeUnit` (`a < b ? -1 : Number(a > b)`, UTF-16 code-unit order, the order of a bare `sort()`; not `localeCompare`, which follows the locale) moved from `gates/lib/release-readiness.ts`, where phase 2's O3-01 added it, to the shared `gates/lib/findings.ts`, which both gates already import; a rules module of one gate does not import another gate's. `gates/bin/release-readiness.ts` and `gates/test/release-readiness.test.ts` (phase 2's "byCodeUnit: the order of the element tags", unchanged but for its import) import it from there. Where the order shows: only at `:423`, the order of the `dry-run-graph` "<job>'s <key> differs" findings that share a line (a key the dry run's job lacks names the job's line, and the final sort by line is stable). New `edges` case "dry-run-graph: release.yml's prepare has keys the dry run's lacks: one finding each, in code-unit order": keys `timeout_minutes`, `timeout-minutes`, `Zone` in that order give findings `Zone`, `timeout-minutes`, `timeout_minutes` (neither the keys' own order nor `localeCompare`'s, which is `timeout_minutes`, `timeout-minutes`, `Zone`). Hand-applied at `:423`: bare `sort()` passes (same order), `sort((a, b) => a.localeCompare(b))` fails the new case, the sort removed (`slice()`) fails it and the two existing key-order cases. Elsewhere the order does not show: `:197` (`sorted`), `:411` and `:450` sort both sides of an equality with the same comparator, and `:361` compares with `[".node-version", "gates/"]`, which code-unit and locale order both give; the existing cases "the graph ignores the order of needs and of map keys ..." and "... lists the sparse paths in another order ..." keep each sort required. | none: no behaviour change (the order is the one a bare `sort()` gave) | `gates/lib/release-workflow-rules.ts`, `gates/lib/findings.ts`, `gates/lib/release-readiness.ts`, `gates/bin/release-readiness.ts`, `gates/test/release-workflow.test.ts`, `gates/test/release-readiness.test.ts` |
| O4-02 | fixed, in its own commit (`refactor(030-release-v1): phase 3 review round 4, shared test helpers`, 1a9c6ace). A case of `cases` and `edges` is a `[rule, name, change, expected]` tuple that `it.each` spreads into the same `"%s: %s"` names; `edit.<file>(old, replacement)` builds the common one-file `swap`; an expected finding is the line itself or `[file, needle, rule, message, nth?]`, which `outcome()` resolves through the existing `at()` (on the planned file when the case leaves that file as it is, where before an unchanged file read as `""`; no case relied on that, as every such case passed). Both tables share `outcome()`. Tests: 119 before, 119 after the refactor, the same names; every case's change and expected lines were dumped from the old and the new file and are byte-identical (324489 bytes). The fix commit then adds seven cases (one for O4-01, six for the T085 survivors below): 126. Duplication, with a local emulation of SonarCloud's CPD (TypeScript tokens, string literals normalised, windows of 100 tokens over at least 10 lines): 352 duplicated lines before, 0 after. | none: behaviour-neutral refactor of a test | `gates/test/release-workflow.test.ts` |
| O4-03 | fixed, in the same refactor commit 1a9c6ace. `gateRow(id)` reads a gate's first three cells in The gates, the sorted plants of `gates/plants/<id>/` and the plants its row does not name; the four plant-list tests (op 023 sandbox-paths, 030 pack-contents, US2 release-readiness, US3 release-workflow) keep their describe and test names and assert the same `{ cells, plants, unlisted: [] }` object, each plant list on one line. Tests: 21 before, 21 after, the same names; the string literals of the file differ only by the four ids, paths and `"The gates"` that moved into the helper. Duplication (same emulation): 127 lines before; after, only token runs over fewer than 10 lines remain between the four blocks. | none: behaviour-neutral refactor of a test | `gates/test/gates-readme.test.ts` |
| O4-04 | fixed. Root `.sonarcloud.properties` with `sonar.exclusions=gates/plants/**` and a comment citing `reviews/phase-3/round-4.md` O4-04 and the operator decision "Add .sonarcloud.properties" (plan.md, Operator decisions, PR #121 operator rounds, row "phase 3 O4-04", which this file matches: the exclusion, the comment, gates green). Gates that check root files stay green: `gate:sandbox-paths` (7700 tracked files with the new file, none holds a sandbox path), `gate:pins` (exit 0). The plant configuration set (`configurationSet`, `releaseFiles()` in `gates/lib/plant-repo.ts`) lists its inputs by name and does not read the new file, so no gate test names it and no test changed. | none: configuration, no runtime behaviour | `.sonarcloud.properties` |

## Found while running T085: survivors the whole-file run had hidden

The 30-line shards of `--plan` are what CI runs, so the shards that hold the changed sorts were timed too. Shard
`gates/lib/release-workflow-rules.ts:181-210` took 667 s (above CI's 10-minute limit) and exited 1: four regex mutants
of the module constants `runsNode`, `npmPublish` and `publishStep` Survived, which the whole-file run had reported as
timeouts (killed). Cause: static mutants, as phase 1's O2-03 and phase 2's O3-03 (a module constant's mutants are
evaluated at import, so each runs every test file). Not a behaviour defect: the patterns are right, the tests did not
pin them. Fixed in the fix commit, no red commit (the code is unchanged in behaviour):

- `remote`, `runsNode`, `npmPublish`, `publishStep` and `checkTagStep` are functions returning the same regex (none
  has the g or y flag, so a new RegExp per call matches as the constant did); their callers call them.
- New `edges` cases, each shown failing on its mutant applied by hand: "dry-run-can-publish: the dry run runs npm
  publish with two blanks" (`\s+` → `\s` in `npmPublish`); "publish-order: the publish job's release-step publish may
  hold two blanks" (the same in `publishStep`); "node-pin: a word that only ends in node runs no node" and "node-pin: a
  command line that runs node after a blank runs node" (the class before node, pnpm or npx negated, or turned to
  `\S`).
- Once the patterns were functions, the whole-file run (2995 s, exit 1) reported the five mutants of `remote` Survived
  that its static form had timed out: `^` dropped, `$` dropped, the path `[^@\s]+` cut to one character, its class
  negated, `\s` turned to `\S`. New cases, each failing on every one of the five applied by hand: "unpinned-action: a
  remote reusable workflow pinned by a full commit SHA is pinned" and "unpinned-action: a reference with a scheme
  before owner/repo, and a ref one character longer than a SHA, are not pinned".

## T085 checks

Local times from this container (4 CPUs).

- `pnpm run gate:mutation -- --base 3b4a8528fad7385d6ca61644182fcd71bca0fc65 --files gates/lib/release-workflow-rules.ts`
  (the whole file), on the final fix tree: exit 0, 2674 s, "1233 mutants on the changed lines of 1 file, none
  survived; 1 timeout, 226 compile errors, 0 zero-mutant entries; 6 equivalent records" (the timeout, killed, is the
  path constant at `:13`). Earlier runs, for the record: 3094 s, exit 0 with 14 timeouts, before the pattern
  functions (the timeouts hid the four survivors above); 2995 s, exit 1, the five `remote` survivors, after them.
- This whole-file run is one process, far above CI's 10-minute shard limit, but CI splits the file into the 18
  30-line shards of `--plan`. Shards timed on the final tree (each alone): `:181-210` 301 s (34 mutants; it was 667 s
  and exit 1 before the fix), `:211-240` (the pattern functions) 322 s, `:361-390` (`:375`) 391 s, `:421-450` (`:425`,
  `:437`) 296 s, `:451-480` (`:464`) 391 s; all exit 0, none survived. Before the pattern functions, `:361-390` took
  466 s, `:391-420` 298 s and `:421-450` 310 s, exit 0.
- `gate:typecheck` (24 s), `gate:lint` (85 s), `gate:test-lint` (14 s), `gate:sandbox-paths` (1 s), `gate:pins`
  (1 s), `gate:release-workflow` (under 1 s, "9 files checked against 28 rules, no finding"): exit 0.
- vitest on the 15 files of `test-scope.txt` with `gates/test/release-readiness.test.ts`, `gates/test/findings.test.ts`
  and `gates/test/integration/release-readiness.test.ts` (the files the `byCodeUnit` move reaches): 18 files, 850
  tests pass (25 s). `release-workflow.test.ts` 126, `gates-readme.test.ts` 21.
- Plants: not run; `plants.md` is unchanged. A full `gate:plants` run selects every plant and exceeded 7000 s in phase
  1 (`reviews/phase-1/round-2-fixes.md`), and the visual plants need a container engine this container lacks. Per the
  phase 0 operator decision (`reviews/phase-0/operator-plants-decision.md`, "CI decides plants"), CI's required Plants
  check judges every plant on the pull request, including the release-workflow and release-readiness plants this fix
  reaches (the comparator of the graph keys and of the changelog element tags).
