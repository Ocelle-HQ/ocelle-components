---
phase: 8
round: 3
verdict: changes_requested
base: ed7ae0b6c
head: a5eba5298
tdd_check: fail
---

# Phase 8 review, round 3

This round reviews the round-2 fold — the operator decision "fix" recorded in `reviews/phase-8/round-2.md` — over
`ed7ae0b6c..a5eba5298`: the T037 task (`1676f059e`), the operator record (`4af4ccf9a`), the red test (`38d03433e`),
the bound fix (`9a401d25b`) and the docs (`a5eba5298`). It also judges, as the round contract requires, the 23
residual findings the gates/bin group's first completed run reports on the current tree (3 Survived, 20 NoCoverage),
which the cancellations at the 10-minute cap had hidden until now. `tdd_check: fail` is the phase's backfill process
record (`tdd-check.json`: no `base.sha`), accepted as a process record per the operator's backfill decision — the
treatment round 1 gave the same status (R8-01). Base is `ed7ae0b6c`, the commit the operator round was recorded on;
the phase itself has no `base.sha` and round 1 derived `7d5c8e6c9` for the phase's own range.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R3-01 | blocking | gates/bin/manifest.ts:111 | The `EqualityOperator` mutant `a <= b` on the sort comparator Survived. The `Stryker disable next-line EqualityOperator` record at `:109` — written for exactly this mutant, with the reason that `a < b` and `a <= b` differ only for equal strings and the members are never equal — was orphaned when T007 (`1fb03ae8ae`) inserted the `const located` line between the record and the comparator: `next-line` now points at `:110`, the phase-5 receipt's "Directive attachment" failure class (its `9d799c40b` precedent). The group never completed in CI (cancelled at the cap on every run), so the orphan surfaced only now. The mutant is equivalent under the record's own reason. | Replace the orphaned record at `:109` with two reasoned records: one directly above the `located` line (reason: `==` and `===` are identical on two strings — `shippedOf(source)` and `element.path` are both strings, no coercion — disclosing that the directive also covers the killed `!==` sibling, which the location test `gates/test/manifest.test.ts:320-336` still covers), and one directly above the comparator line carrying the existing reason verbatim, disclosing that it also covers the killed `a >= b` sibling, which the ordering tests `gates/test/manifest.test.ts:360-394` still cover; Stryker disables by mutator and line only (`specs/018-status-elements/reviews/phase-5/round-2.md:125-128`, operator decision R1-03 (a); the same disclosure style as `packages/elements/src/components/atoms/ocelle-pill-tag/ocelle-pill-tag.ts:344`). |
| R3-02 | blocking | gates/bin/manifest.ts:117 | The `ArrayDeclaration` mutant of the `sources: readonly string[] = []` default — `["Stryker was here"]` — Survived. Equivalent: `shippedOf` maps the injected string to `dist/r was he.js` (its fallback branch, `packages/elements/scripts/manifest.ts:112-118`), which is no element's shipped path, so `find` falls through to the same `?? sourcePath(element.path)` fallback as the empty list and the findings are identical for every input; the mutant's line carries this one mutant only. | Add a reasoned `Stryker disable next-line ArrayDeclaration` record directly above `manifestFindings` (between the doc comment and the export), with that equivalence reason. No sibling disclosure needed. |
| R3-03 | blocking | gates/lib/plant-judge.ts:170 | The `ConditionalExpression` mutant replacing the `typeof fields.form !== "string"` guard (columns 9-40, mutant id 157) with `false` Survived. Equivalent: `forms` holds only strings and `Array.prototype.includes` uses SameValueZero with no coercion, so `forms.includes(fields.form)` is false for every non-string form; `false \|\| !includes(form)` ≡ `!includes(form)` ≡ the original condition for every input (non-string forms are rejected either way, string forms are decided by `includes`). The whole-condition `true`/`false` mutants (ids 154/155, columns 9-85) are Killed by the form tests — the guard is redundant, the condition is not. This round's contract cites `gates/bin/plant-judge.ts:170`; the gate's line names `gates/lib/plant-judge.ts:170`, the file that exists. | Add a reasoned `Stryker disable next-line ConditionalExpression` record directly above `:170` — between the outer `if (fields.form !== undefined) {` and the guard, so the inner `if`'s leading comments carry it — with that redundancy proof, disclosing that the directive also covers the killed whole-condition `true`/`false` mutants, which `gates/test/plant-judge.test.ts:422-433` still cover, as Stryker disables by mutator and line only (R1-03 (a)). |
| R3-04 | blocking | gates/bin/plants.ts:636-644 | 20 `NoCoverage` mutants in `removeDirWithRetry` (lines 636, 637, 638, 639, 641, 642, 644). The function is reachable only through `runnerTools.removeDir` in the gate's subprocess: `vitest.mutation.config.ts` excludes `gates-integration`, and the integration test runs `gates/bin/plants.ts` as a child process, so in-process coverage never sees the body. The cleanup path is exercised end-to-end by the integration run; the ENOTEMPTY retry is a race a unit test cannot deterministically produce, the function is module-private, and there is no defect to fix. A coverage test is infeasible; a real fix is unwarranted. | Record them as per-line `Stryker disable next-line all` records above each mutant line, with the established process-boundary reason class — the adjacent runnerTools records at `:651-662` and the capture records at `:586-601` — naming `gates/test/integration/plants.test.ts` and the subprocess exclusion. |
| R3-05 | note | reviews/phase-8/round-2.md:30-33 vs .github/workflows/ci.yml:171-181, :203 | Round 2's required change says the bound decision is recorded "where `shards.ts` records them"; the fold records it in the ci.yml comment beside the timeout expression, which T037's evidence field (tasks.md:126) states the contract allows and which is the home of the bound that changed — the timeout, not the shard caps. The caps (maxEntryLines 30, maxEntries 10, maxLines 250, `gates/lib/mutation/shards.ts:43-45`) stand untouched by the fold's diff. | None. |

