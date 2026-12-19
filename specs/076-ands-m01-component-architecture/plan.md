# Implementation Plan: Component co-location, barrel APIs and Atomic Design boundaries

**Branch**: `076-ands-m01-component-architecture` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/076-ands-m01-component-architecture/spec.md`, derived from issue #151 and approved triage 076.

## Summary

Migrate all 53 custom elements of `@ocelle/elements` from the flat `src/` + `test/` + `storybook/stories/` layout into one co-located directory per component under `packages/elements/src/components/<layer>/`, each with an explicit `index.ts` barrel and a co-located `<tag>.styles.ts`. Classify every element into exactly one Atomic Design layer, record the classification inventory and dependency graph with rationale, and add `gate:architecture` — a proven, plant-tested gate enforcing placement and dependency-direction rules. Propose the constitutional principle "Component Co-location, Encapsulation and Atomic Design Boundaries" through the amendment process. Every public contract is preserved: tags, exports, individual entry points, `dist/` paths, manifest semantics, story IDs and baselines, test inventory, and all 18 existing gates plus the plants job.

Technical approach: pure relocation plus reference rewrites, proven by before/after contract comparison; a deterministic post-emit flatten step keeps `dist/` flat despite nested sources and lands before the first source move — an identity on the flat tree — so every wave ends green (IR-001; shared modules keep their pre-migration flat shipped `dist/<name>.js` paths); a mechanical before/after forced-colours preservation check covers the element modules whose forced-colors blocks no scenario drives (FR-015); the gate reads a generated inventory and enforces the declared rules with defect plants.

## Technical Context

**Language/Version**: TypeScript (strict, `tsconfig.base.json`), Node per `.node-version` (pinned 26.13.0), pnpm workspaces

**Primary Dependencies**: Lit 3, `@custom-elements-manifest/analyzer` 0.11.0, Storybook 10.6.5 (`@storybook/html-vite`), Vitest (browser mode, pinned Playwright Chromium), Stryker (mutation), ESLint (`strictTypeChecked`), Stylelint — all pinned exactly; none changes

**Storage**: N/A — repository files only (inventory JSON + Markdown rationale)

**Testing**: Vitest projects (tokens, styles, elements, elements-touch, node, build, browser, browser-file), the gate suite (18 gates + the plants job), visual regression against committed baselines in the pinned container, axe, plants

**Target Platform**: browsers (pinned Chromium), server-rendered Thymeleaf/htmx hosts, Tauri webview; strict CSP `default-src 'none'`; offline

**Project Type**: component library (three packages) plus repository tooling

**Performance Goals**: no CI wall-time regression; mutation shard timing stays inside its configured limit (#55 history)

**Constraints**: token-only styling, strict CSP, offline, no dependency upgrades, DCO sign-off, operator merge, all required checks keep passing; historical specs/ops/triage evidence is never rewritten

**Scale/Scope** (reconciled with `origin/main` `b843a430f` before implementation, IR-005): 53 element modules (91 files under `src/`; 88 at the historical base `f99bd33fc`), 454 files under `packages/elements/test/` (261 `*.test.ts`), 55 `storybook/stories/` files importing element sources (51 stories + 4 composition modules that stay) plus 5 `storybook/test/` files, `gates/gates.json` with 18 gate entries + the plants job

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design — no violations, table below unchanged.*

| Principle | Verdict | Basis |
|---|---|---|
| I. Framework-free elements | Pass | Elements remain Lit 3 custom elements under `ocelle-` names; no new dependencies |
| II. Tokens only | Pass | Styles move verbatim as `css` template literals into `<tag>.styles.ts`; no new literals; style-lint scope unchanged |
| III. Accessible by construction | Pass | No behavioural change; a11y, keyboard and contrast gates run unchanged |
| IV. Strict-CSP and offline | Pass | Adopted-stylesheet mechanism preserved; no runtime CSS loader, no CSP exception |
| V. Storybook is the visual source of truth | Pass, with one recorded decision | Story titles, IDs, variants and baselines are untouched (co-located stories keep their IDs because IDs derive from titles). SB 10.6.5 cannot group the sidebar without changing titles, so navigation stays flat this mission; the trade-off goes to the operator per FR-010/US4-2 (research R-07) |
| VI. Consumer needs drive scope | Pass, disclosed reading | The named need is maintainer/agent discoverability and the ANDS programme (issue #151, epic #157) — a structural need of the three named consumers' codebase, not a new primitive; the constitution's three consumers are the indirect beneficiaries of the zero-contract-change guarantee (triage note SPEC-1-05) |
| VII. Semantic versioning | Pass | No public-surface change; semver `none`; packages remain private pre-1.0.0 |
| VIII. Test-first, proven non-vacuous | Pass | The gate is proven by planted violations per rule class; the migration is proven by red/green contract comparison, unchanged test inventory, visual regression against existing baselines, and mutation detection on relocated files |

## Project Structure

### Documentation (this feature)

```text
specs/076-ands-m01-component-architecture/
├── plan.md              # This file
├── research.md          # Phase 0: decisions R-01..R-12
├── data-model.md        # Phase 1: entities
├── quickstart.md        # Phase 1: validation guide
├── contracts/           # Phase 1: architecture-gate.md, component-inventory.md, barrel-api.md
├── checklists/requirements.md
└── tasks.md             # Phase 2 output (not created here)
```

### Source Code (repository root)

```text
packages/elements/
├── src/
│   ├── components/
│   │   ├── atoms/
│   │   │   └── ocelle-button/
│   │   │       ├── index.ts                    # barrel: public classes/types only
│   │   │       ├── ocelle-button.ts            # implementation + guarded define()
│   │   │       ├── ocelle-button.styles.ts     # css`` literal, adopted stylesheet
│   │   │       ├── button.test.ts              # element-owned suites, existing stem + env suffixes kept
│   │   │       ├── button.scenarios.ts         # where a single owner exists
│   │   │       └── button.stories.ts           # title unchanged → story ID unchanged
│   │   ├── molecules/…  organisms/…  templates/…
│   ├── shared/                                 # define.ts, control.ts, focusable.ts,
│   │                                           # form-control.ts, icons.ts, internals.ts, …
│   ├── index.ts                                # root barrel, current export order (registration), define side effects
│   └── browser.ts                              # imports ./index.ts (unchanged)
├── architecture/
│   ├── inventory.json                          # generated: elements, layers, files, edges
│   ├── public-api-baseline.json                # committed: pre-migration per-module declaration surfaces (R-05/R7 authority)
│   └── rationale.md                            # authored: ambiguous calls, families, same-layer, known conflicts
├── test/                                       # shared drivers, fixtures, node/build/browser
│                                               # and browser-file suites (package-level, not owned)
├── scripts/
│   ├── manifest.ts                             # recursive discovery + dist mapping (R-08)
│   ├── flatten-dist.ts                         # new: nested emit → flat dist (R-02)
│   └── public-api-baseline.ts                  # new: declaration-surface baseline generator (R-05)
├── custom-elements.json                        # regenerated, semantically identical
├── custom-elements-manifest.config.mjs         # discovery config kept in step
├── tsconfig.json                               # excludes story/test/scenario patterns from emit (IR-004)
└── package.json                                # exports map untouched; build adds flatten step; devDependency @storybook/html-vite for story type imports (spike-proven)

