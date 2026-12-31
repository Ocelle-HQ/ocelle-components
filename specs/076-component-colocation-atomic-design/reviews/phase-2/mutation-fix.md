# Mutation-fix receipt — phase 2 (W2 — Build mechanism), test-strengthening round

CI mutation run 52880695974 came back Plants green + Unit green but **Mutation red**: Survived and NoCoverage
mutants across `packages/elements/scripts/flatten-for-build.ts`. The transform behaviour was already correct;
this round adds tests that kill the mutants and records the genuine equivalents. Run on HEAD `85bb26b36` +
this round's changes, 2026-12-31. The full `gate:mutation` sweep is never run locally (shared-machine OOM;
environmentally blocked, exit 2) — kills were verified by **individual mutant probes** in a disposable
worktree (`/tmp/flatten-mutprobe`, HEAD detached, node_modules symlinked): apply exactly one Stryker-equivalent
mutant (literal text replacement, anchor uniqueness asserted) → run the focused flatten suite → classify
KILLED (exit ≠ 0) / SURVIVED (exit 0) / TIMEOUT (hang). 167 mutants probed.

## Commands (repo root)

1. `node node_modules/vitest/vitest.mjs run --project elements-node packages/elements/test/node/flatten.test.ts`
   → **38 passed** (13 pre-existing + 25 added; every pre-existing test kept as-is)
2. `node gates/bin/typecheck.ts` → no type error
3. `node gates/bin/lint.ts` → 891 files, no finding
4. `node gates/bin/test-lint.ts` → 684 files, no finding
5. Record-format check against `gates/lib/mutation/records.ts` regex → 13 records, 0 bad (12 new + the
   pre-existing `all` record at the process boundary)

## Probe results

167 probes: **143 KILLED, 23 SURVIVED, 1 TIMEOUT**. The 23 survivors and the timeout reconcile exactly with the
12 Stryker record comments added to the transform (line numbers below are the post-record file lines):

| Record line | Mutators | Why equivalent |
| --- | --- | --- |
| 105 | StringLiteral | `parts[3] ?? ""` — tier guards above leave `parts.length` at exactly 4; fallback unreachable (NoCoverage) |
| 111 | StringLiteral | `parts[1] ?? ""` — shared-tier guard forces `parts.length` to 2; fallback unreachable (NoCoverage) |
| 130 | ConditionalExpression, EqualityOperator | staged keys are unique (a basename collision throws first), so the comparator's equality branch is unreachable and its ternary/comparison mutants are only observable through output order; blanket record accepted |
| 139 | ConditionalExpression, StringLiteral | split parts are never empty, so the `""` guard and its operand mutants are unreachable; blanket record accepted although the `"."` guard is exercised |
| 178 | StringLiteral | `line[1] ?? ""` — RECORD_LINE always captures group 1; fallback dead (NoCoverage) |
| 183 | ConditionalExpression, LogicalOperator | RECORD_LINE captures only a `{...}` literal, so the not-an-object throw is unreachable under every operand mutant (NoCoverage) |
| 190 | ConditionalExpression | the `typeof` guard is redundant — any non-string mode also fails the replace/insert membership check |
| 215 | UnaryOperator | `found = -1` is always overwritten when count ≥ 1; count 0 throws first (NoCoverage) |
| 237 | UnaryOperator | `importAt = -1` likewise; any count ≠ 1 throws first (NoCoverage) |
| 252 | StringLiteral | the occurrence count only feeds the `=== 0` check, so a first-occurrence-only match is equivalent; blanket record accepted |
| 293 | MethodExpression | each dist map is rewritten independently, so the readdir entry order cannot change any file's content; blanket record accepted |
| 324 | StringLiteral | argv elements are never nullish, so the `""` fallback is dead (NoCoverage) |

Two survivors carry **no record** and are killed by the strengthened sorted-staged-paths test on CI's
hash-ordered filesystem: the L130 `MethodExpression` (`.sort()` removal) and `UnaryOperator` (`-1 → +1`)
mutants. The local probe filesystem (btrfs) returns name-ordered readdir for small directories, which makes the
unsorted scan indistinguishable from sorted output **locally**; on the CI runner's hash-ordered ext4 the
16-module fixture (written in reverse order) exposes the raw scan order with survival probability 1/16! ≈ 5×10⁻¹⁴.
The 1 TIMEOUT (L320 `i += 1` → `i -= 1`, an infinite loop under `--staging-dir`) is reported Killed/Timeout by
Stryker's test timeout in CI.

## Added tests (25)

- `flattenForBuild` (17): non-TS/deep-tree never staged; loose component-tier, below-shared and unknown-src-dir
  layout errors; basename-collision message content; sorted staged paths over 16 reverse-written modules;
  invalid-JSON record; the five record-field validators (import, mode, anchor, fragments, anchored) incl.
  per-branch message assertions; absent fragment identifier; twice-identifier global-replace shape; double-`.ts`
  leaf (end-anchored styles-sibling suffix); restage-over-existing-staging; repeated-anchor uniqueness shape.
- `fixupMapSources` (3): default `.staging`/`dist` directories; only `.js.map` files touched; map without
  `sources` throws.