No finding is a coverage test or a real fix: every one of the 23 is an equivalent mutant or process-boundary code,
so the fold's required change is the records above (R3-01..R3-04); with them in place the gates/bin group's re-run
is exit 0. The fold's own change — the bound — is sound (Earlier findings).

## Test quality

- **Red evidence**: `38d03433e` changes only `gates/test/ci-workflow.test.ts` and is red by construction: the pinned
  regex requires the gates-side branch, and `ci.yml:193` at that commit still holds the two-branch expression
  `contains(...'packages/elements/src/') && 75 || 10`, so the shape pin matches zero lines. The commit message
  carries the measurement that motivates the bound.
- **No weakening**: `git diff 38d03433e..a5eba5298 -- gates/test/` is empty — the test is untouched from red to
  head; the fix changes only `ci.yml`.
- **The pinned test**: asserts the expression's exact shape (one regex over the `timeout-minutes` line, exactly one
  match), the three limits (75 elements, 40 gates-side, 10 general) and 75 above the elements dry-run limit
  (`gates/test/ci-workflow.test.ts:66-84`) — observable, able to fail, not vacuous. 12/12 pass at head.
- **Mutation** (the procedure's step 4, run on the mission's changed lines at head): exit 1, 23 findings — the
  three Survived and twenty NoCoverage of R3-01..R3-04, reproduced exactly (176 mutants; initial run 7168 tests /
  94.2 s; 5 timeouts, 33 compile errors, 0 zero-mutant entries — reports, not findings). The three echoed records
  (`manifest.ts:109`, `plants.ts:657`, `report.ts:75`) are the changed-line records the gate lists; `manifest.ts:109`
  is R3-01's orphan. None of the 23 is recorded yet — the group never completed before this round, which is why the
  records are absent. The `manifest.ts:111` MethodExpression timeout (sort removed) is killed by the ordering tests
  on any runner that completes it — no CI divergence for it (the phase-5 receipt's Timeout-divergence class survived
  on CI; this one dies there).
- **tdd_check**: `fail` — the phase's backfill process record (no `base.sha`), per the operator's decision; round 1
  gave the same status the same treatment (R8-01).

## Checks run

Environment: Node v22.22.2, pnpm 12.16.1; `git status --porcelain` clean before and after; heavy runs under
`taskset -c 0-7` with the clean Git environment (`env -u GIT_EDITOR -u GIT_SEQUENCE_EDITOR -u GIT_TERMINAL_PROMPT`).