gates/
├── bin/architecture.ts                         # new gate
├── bin/story-evidence.ts                       # implementationStoryPath regex widened for component stories
├── plants/architecture/                        # violation + error + pass plants per rule
├── plants/mutation/                            # + rename-delta moved-file plant (R-09 proof)
├── plants/manifest/                            # 10 plant trees re-treed to the nested src/components layout (R-08)
├── gates.json                                  # + architecture entry (18 → 19)
├── lib/plant-repo.ts                           # elementFiles += packages/elements/architecture
├── lib/registry.ts                             # fr020 list + architecture
├── lib/test-evidence.ts                        # moved-file measuredSeconds keys updated in-wave
└── README.md                                   # + architecture row (documentation; not plants-enforced)

vitest.config.ts                                # elements/elements-touch include+exclude patterns
vitest.mutation.elements.config.ts              # inherits the projects (config-copies parity)
stryker.elements.config.json                    # unchanged (tsconfigFile stays valid)
storybook/.storybook/main.ts                    # story glob: union of the workspace pattern + components/**
.github/workflows/ci.yml                       # + Architecture job
specs/001-repository-foundation/contracts/ci-checks.md  # gate set contract (18 → 19 IDs, 19 → 20 check names)
.specify/memory/constitution.md                 # + Principle IX (amendment, operator-ratified)
```

**Structure Decision**: one package, internal layers only — no new npm packages, no release-boundary change (FR-006, FR-007). Historical evidence under `specs/`, `ops/`, `triage/` is never rewritten; only active code, configs, gate surfaces and documentation move.

## Complexity Tracking

No constitution violations; table empty by design. The two recorded judgement calls (Storybook sidebar, Principle VI reading) are disclosed above and in research R-06/R-07, not exceptions.