# Tasks: Component co-location, barrel APIs and Atomic Design boundaries

**Input**: Design documents from `specs/076-component-colocation-atomic-design/` — [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md) (R-01..R-13, probes P-1..P-5), [data-model.md](data-model.md), [contracts/](contracts/) (architecture-gate, component-layout, build-mechanism, manifest-mapping, test-classification, storybook-identity), [quickstart.md](quickstart.md), [design-assurance.json](design-assurance.json), [constitution-amendment.md](constitution-amendment.md) (operator-approved record: [reviews/plan/gate-decisions.md](reviews/plan/gate-decisions.md) §2).

**Tests**: Required — constitution Principle VIII (test-first, proven non-vacuous) and FR-021/FR-024. Every mechanism ships a red-first unit test; every move wave is inventory-reconciled red→green (R-09) before it merges.

**Organization**: Phases follow the plan's migration waves (research R-08), each a self-contained gate-green merge unit: Phase 1=W1 foundation, 2=W2 build, 3=W3 manifest, 4=W4 atoms, 5=W5 molecules, 6=W6 organisms, 7=W7 templates, 8=W7S shared relocation, 9=W8 storybook+gate, 10=W9 verification+governance. `[USn]` labels map tasks to spec user stories for traceability; wave tasks that span stories carry no single label.

**Format**: `[ID] [P?] [Story] Description` — exact repository-relative paths in every description.

Every phase ends with the affected plant run `pnpm run gate:plants -- --affected <phase base>`, kept in `reviews/phase-<N>/plants.md`; a phase never lists plant shards by number.

---

## Phase 1: W1 — Foundation and gate data (no production source moves)

**Purpose**: Commit the data every later wave consumes: the architecture registry, the test-classification inventory, baseline evidence fixtures, and the R-09 reconciliation tool. The `architecture` gate binary is NOT wired here (W8 — PLAN-ARCHITECTURE-1-003); W1 carries the approved amendment record only.