| Check | Result |
|---|---|
| Fold scope (`git diff ed7ae0b6c..a5eba5298`) | 6 files: `ci.yml`, `gates/test/ci-workflow.test.ts`, `gates/README.md`, `contracts/ci-checks.md`, `tasks.md` (T037), `round-2.md`; no `shards.ts`, no other source |
| Red is test-only and red | `38d03433e` touches only the test file; `ci.yml:193` at that commit has the two-branch expression; the pinned regex requires the gates branch — red by construction |
| `pnpm test gates/test/ci-workflow.test.ts` at head | 12 tests passed — the fix is green |
| Test untouched since red | `git diff 38d03433e..a5eba5298 -- gates/test/` empty |
| `gate:mutation -- --base 587e2c3b9 --plan` | 234 shards; the gates/bin group is 8 entries / 110 lines; the plant-repo group is the single entry `gates/lib/plant-repo.ts:97-537` (30 lines — the smallest shard, which no `maxEntries`/`maxLines` bound can shrink) |
| `gate:mutation` on the gates/bin group at head | exit 1, 23 findings (3 Survived + 20 NoCoverage), 176 mutants, 5 timeouts, 33 compile errors — the contract's observation reproduced exactly (R3-01..R3-04) |
| `gate:mutation` on the plant-repo entry at head | exit 0; `37 mutants on the changed lines of 1 file, none survived; 2 timeouts, 4 compile errors, 0 zero-mutant entries; 1 equivalent record` — the second cancelled group completes inside the bound with no finding (the 37 mutants match the T037 measurement) |
| `gate:plants -- --affected ed7ae0b6c --list` | exit 0; `13 of 347 plants selected, none judged (--list)`, all by `.github/workflows/ci.yml` — the fold's shape change touches the CI-shape plants; the phase's full-set receipt (`phase-8/plants.md`, run 50534852085, all 77 plants shards green) is unchanged by the fold and still covers the phase |
| shards.ts caps | maxEntryLines 30, maxEntries 10, maxLines 250 (`gates/lib/mutation/shards.ts:43-45`); untouched by the fold's diff |
| Decision record vs measurements | ci.yml:171-181, tasks.md:126 and the fix commit state: gates/bin group 11m21s on 8 cores (8 entries, 110 lines; initial 95.5 s / 7168 tests; 176 mutants), plant-repo entry 5m06s (37 mutants), 4-core CI ⇒ ~24-minute job, 40 = ⌈1.5 × 24 / 5⌉ × 5 (op 015 Q3 A, `specs/001-repository-foundation/spec.md:330-334`), a 67% margin — consistent, and this review's run matches (7168 tests, 94.2 s, 176 mutants) |
| Sign-offs | all five fold commits carry `Signed-off-by: MOES-Media` |
| Tasks | T037 ticked with the measurement, the decision's home and the red/fix commits named (tasks.md:126) |
| Docs | gates/README.md:316 and `specs/001-repository-foundation/contracts/ci-checks.md:51` record the 40-minute branch consistently with ci.yml:203 |
| Constitution | the fold adds no element name, event, style or I/O: Principles I–VII do not apply beyond the records' accuracy. Principle VIII: covered above. Principle IX's gate stays green at this head (round 1 re-ran it; the fold changes no gate source) |

## Earlier findings

- **Round 2 (operator round) — the required change: resolved.** The bound that covers the two cancelled gates-side
  groups is the job timeout, not the shard caps: `ci.yml:203` gains the gates-side 40-minute branch, test-first
  (red `38d03433e`, fix `9a401d25b`), the decision is recorded beside the existing bound rationale (ci.yml:171-181),
  the shards.ts caps stand, and both docs record the shape (`a5eba5298`). This review's gates/bin run completes the
  group within the bound — its 23 findings are the residual work of R3-01..R3-04, not bound failures — and the
  plant-repo entry runs within the bound as measured.
- **Round 1 — R8-01, R8-02, R8-03 (notes): unchanged.** The tdd-check fail record (this round's `tdd_check: fail`
  carries the same treatment), the plants-receipt attribution note and the quickstart wording note; none of the three
  artifacts changed in the fold's range, and none was blocking.

Verdict: changes_requested