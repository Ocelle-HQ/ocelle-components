# Implementation Plan: Component Co-location and Atomic Design Boundaries

**Branch**: `feat/component-colocation-run4` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/076-component-colocation-atomic-design/spec.md`

## Summary

Move the 53 `packages/elements/src/ocelle-*.ts` element sources into Atomic-Design component
directories (`src/components/<layer>/<short>/`), give each element a declared barrel boundary
(`index.ts`), move each styled element's `css` literal to a sibling `ocelle-<short>.styles.ts`
(FR-004, R-13), relocate element-owned tests/scenarios/helpers/fixtures/stories next to their
component, keep every shipped contract byte-identical (exports map, `dist/ocelle-<short>.js`
names, manifest module paths, story IDs/baselines, test environments), and add a new
`architecture` gate that proves placement, dependency direction, and cycle freedom (registered
in W8 — the first placement-conforming wave, R-08/R-10). The
mechanism that makes source nesting compatible with the flat shipped layout is a
**staging-flatten build step** (research.md R-03): a generated flat build tree feeds the
existing `tsc` mirror so `dist/` stays byte-identical; the manifest generator gains a
recursive discovery plus basename→flat-dist mapping that reproduces the committed manifest
byte-for-byte. All high-risk assumptions carry bounded probes (R-03, R-06, R-04) recorded in
`design-assurance.json` before the plan gate.

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict, `rewriteRelativeImportExtensions` +
`allowImportingTsExtensions`), Node 26.13.0 (`.node-version`), pnpm 12.16.1
(`packageManager`), pnpm workspaces (`packages/elements`, `packages/tokens`,
`packages/styles`, `storybook`).

**Primary Dependencies**: Lit 3.3.3 (exact, only runtime dep of `packages/elements`);
Vite 8.3.5 (browser bundle); `@custom-elements-manifest/analyzer` 0.11.0; Storybook 10.6.5
(`@storybook/html-vite`); Vitest 5.0.5 (+ `@vitest/browser-playwright` 5.0.5, Playwright
1.64.1); Stryker 10.1.1; ESLint 10.13.0 + typescript-eslint 8.72.0; stylelint 17.16.0.
One new devDependency **declaration** is introduced: `@storybook/html-vite` at exact pin
`10.6.5` in `packages/elements` (operator fork decision PLAN-A11Y-SECURITY-1-001 (a), recorded
in `reviews/plan/round-1/refute.md`; the version is already locked for the storybook workspace,
so the pins gate's offline-frozen install and release-age policy are satisfied — R-06.3). No
other new dependencies (pins gate: exact pins, offline-frozen lockfile).

**Storage**: N/A (repository files only).

**Testing**: Vitest 15 projects (`vitest.config.ts`): `elements` (browser/chromium,
recursive include `packages/elements/**/*.test.ts`), `elements-touch` (top-level
`*.touch.test.ts` only), `elements-node`, `elements-build`, `elements-browser` (strict-CSP
fixture pages), `elements-browser-file`, plus tokens/styles/storybook/gates projects.
261 `.test.ts` under `packages/elements` (175 top-level incl. 53 `entry-*.test.ts` — 52
element-owned across two naming families + `entry-root` — and 7
touch; 63 `test/browser`; 10 `test/node`; 8 `test/harness`; 4 `test/build`; 1
`test/browser-file`). Gates: 18 registered (`gates/gates.json`), sharded in CI
(`.github/workflows/ci.yml`); plants (fail/pass/error per gate) under `gates/plants/`.

**Target Platform**: Browsers (Chromium pinned in CI; strict-CSP fixture harness), Node for
tooling; packages ship as ESM with `custom-elements.json`.

**Project Type**: Component library monorepo + Storybook workspace + gate tooling.

**Performance Goals**: Migration preserves shard weights (`gates/lib/test-evidence.ts`
`measuredSeconds` map is keyed by exact project+file strings — keys must be updated in the
same wave as a move, else shard balancing silently degrades); no runtime performance change
(dist byte-identical).

**Constraints**: Sign-off gate requires `Signed-off-by` matching author on every commit in
range; sandbox-paths gate forbids `/root/`- or `/home/user/`-shaped paths in any tracked
file; config-copies gate pins two byte-identical story-config copies; new gate must be
registered in **six places** (gates.json entry, ci.yml job, `fr020` list in
`gates/lib/registry.ts`, `specs/001-repository-foundation/contracts/ci-checks.md` row — the
four mechanically enforced — **plus the `gates/test/integration/plants-robustness.test.ts:186`
count pin and the root `package.json` `gate:architecture` script**; places 5–6 have no
mechanical enforcement and ride the W8 same-wave checklist; PLAN-FRESH-1-007 +
PLAN-FRESH-3-006; full list: contracts/architecture-gate.md §Registration), and
needs fail+pass+error plants — registration lands in W8, the first placement-conforming wave
(PLAN-ARCHITECTURE-1-003). Expensive verification (visual, axe, mutation, plants,
storybook-build) runs on PR CI; local checks stay focused.

**Scale/Scope**: 53 element sources, 38 shared modules (91 `src/*.ts`), 261 element-package
tests, 54 story files (452 stories / 904 story-themes), 18 gates, 8 CI workflows.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Basis |
|---|---|---|
| I. Framework-free elements under the `ocelle-` name | PASS | No change to element implementation style; files move, `define()` calls stay in element modules. |
| II. Tokens only, brand rules enforced | PASS | No styling change; `contrast`/`brand-rules` gates untouched. |
| III. Accessible by construction (NON-NEGOTIABLE) | PASS | Behaviour unchanged; story IDs preserved ⇒ `a11y-exceptions.json` keys and axe coverage stay valid. |
| IV. Strict-CSP and offline compatible | PASS | `dist/` byte-identical (R-03); strict-CSP tests co-locate with unchanged environment (R-05); one new exact-pinned devDependency declaration (operator fork decision PLAN-A11Y-SECURITY-1-001 (a), R-06.3), offline-frozen install verified by the pins gate. |
| V. Storybook is the visual source of truth | PASS | Baselines/axe keyed by story ID; IDs preserved (probe P-5: co-location glob keeps all 452 IDs); probe P-4 proved no ID-preserving nav mechanism exists — operator froze navigation (R-06.2 decision). |
| VI. Consumer needs drive scope; code is our own | PASS | Exported path contracts (`./ocelle-<short>.js`, `.`, `./browser.js`, `./custom-elements.json`) preserved exactly. |
| VII. Semantic versioning of the public surface | PASS | PATCH per triage decision; public surface byte-identical ⇒ no public change; the new architecture gate is internal tooling. The constitution amendment adding the Atomic-Design principle is **in mission scope** (fork decision PLAN-FRESH-1-004 (a)) and is drafted **in the design phase** (PLAN-FRESH-2-001): the proposal is the mission artifact [constitution-amendment.md](./constitution-amendment.md), put through the prescribed governance flow (`/speckit-constitution` → PR → operator approval); operator approval at the design gate is the approved record SC-007 requires; the `constitution.md` change lands with the mission's governance step — never by agent action alone, and not in W1 (W1 carries the approved record only); tasks.md tracks the landing as a Phase-2/governance item — the Principle IX append + 1.4.0 bump rides its own amendment PR through /speckit-constitution with operator approval, not the mission PR (PLAN-FRESH-3-008). |
| VIII. Test-first, proven non-vacuous (NON-NEGOTIABLE) | PASS | Every move wave is inventory-reconciled red→green before moving (R-09); the gate ships with fail/pass/error plants proving non-vacuity (R-10). |

No violations; Complexity Tracking not required. Re-check after Phase 1 design: unchanged
(the design adds no runtime behaviour; the only new public artefact is the architecture gate,
internal to `gates/`).

## Project Structure

### Documentation (this feature)

```text
specs/076-component-colocation-atomic-design/
├── plan.md              # This file
├── research.md          # Phase 0: decisions R-01..R-13 + probes
├── data-model.md        # Phase 1: entities and invariants
├── quickstart.md        # Phase 1: verification runbook
├── constitution-amendment.md # design-phase amendment proposal (SC-007 record; PLAN-FRESH-2-001)
├── inventory/           # W1: test-classification.json (R-09 executable reconciliation)
├── contracts/           # Phase 1: gate/layout/build/manifest/test/storybook contracts
│   ├── architecture-gate.md
│   ├── component-layout.md
│   ├── build-mechanism.md
│   ├── manifest-mapping.md
│   ├── test-classification.md
│   └── storybook-identity.md
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
packages/elements/
├── src/
│   ├── index.ts                       # root barrel: same 53 classes + 17 type names
│   ├── browser.ts                     # vite entry (unchanged path)
│   ├── shared/                        # multi-importer implementation modules (relocated in W7S)
│   │   ├── control.ts  naming.ts  roving.ts  selection.ts  …
│   └── components/
│       ├── atoms/<short>/
│       │   ├── index.ts               # declared boundary (public re-exports only)
│       │   ├── ocelle-<short>.ts      # implementation + guarded define()
│       │   ├── ocelle-<short>.styles.ts # extracted css literal (FR-004; staging reconstructs exactly — R-13)
│       │   ├── <short>.test.ts        # co-located element-owned tests
│       │   ├── ocelle-<short>.entry.test.ts # entry tests (full-tag prefix, variant suffixes kept — PLAN-TESTABILITY-1-002, PLAN-FRESH-3-001)
│       │   ├── <short>.touch.test.ts  # touch-environment variants (suffix-classified)
│       │   ├── <short>.csp.test.ts    # strict-CSP browser variants
│       │   ├── <body>.scenarios.ts    # scenario bodies (test-only; single-owner bodies co-locate, body-qualified names — PLAN-FRESH-3-004, PLAN-ARCHITECTURE-7-001)
│       │   └── fixtures/              # element-owned fixture pages/entries
│       ├── molecules/<short>/…
│       ├── organisms/<short>/…
│       └── templates/<short>/…
├── scripts/
│   ├── manifest.ts                    # recursive discovery + flat shipped mapping (R-04)
│   ├── flatten-for-build.ts           # staging transform: nested src → flat build tree (R-03, incl. styles inlining R-13)
│   └── check-test-inventory.ts        # R-09 reconciliation join (inventory JSON × post-move plan)
├── tsconfig.build.json                # staging tsc project (rootDir=staging, outDir=dist)
├── dist/                              # UNCHANGED flat output: dist/ocelle-<short>.js, …
└── test/                              # shared-infrastructure tests stay (harness/, browser/ shared, …)
storybook/stories/                     # non-element compositions remain (Workflow Studio, Tokens, Base styles, Recipes; + the anchored-popover story helper exception, R-06)
gates/
├── gates.json                         # + "architecture" entry (W8)
├── bin/architecture.ts                # new gate (TypeScript compiler API, no new deps; W8)
├── test/architecture.test.ts          # red-first unit test (Principle VIII, in-process import)
└── plants/architecture/               # fail/pass/error plants (W8)
```

**Structure Decision**: Component sources nest under `packages/elements/src/components/`
(layer/tag directories); shared implementation modules move to `packages/elements/src/shared/`
(wave W7S); the build input is a generated flat staging tree so `dist/` keeps today's exact
file names and import graph (R-03), with extracted styles files inlined back by the staging
transform (R-13). Element-owned tests co-locate inside the component directory with
environment-explicit suffixes (R-05); element-owned stories co-locate the same way and the
Storybook `stories` glob extends to component directories while titles/names — and therefore
story IDs — stay verbatim (R-06). Non-element compositions (Workflow Studio, Tokens, Base
styles, Recipes) remain in `storybook/stories/`. The `architecture` gate's binary, plants and
registrations land in W8 — the first placement-conforming wave; W1 commits the registry data
only (R-08/R-10).

## Complexity Tracking

> None — Constitution Check passes with no violations.