- [X] T001 [US3] Commit `packages/elements/architecture.json` registry data per contracts/architecture-gate.md: `placements` keyed by full tag — layer per research R-01 (19 atoms, 21 molecules, 7 organisms, 6 templates) + `publicExports` per tag (root-barrel export names for the tag ∪ names other components import through the barrel: `setContextSidebarCompact`, `setNavItemPresentation`, `Row` — exported `@internal` in element modules, absent from the root barrel; R-10/PLAN-ARCHITECTURE-2-002); documented same-layer edges (app-shell→context-sidebar; app-shell→top-bar; nav-item→tooltip; pill-tag→tooltip), skip-layer edges (app-shell→nav-item; workflow-canvas→workflow-node; top-bar→brand-mark, top-bar→icon), and `sharedBoundaries` (the single documented overlay→ocelle-icon element-module side-effect registration — PLAN-FRESH-2-003); schema-conformant for the W8 gate to consume unchanged.
- [X] T002 [US5] Create `specs/076-component-colocation-atomic-design/inventory/test-classification.json` per contracts/test-classification.md (R-05/R-09): classify all 261 `packages/elements/**/*.test.ts` and the 63 scenario bodies (single-owner: 30 bodies co-locate as body-qualified `<body>.scenarios.ts` in the owner's directory — corrected census 2026-12-29, full enumeration at research R-05/R-08, PLAN-FRESH-7-001/ARCHITECTURE-7-001; the moved rows also record each file's own outgoing-specifier rewrites — the 30 scenario bodies (test-local infrastructure + tokens/test table + `?raw` asset imports) and the 189 moved `.test.ts` rows (test-local infrastructure: serve/in-process/driver/commands/layout-wait — plus the two wildcard asset edges, `test/link.test.ts` `?url` (W4/T020) and `test/personal-rail.test.ts` `?raw` (W7/T030), typecheck-invisible — the wave's vitest run is the detection point; R-05 collateral, PLAN-FRESH-9-003/ARCHITECTURE-10-002); the other 33 stay — 19 cross-component/multi-consumer element bodies incl. button/link + 14 non-element infrastructure files per R-09) by execution environment (`elements`, `elements-touch`, `elements-node`, `elements-build`, `elements-browser`, `elements-browser-file`), owner (element `<short>` vs shared) and relocation target; cover the dual-basename touch pairs (harness, data-table, tooltip in both `test/` and `test/browser/`), the 52 element-owned entry tests (9 `entry-ocelle-*` + 43 `entry-<short>`; `entry-root` stays shared), and the 179 `../src/`-importing files' owner split.
- [X] T003 [US1] Capture baseline evidence per quickstart §1 and commit it as comparison fixtures under `specs/076-component-colocation-atomic-design/inventory/baseline/`: staged-dist file list + hashes (the comparison scope — PLAN-FRESH-1-008; `dist/` is gitignored so no git-diff is possible there), `packages/elements/custom-elements.json` hash, the 452-entry story-ID list from `storybook/dist/index.json`, and the vitest inventory from `node gates/bin/test-shards.ts plan <fixture> 6` (CI shard count — ci.yml:58).
- [X] T004 [US3] Record the observed-edge reconciliation (R-02): static imports, re-exports, side-effect imports and composition/registration edges derived from the pinned tree vs the T001 registry — the 12 side-effect element imports, upward edges reclassified into molecules (nav-item, pill-tag), the form-control→live placed edge, and every documented exception; discrepancies resolved without observable behavior change (FR-011).
- [X] T005 [US5] Enumerate `gates/plants/**` fixture ownership (R-05): every plant tree referencing an element source path gets a same-wave update owner (W4..W8) recorded next to the inventory; plants are never blanket-exempted (FR-022).
- [X] T006 [US5] Red (tests only): `packages/elements/test/node/check-test-inventory.test.ts` — R-09 join semantics (inventory JSON × post-move shard plan; scope = the six `elements*` projects; join key = inventory file ∪ target; scenario-body rows reconciled against the move set / tree existence, project n/a (PLAN-ARCHITECTURE-8-001); extra scoped plan entries require the committed mission-added allowlist — PLAN-FRESH-2-002); failing against the missing implementation.
- [X] T007 [US5] Green: implement `packages/elements/scripts/check-test-inventory.ts` (usage: `<inventory.json> <plan.json> <wave>`; exit 0/1); it passes joining the T002 inventory's test rows against the unmigrated tree's own plan output and its scenario-body rows against tree existence / the move set.
- [X] T008 [US6] W1 evidence carries the approved amendment record only: reference `constitution-amendment.md` + `reviews/plan/gate-decisions.md` §2 (operator-approved 2026-12-29, SC-007). No `.specify/memory/constitution.md` change in any mission commit — the landing is the Phase 10 governance item (R-12(c); PLAN-FRESH-3-008).
- [X] T009 Phase gate: R-09 reconciliation of the unmigrated tree (T007 green), quickstart §2 focused checks, and the affected plant run `pnpm run gate:plants -- --affected <phase-1 base>` recorded in `reviews/phase-1/plants.md`.

## Phase 2: W2 — Build mechanism (staging-flatten; dist byte-identical)

**Goal**: The build stages the nested-capable source tree back to the flat module set so `dist/` stays byte-identical (R-03, R-13). **Independent test**: T013 probe P-2a — staging today's flat tree reproduces today's dist exactly.

- [X] T010 [US1] Red (tests only): `packages/elements/test/node/flatten.test.ts` (Principle VIII — written before the transform): staging transform on today's flat tree; `@ocelle-styles-record` header exact-reconstruction of extracted styles (R-13: 50 combined + 2 standalone styled element modules; `ocelle-form-input.ts` carries no css literal — doc-only `@csspart` hits); staging-transform checks assert on staged output, not sources.
- [X] T011 [US1] Green: implement `packages/elements/scripts/flatten-for-build.ts` + `packages/elements/tsconfig.build.json` (rootDir=staging, outDir=dist) + declaration-map fixup; both specifier forms (`../../../<n>.ts` and `../../../shared/<n>.ts`) resolve per contracts/build-mechanism.md §Pipeline; add the staging step before `tsc` to `packages/elements/package.json`'s `build` script (the pinned script runs `tsc -p tsconfig.json`, which on the migrated tree emits nested dist and would fail the P-2b byte-comparison (T021) — EXEC-001/ARCH-007).
- [X] T012 [US5] Switch the browser moduleBuild input to the staging tree: `packages/elements/test/browser/global-setup.ts:57-67` (R-05).
- [X] T013 [US1] Probe P-2a green: staged dist set byte-identical on the **unmigrated** tree (quickstart §1-§2 comparison against the T003 baseline fixtures); record the receipt in `reviews/phase-2/`. RED = stop condition — W2 does not merge (PLAN-FRESH-2-004).
- [ ] T014 Phase gate: quickstart §2 focused checks + `pnpm run gate:plants -- --affected <phase-2 base>` recorded in `reviews/phase-2/plants.md`.

## Phase 3: W3 — Manifest (recursive discovery, flat shipped mapping)

**Goal**: Element discovery is depth-agnostic before any source moves, and the manifest regenerates byte-identically (R-04). **Independent test**: T017 double-regeneration diff-empty + P-3 mechanics receipt + manifest plants.

- [ ] T015 [US1] Red (tests only): extend `packages/elements/test/node/manifest.test.ts` and `packages/elements/test/build/manifest-paths.test.ts` with the nested-layout cases: recursive discovery over `src/components/<layer>/<short>/` + `src/shared/`, basename→`dist/<basename>.js` mapping, `sourcePath` inverse resolving a basename to its nested index (F-3 — PLAN-ARCHITECTURE-1-007), and duplicate-basename rejection across the staged/shipped set.
- [ ] T016 [US1] Green: implement recursive discovery + flat mapping + `sourcePath` inverse in `packages/elements/scripts/manifest.ts` (contracts/manifest-mapping.md); `gates/bin/manifest.ts` consumes generator output unchanged.
- [ ] T017 [US1] Regenerate `packages/elements/custom-elements.json` twice — `git diff` empty after the second run (never hand-edit); record the P-3 mechanics receipt (byte-identical unmigrated-tree regeneration — what P-3 ran) and run the manifest plants (W3 check; not run by P-3 — PLAN-FRESH-3-005) in `reviews/phase-3/`.
- [ ] T018 Phase gate: `pnpm run gate:manifest` + quickstart §2 focused checks + `pnpm run gate:plants -- --affected <phase-3 base>` recorded in `reviews/phase-3/plants.md`.

## Phase 4: W4 — Atoms (19 elements; first move wave)

**Goal**: Atoms move to `packages/elements/src/components/atoms/<short>/` with barrels, extracted styles and co-located owned tests; every importer specifier rewritten same wave (R-08). **Independent test**: R-09 reconciliation W4 + P-2b byte-identity + focused gates.

- [ ] T019 [US5] Red (tests only): update the expectations the move invalidates — `gates/lib/test-evidence.ts` `measuredSeconds` keys, `packages/elements/test/browser/global-setup.ts` serve paths, manifest mapping coverage — the `packages/elements/test/node/manifest.test.ts` sourceFile/definition-lookup pins, `gates/test/manifest.test.ts` iconSource and `gates/test/integration/plant-repo.test.ts` source-existence expectation fail pre-move (root-barrel re-export paths land in the green move task T020 — red tasks stay tests-only for `packages/elements/src/index.ts`); `packages/elements/scripts/check-test-inventory.ts … W4` fails against the pre-move plan.
- [ ] T020 [US2] Green: move the 19 atoms (T001 registry) into `packages/elements/src/components/atoms/<short>/`: `ocelle-<short>.ts` (content unchanged) + `index.ts` barrel (publicExports per T001) + extracted `ocelle-<short>.styles.ts` (R-13) + their single-importer private helpers (`<helper>.ts`, R-07) + co-located owned tests/scenario bodies/fixtures per T002 with environment-explicit suffixes; rewrite every W4 importer specifier same wave (listbox→option, segmented-choice→segment, tabs→tab-panel/tab, copy-field→icon, disclosure→icon, event-timeline→timeline-event, evidence-chain→evidence-step, facts→fact, top-bar→brand-mark, top-bar→icon, overlay→icon — the documented `sharedBoundaries` side-effect edge, specifier rewritten in place to the staging form `./components/atoms/icon/ocelle-icon.ts` — PLAN-FRESH-2-003, workflow-canvas→workflow-node); moved files' `../../tokens/src/` specifiers → `../../../../../tokens/src/` (PLAN-FRESH-3-007; the shift equals the moved file's directory-depth delta — test/-level +3, scenario bodies and browser-file +2 — every form lands at the same five-level `../../../../../tokens/src/`; PLAN-FRESH-8-003/9-002), the moved scenario bodies' own outgoing specifiers (test-local infrastructure imports; tokens/test expected table → `../../../../../tokens/test/expected.ts`; `?raw` asset imports — typecheck-invisible, the wave's vitest run is the detection point; all +2-level form — R-05 collateral, PLAN-FRESH-7-004/8-002) and the moved tests' own outgoing specifiers (test-local infrastructure imports — serve/in-process/driver/commands/layout-wait; plus the two wildcard asset imports — `test/link.test.ts` `?url` (W4), `test/personal-rail.test.ts` `?raw` (W7) — typecheck-invisible, the wave's vitest run is the detection point; R-05 collateral, PLAN-FRESH-9-003/ARCHITECTURE-10-002) rewritten same wave; surviving files' and later-wave files' `../src/` specifiers per the T002 owner split (breaking-wave rewrites per R-08, overtaken to the staging form at the wave that breaks them); update vitest globs, measuredSeconds keys, global-setup/serve paths, root-barrel re-exports and the manifest mapping coverage pins (manifest.test.ts sourceFile inverse via the ShippedMapping, gates/test/manifest.test.ts iconSource → `components/atoms/icon/ocelle-icon.ts`, plant-repo source check → the nested path) in the same wave.
- [ ] T021 [US1] Probe P-2b green: staged dist set byte-identical on the **migrated** tree (quickstart §5 mechanism); receipt in `reviews/phase-4/`. RED = waves W4+ blocked — do not merge moves (PLAN-FRESH-2-004).
- [ ] T022 [US5] Wave gate W4: `node gates/bin/test-shards.ts plan <post-move> 6` + `node packages/elements/scripts/check-test-inventory.ts specs/076-component-colocation-atomic-design/inventory/test-classification.json <post-move> W4` exit 0; quickstart §2-§3 focused gates; `pnpm run gate:plants -- --affected <phase-4 base>` recorded in `reviews/phase-4/plants.md`; full CI on the PR.