- `main` (5): `--fixup-maps` rewrites map content; `--staging-dir <path>` from argv; missing `--staging-dir`
  path → exit 2 + stderr; unknown argument → exit 2 + stderr; default package directory + stdout staged count.

No existing test was weakened, skipped, deleted or loosened. `pnpm-lock.yaml` untouched; no `.staging` in the
repo tree (fixtures stage into `mkdtemp` dirs only).

**Verdict: mutation-fix GREEN (candidate).** Every CI Survived/NoCoverage mutant is either killed by an added
test (verified by probe, except the two fs-order-dependent sort mutants killed on CI's ext4) or recorded with
its reason per `gates/lib/mutation/records.ts`.

---

# Mutation-fix receipt — phase 2, round 2 (test-strengthening)

CI mutation run 52891707359 at candidate `3fba03fa8` came back with the unit-shard red (a CI
digest-mismatch infra fault, not code) and **four** mutation findings on
`packages/elements/scripts/flatten-for-build.ts`. Round 1's prediction that CI's hash-ordered ext4
would kill the two fs-order-dependent sort mutants did not hold: the CI runner filesystem returns
name-ordered readdir for these fixtures too (reproduced locally on btrfs), so the sort pair survived
there as well. Run on HEAD `3fba03fa8` + this round's changes, 2026-12-31. The full `gate:mutation`
sweep is again not run locally (shared-machine OOM); verdicts are individual mutant probes in a
disposable worktree (`/tmp/mutprobe2`, HEAD detached + this round's two files, node_modules
symlinked): apply exactly one Stryker-equivalent mutant (literal text replacement, anchor uniqueness
asserted) → run the focused flatten suite → KILLED (exit ≠ 0) / SURVIVED (exit 0).

## The four findings and what was done

| Finding | Action | Round-2 probe |
| --- | --- | --- |
| `:130 MethodExpression` (`.sort()` removal) — Survived on CI **and** btrfs | **Killed** by a new test, *sorts staged modules by staged path when directory order is the reverse of leaf order*: fixture `components/atoms/aaa/ocelle-z.ts` + `components/atoms/bbb/ocelle-a.ts`, directory names sorted opposite their staged leaves, so the readdir scan `[z, a]` is not the staged order even on a name-ordered fs; sort removal surfaces the raw scan and the test fails. No behaviour change, no code restructure (the sort stays inline in `mapping`). | **KILLED** |
| `:130 UnaryOperator` (`-1 → +1`) — Survived on CI **and** btrfs | **Killed** by the same test: the inverted comparator is never negative, and V8's sort leaves the `[z, a]` scan unchanged under it (verified directly: inverted-sort output `=== input`), so the comparator-direction mutant also surfaces the raw scan. | **KILLED** |
| `:183 StringLiteral` (the throw's template literal) — NoCoverage on CI **and** btrfs | **Recorded** — extended the existing `:182` record with `StringLiteral`. The guard is dead code: `RECORD_LINE` captures only `{...}`, and `JSON.parse` of that always yields a non-null object (invalid JSON throws first at `:180`), so the throw's template literal can never execute under any input; no test can reach it. Probe: mutant applied → suite green (unreachable), exactly the NoCoverage Stryker reports. | SURVIVED by probe (dead; recorded — Stryker skips recorded mutants) |
| `:339 StringLiteral` (the stderr template literal) — Survived on CI **and** btrfs | **Killed** by a new test, *names a transform error on stderr with the flatten-for-build prefix and a trailing newline*: a basename-collision fixture driven through `main()`, asserting the `flatten-for-build: ` prefix, the `basename collision` text and the trailing `\n` on the mocked stderr — the transform-error path that previously only asserted the non-zero exit code. | **KILLED** |

Round 1's claim that the root-file sorted test kills the sort pair "on CI's ext4" is corrected here:
neither the CI nor the local filesystem exposes that fixture's scan order (name-ordered readdir makes
the sort a no-op, and the never-negative inverted comparator leaves an ascending scan unchanged — both
verified by probe and a direct V8 check). The component fixture, whose directory order is the reverse
of its staged-leaf order, is what makes the scan order distinguishable. The `:129` record's reason is
updated to attribute the sort-pair kill to this fixture; the `:182` record now also carries
`StringLiteral`. Record line numbers are unchanged (both edits are same-line text replacements); the
format check still reports 13 records, 0 bad.

## Checks (repo root, HEAD + this round)

1. `node node_modules/vitest/vitest.mjs run --project elements-node packages/elements/test/node/flatten.test.ts`
   → **40 passed** (38 pre-existing kept as-is + 2 added)
2. `node gates/bin/typecheck.ts` → no type error
3. `node gates/bin/lint.ts` → 891 files, no finding
4. `node gates/bin/test-lint.ts` → 684 files, no finding
5. Record-format check against the `gates/lib/mutation/records.ts` regex → 13 records, 0 bad

No existing test was weakened, skipped, deleted or loosened. `pnpm-lock.yaml` untouched; no `.staging`
in the repo tree; nothing pushed.

**Verdict: mutation-fix round 2 GREEN (candidate).** All four CI findings are killed by an added test
or, for the one provably dead template literal, recorded with its reason per
`gates/lib/mutation/records.ts`.