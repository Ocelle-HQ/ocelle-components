---
phase: 8
round: 4
verdict: approved
base: a5eba5298
head: eda05f53b5
tdd_check: fail
---

# Phase 8 review, round 4

This round reviews the round-3 records fold — `eda05f53b5` ("test(076): record the gates-side mutation findings of
round 3"), the discharge of round 3's blocking findings R3-01..R3-04 — over `a5eba5298..eda05f53b5`; the range also
carries `2addf6371`, the round-3 review record itself. The fold is three gates files, +13 −2: Stryker disable records
and nothing else — comments, plus the one brace-line reflow the catch record's placement requires (`} catch (error) {`
split into `}`, the record and `catch (error) {`); no executable token changes. `tdd_check: fail` remains the phase's
backfill process record (`tdd-check.json`: no `base.sha`), accepted as such per the operator's backfill decision —
the treatment rounds 1 and 3 gave the same status (R8-01). Base is `a5eba5298`, round 3's head; the phase itself has
no `base.sha`.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R4-01 | note | gates/bin group, Stryker initial run | For the record, not blocking: the gates/bin group's Stryker initial run flakes ~50% on `packages/elements/test/node/timing-setter.test.ts` under cold cache and 8-core contention — Ivan measured 3 failed initial runs of 6, the walk result verified correct each time. CI's gates-side job (the 40-minute branch, `.github/workflows/ci.yml:203`) may hit the same flake; a failure there is infrastructure, not this fold, whose measured run exited 0. | None. |

No blocking findings.

## Test quality

- **Red evidence**: the fold changes no behaviour — comments only — so no red lane exists or is required; round 3's
  red test (`38d03433e`), the bound fix (`9a401d25b`) and `ci.yml` are untouched in the range
  (`git diff a5eba5298..eda05f53b5 -- gates/test/ .github/workflows/ci.yml gates/lib/mutation/shards.ts` empty).
- **No weakening**: no test file changed in the range; nothing skipped, deleted or loosened.
- **The records discharge the findings**: each of R3-01..R3-04's required changes is present at its named site with
  an equivalence or process-boundary reason and, where operator decision R1-03 (a) requires, the killed-sibling
  disclosure (Earlier findings). The disclosure style matches the 018 precedent
  (`specs/018-status-elements/reviews/phase-5/round-2.md:125-128`) and `ocelle-pill-tag.ts:344`.
- **Mutation**: not re-run here, per the round contract; the green proof is the fold's measured run (Ivan,
  `taskset -c 0-7`, clean environment, base `587e2c3b9`): the gates/bin group (8 entries, 110 lines) exits 0 —
  177 mutants on the changed lines, none survived, 13 equivalent records; the initial run passed 7168 tests. Round 3
  measured 176 mutants at the earlier head, with the gate's per-run reports (5 timeouts, 33 compile errors) differing
  run to run; the fold adds no executable token, so the count difference carries no behaviour signal.
- **tdd_check**: `fail` — the phase's backfill process record (no `base.sha`), per the operator's decision; the same
  treatment as R8-01 and round 3.

## Checks run

Environment: Node v22.22.2, pnpm 12.16.1; `git status --porcelain` clean before and after; the plants run under
`taskset -c 0-7` with the clean Git environment.