## Phase 5: W5 — Molecules (21 elements)

**Goal**: Molecules move with the same-wave contract; the ranges.ts mutation exclusion for relocated element-owned fixtures lands here (PLAN-TESTABILITY-1-005). **Independent test**: R-09 reconciliation W5 + focused gates.

- [ ] T023 [US5] Red (tests only): same-wave invalidations for the molecule moves (measuredSeconds keys, serve paths, manifest coverage — root-barrel re-exports land in the green move task T024); `check-test-inventory.ts … W5` fails pre-move; add the `gates/test/mutation-ranges.test.ts` scopePathspecs expectations for the `ranges.ts` mutation exclusion (the red expectation lands here; the `gates/test/mutation-fakes.ts` scope duplicate is re-pinned in T024 with the ranges.ts exclusion).
- [ ] T024 [US2] Green: move the 21 molecules (T001 registry) per the T020 pattern (barrel + styles + private helpers + co-located owned tests, importer specifiers rewritten same wave); land the same-wave mutual nav-item→tooltip and pill-tag→tooltip edges via the general sibling-barrel form `../../molecules/tooltip/index.ts` (R-02 precedence 3 — PLAN-FRESH-2-005); rewrite app-shell→nav-item (PLAN-FRESH-3-004 importer list); re-pin `gates/test/mutation-ranges.test.ts` + the `gates/test/mutation-fakes.ts` scope list same wave as the ranges.ts exclusion.
- [ ] T025 [US5] Wave gate W5: R-09 reconciliation W5 exit 0 + quickstart §2-§3 focused gates + `pnpm run gate:plants -- --affected <phase-5 base>` recorded in `reviews/phase-5/plants.md`; full CI on the PR.

