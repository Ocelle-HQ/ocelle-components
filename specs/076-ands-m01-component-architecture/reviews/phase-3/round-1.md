---
phase: 3
round: 1
verdict: approved
base: 87905e80d04ab15580a976577e446c1f8505d8dc
head: ebf74a88290219e933f8e9b423d84eb7ad42e6c3
tdd_check: fail
---

# Phase 3 review, round 1

Backfill review (operator decision, recorded in the mission contract): the story-loop records were written after the
implementation and phase 3 has no `base.sha`, so this round is scoped to phase 3's tasks T011–T016. The change under
review is `git diff 87905e80d..c3811e1de` — the phase-3 commits 5e9e4537f (T011), 7d49b98f7 (T012), e34e6e5ac
(T013), b80398c99 + 3c94bd745 + 9bd98d62f (in-wave fixes), 3ee335832 (T014), 9588ab86e (wave-debt pins), 11202021f
(ticks), 6dec02e82 (T015) and c3811e1de (T016 record + US1 ticks): 478 files, +7942/−6472 (116 added, 153 modified,
3 deleted, 206 renamed). The phase-3 structure was verified still intact at the current HEAD ebf74a882 (later phases
built on it; the origin/main merge 031f6eded brought in WorkflowCanvas). The operator's backfill decision accepts the
tdd-check status as a process record; the phase's code and records are judged on their merits here.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R3-01 | note | specs/076-ands-m01-component-architecture/tasks.md:44-45 | The tick commit 11202021f rewrote the T011 and T012 task lines with truncated text: each now ends at 769 characters with a literal ellipsis (U+2026), where the base 87905e80d held the full lines (T011: 2109 chars, T012: 1323). The lossy rewrite destroyed the task wording of the very tasks the commit ticked — a records defect inside the phase's own diff. No code is affected and the full text survives at 87905e80d (`git show 87905e80d:…/tasks.md`); no other file in the phase diff has an added line ending in an ellipsis. | None for this phase's code. Restore both lines from 87905e80d in a later orchestrator commit. |
| R3-02 | note | tasks.md:45 vs packages/elements/architecture/rationale.md:120-128 | The surviving T012 text says the `anchored-popover` demo-helper + CSS pair "moves with its story", but the shipped outcome (rationale.md, T014 entry, and the tree: `storybook/stories/anchored-popover.ts` + `.css` stay) keeps the pair in the Storybook workspace, because moving it would emit a new flat `dist/anchored-popover.js` and break the frozen shipped surface (FR-016, R-02) and the pair has two other consumers. The divergence predates phase 3 (the base text carries it); the rationale documents the decision, but the task text was never reconciled. | Reconcile the T012 wording when R3-01's restore happens; the rationale entry is the authoritative record. |
| R3-03 | note | reviews/phase-3/plants.md:5, :250-256 | The recorded plants run exits 2, not 0: `ENOTEMPTY: directory not empty, rmdir '<tmp>/ocelle-plant-mutation-*/.git/objects'` — the same environment blocker phases 1 and 2 documented (the mutation plant's temp-dir cleanup racing a writer), with every plant's note lines before the race showing expected behaviour and the affected set the full plant list. The race was fixed behaviourally in-branch (db8ac3eb6) after this phase's head; the `--affected 87905e80d --list` comparison at this review's HEAD exits 0 with the same selection class (R3-03 evidence under Checks run); the record's cited source file differs from the fresh run's (`gates/lib/test-evidence.ts` vs `gates/bin/plants.ts`) only because the head moved since the recorded run — the same drift phase 1's review noted. | None for this phase; the fix is already on the branch. |
| R3-04 | note | reviews/phase-3/tdd-check.json | Status `fail`: no `base.sha` — the phase was not started by the story workflow, so no red/base/head lanes exist. On the merits: phase 3 is a behaviour-preserving move (R-01 forbids behavioural edits), the red-first obligations (T003, T004, T020) are phase 2's and were met there, and no new behaviour-bearing unit lands in this phase, so no red-only commit was possible or required. The operator's backfill decision accepts the status as a process record. | None. |
| R3-05 | note | packages/elements/package.json (5e9e4537f) | T011 adds `@storybook/html-vite` 10.6.5 as a `packages/elements` devDependency (with the lockfile entry): the co-located stories `import type { Meta, StoryObj } from "@storybook/html-vite"`, so the package must resolve it for typecheck and lint. The version is identical to the existing Storybook pin — no dependency version changes (FR-020) — and the commit message records it as a config surface. Noted for transparency only. | None. |

No blocking findings.

## Test quality

- **TDD check**: status `fail` as recorded (R3-04). No `red-commits` or `scaffold.sha` exists for this phase, and
  none applies: the phase moves code and tests, it adds no behaviour.
- **No weakened, skipped or deleted tests**: the diff's test changes are relocations (rename entries keep the
  content) and pin repoints at the new paths with equally strict assertions — `gates/lib/test-evidence.ts`
  `measuredSeconds` keys, `gates/test/manifest.test.ts` module paths (`src/ocelle-chain.ts` →
  `src/components/atoms/ocelle-chain/ocelle-chain.ts`), `storybook/test/unit/main.test.ts` (the stories-glob pin is
  now an exact two-entry array, stricter than the base's single entry). The three deletions are the regenerated
  `fail-stale-property` plant tree fixture (icon at its new path) and `src/ocelle-nav-item.ts` /
  `src/ocelle-nav-pill.ts`, whose full content (implementation, styles, tests, touch test, story) git did not pair
  as renames because the content changed enough; all of it is present under
  `src/components/atoms/ocelle-nav-item|ocelle-nav-pill/`.
- **The vitest touch globs widened** (`test/*.touch.test.ts` → `**/*.touch.test.ts`, vitest.config.ts) because the
  co-located layout put touch rows below `test/`; `gates/test/vitest-config.test.ts` pins the widened ownership with
  the same equivalence assertion as before, and FR-004's environment suffixes are preserved.
- **Moved suites run and pass at this review's head**: `elements-node` 14 files / 1494 tests; `gates` 118 files /
  5228 tests (Checks run). The chromium element suites were not re-run here; the branch's CI receipt covers the full
  required suite on a later head containing this phase's tree.
- **Mutation**: `mutation_command` is set, but a full `gate:mutation -- --base 87905e80d` run was not re-executed for
  this round (the phase-2 round set the same precedent); the branch's mutation receipts at later heads cover the
  moved code, and T012's rename-delta plant (`gates/plants/mutation/pass-rename-delta`) pins moved-file detection
  permanently. Noted, not blocking.

## Checks run

Environment: Node v22.22.2 and pnpm 12.16.1 (system node; `/opt/node26/bin` is not present in this environment);
`git status --porcelain` clean before the review.

| Check | Result |
|---|---|
| Root typecheck: `pnpm exec tsc -p tsconfig.json --noEmit` | exit 0 |
| `pnpm exec vitest run --project elements-node` | exit 0; 14 files, 1494 tests passed (7.3 s) |
| `pnpm exec vitest run --project gates` | exit 0; 118 files, 5228 tests passed (15.1 s) |
| `pnpm run gate:plants -- --affected 87905e80d --list` (the procedure's plants comparison; judges no plant) | exit 0; `note: affected: every plant, by gates/bin/plants.ts (shared gate source)`; `347 of 347 plants selected, none judged (--list)` — the same selection class as the record (R3-03) |
| `pnpm run gate:architecture` | exit 0; `architecture: 53 elements checked, no finding` — phase 4's gate proves phase 3's structure at this head |
| `pnpm run gate:manifest` | exit 0; `manifest: 53 elements checked, no finding` |
| Signoff | all 11 phase-3 commits (5e9e4537f..c3811e1de) carry the `Signed-off-by: MOES-Media` trailer |
| Tasks | T011–T016 ticked; the work is present: 53 component directories (27 atoms, 10 molecules, 15 organisms, 1 template), each with an `index.ts` barrel (spot-check: ocelle-button's barrel exports exactly the frozen baseline's `OcelleButton`, no extra public types); `src/` root holds only `browser.ts`, `index.ts`, `components/` and `shared/` — no flat `src/ocelle-*.ts` element module and no orphan component-specific file; `shared/` holds the moved infrastructure plus `shell-presentation.ts` with structural parameters (conflict resolution 2), and `shared/overlay.ts` imports no `ocelle-icon` module (resolution 1); the flat discovery pattern is dropped (recursive-only, T015); the rename-delta plant exists; `pane-action-footer.stories.ts` and its helper pair stay in the Storybook workspace (rationale.md:99-103) |
| Full required suite | not re-run here; CI run 50534852085 on head `6c39143ed` (receipt `reviews/phase-5/suite.md`) covers the full suite on a head that contains this phase's tree |
| Constitution | move-only phase: no element names, events or I/O change; styles extracted verbatim to `<tag>.styles.ts` (FR-003) with no new CSS values; Principle VIII covered above; the architecture rules R1–R8 pass with zero exemptions at this head |

## Earlier findings

None. This is round 1.

Verdict: approved