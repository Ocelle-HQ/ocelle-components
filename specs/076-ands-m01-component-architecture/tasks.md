# Tasks: Component co-location, barrel APIs and Atomic Design boundaries

**Input**: Design documents from `/specs/076-ands-m01-component-architecture/` (spec.md, plan.md, research.md R-01..R-12, data-model.md, contracts/, quickstart.md).

**Mission base**: `f99bd33fc` at triage time — 53 exported elements; the branch has merged `origin/main` (`b843a430f`, #145 — three new shared modules `button-description.ts`, `tooltip-button.ts`, `tooltip-description.ts`, button/tooltip behaviour and tests, description-only CEM change), so the implementation baseline is the reconciled tree (`587e2c3b9`): every inventory fact re-probes there during Phase 1, and the historical evidence at `f99bd33fc` is never rewritten (ANDS-M01-IR-005). Implementation order follows research R-12: inventory/baseline/gate scaffold + flatten-dist identity first, shared-infrastructure move, bottom-up layer waves, registry wiring after the final wave, proofs, amendment + evidence. Every commit keeps the branch releasable; the only deliberate red commits are Principle VIII red-first proofs. Every phase ends with the affected plant run `pnpm run gate:plants -- --affected <phase base>`, recorded in `specs/076-ands-m01-component-architecture/reviews/phase-<N>/plants.md`.

**Tests**: explicitly requested — Principle VIII and R-12 step 1 make red-first tests mandatory for every new behaviour-bearing unit (gate rule tests, inventory derivation, flatten-dist), each naming its mutation kill path.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: capture the pre-migration evidence the whole mission is compared against (FR-012..FR-017, SC-004..SC-007).

- [X] T001 Capture the pre-migration evidence baseline on the reconciled tree (`587e2c3b9`, post-#145; `f99bd33fc` is triage-time evidence only, IR-005): packed `@ocelle/elements` `dist/` file list and package `exports` map, per-environment test inventory (Vitest projects), story ID/count/variant index from the Storybook build, visual baseline listing, and the per-module `@media (forced-colors: active)` block sets for the ~12 element modules no forced-colours scenario drives plus shared `control`/`form-control`/`overlay`/`overflow-region` (FR-015). Writes `specs/076-ands-m01-component-architecture/reviews/baseline/`. Prerequisites none.
- [X] T002 Run `pnpm run gate:plants -- --affected <phase base>`; record in `specs/076-ands-m01-component-architecture/reviews/phase-1/plants.md`. Prerequisites T001.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: R-12 step 1 and the pre-move discovery step — inventory, frozen public-api baseline, gate scaffold (red-first, unregistered), recursive manifest discovery with re-treed plants, flatten-dist identity on the flat tree (IR-001), known-conflict escalations. All gate-side and tooling; no element module moves; the required suite stays green (the unregistered gate has no CI job; flatten-dist is an identity here).

- [X] T003 [P] Red-first rule tests for the gate scaffold: R1–R8 finding shapes and the exit contract (0 clean / 1 findings `<location>: architecture: <rule>: <message>` / 2 could-not-run) per `contracts/architecture-gate.md`, each test naming its mutation kill path; manifest.test.ts precedent. Writes `packages/elements/test/node/architecture-rules.test.ts`. Prerequisites none.
- [X] T004 [P] Inventory generator with red-first derivation tests under `packages/elements/test/node/` (kill paths named): deterministic, sorted, byte-stable regeneration; `inventory.json` shape per `contracts/component-inventory.md` (elements/owned/publicMembers/imports/declaredEdges/composition/ambiguous, shared consumers, unowned). Writes `packages/elements/scripts/inventory.ts` and the `architecture:inventory` package script. Prerequisites none.
- [X] T005 [P] Declaration-surface baseline generator (R-05): each entry module's classes plus non-`@internal` public types as its sources and `.d.ts` declare them today; cross-check the CEM's 12 non-class exports (`IconName` + all 11 `WorkflowCanvas*`); generate and commit the frozen baseline. Writes `packages/elements/scripts/public-api-baseline.ts`, the `architecture:baseline` package script, `packages/elements/architecture/public-api-baseline.json`. Prerequisites none.
- [X] T006 Gate scaffold implementing rules R1–R8 with the exit contract and `--root` (contracts/architecture-gate.md), making T003 green against the current tree; NOT registered in `gates/gates.json` (registration waits for Phase 4 — the gate is red on the unmigrated tree by design and an unregistered gate has no CI job). Writes `gates/bin/architecture.ts`. Prerequisites T003, T004, T005.
- [X] T007 Recursive manifest discovery (R-08): `packages/elements/scripts/manifest.ts` and `gates/bin/manifest.ts` discover `src/components/**/<tag>.ts` unioned with the existing flat `src/ocelle-*.ts` pattern until the last element module moves (a mixed tree must stay discoverable so every wave ends green), plus reachable internal superclass modules from `src/shared/`; source→shipped mapping `src/components/<layer>/<tag>/<tag>.ts` → `dist/<tag>.js`, shared modules keep pre-migration flat `dist/<name>.js`; `custom-elements-manifest.config.mjs` kept in step; output normalisation untouched. Same step re-trees all 10 `gates/plants/manifest/*/tree` trees to the nested layout with updated expected finding locations and updates the flat-layout pins in `gates/test/manifest.test.ts` (:12, :34, :149, :244, :294, :325, :344, :374). Writes `packages/elements/scripts/manifest.ts`, `gates/bin/manifest.ts`, `packages/elements/custom-elements-manifest.config.mjs`, `gates/plants/manifest/*/tree/`, `gates/test/manifest.test.ts`. Prerequisites none.
- [X] T008 Record the known rule conflicts and their governance escalations (R-03, R-12 step 1): the `overlay`→`ocelle-icon` shared→component import and the three component→component `@internal` member imports (`setContextSidebarCompact`, `setNavItemPresentation`, type `Row`) in the inventory rationale, with issue #151 escalations scheduled before the gate lands, each carrying its operator decision (2026-12-14, `reviews/conflict-decisions.md`): overlay→icon removed; helpers and `Row` to `src/shared/`. Writes `packages/elements/architecture/rationale.md`. Prerequisites T004.
- [X] T009 Widen `gates/bin/story-evidence.ts` `implementationStoryPath` so component story paths are accepted alongside `^storybook/stories/…`, and update the old-path pins in `gates/test/integration/test-workflow-evidence.test.ts` (R-09; gate-side, additive, green on the flat tree). Writes `gates/bin/story-evidence.ts`, `gates/test/integration/test-workflow-evidence.test.ts`. Prerequisites none.
- [X] T020 [P] `packages/elements/scripts/flatten-dist.ts` red-first under `packages/elements/test/node/` (kill path: a mutated flatten mapping or specifier rewrite), then the implementation and the package `build` script wiring: after `tsc`, move each element's `dist/components/<layer>/<tag>/<tag>.{js,d.ts,…}` to `dist/<tag>.js`(+`.d.ts`) and shared modules back to their pre-migration flat `dist/<name>.js` paths, rewriting relative specifiers deterministically from the inventory's module graph; `dist/index.js` and `dist/browser/` keep their paths; the `exports` map is untouched; no test/story output exists to move (R-02, FR-016). On the unmigrated tree this is an identity — every wave ends with the flat `dist/` paths live and every dist-consuming gate green (ANDS-M01-IR-001). Writes `packages/elements/scripts/flatten-dist.ts`, `packages/elements/test/node/flatten-dist.test.ts`, `packages/elements/package.json`. Prerequisites T004.
- [X] T010 Run `pnpm run gate:plants -- --affected <phase base>`; record in `specs/076-ands-m01-component-architecture/reviews/phase-2/plants.md`. Prerequisites T003–T009, T020.

**Checkpoint**: foundation ready — inventory, baseline, gate scaffold, discovery and the flatten-dist identity exist; no element has moved.

---

## Phase 3: User Story 1 — One directory per component, with everything it owns inside (Priority: P1) 🎯 MVP

**Goal**: every element owns one co-located directory under `packages/elements/src/components/<layer>/` with implementation, `<tag>.styles.ts`, element-owned tests/scenarios/fixtures/story and an `index.ts` barrel equal to its frozen public member set; truly shared infrastructure lives in `src/shared/`; bottom-up waves keep dependency direction provable mid-migration (FR-001..FR-005, FR-012..FR-016).

**Independent test**: enumerate every exported element from the repository: each has a directory holding the required files, its barrel exposes the pre-migration public interface, no orphan component-specific file remains, and the packed-package/manifest/test-inventory comparisons against T001's baseline show only the intended moves.

### Implementation for User Story 1

- [X] T011 [US1] Shared-infrastructure move (R-03) + config surfaces (R-09): non-element `src/`-root modules (`define.ts`, `control.ts`, `focusable.ts`, `form-control.ts`, `icon-svg.ts`, `icons.ts`, `internals.ts`, `live.ts`, `naming.ts`, `bubble.ts`, `card-context.ts`, `lane-count.ts`, `list-detail-measure.ts`, `anchored-popover-placement.ts`, …) move to `src/shared/` with import-specifier rewrites and inventory consumers; the recorded conflicts resolve per the operator decisions (`reviews/conflict-decisions.md`): `overlay.ts` moves without its `ocelle-icon` side-effect import, and the shell-presentation helpers (`setContextSidebarCompact`, `setNavItemPresentation`, `setNavItemCompact`) plus the `Row` interface move to `src/shared/` with structural parameter types; `vitest.config.ts` exclude and `elements-touch` include move to the nested touch patterns (still excluding package-level `test/` dirs); test-lint/ESLint file patterns and the config-copies pair re-checked; `packages/elements/tsconfig.json` excludes `**/*.stories.ts`, `**/*.test.ts`, `**/*.scenarios.ts` from emit and `storybook/.storybook/main.ts` extends its stories glob to `../../packages/elements/src/components/**/*.stories.ts` (spike proof `reviews/premigration-proof/spike.md`: without the excludes, co-located stories/tests emit into the package; without the glob extension the Storybook build never picks them up; story IDs derive from titles, so the glob extension preserves identity — T028 verifies); `packages/elements/package.json` adds devDependency `@storybook/html-vite` `10.6.5` — the pin the Storybook workspace already locks, so no version enters the tree that is not already pinned (spike proof: without it the root typecheck gate fails the co-located stories' type imports with TS2307; the lockfile updates via `pnpm install --lockfile-only` because frozen-lockfile is enforced). Writes `packages/elements/src/shared/`, `vitest.config.ts`, ESLint/test-lint configs, `packages/elements/tsconfig.json`, `storybook/.storybook/main.ts`, `packages/elements/package.json`, `pnpm-lock.yaml`. Prerequisites T006, T007.
- [X] T012 [US1] Atoms wave — first element-moving wave: move each atom's implementation, styles (mechanical extraction to `<tag>.styles.ts`, verbatim), element-owned tests/scenarios/fixtures/story (existing stems and environment suffixes kept) into `src/components/atoms/<tag>/` with an `index.ts` barrel per R-05; rewrite specifiers including each moved story's non-element sibling imports; the `anchored-popover` demo-helper + CSS pair moves with its story; `pane-action-footer.stories.ts` and its helper pair STAY in the Storybook workspace (documented shared location in the rationale). The first moving wave also lands: the rename-delta mutation plant in `gates/plants/mutation/` (base/head rename delta proving moved-file detection permanently, R-09) and the staying composition modules' specifiers for the targets this wave moves. Wave end: regenerate the committed `custom-elements.json` (byte-identical modulo module paths), full gate suite green, contract comparisons against T001, `gates/lib/test-evidence.ts` `measuredSeconds` keys for this wave's moved files updated in-wave. Writes `packages/elements/src/components/atoms/`, `gates/plants/mutation/`, `packages/elements/custom-elements.json`, `gates/lib/test-evidence.ts`, `packages/elements/architecture/inventory.json` + `rationale.md`. Prerequisites T011.
- [X] T013 [US1] Molecules wave — same mechanics as T012 for `src/components/molecules/`, including in-wave evidence-pin updates and the staying composition modules' specifiers for this wave's targets. Writes `packages/elements/src/components/molecules/` and the in-wave surfaces T012 names. Prerequisites T012.
- [X] T014 [US1] Organisms wave — same mechanics for `src/components/organisms/`. Writes `packages/elements/src/components/organisms/` and the in-wave surfaces T012 names. Prerequisites T013.
- [X] T015 [US1] Templates wave — same mechanics for `src/components/templates/`; after the last element module moves, drop the flat `src/ocelle-*.ts` discovery pattern so T007's union becomes recursive-only. Writes `packages/elements/src/components/templates/`, `packages/elements/scripts/manifest.ts`, `gates/bin/manifest.ts`. Prerequisites T014.
- [X] T016 [US1] Run `pnpm run gate:plants -- --affected <phase base>`; record in `specs/076-ands-m01-component-architecture/reviews/phase-3/plants.md`. Prerequisites T012–T015.

**Checkpoint**: the co-located structure exists, dependency direction is provable mid-migration, and every contract comparison against the pre-migration baseline holds.

---

## Phase 4: User Story 2 — Layers are explicit, dependencies flow downward, and a gate proves it (Priority: P1)

**Goal**: `gate:architecture` lands with its registry wiring and defect plants, proves every rule class can fail, and passes the valid migrated repository with no exemptions (FR-007..FR-011, SC-002, SC-003).

**Independent test**: the gate fails each planted violation class for its intended reason and passes the valid repository; the inventory records every element exactly once with one layer and documented rationale for ambiguous calls.

### Implementation for User Story 2

- [x] T017 [US2] `gates/plants/architecture/` (repo-tree form): one violation plant per rule (`fail-placement`, `fail-private-import`, `fail-layer-direction`, `fail-cycle`, `fail-undeclared-edge`, `fail-shared-boundary`, `fail-barrel`, `fail-inventory-stale`; `fail-private-import` explicitly covers SC-003's missing-component-boundary class — an import resolving to a non-barrel path is an R2 finding, analysis E2), one error plant (`error-missing-inventory` → exit 2) and pass controls (`pass-repository` — zero exemptions, presupposing the T008 conflicts are resolved through their scheduled escalations; `pass-shared-usage`); each fail plant carries an inventory-consistent regenerated tree and expects exactly its own rule's findings; `gates/lib/plant-repo.ts` copies `packages/elements/architecture` alongside `packages/elements/src`. Writes `gates/plants/architecture/`, `gates/lib/plant-repo.ts`. Prerequisites T006, T015.
- [x] T018 [US2] Registry coordination in one step (R-10): `gates/gates.json` 18 → 19 entries (id `architecture`, CI check "Architecture", `pnpm run gate:architecture`, plantCommand, plantForm `repo-tree`), `gates/lib/registry.ts` fr020 list, `.github/workflows/ci.yml` Architecture job, `specs/001-repository-foundation/contracts/ci-checks.md` ("Gate IDs: 18" → 19, "Required check names: 19" → 20), `gates/README.md` row (documentation the plants job does not read, incl. what the gate does not prove). Prerequisites T017.
- [x] T019 [US2] Prove the gate: `pnpm run gate:architecture` exits 0 on the migrated repository with no exemptions; `pnpm run gate:plants` reports the architecture fail/error/pass plants detected with the gates.json ↔ ci.yml ↔ ci-checks.md ↔ registry sets agreeing; run `pnpm run gate:plants -- --affected <phase base>` and record in `specs/076-ands-m01-component-architecture/reviews/phase-4/plants.md`. Prerequisites T018 and the T011 implementations of the four recorded conflict resolutions (operator decisions 2026-12-14, issue #151, `reviews/conflict-decisions.md`) in the tree — `pass-repository` stays zero-exemption and the exit-0 proof cannot precede them (analysis E1, closed by decision).

**Checkpoint**: the architecture is machine-checked; directory names are no longer the evidence.

---

## Phase 5: User Story 3 — Consumers and gates see zero change (Priority: P1)

**Goal**: the packed package, declarations, browser bundle, manifest, visual pixels and full test inventory are semantically identical to the pre-migration baseline after the move (FR-012..FR-017, SC-004..SC-007).

**Independent test**: compare the packed package, declarations, browser bundle, manifest and test/story inventory against T001's baseline, then run the full required gate suite on the exact landing candidate.

### Implementation for User Story 3

- [X] T021 [US3] Final manifest regeneration: the committed `custom-elements.json` regenerates byte-identical modulo module paths against the pre-migration CEM, every manifest module path resolves to a shipped file, `pnpm run gate:manifest` green (FR-014, SC-004). Writes `packages/elements/custom-elements.json`. Prerequisites T020.
- [X] T022 [US3] Packed-package comparison against T001's baseline: every `./ocelle-<tag>.js` entry, `dist/index.js`, `dist/browser/ocelle-elements.js` and declarations present at the pre-migration paths; export map identical; registration/side-effect semantics unchanged (FR-013). Writes the comparison evidence under `specs/076-ands-m01-component-architecture/reviews/`. Prerequisites T021.
- [X] T023 [US3] Forced-colours preservation check: per-module `@media (forced-colors: active)` block sets before (T001) vs after identical for the ~12 element modules plus shared `control`/`form-control`/`overlay`/`overflow-region` (FR-015, quickstart § 2). Writes the check evidence under `specs/076-ands-m01-component-architecture/reviews/`. Prerequisites T020.
- [X] T024 [US3] Visual regression against the existing committed baselines passes with no refresh (`git status` shows no baseline file touched) and `pnpm run gate:axe` is green (SC-005). Prerequisites T020.
- [x] T025 [US3] Mutation proof: `pnpm run gate:mutation -- --base <reconciled base>` (the reconciled tree `587e2c3b9`; `f99bd33fc` is triage-time evidence only, IR-005) — changed-line selection accounts for relocations, the T012 rename-delta plant proves moved-file detection, representative plants on moved files fail for the right reason, equivalent-mutant records intact, #40/#55 timing limits respected (SC-007). Prerequisites T020.
- [X] T026 [US3] Full required suite on the exact landing candidate: typecheck, lint, style-lint, test-lint, unit-tests, csp, prefix, contrast, brand-rules, storybook-build, manifest, pins, config-copies, sandbox-paths, plants, signoff — no threshold lowered, moved files not blanket-exempt (FR-017, SC-006). Prerequisites T019, T021–T025. Evidence: CI run 50534852085 on head `6c39143ed`; receipt `reviews/phase-5/suite.md`.
- [X] T027 [US3] Run `pnpm run gate:plants -- --affected <phase base>`; record in `specs/076-ands-m01-component-architecture/reviews/phase-5/plants.md`. Prerequisites T026. Evidence: receipt `reviews/phase-5/plants.md` (CI run 50534852085, plants plan and all 77 shards green on head `6c39143ed`).

**Checkpoint**: zero observable change, proven against the captured baseline.

---

## Phase 6: User Story 4 — Storybook navigation reflects the layers without touching story identity (Priority: P2)

**Goal**: story titles, IDs, variants, states and light/dark baseline keys are preserved through the move; the sidebar-layering trade-off is presented for an operator decision, not taken (FR-010, SC-005).

**Independent test**: build Storybook before and after: story IDs, counts and variants are identical.

### Implementation for User Story 4

- [X] T028 [US4] Compare the migrated Storybook build's story ID set, counts and variants against T001's baseline index — identical (IDs derive from untouched titles); record the comparison under `specs/076-ands-m01-component-architecture/reviews/`. Prerequisites T015, T021.
- [X] T029 [US4] Record the sidebar trade-off for the operator decision (SB 10.6.5 groups the sidebar by title hierarchy only; no title-preserving grouping API; navigation stays flat this mission; the trade-off is presented per FR-010/US4-2 and R-07 — baselines are never regenerated to conceal a difference). Writes the presentation into the PR evidence (T033) and `specs/076-ands-m01-component-architecture/reviews/phase-6/`. Prerequisites T028.
- [X] T030 [US4] Run `pnpm run gate:plants -- --affected <phase base>`; record in `specs/076-ands-m01-component-architecture/reviews/phase-6/plants.md`. Prerequisites T029. Evidence: receipt `reviews/phase-6/plants.md` (same CI run 50534852085 full-set verdict).

---

## Phase 7: User Story 5 — The architecture outlives the migration (Priority: P2)

**Goal**: the authoring convention is documented, the constitutional principle rides the mission PR through the amendment process, and the PR carries the full evidence package with the operator merging (FR-018, FR-019).

**Independent test**: a new component authored per the documented convention is accepted by the gate without exemptions; the amendment states the principle, rationale and relation to Principles I–VIII and waits for operator approval.

### Implementation for User Story 5

- [X] T031 [US5] Constitutional amendment (R-11): Principle IX "Component Co-location, Encapsulation and Atomic Design Boundaries" in `.specify/memory/constitution.md`, version 1.3.1 → 1.4.0 (MINOR), "Last Amended" updated; the text states the principle, its rationale and its relation to Principles I–VIII; operator ratifies at merge. Writes `.specify/memory/constitution.md`. Prerequisites none.
- [x] T032 [US5] New-component authoring guide with examples in the `gates/README.md` architecture section: directory layout per layer, barrel per R-05 (CEM class + frozen baseline members), declared edges per R-04, style extraction, test/story co-location, known conflicts and the escalation path. Writes `gates/README.md`. Prerequisites T018.
- [X] T033 [US5] PR evidence package per FR-019: migration inventory, architecture decisions, before/after API/test/story evidence, gate receipts, the constitutional amendment, the sidebar trade-off presentation (T029), unresolved findings (the four escalated conflicts, issue #151), the explicit compatibility statement, reviewable signed-off commits, and the statement that the operator merges. Writes the PR body and `specs/076-ands-m01-component-architecture/reviews/` evidence index. Prerequisites T019, T022–T026, T029, T031, T032. Evidence: `reviews/evidence-index.md` and the PR #164 body (`reviews/pr-body.md`).
- [X] T034 [US5] Run `pnpm run gate:plants -- --affected <phase base>`; record in `specs/076-ands-m01-component-architecture/reviews/phase-7/plants.md`. Prerequisites T033. Evidence: receipt `reviews/phase-7/plants.md` (same CI run 50534852085 full-set verdict).

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: end-to-end validation of the delivered migration.

- [X] T035 Run the quickstart.md validation (§ 1 gate real, § 2 nothing public changed, § 3 behaviour and pixels unchanged, § 4 mutation catches moved code, § 5 full suite and record) plus its three negative checks: deleting a component barrel's public-type export fires R7; an atom importing a molecule fires R3; marking a baseline "updated" after a visual diff fires `gate:visual differs`. Writes the validation record under `specs/076-ands-m01-component-architecture/reviews/`. Prerequisites T033. Evidence: validation record `reviews/phase-7/quickstart.md`.
- [X] T036 Run `pnpm run gate:plants -- --affected <phase base>`; record in `specs/076-ands-m01-component-architecture/reviews/phase-8/plants.md`. Prerequisites T035. Evidence: receipt `reviews/phase-8/plants.md` (same CI run 50534852085 full-set verdict).
- [X] T037 Make the gates-side mutation shards of this mission's diff complete within the 10-minute non-elements job cap (operator decision 2026-12-20, `specs/076-ands-m01-component-architecture/reviews/phase-8/round-2.md`: CI run 50534852085 cancelled the `gates/lib/plant-repo.ts` and `gates/bin` mutation shard groups at the cap; the epic attributes shard bounds to #40/#55/#48 with their own lifecycle, but the operator chose to fold them as PR defects here). Decide from measurement — run the gates-side mutation shard locally against this mission's diff and time it — whether the bound to change is the shard caps in `gates/lib/mutation/shards.ts` (`maxEntries`/`maxLines`) or the job timeout expression in `.github/workflows/ci.yml`, whichever the evidence supports; implement test-first (the caps are pinned in `gates/test/mutation-shards.test.ts`, the timeout expression in `gates/test/ci-workflow.test.ts`), record the bound decision in the `shards.ts` header where the existing operator decisions are recorded, and update `gates/README.md` and `specs/001-repository-foundation/contracts/ci-checks.md` if the check's documented shape changes. Writes `gates/lib/mutation/shards.ts`, `.github/workflows/ci.yml` (if the evidence supports it), the corresponding test files, and the two docs if their shape changes. Prerequisites T036. Evidence: the bound is the job timeout, not the shard caps, recorded in the `.github/workflows/ci.yml` comment beside the timeout expression (the round-2 contract allows the ci.yml comment; the `shards.ts` caps stand): the `gates/lib/plant-repo.ts:97-537` group is one entry — the smallest shard, which no `maxEntries`/`maxLines` bound can shrink — and both groups were cancelled at the 10-minute cap on CI run 50534852085. Measured locally on 8 cores (taskset -c 0-7, clean environment, base 587e2c3b9): the gates/bin group (8 entries, 110 lines) ran 11m21s — initial test run 95.5 s of 7168 tests, 176 mutants ≈ 9.6 min — and the single plant-repo entry ran 5m06s (37 mutants); the 4-core CI runner doubles the run, so the timeout expression gains a gates-side branch of 40 minutes (op 015 Q3 A on the projected ~24-minute CI job). Test-first: red `38d03433e`, fix `9a401d25b`, both pinned in `gates/test/ci-workflow.test.ts`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies — can start immediately.
- **Foundational (Phase 2)**: depends on Setup; BLOCKS all user stories (inventory, baseline, scaffold and discovery precede every move).
- **US1 (Phase 3)**: depends on Foundational; waves are strictly sequential bottom-up (an atom moves before anything importing it).
- **US2 (Phase 4)**: depends on US1 (the gate passes the migrated tree); registry wiring lands only after the final wave.
- **US3 (Phase 5)**: the proofs depend on US1's moved tree (flatten-dist T020 already landed in Phase 2 as an identity, IR-001); T026 depends on US2's gate. US2 and US3's independent tasks touch disjoint files and may interleave.
- **US4 (Phase 6)**: depends on US1 (stories moved) and the final manifest regeneration.
- **US5 (Phase 7)**: depends on the proofs; the amendment is design-side and may be authored at any point before the PR.
- **Polish (Phase 8)**: depends on everything.

### Within Each User Story

- Red-first tests are written and FAIL before their implementation commits (T003→T006, T004, T020).
- Waves run bottom-up: atoms → molecules → organisms → templates; never top-down.
- Every wave ends green: full gate suite + contract comparisons + in-wave evidence-pin updates.

### Parallel Opportunities

- T003, T007, T009 are mutually independent (different files) and can run in parallel. Write ownership: T004, T005 and T020 serialize their `packages/elements/package.json` script edits (T004 → T005 → T020); their other files stay disjoint, so the rest of each task remains parallel-safe.
- T031 (constitution) is independent of the migration tasks until the PR assembles.
- US2's T017/T018 and US3's T021..T025 touch disjoint surfaces and may interleave after US1 (flatten-dist T020 lands in Phase 2).

---

## Parallel Example: Foundational

```bash
# After T001, launch independently:
Task: "Red-first rule tests … packages/elements/test/node/architecture-rules.test.ts"
Task: "Inventory generator + derivation tests … packages/elements/scripts/inventory.ts"
Task: "Baseline generator … packages/elements/scripts/public-api-baseline.ts"
Task: "Recursive manifest discovery + plant re-treering … gates/bin/manifest.ts"
Task: "story-evidence regex widening … gates/bin/story-evidence.ts"
# Write ownership: the inventory and baseline generators serialize their `packages/elements/package.json` script edits (T004 → T005); T020's build-script edit follows in Phase 2.
```

---

## Implementation Strategy

### MVP First (structure with preserved contracts)

1. Phase 1 + Phase 2 → inventory, frozen baseline, gate scaffold, discovery, flatten-dist identity.
2. Phase 3 (US1) → the co-located structure, waves green at every step.
3. **STOP and VALIDATE**: contract comparisons against the T001 baseline; the structure is independently testable.

### Incremental Delivery

4. Phase 4 (US2) → the gate proves the structure and keeps proving it.
5. Phase 5 (US3) → zero-change proof on the exact landing candidate.
6. Phases 6–7 (US4, US5) → identity verification, amendment, docs, PR evidence.
7. Phase 8 → quickstart validation end to end.

---

## Notes

- [P] tasks = different files, no dependencies.
- Historical specs/ops/triage evidence is never rewritten to match the new paths (issue #151).
- No dependency upgrades, no behavioural edits, no "while we're here" fixes (R-01); genuine design conflicts escalate through issue #151, never silently resolved.
- The four known conflicts (overlay→icon; the three `@internal` member imports) are resolved by operator decision (2026-12-14, issue #151, `reviews/conflict-decisions.md`) and implemented in T011: overlay's side-effect import removed, helpers and `Row` to `src/shared/` — `pass-repository` stays zero-exemption. FR-009 ownership (analysis E1): relocation-level violations are resolved by the waves themselves (R-01); the four design conflicts were owned by T008's escalation and closed by these decisions.
- Commit after each task or logical group, DCO-signed; the operator merges.