## Phase 6: W6 — Organisms (7 elements)

**Goal**: Organisms move with the same-wave contract. **Independent test**: R-09 reconciliation W6 + focused gates.

- [ ] T026 [US5] Red (tests only): same-wave invalidations for the organism moves; `check-test-inventory.ts … W6` fails pre-move.
- [ ] T027 [US2] Green: move the 7 organisms (T001 registry) per the T020 pattern; rewrite the app-shell→drawer importer specifier and the co-located molecule-test specifiers to W6 targets (dialog/drawer) same wave.
- [ ] T028 [US5] Wave gate W6: R-09 reconciliation W6 exit 0 + quickstart §2-§3 focused gates + `pnpm run gate:plants -- --affected <phase-6 base>` recorded in `reviews/phase-6/plants.md`; full CI on the PR.

## Phase 7: W7 — Templates (6 elements)

**Goal**: Templates move with the same-wave contract; after W7 every component sits in its layer directory. **Independent test**: R-09 reconciliation W7 + focused gates.

- [ ] T029 [US5] Red (tests only): same-wave invalidations for the template moves; `check-test-inventory.ts … W7` fails pre-move.
- [ ] T030 [US2] Green: move the 6 templates (T001 registry) per the T020 pattern; rewrite the app-shell→context-sidebar/top-bar importer specifiers to the sibling-barrel form and the co-located atom/organism-test specifiers to W7 targets (top-bar/app-shell/scroller) same wave.
- [ ] T031 [US5] Wave gate W7: R-09 reconciliation W7 exit 0 + explicit src-tree check (zero top-level `src/ocelle-*.ts`; exactly one component directory per tag; no test-like file outside the suffix map in `src/components/` — the test-scoped join cannot see src/, EXEC-003) + quickstart §2-§3 focused gates + `pnpm run gate:plants -- --affected <phase-7 base>` recorded in `reviews/phase-7/plants.md`; full CI on the PR.

