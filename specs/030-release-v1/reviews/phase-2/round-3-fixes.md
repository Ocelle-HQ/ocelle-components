# Phase 2, review round 3 (operator round): fixes

Red commit `fix-3` c9e95022 (`red-commits`, `red-fix-3.log`): tests only, red on one assertion in
`gates/test/release-readiness.test.ts`, "lineHits: the path-bound rules > finds an env value that holds a line
separator" (`expected [] to deeply equal [ { rule: 'env-assignment', ... } ]`): the env-assignment pattern ended in
`\S.*$` without the `s` flag, so a literal value that holds U+2028 was no hit, against research.md R-08 ("a non-empty
literal"). The defect was found while fixing O3-03: the two shards, once they ran to the end, reported this pattern's
`$` mutant Survived. The other rows of that `it.each` table pin mutants on code that was already right (see O3-03).
O3-01 and O3-02 are not behaviour defects (no order and no set changes), so their tests are in the fix commit; each
was shown failing on its mutant applied by hand (below). Local times are from this container (4 CPUs, Stryker
`concurrency` as configured). CI cancelled both secret-scan shards at 10 minutes in both runs, so their CI time is
unknown.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| O3-01 | fixed. The tags are sorted with `byCodeUnit` (`gates/lib/release-readiness.ts`), an explicit comparator for UTF-16 code-unit order: the order a bare `sort()` of strings already gave, so the output does not change, and it does not follow the locale (`localeCompare` would put `ocelle-a_b` before `ocelle-a-b`). The order shows in the `changelog-missing-element` message ("does not name a, b"), so the comparator lives in the lib, where a unit test reaches it, not in the bin's process-boundary line. Test "byCodeUnit: the order of the element tags": the sorted order of `ocelle-ab`, `ocelle-a_b`, `ocelle-a-b` and the signs -1, 1, 0; it fails on each hand-applied mutant (`<=`, `>=`, `+1`, `true ?`, `false ?`, `Number(true)`, `Number(false)`, and `a.localeCompare(b)`). | none: no behaviour change (the current tags sort the same either way) | `gates/lib/release-readiness.ts`, `gates/bin/release-readiness.ts`, `gates/test/release-readiness.test.ts` |
| O3-02 | fixed. The ArrayDeclaration `["Stryker was here"]` replaces an empty array; the only ones in `configurationSet` are the defaults of `specDirs` and `styleSheets` (CI's `:134` is the signature at b5729a1). New test "adds no spec verification.md and no stylesheet when none is given": `configurationSet(dirs)` equals `configurationSet(dirs, [], [])`, so an extra entry from either default fails it; shown failing with each default mutated by hand. The local gate with this base reports no mutant on `plant-repo.ts:130-160` (the signature is unchanged since 7bf0d392; CI's diff base differs), so the hand-applied mutants are the evidence. | none: a surviving mutant on code that is already right | `gates/test/plant-repo.test.ts` |
| O3-03 | fixed. Cause: static mutants, as phase 1's O2-03. `secret-scan.ts` held the ten rules in a module constant (`rules`, lines 52-67) and derived `secretRules` from it at import (line 70); every mutant of a rule's pattern, name or marker was evaluated at import, so Stryker ran the whole suite for each instead of the tests that cover it. Fix in the code, no change to the shard planner or the test selection: `rules()` and `secretRules()` are functions returning the same values (`plant-repo.ts` and `parseAllowlist` call `secretRules()`); `logScanner` builds the rules once per scan through an internal `ruleHits(ruleSet, path, line)` and `lineHits` calls it with `rules()`, so the history scan does not rebuild them per line. Measured with `pnpm run gate:mutation -- --base 7bf0d392 --files <shard>`: `gates/lib/secret-scan.ts:31-60` 264 s, `:61-90` 372 s with the function change alone (both now run to the end, exit 1 on survivors CI never reached), then 275 s and 362 s (both exit 0) after the fixes below. Survivors the shards then reported, all fixed: (a) the marker StringLiteral `""` of each rule with a marker (8 lines): equivalent, an empty marker is in every line, so `ruleHits` never skips the rule and the pattern alone finds the same hits (the existing ConditionalExpression record on the shortcut says the same); each line carries a `Stryker disable next-line StringLiteral` record with that reason (it also covers the rule-name literal, a compile error). (b) npmrc-auth: `\s*=` → `\S*=` killed by "finds an .npmrc auth line with spaces around ="; `["']?` → `[^"']?` by "... with a quoted literal"; the two lookahead mutants (`(?!["']\$\{)`, `(?![^"']?\$\{)`) went with the lookahead itself, which was dead code: the first value character class `[^\s"'$]` already refuses `$`, with or without a quote, so `(?!["']?\$\{)` changed no match; removed (R-08's "not `${...}`" is still pinned by the existing "variable" case). (c) env-assignment: `^` dropped killed by "finds nothing for a commented-out env assignment"; `^\s*` → `^\S*` by "finds an indented env assignment"; `export\s+` → `export\s` by "... exported after two spaces"; `\s*=` → `\S*=` by "... with spaces around ="; the lookahead `\1\s*$` → `\1\s*` and `\1\S*$` by "finds an env value that starts with an empty quote pair" and "finds nothing for an empty quoted env value followed by spaces"; the final `$` mutant by the red defect fix: the pattern now ends `\S.*/gs`, so `.` takes U+2028 and the match runs to the end of the line. Each of the eight regex mutants was also applied by hand and fails the file's tests. | `fix-3` c9e95022: "finds an env value that holds a line separator" (red); the other rows of that table pin survivors | `gates/lib/secret-scan.ts`, `gates/lib/plant-repo.ts`, `gates/test/release-readiness.test.ts` |
| O3-04 | disputed: the inherited `PATH` is the intended one. The gate runs `git` on the operator's own checkout, as every gate does through `runTool` with `io.env`: locally the developer's `PATH`, in CI the runner's. A fixed `PATH` (for example `/usr/bin:/bin`) would break the gate where git lives elsewhere (Homebrew's `/opt/homebrew/bin`, Nix, Windows) and would protect nothing: whoever can write a directory on the operator's `PATH` already runs code as the operator, and the gate has no privilege to lose (no network, no write, FR-014). The operator can mark S4036 at `gates/bin/release-readiness.ts:71` as reviewed (safe) in SonarCloud with this reason. | none: no code change | `gates/bin/release-readiness.ts` (unchanged at `:71`) |

## T080 checks

- `pnpm run gate:mutation -- --base 7bf0d392 --files gates/lib/secret-scan.ts` (the whole file): exit 0, 1130 s, 434
  mutants on the changed lines, none survived, no NoCoverage; 5 timeouts (killed, R-08: npmrc-auth and google-api-key
  regex mutants), 98 compile errors, 14 equivalent records.
- `pnpm run gate:mutation -- --base 7bf0d392 --files gates/bin/release-readiness.ts,gates/lib/release-readiness.ts,gates/lib/plant-repo.ts:221-259`
  (the plant-repo range holds the `secretRules()` call): exit 0, 635 s, 477 mutants, none survived; 4 timeouts
  (killed), 95 compile errors, 38 equivalent records.
- `pnpm run gate:mutation -- --base 7bf0d392 --files gates/lib/plant-repo.ts:130-160,gates/lib/release-readiness.ts:31-60`
  (before the secret-scan fixes): exit 0, 282 s, 43 mutants, none survived; `plant-repo.ts:130-160` zero mutants
  (see O3-02).
- The two shard runs of O3-03 above, after the fix: `secret-scan.ts:31-60` 275 s (exit 0, 31 mutants, 1 equivalent
  record), `secret-scan.ts:61-90` 362 s (exit 0, 86 mutants, 5 timeouts, 7 equivalent records).
- `gate:typecheck` (18 s), `gate:lint` (74 s), `gate:test-lint` (11 s), `gate:sandbox-paths` (1 s): exit 0. Unit tests
  `gates/test/release-readiness.test.ts`, `plant-repo.test.ts`, `plant-repo-parts.test.ts`: 382 pass. gates-integration
  `release-readiness.test.ts` and `plant-repo.test.ts`: 59 pass (47 s). This container's clone was shallow, which
  fails the full-history preconditions of the release-readiness integration tests (and made the first `red.sh` run
  invalid on that unrelated failure); it was unshallowed with `git fetch --unshallow` before the recorded red run and
  these checks.
- Plants: not judged here; `plants.md` is unchanged. A full `gate:plants` run selects every plant and exceeded 7000 s
  in phase 1 (`reviews/phase-1/round-2-fixes.md`), and the visual plants need a container engine this container
  lacks. Per the phase 0 operator decision (`reviews/phase-0/operator-plants-decision.md`, "CI decides plants"), CI's
  required Plants check judges every plant on the pull request, including the release-readiness plants this fix
  reaches (the secret plants through `plantedSecret` and `secretRules()`, the changelog plants through the sort).
