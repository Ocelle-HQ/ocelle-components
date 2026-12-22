---
phase: 1
round: 1
verdict: approved
base: e4cbb83a102f228f6513c9e5b487a8657e5b4373
head: 44142fe6a529b4375e32d887226423f3a6ce7e73
tdd_check: exempt
---

# Phase 1 review, round 1

Backfill review (operator decision, recorded in the mission contract): the story-loop records were written after the
implementation, so `base`..`head` spans the whole mission and this round is scoped to phase 1's tasks T001–T002. The
change under review is `git diff e4cbb83a..bcb7bdc71` — the phase-1 commit (evidence baseline, plants record, TDD
exemption, task ticks; ten files, all `specs/**`) — plus the backfilled `reviews/phase-1/tdd-check.json` (130b163b1,
whose `head` is 5aa9f0690). The operator's backfill decision accepts the tdd-check status as a process record; the
phase's code and records are judged on their merits here, and that is what this round does.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | note | reviews/phase-1/plants.md:5 | T002's recorded plants run exits 2, not 0: `could not run: ENOTEMPTY: directory not empty, rmdir '<tmp>/ocelle-plant-mutation-*/.git/objects'`. The record itself documents the cause — the mutation plant's temp-dir cleanup racing a writer — across four runs on two filesystems (btrfs `/tmp`, tmpfs `/dev/shm`), with every other plant's note lines showing expected behaviour. On the merits: the phase diff is `specs/**` only, which no plant reads (`noPlantPath`, gates/lib/plant-runner.ts:367-377), so the run was evidence for a diff with nothing to judge; the race was fixed in-branch the next day (db8ac3eb6, `removeDirWithRetry` retries ENOTEMPTY); and the plants suite is green on this codebase in CI (record's claim, standing behind the phase-5 receipt: CI run 50534852085, full set green on the landing candidate). The recorded selection "every plant, by pnpm-lock.yaml (not mapped)" reflects a dirty lockfile in the run-time worktree — the pnpm self-recording churn reviews/packed-comparison.md:56 notes — a conservative superset, since the `specs/**` diff alone selects no plants. | None for this phase. The record is honest and complete; a green phase-scoped plants run cannot be produced at the backfilled head without rewriting history, which the mission forbids (ANDS-M01-IR-005). |
| R1-02 | note | reviews/baseline/test-inventory.md:20 | The inventory lists all 261 element test files — an exact match against `git ls-tree` at the base — under five `elements-*` sections, but `vitest.config.ts` at the base defines 15 projects: the nine outside the elements family (tokens, tokens-browser, styles, styles-browser, storybook, storybook-browser, storybook-integration, gates, gates-integration; the 300 non-element test files of the 561) are not listed, and `test/browser-file/link-file.test.ts` (line 20) sits under "elements" although the elements project excludes `test/browser-file/**` (vitest.config.ts:134, :200) and the `elements-browser-file` project runs it. The migration moves only element tests, every path in the inventory is correct, and any comparison keys on paths, so no test is hidden or miscounted. | None for this phase. If the inventory is ever regenerated, split `elements-browser-file` out and state the project scope in the file header. |
| R1-03 | note | reviews/baseline/forced-colors.md:1-23 | The capture takes T001's literal positive-form scope — every `@media (forced-colors: active) { … }` block, verbatim, 33 element modules + the 4 shared modules, 37 sections / 38 blocks — and the header documents the method. But nine further element modules (card, context-sidebar, drawer, empty-state, fact, metric, page-header, personal-rail, section-header) carry `@media not (forced-colors: active)` blocks that fall outside the capture and, per reviews/forced-colours-comparison.md, outside T023's comparison method too, so the negated form is not inside FR-015's before/after proof chain. The module sections themselves are not duplicated; only the header paragraph appears three times in the file (a capture artifact). | None for this phase (T001 asks for the positive-form sets, and the capture is a documented superset of the named ~12). Worth noting for the FR-015 proof chain: the negated form is unproven by T023's method. |

No blocking findings.

## Test quality

- **TDD check**: `tdd-check.json` has status `exempt` with reason file `tdd-exempt.md`; its `head` is 5aa9f0690
  (backfilled by 130b163b1), not this review's head 44142fe6a — a backfill artifact the operator's decision accepts
  as a process record.
- **Exemption justified**: the phase diff touches ten `specs/**` evidence files and no source, test or configuration,
  so no test could have failed for this phase. T001 is read-only probes writing the baseline artifacts; T002 runs the
  plants gate. `tdd-exempt.md` cites `speckit-story-implement` step 5's skip-with-record, which matches the diff.
  The exemption is not a finding.
- **Red evidence, weakened tests, scaffold**: none exist — no test file was added or changed, there is no
  `red-commits` file and no `scaffold.sha` for this phase.
- **Mutation**: `mutation_command` is set (`pnpm run gate:mutation`), but the phase changes no source — only evidence
  artifacts under `specs/**`, which the mutation gate does not mutate and no test observes. A phase-scoped run would
  report zero mutants, which the procedure treats as a report to read, not a finding; the mission's real sources were
  mutation-proven at the final head (reviews/phase-5/mutation.md). Not run here, for that reason.
- **Evidence integrity** (T001's artifacts, spot-checked against the tree at the base): all six files present and
  well-formed; `exports-map.json` equals `packages/elements/package.json` `exports` at e4cbb83a, and all 56 export
  targets appear in `packed-files.txt`; `story-index.json` holds 452 entries whose ids are all
  slug(title) + `--` + slug(export key) — the ten entries whose explicit `name` differs (e.g. "Refusal with an
  eyebrow", storybook/stories/empty-state.stories.ts:52-53) track the export key, as Storybook derives ids from keys,
  not display names; `visual-baselines.txt` equals `git ls-tree storybook/baselines` at the base exactly (904 lines);
  `test-inventory.md` covers all 261 element test files (project attribution: R1-02); `forced-colors.md`'s 37 module
  sections are exactly the tree's positive-form modules (scope: R1-03).

## Checks run

Backfill review at branch HEAD 44142fe6a; the phase's diff is `specs/**`-only evidence, so no typecheck, lint or unit
run applies to it. The checks below are the ones the phase's records rest on.

| Check | Result |
|---|---|
| `pnpm run gate:plants -- --affected e4cbb83a102f228f6513c9e5b487a8657e5b4373 --list` (the procedure's plants comparison; judges no plant) | exit 0; `note: affected: every plant, by gates/bin/plants.ts (shared gate source)`; `347 of 347 plants selected, none judged (--list)` — the same selection class as the record ("every plant"); the cited path differs from the record's (`pnpm-lock.yaml`, not mapped) because the head moved since the run (R1-01) |
| plants.md base and command | base equals `reviews/phase-1/base.sha` (e4cbb83a...); command is `plants_command` with `--affected <phase base>`; output recorded verbatim |
| Phase diff scope | `git diff --name-only e4cbb83a..bcb7bdc71`: ten files, all under `specs/**` (six baseline artifacts, `base.sha`, `plants.md`, `tdd-exempt.md`, `tasks.md`); nothing outside the phase's task list changed |
| tasks.md tick diff | bcb7bdc71's `tasks.md` change is the T001/T002 checkbox ticks only |
| Baseline artifact integrity | as listed under Test quality (exports map, story ids, visual listing, test count, forced-colours module set) |
| Signoff | bcb7bdc71, 130b163b1 and 5aa9f0690 all carry the `Signed-off-by: MOES-Media` trailer |
| Constitution | I–VII vacuous for a `specs/**`-only diff (no element, CSS, event, I/O, story or baseline change); VIII covered by the exemption above; IX did not exist at phase-1 time (it landed at 9f11c1693, phase 7) |
| Config copies, pins, prefix | not applicable — the phase adds no configuration, dependency or `sk-`-prefixed name |

Tasks: T001 and T002 are ticked and their work is present as `tdd-exempt.md` lists it. Phase 1 changed nothing
outside its task list.

## Earlier findings

None. This is round 1.