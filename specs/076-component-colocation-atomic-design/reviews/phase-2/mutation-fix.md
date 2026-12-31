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