## Phase 8: W7S — Shared relocation (`src/<n>.ts` → `src/shared/<n>.ts`)

**Goal**: Multi-importer implementation modules get their declared home; every component→shared specifier takes its final form (R-07/R-08). **Independent test**: typecheck + R-09 reconciliation + focused gates.

- [ ] T032 [US5] Red (tests only): expectations invalidated by the shared relocation (root-barrel/shared-importing specifiers, measuredSeconds keys where shared files appear); fails pre-move.
- [ ] T033 [US2] Green: move the R-07 shared modules (`bubble`, `card-context`, `control`, `define`, `focusable`, `form-control`, `icon-slot`, `icon-svg`, `icons`, `internals`, `live`, `naming`, `overlay`, `overflow-region`, `roving`, `selection`, `selection-icon-name`, `slot-state`, `status`, `tiers`, `timeline-time`, `tooltip-button`) from `packages/elements/src/<n>.ts` to `packages/elements/src/shared/<n>.ts`; rewrite every component→shared specifier — element modules, private helpers and co-located owned tests — to the final `../../../shared/<n>.ts` form same wave; the documented `sharedBoundaries` overlay→icon side-effect edge keeps its staging-form specifier; single-importer private modules are already component-private in their component directories (R-07) — none move here.
- [ ] T034 Phase gate: `pnpm run gate:typecheck` + R-09 reconciliation + quickstart §2 focused checks + `pnpm run gate:plants -- --affected <phase-8 base>` recorded in `reviews/phase-8/plants.md`.

## Phase 9: W8 — Storybook co-location + the architecture gate

**Goal**: Stories co-locate with navigation frozen (operator decision, R-06.2); the `architecture` gate lands with fail/pass/error plants and six-place registration — the first placement-conforming wave (PLAN-ARCHITECTURE-1-003). **Independent test**: the gate passes on the conforming tree and each plant category fails for its intended reason; the story-ID set is unchanged (P-5 mechanism).

