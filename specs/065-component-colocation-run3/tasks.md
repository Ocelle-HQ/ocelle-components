---

description: "Task list for the component co-location migration (issue #174, Run 3)"
---

# Tasks: Component Co-location, Encapsulation and Atomic Design Boundaries

**Input**: Design documents from `/specs/065-component-colocation-run3/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/, quickstart.md

**Tests**: This is a structural migration with no runtime behavior change. "Test" work means: co-locating the
existing tests with their owner element (FR-004/FR-022), the red-first `gate:architecture` plants (FR-015,
constitution Principle VIII), and the committed per-phase `(project, file)` inventory-equivalence check (SC-006,
R-7/TESTABILITY-1-005). No new test suite is invented and no existing test is skipped, weakened or deleted.

**Organization**: Tasks follow the plan's R-7 implementation waves — (1) baseline capture and classification
inventory, (2) scaffold, (3) bottom-up element waves atoms → molecules → organisms → templates, (4) Storybook
identity, (5) architecture-gate finalization and governance — each labelled with the user stories it serves.
**US1 (consumers see zero change, P1) is cross-cutting**: its preservation assertions (packed package,
declarations, browser bundle, manifest, story ids/baselines, test inventory) run in every phase's affected-plants
step and in the final full-gate run (T042). Setup, Foundational and Polish phases carry no story label; the
element-wave, Storybook and gate phases carry the stories they advance.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: User story served (US1–US5 from spec.md)
- Exact file paths / path patterns in every description
- Every phase ends with the affected plant run of `node gates/bin/plants.ts -- --affected <phase base>`, kept in
  `reviews/phase-<N>/plants.md`; a phase never lists plant shards by number

## Path Conventions

Single pnpm workspace; the migrated package is `packages/elements/`. Element sources move from flat
`packages/elements/src/ocelle-*.ts` to `packages/elements/src/components/<layer>/<tag>/`; multi-owner
implementation modules move to `packages/elements/src/shared/`. The published `dist/` layout stays flat via the
post-build relayout step (R-1) — source paths change, shipped paths do not.

---

## Phase 1: Setup — baseline capture and classification inventory (R-7 phase 1)

Purpose: record the read-only evidence the preservation contract is judged against, and commit the classification
inventory the waves migrate from. No source moves in this phase.

- [ ] T001 Capture the pre-migration baseline evidence at the pinned base `d59b3e4522d0992802f75085d20fd26534e5475f` — package exports map, `custom-elements.json`, Storybook story index (titles/ids/variants), test inventory and packed-package file list — into `specs/065-component-colocation-run3/reviews/phase-1/baseline/` (US1 independent-test inputs)
- [ ] T002 Commit the classification inventory and the `(project, file)` test-inventory baseline (the SC-006 protection baseline, TESTABILITY-1-005): `data-model.md` § Classification inventory (atoms 24, molecules 16, organisms 11, templates 2 = 53) plus the per-vitest-project test-file list under `specs/065-component-colocation-run3/reviews/phase-1/`
- [ ] T003 Record the shared test Driver ownership map for the wave handoff (`packages/elements/test/scenarios/driver.ts`, `test/commands.ts`, `test/in-process.ts`, `test/browser/driver.ts`, `vitest.config.ts`) per tooling/speckit/README.md § shared test Driver handoff, with one owner per file

## Phase 2: Foundational — scaffold (R-7 phase 2)

Purpose: build the migration machinery and prove the architecture gate non-vacuous (red) before any element
moves. Blocking for every wave.

- [ ] T004 Create the component and shared source scaffolding: `packages/elements/src/components/{atoms,molecules,organisms,templates}/` and `packages/elements/src/shared/`, with the barrel convention documented in `contracts/component-directory.md` (no element moved yet)
- [ ] T005 [P] Implement `packages/elements/scripts/relayout.ts` — the in-process post-build relayout transform with specifier rewriting (R-1, classify() throws on any unclassifiable relative specifier) — with its red-first unit test in the mutation-included `elements` vitest project and a nested-scratch mission test in `elements-build`
- [ ] T006 Wire the relayout step into `packages/elements/package.json` build (after tsc, before pack), leaving the exports map and `files` field unchanged (R-1; US1)
- [ ] T007 [P] Implement R-2 dual-layout discovery in `packages/elements/scripts/manifest.ts` (nested source → flat-dist mapping, `shipsFlat`/`sourcePath`) and the matching `sourcePath` mapping in `gates/bin/manifest.ts`; `custom-elements.json` regenerates byte-identical (R-2 probe)
- [ ] T008 [P] Add the recursive stories glob for the new location in `storybook/.storybook/main.ts`, the root-tsconfig `@storybook/html-vite` paths mapping + eslint type-aware stories ignore so co-located stories keep typecheck/lint coverage, and the `packages/elements/tsconfig.json` excludes for `src/components/**/*.test.ts` and `src/components/**/*.stories.ts` so co-located tests/stories stay out of the shipped dist (R-4, R-13; FR-024/P1)
- [ ] T009 Update `vitest.config.ts` project include/touch patterns so test classification follows the files, not the old flat directories (R-3); `fileParallelism` and timing unchanged
- [ ] T010 Add the inventory-equivalence check — an `elements-node` unit test asserting the `(project, file)` test inventory matches the T002 baseline — that runs in every phase (SC-006, R-7)
- [ ] T011 Create the `gate:architecture` skeleton in the existing registry/plants shape (R-5): `gates/lib/architecture/` TypeScript-AST scan + rules over `contracts/architecture.md` A1–A8, `gates/bin/architecture.ts`, the rule inputs `gates/lib/architecture/inputs/{owned-set.json,same-layer-justifications.json,barrel-public.json}`, and red plants (≥1 per rejection rule + a valid control + an error plant) under `gates/plants/architecture/`; the gate fails red locally until Phase 5 (FR-014/FR-015, Principle VIII)
- [ ] T012 Run affected plants: `node gates/bin/plants.ts -- --affected <phase-2 base>`, kept in `reviews/phase-2/plants.md` (gates green; the architecture gate is the expected red until Phase 5)

## Phase 3: Atoms wave (24 elements) — R-7 phase 3, bottom-up

Serves US2 (maintainers find every component) and US3 (dependencies respect layers). Each element's move updates
its importers and co-locates its owned tests/stories/scenario bodies in the same wave so no phase leaves a broken
import. Element list = `data-model.md` § atoms.

- [ ] T013 [P] [US2] Migrate the 24 atoms per the inventory into `packages/elements/src/components/atoms/<tag>/`: move `<tag>.ts`, add the barrel `index.ts` exposing only the public interface (FR-001/FR-002), and separate component-owned styling into `<tag>.styles.ts` where applicable (FR-003, SPEC-1-01 — no empty style files)
- [ ] T014 [P] [US2] Co-locate each atom's owned `<tag>.test.ts`, `<tag>.touch.test.ts` (where the touch suite exists), `<tag>.scenarios.ts` and `<tag>.stories.ts` per FR-004/R-14, preserving `.test.ts` conventions, explicit execution-environment suffixes and the shared-Driver handoff for `test/scenarios/{driver,commands,in-process}.ts` and `test/browser/driver.ts`
- [ ] T015 [US3] Update every atom importer to the nested source path and resolve atom dependency edges — downward-only, same-layer only with a `same-layer-justifications.json` entry, no cycles (FR-008/FR-009/FR-010, contracts/architecture.md)
- [ ] T016 [US3] Move the multi-owner atom implementation modules to `packages/elements/src/shared/` per the R-9 placement rule, rewriting importers (FR-005)
- [ ] T017 Run affected plants + the inventory-equivalence check: `node gates/bin/plants.ts -- --affected <phase-3 base>` in `reviews/phase-3/plants.md` (gates green; US1 preservation assertions hold)

## Phase 4: Molecules wave (16 elements) — R-7 phase 3

Serves US2 and US3. Element list = `data-model.md` § molecules.

- [ ] T018 [P] [US2] Migrate the 16 molecules per the inventory into `packages/elements/src/components/molecules/<tag>/` (move `<tag>.ts`, barrel `index.ts`, `<tag>.styles.ts` where applicable — FR-001/FR-002/FR-003)
- [ ] T019 [P] [US2] Co-locate each molecule's owned tests/stories/scenario bodies per FR-004/R-14 with the shared-Driver handoff
- [ ] T020 [US3] Update molecule importers and resolve molecule dependency edges (downward/same-layer-justified, no cycles — FR-009/FR-010)
- [ ] T021 Move any remaining multi-owner molecule implementation modules to `src/shared/` per R-9 (FR-005)
- [ ] T022 Run affected plants + inventory-equivalence check in `reviews/phase-4/plants.md` (gates green)

## Phase 5: Organisms wave (11 elements) — R-7 phase 3

Serves US2 and US3. Element list = `data-model.md` § organisms.

- [ ] T023 [P] [US2] Migrate the 11 organisms per the inventory into `packages/elements/src/components/organisms/<tag>/` (move, barrel, styles — FR-001/FR-002/FR-003)
- [ ] T024 [P] [US2] Co-locate each organism's owned tests/stories/scenario bodies per FR-004/R-14 with the shared-Driver handoff
- [ ] T025 [US3] Update organism importers and resolve organism dependency edges (FR-009/FR-010)
- [ ] T026 Move any remaining multi-owner organism implementation modules to `src/shared/` per R-9 (FR-005)
- [ ] T027 Run affected plants + inventory-equivalence check in `reviews/phase-5/plants.md` (gates green)

## Phase 6: Templates wave (2 elements) + root barrel — R-7 phase 3

Serves US2 and US3. Element list = `data-model.md` § templates. Compound families move together.

- [ ] T028 [P] [US2] Migrate the 2 templates per the inventory into `packages/elements/src/components/templates/<tag>/`, moving each compound family's child elements together with the family's documented same-layer justification (FR-001, edge cases)
- [ ] T029 [P] [US2] Co-locate the templates' owned tests/stories/scenario bodies per FR-004/R-14 with the shared-Driver handoff
- [ ] T030 [US3] Update template importers and resolve template dependency edges (FR-009/FR-010)
- [ ] T031 [US1] Rewrite the root barrel `packages/elements/src/index.ts` to re-export from the component barrels (contract unchanged) and confirm `src/browser.ts` is untouched (FR-018)
- [ ] T032 Run affected plants + inventory-equivalence check in `reviews/phase-6/plants.md` (gates green; US1 preservation holds)

## Phase 7: Storybook identity — R-7 phase 4

Serves US5 (governance and navigation identity). Story ids and baseline keys are pinned, never regenerated.

- [ ] T033 [P] [US5] Co-locate the 45 element-titled stories per the inventory and organise Storybook navigation titles by Atomic Design layer while pinning the current explicit story `id`s (R-4, FR-013/FR-021)
- [ ] T034 [US5] Assign navigation roles for the 9 non-element composition/base/token stories that stay in `storybook/stories/` (R-4, edge cases)
- [ ] T035 [US5] Migrate the story-title pins in `storybook/test/integration/elements-stories.test.ts` to the layer titles in this wave (R-4/R-15)
- [ ] T036 [US5] Verify the built Storybook shows the same story ids, counts, variants, states and light/dark baseline keys as the T001 baseline — no baseline regenerated (FR-021, US5 independent test)
- [ ] T037 Run affected plants in `reviews/phase-7/plants.md` (gates green; visual regression passes against committed baselines)

## Phase 8: Architecture-gate finalization — R-7 phase 5

Serves US4 (CI catches architecture regressions). The gate lands in CI here; the Phase-2 red plants fire for real.

- [ ] T038 [US4] Finalize `gate:architecture` rules over the migrated tree and land its `gates/gates.json` entry (19 gates) + the `.github/workflows/ci.yml` architecture job in the registry-mirroring shape (FR-014/FR-015)
- [ ] T039 [P] [US4] Complete the rule inputs for the migrated tree: `gates/lib/architecture/inputs/owned-set.json`, `same-layer-justifications.json` (compound families + documented same-layer edges) and `barrel-public.json` (TESTABILITY-1-001, FR-016)
- [ ] T040 [US4] Prove the gate non-vacuous in CI: every planted violation (upward dependency, private import, misplaced file, cycle, shared-infra backdoor) fails for its intended reason and the valid migrated repository passes the same gate and all pre-existing required gates (FR-015, US4 independent test)
- [ ] T041 [US4] Run affected plants in `reviews/phase-8/plants.md` (all 19 gates green; mutation still detects meaningful changes after relocation — FR-023, no blanket exemption, no lowered threshold)

## Phase 9: Polish & cross-cutting — R-7 phase 5

Serves US1 (final preservation proof) and US5 (governance). No element moves.

- [ ] T042 [US1] Final full-gate run on the candidate: compare packed package, declarations, browser bundle and `custom-elements.json` against the T001 baseline at `d59b3e45`, and run every required gate (19) + visual regression against the committed baselines — the US1 independent test (FR-017…FR-024)
- [ ] T043 [P] [US5] Update documentation, scaffolding and developer/agent guidance that assume flat source paths (R-10); historical specs/ops/triage/review records stay immutable (FR-027)
- [ ] T044 [US5] Draft the constitutional principle **Component Co-location, Encapsulation and Atomic Design Boundaries** through `/speckit-constitution` for operator approval, recording any constitutional exceptions explicitly (FR-026); the proposal does not block the migration phases
- [ ] T045 Write the compatibility statement (published path contracts, exports map, individual entry points and browser bundle preserved; the sole sanctioned addition is the per-element styles emissions, operator decision FRESH-1-002(a); preservation P1 restated) in `specs/065-component-colocation-run3/contracts/preservation.md`
- [ ] T046 Run affected plants in `reviews/phase-9/plants.md` (final candidate green across all gates)

---

## Dependencies & Story Completion Order

```text
Phase 1 (baseline) → Phase 2 (scaffold) → Phase 3 (atoms) → Phase 4 (molecules)
  → Phase 5 (organisms) → Phase 6 (templates) → Phase 7 (Storybook) → Phase 8 (gate) → Phase 9 (polish)