| Check | Result |
|---|---|
| Fold scope (`git diff a5eba5298..eda05f53b5`) | 4 files: `gates/bin/manifest.ts`, `gates/bin/plants.ts`, `gates/lib/plant-judge.ts` (+13 −2) and `round-3.md`; no test, `ci.yml` or `shards.ts` change |
| Record sites at head | `manifest.ts:109` above the located line `:110`, `:111` above the comparator `:112`, `:118` above `export function manifestFindings` `:119` (between the doc comment and the export — the placement R3-02 required); `plant-judge.ts:170` above the guard `:171`; `plants.ts:636, :638, :640, :642, :646, :648, :651` — one directly above each of the seven mutant lines R3-04 named (function, `for`, `try`, `rm`, `catch`, `if`, `setTimeout`) |
| Catch-record placement | the record at `plants.ts:646` sits between `}` `:645` and `catch (error) {` `:647` — the shape of `setup-offline.ts:32-33`, `eslint-report.ts:39-40` and `pins-rules.ts:122-123`; Stryker reads a directive only from a node's leading comments, so a record above `} catch (error) {` is never seen |
| R3-02's shipped path | `"Stryker was here".slice(4,-3)` = `"ker was h"`, so the injected default maps to `dist/ker was h.js` via the `shippedOf` fallback (`packages/elements/scripts/manifest.ts:117`, cited range `:112-118`); `gates/bin/manifest.ts` imports `shippedOf` from that module. Neither it nor round 3's computed `dist/r was he.js` is an element's shipped path, so `find` falls through to the same `?? sourcePath(element.path)` fallback as the empty list — the equivalence holds |
| Process-boundary reason | `vitest.mutation.config.ts` excludes `gates-integration` (the excluded set) — in-process coverage never sees `removeDirWithRetry`'s body; the named integration test exists at `gates/test/integration/plants.test.ts:564` |
| Sibling-disclosure tests | `gates/test/manifest.test.ts:320-336` (the located-line test) and `:360-394` (the ordering tests); `gates/test/plant-judge.test.ts:422-435` (the five-forms and rejects-form tests; the record cites `:422-433`, the test bodies) |
| `gate:plants -- --affected a5eba5298 --list` | exit 0; `note: affected: every plant, by gates/bin/plants.ts (shared gate source)`, `347 of 347 plants selected, none judged (--list)` — the full-set selection the T036 receipt's verdict (run `50534852085`, all 77 plants shards green) covers; a comments-only fold leaves that verdict unchanged (R8-02's attribution class: the receipt names `plant-repo.ts`, this run names `plants.ts`) |
| Mutation gate | not re-run, per the round contract; the measured run above is the proof (exit 0, 177 mutants, none survived, 13 equivalent records) |
| Sign-offs | `eda05f53b5` carries `Signed-off-by: MOES-Media <34285209+MOES-Media@users.noreply.github.com>` |
| Tasks | the fold touches no task file; round 3's findings were its own required change and the fold discharges them; T035–T037 stand as round 3 verified |
| Constitution | the fold adds no element name, event, style or I/O: Principles I–VII do not apply beyond the records' accuracy. Principle VIII: covered above. Principle IX's gate stays green at this head — the fold's measured mutation run exits 0 and the plants receipt is unchanged |

## Earlier findings

- **R3-01 (blocking): resolved.** The orphaned record is replaced by two `EqualityOperator` records: `manifest.ts:109`
  above the located line, carrying the `==`/`===` reason and disclosing the killed `!==` sibling the location test
  covers; `:111` above the comparator, carrying the original reason verbatim and disclosing the killed `a >= b`
  sibling the ordering tests cover; both cite R1-03 (a).
- **R3-02 (blocking): resolved.** The `ArrayDeclaration` record at `manifest.ts:118` sits between the doc comment and
  the export, with the equivalence reason; the shipped-path correction is verified (`dist/ker was h.js`), and neither
  candidate path ships, so the mutant remains equivalent.
- **R3-03 (blocking): resolved.** The `ConditionalExpression` record at `plant-judge.ts:170` sits directly above the
  guard, with the SameValueZero/no-coercion reason and the killed whole-condition `true`/`false` sibling disclosure
  citing the form tests.
- **R3-04 (blocking): resolved.** The seven per-line `all` records at `plants.ts:636-651` cover each of the twenty
  `NoCoverage` mutants' seven lines with the process-boundary reason, citing the config exclusion and the integration
  test; the catch-line record uses the repository's between-brace shape.
- **R3-05 (note): unchanged.** No required change; the fold touches neither `ci.yml` nor `shards.ts`.
- **Round 2 (operator round): discharged in round 3** — the bound, its red test and the decision record; nothing new
  in this range.
- **Round 1 — R8-01, R8-02, R8-03 (notes): unchanged.** None of the three artifacts changed in the fold's range;
  none was blocking.
- No behavioural fix in the range, so no red-test obligation attaches (the fold is records only).

Verdict: approved