- [ ] T035 [P] [US4] Co-locate the 45 element-owned story files into their component directories (`<name>.stories.ts`, titles/names/exports verbatim — contracts/storybook-identity.md), extend the Storybook `stories` glob (`storybook/.storybook/main.ts:15`) to component directories (P-5 pattern), rewrite story element-import specifiers, keep non-element compositions in `storybook/stories/` (Workflow Studio, Tokens, Base styles, Recipes; the anchored-popover story helper exception — R-06), and update `storybook/README.md` with the glob wave (R-12(d)). Navigation structure and story IDs stay unchanged (FR-020 freeze).
- [ ] T036 [P] [US4] Land the one new devDependency declaration: `@storybook/html-vite` at exact pin `10.6.5` in `packages/elements/package.json` (fork decision PLAN-A11Y-SECURITY-1-001 (a)); add `devDependencies` to the elements `manifestShape` in `gates/lib/affected-manifests.ts` (+ `gates/test/affected-manifests.test.ts`) so plants `--affected` selection keeps narrowing (PLAN-FRESH-2-007); verify red→green `pnpm run gate:typecheck` + `pnpm run gate:lint`.
- [ ] T037 [US4] Extend `gates/bin/story-evidence.ts` to the component-directory path model (+ its tests — PLAN-FRESH-1-009); story IDs/baseline keys/assertions unchanged.
- [ ] T038 [US3] Red (tests only): `gates/test/architecture.test.ts` (Principle VIII; in-process `../bin/architecture.ts` import per the `gates/test/` pattern — keeps the tooling out of mutation NoCoverage, `gates/bin/mutation.ts:369`); every rule of R-10 covered: `placement`, `barrel-missing`, `private-import` (documented `sharedBoundaries` exempt), `upward-dependency`, `undocumented-edge`, `cycle` (barrels as graph nodes — PLAN-ARCHITECTURE-4-001), `duplicate-basename`, `registry-missing`.
- [ ] T039 [US3] Green: implement `gates/bin/architecture.ts` (TypeScript compiler API — pinned, no new deps; parses the staged/shipped module set plus component barrels; excludes co-located tests/scenarios/styles/fixtures/stories; findings via `gates/lib/findings.ts` `emit`, exit 0/1/2) + `gates/plants/architecture/` fail (one per rule), pass (conforming fixture; finding-shaped import in a co-located test the gate must ignore; the documented sharedBoundaries seed case) and error (exit 2 — malformed registry) plants.
- [ ] T040 [US3] Register the gate in six places same wave: `gates/gates.json` entry (`command`, `plantCommand`, `plantForm: repo-tree`, `scope`), a ci.yml job named exactly as the `check` string, the `fr020` list in `gates/lib/registry.ts:22-46`, the `specs/001-repository-foundation/contracts/ci-checks.md` row (the four mechanically enforced — PLAN-FRESH-1-007) **plus** the `gates/test/integration/plants-robustness.test.ts:186` count pin `{ others: 16, plants: 39 }` → `{ others: 17, plants: 39+N }` and the root `package.json` `gate:architecture` script (the two non-enforced places on the W8 same-wave checklist — PLAN-FRESH-3-006).
- [ ] T041 [US3] Wave gate W8: `pnpm run gate:architecture` green on the conforming tree; every architecture plant fails for its intended reason; R-09 reconciliation + quickstart §2-§3 focused checks; `pnpm run gate:plants -- --affected <phase-9 base>` recorded in `reviews/phase-9/plants.md`; full CI on the PR (19 gates).

## Phase 10: W9 — Verification, documentation and governance

**Goal**: Prove zero public-surface drift on the exact candidate SHA and land the governance record. **Independent test**: quickstart §5 compatibility evidence + CI receipts.