```

- Phases 3→6 are strictly bottom-up (atoms before molecules before organisms before templates) so every
  intermediate tree stays importable and testable (R-7 rationale).
- Within a wave, the `[P]` tasks (T013/T014, T018/T019, T023/T024, T028/T029) touch different files and may run
  in parallel; the importer/edge tasks (T015, T020, T025, T030) follow the moves.
- Phase 7 depends on the templates wave (stories co-locate with their element); Phase 8 depends on Phase 2's gate
  skeleton plus the migrated tree; Phase 9 depends on all prior phases.
- US1 is satisfied continuously (every phase's plants run) and proven finally at T042.

## Parallel Execution Examples

- **Phase 3 (atoms)**: T013 (moves/barrels/styles) and T014 (co-located tests/stories) run in parallel across the
  24 atom directories; T015 (importer/edge updates) then T016 (shared moves) serialise on the moved tree.
- **Phase 9**: T043 (docs) is parallel to T042 (final gate run) and T044 (constitution proposal).

## Implementation Strategy

MVP = Phases 1–2 (baseline + scaffold with the red gate skeleton) — they prove the relayout/manifest machinery and
the gate's non-vacuity before any element moves. Then deliver the migration bottom-up (Phases 3–6), one reviewable
wave at a time, each ending green with the inventory-equivalence check protecting SC-006. Storybook identity
(Phase 7) and gate finalization (Phase 8) land after the tree is migrated; Phase 9 proves US1 end-to-end and files
the governance amendment. No implementation until the tasks gate passes.