- [ ] T042 [US1] Full CI green on the exact candidate SHA with recorded run receipts (SC-006): all 19 gates including visual (904 story-themes), axe (904 runs), mutation (changed-line shards — meaningful changes still detected after relocation, FR-024), plants and storybook-build; no baseline refresh, no threshold/exclusion/policy alteration (FR-022).
- [ ] T043 [US1] Compatibility statement + PR evidence (FR-027, SC-002/SC-004/SC-005): quickstart §5 — rebuilt staged-dist list+hashes vs the T003 baseline record (P-2b mechanism, migrated tree); Storybook rebuilt on the migrated tree (452 stories — the §1 baseline build must not be re-read, PLAN-FRESH-4-004); exported paths map, manifest bytes, story IDs and test environments each show zero diff; the mission PR diff adds no `packages/*` directory and contains no `packages/tokens` or `packages/styles` paths (FR-013/FR-019 diff-scope proof); migration inventory, architecture decisions, gate receipts (run ID, SHA, scope, result) and unresolved findings recorded on the PR.
- [ ] T044 [US6] Documentation (R-12): authoring conventions + layout in `packages/elements/README.md` (consumer-facing: component directory, barrel API, styles file, owned tests, stories, layer classification); the `architecture` gate row in `gates/README.md` (update in the same wave — `gates-readme.test.ts` pins parts of it); re-pin `packages/elements/test/node/readme.test.ts` (verbatim flat-layout/shared-path fragment pins) in the same wave, preserving the `matchMedia("(width < Npx)")` orientation example — `test/scenarios/personal-rail.ts` imports the README via `?raw` and its US4-10 scenario runs that example (PLAN-FRESH-8-002); `storybook/README.md` glob note (T035).
- [ ] T045 [US6] Governance item (R-12(c); PLAN-FRESH-3-008): the `constitution.md` amendment (Principle IX, 1.3.1 → 1.4.0 MINOR) lands on **its own amendment PR** through `/speckit-constitution` with operator approval — tracked here, never by agent action, never in the mission PR; W1..W9 carry the approved record (T008) only. (The "Phase-2 governance item" label in plan.md/research.md/gate-decisions.md names the tasks-generation workflow phase, not this document's wave numbering — the landing is Phase 10 here.)
- [ ] T046 [US6] Branch hygiene (FR-027/FR-028): every commit signed off (signoff gate), no `/root/`- or `/home/user/`-shaped paths in tracked files (sandbox-paths gate), historical records (`specs/`, `ops/`, `triage/`, `reviews/`) never bulk-rewritten (FR-026), the draft PR against `workflow/design-evidence-and-execution-review` contains only this mission's changes; agents never merge.
- [ ] T047 Phase gate: `pnpm run gate:plants -- --affected <phase-10 base>` recorded in `reviews/phase-10/plants.md`; final `execution`-phase receipts and the compatibility statement reviewed by the operator before merge.

---

## Dependencies & Execution Order

### Phase dependencies (strict wave order — R-08)

- Phase 1 (W1) first — every wave consumes the T001 registry, the T002 inventory and the T003 baseline fixtures.
- Phase 2 (W2) → Phase 3 (W3): both are pre-move mechanisms; the order keeps the staging tree available for the manifest comparison (W3's byte-identity check consumes W2's staging output).
- Phase 3 (W3) before Phase 4 (W4): discovery is depth-agnostic before moves; P-2b (T021) is the precondition for the first move wave.
- Phases 4 → 5 → 6 → 7 strictly ordered (atoms → molecules → organisms → templates — dependency order, leaves first; same-layer/skip-layer edges documented in T001 before merge).
- Phase 8 (W7S) after Phase 7: shared relocation finalizes specifiers only after all components are placed.
- Phase 9 (W8) after Phase 8: the architecture gate lands in the first placement-conforming wave; story co-location rides the same wave.
- Phase 10 (W9) last.

### Within each phase

- Red tasks (tests only) commit before their green tasks (Principle VIII); T019→T020, T023→T024, T026→T027, T029→T030, T032→T033, T038→T039.
- Move-wave green tasks rewrite every invalidated expectation in the same wave (globs, measuredSeconds keys, serve paths, root-barrel re-exports, manifest coverage, importer specifiers) — the issue's same-wave contract (R-08).
- Probe tasks (T013 P-2a, T021 P-2b) are merge preconditions: red stops the wave (quickstart stop conditions).
- Each phase's final task runs the affected plants (`pnpm run gate:plants -- --affected <phase base>`) and records `reviews/phase-<N>/plants.md`.

### Parallel opportunities

- T002/T003/T004/T005 are disjoint artifacts of Phase 1 — parallelizable.
- T035 and T036 are disjoint files — parallelizable.
- Within a move wave, per-component moves touch disjoint component directories and can run in parallel **after** the red commit; importer-specifier rewrites touch surviving shared files and serialize per wave.

## Implementation strategy

MVP = Phases 1–3 (W1–W3): the mechanisms land with zero source moves and byte-identical artifacts — after them every move is a pure placement change. Phases 4–8 execute the moves bottom-up, each gate-green on merge. Phase 9 enforces; Phase 10 proves and records. Each wave is independently reviewable (≤ repo review-size norm — R-08 alternatives) and folds once approved; stop conditions (P-2a/P-2b red, inventory diff, weakened gate) block the wave, never the mission silently.

## Notes

- [P] = different files, no incomplete dependencies; story labels map to spec.md user stories.
- The illustrative issue tree defines file responsibilities, not a binding per-component file count (spec Assumptions).
- `@ocelle/tokens` / `@ocelle/styles` architecture is untouched (FR-019).
- Expensive verification runs on PR CI (R-11); local checks stay focused.