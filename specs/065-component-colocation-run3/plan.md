# Implementation Plan: Component Co-location, Encapsulation and Atomic Design Boundaries

**Branch**: `feat/component-colocation-run3` (feature directory `specs/065-component-colocation-run3`) | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/065-component-colocation-run3/spec.md` (issue #174, triage 076)

## Summary

Migrate all 53 `@ocelle/elements` custom elements from the flat `src/ocelle-*.ts` layout to
`src/components/<layer>/<tag>/` component directories with barrel `index.ts` public APIs, component-owned
`<tag>.styles.ts`, shared implementation in `src/shared/`, and Atomic Design layer classification with
enforced downward dependency boundaries — while preserving every published contract (tags, exports map,
individual entry points, browser bundle, manifest paths, story ids and baselines, test inventory and
execution environments) and adding a defect-planted `gate:architecture`. Approach: keep the published flat
`dist/` layout via a post-build relayout step (R-1), recursive discovery in the manifest generator with
nested-source→flat-dist mapping (R-2), vitest pattern updates so classification follows the files (R-3),
Storybook layer titles with pinned explicit story ids (R-4), a TypeScript-AST architecture gate in the
existing registry/plants shape (R-5), bottom-up migration waves with red-first gate plants (R-7). The packed
file set keeps the base file names; the sole sanctioned additions are the per-element styles emissions
(operator decision FRESH-1-002(a); preservation P1 restated).
Decisions and rationale: [research.md](research.md); entities and the classification inventory:
[data-model.md](data-model.md); contracts: [contracts/](contracts/); validation guide: [quickstart.md](quickstart.md).

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict), Node 26.13.0, pnpm 12.16.1 (all pinned in `package.json`)

**Primary Dependencies**: Lit 3.3.3; Storybook 10.6.5 (`@storybook/html-vite`); Vitest 5.0.5 with
`@vitest/browser-playwright` 5.0.5; Playwright 1.64.1; axe-core 4.14.0; Stryker 10.1.1;
`@custom-elements-manifest/analyzer` 0.11.0; Vite 8.3.5 — every version exactly as pinned at the base; no
dependency added or changed (R-11)

**Storage**: none (a component library; the manifest, baselines and gate reports are files in the tree)

**Testing**: Vitest projects per `vitest.config.ts` (tokens, tokens-browser, styles, styles-browser, elements,
elements-touch, elements-node, elements-build, elements-browser, elements-browser-file, storybook,
storybook-browser, storybook-integration, gates, gates-integration); 18 gates in `gates/gates.json` (19 with
`architecture`); mutation
via `gates/bin/mutation.ts` with diff selection; red/green evidence via `.specify/extensions/story/scripts`

**Target Platform**: browsers under strict CSP (`default-src 'none'; script-src 'self'; style-src 'self'`),
offline hosts (Kitty Desktop webview), server-rendered pages (Thymeleaf/htmx), Chromium pinned container for
visual capture

**Project Type**: pnpm workspace component library (`@ocelle/tokens`, `@ocelle/styles`, `@ocelle/elements`)
plus the Storybook workspace and the gates tooling

**Performance Goals**: unchanged by this mission (structural refactor; no runtime behavior change)

**Constraints**: token-only styling; no I/O in elements; strict CSP and offline; published path contracts
(spec 045); story ids/baseline keys; test execution environments; pinned supply chain; no gate threshold, run
policy or coverage change to reduce load

**Scale/Scope**: 53 elements; 18 element→element import edges; 175 top-level element test files (168
in-process + 7 touch) + 78 node/build/browser/browser-file tests + 59 scenario bodies (+ 4 driver-harness
files); 54 story files (45 element-titled); 904 visual baselines; 18 gates + 1 new gate

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design — no violation found; the one
governance item is the proposed amendment, tracked below.*

- **I. Framework-free elements**: the migration changes file layout only; elements remain standards-based Lit
  3 custom elements; no `sk-` names introduced; registration keeps its guarded `define()` side-effect
  semantics (FR-017/FR-018).
- **II. Tokens only, brand rules**: styling separation into `<tag>.styles.ts` preserves token references and
  the brand-rule enforcement surface (`gate:brand-rules`, `gate:style-lint` unchanged in scope); no raw
  literals introduced.
- **III. Accessible by construction (NON-NEGOTIABLE)**: no accessibility behavior changes; axe and contrast
  gates keep their scope (built Storybook index unchanged — R-4 pins ids).
- **IV. Strict-CSP and offline**: adopted-stylesheet mechanism preserved; no inline script/style, no network;
  the CSP gate scans built output, whose paths do not change (R-1).
- **V. Storybook is the visual source of truth**: story titles/ids/variants/states and baselines preserved
  exactly (R-4 pins ids; baselines are not regenerated); layer navigation is added on top of the identity
  contract.
- **VI. Consumer needs drive scope; code is our own**: no consumer code is copied; the architecture answers
  the maintainability need named in issue #174.
- **VII. Semantic versioning**: semver `none` (triage 076) — the public surface is unchanged except the
  operator-sanctioned per-element styles emissions (FRESH-1-002(a); preservation P1 restated); the
  constitution amendment is a governance change, not a package bump.
- **VIII. Test-first, proven non-vacuous (NON-NEGOTIIOABLE)**: the architecture gate ships with red-first
  plants (≥1 per rejection rule + a valid control + an error plant, R-5/FR-015); every phase follows red→green
  with `tdd-check`; moved tests keep their assertions and environments (R-3), and a committed `(project, file)`
  inventory-equivalence check runs in every phase (R-7, SC-006); mutation still detects meaningful changes
  after relocation (FR-023).
- **Governance**: the new principle **Component Co-location, Encapsulation and Atomic Design Boundaries** is
  proposed through `/speckit-constitution` in the tasks phase, subject to operator approval (FR-026); the
  proposal does not block the migration phases, which are checked against the current constitution.

## Project Structure

### Documentation (this feature)

```text
specs/065-component-colocation-run3/
├── plan.md              # this file
├── research.md          # Phase 0 output (decisions R-1..R-12)
├── data-model.md        # Phase 1 output (entities + classification inventory)
├── design-assurance.json# planner assurance artifact (mode=assurance-prepare)
├── quickstart.md        # Phase 1 output (validation guide)
├── contracts/           # Phase 1 output (architecture, component-directory, preservation, gate)
├── checklists/          # spec quality checklist
├── reviews/             # spec checks, plan squad rounds, execution reviews
└── tasks.md             # Phase 2 output (/speckit-tasks — not this command)
```

### Source Code (repository root)

```text
packages/elements/
├── src/
│   ├── components/
│   │   ├── atoms/<tag>/            # ocelle-button/, ocelle-icon/, ... (53 directories total)
│   │   │   ├── index.ts            # barrel: the component's public interface only
│   │   │   ├── <tag>.ts            # implementation (moved; imports updated)
│   │   │   ├── <tag>.styles.ts     # component-owned styling where applicable (R-12/SPEC-1-01)
│   │   │   ├── <tag>.test.ts       # co-located in-process tests
│   │   │   ├── <tag>.touch.test.ts # touch rows where they exist
│   │   │   ├── <tag>.scenarios.ts  # owned scenario bodies where single-owner
│   │   │   └── <tag>.stories.ts    # owned stories (compound families: parent directory)
│   │   ├── molecules/<tag>/
│   │   ├── organisms/<tag>/
│   │   └── templates/<tag>/
│   ├── shared/                     # multi-owner implementation modules (R-9)
│   ├── index.ts                    # root barrel: re-exports from component barrels (contract unchanged)
│   └── browser.ts                  # browser entry (contract unchanged)
├── test/                           # package-level suites, shared scenarios and harness (unchanged homes;
│                                   #   single-owner scenario bodies co-locate per R-14)
│   ├── scenarios/  commands.ts  in-process.ts  live.ts  animations.ts  announcer-rules.ts
│   └── node/  build/  browser/  browser-file/
├── scripts/manifest.ts             # dual-layout discovery + flat-dist mapping (R-2)
├── scripts/relayout.ts             # in-process relayout transform, red-first unit test (R-1)
├── vite.browser.config.ts          # unchanged (R-1 keeps dist/browser/)
├── tsconfig.json                   # excludes co-located tests/stories from the package build (R-13)
├── custom-elements.json            # regenerated byte-identical (R-2 probe)
└── package.json                    # exports map unchanged; build gains the relayout step (R-1)
storybook/
├── .storybook/main.ts              # recursive stories glob for the new location (R-4)
├── stories/                        # the 9 non-element composition/base/token stories stay (R-4)
├── test/integration/               # elements-stories title pins migrated in the R-4 wave (R-4/R-15)
└── baselines/                      # unchanged keys (ids pinned, R-4)
gates/
├── gates.json                      # + architecture entry
├── bin/architecture.ts             # new gate runner
├── lib/architecture/               # scan + rules (TypeScript compiler API)
│   └── inputs/                     # owned-set, justifications, barrel-public (TESTABILITY-1-001)
└── plants/architecture/            # ≥1 plant per rejection rule + valid control + error plant
.github/workflows/ci.yml            # + architecture job (registry-mirroring)
tsconfig.json                       # @storybook/html-vite paths mapping keeps stories typechecked (R-13)
eslint.config.ts                    # type-aware stories ignore (R-13)
vitest.config.ts                    # touch/include pattern updates (R-3)
```

**Structure Decision**: the issue's target tree, refined by R-1 (published dist layout preserved through a
relayout step), R-3 (test homes), R-4 (story placement and the 9 composition stories) and R-13 (the three
config surfaces: package tsconfig excludes, root tsconfig `@storybook/html-vite` paths mapping, eslint
type-aware stories ignore). No new package, no new release boundary; `@ocelle/tokens` and `@ocelle/styles`
untouched (FR-007).

## Complexity Tracking

> No constitution violations are recorded. The one governance item is not a violation: the proposed
> constitutional principle (FR-026) follows the amendment process and awaits operator approval; the migration
> phases are checked against the current constitution 1.3.1.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| (none) | — | — |

## Operator decisions binding this run (recorded, not re-asked)

- Baseline pinned to `d59b3e45` on `workflow/design-evidence-and-execution-review` (ocelle-sdd 1.6.0),
  superseding the issue's `14bf265d` for Run 3 only; parent branch stays pinned.
- Run 3 isolation: no prior-run inputs (branches, PRs, reviews, memories); issue #174 body + pinned tree +
  ratified governance are the inputs.
- `run3` suffix on the mission branch (`feat/component-colocation-run3`) and feature directory
  (`specs/065-component-colocation-run3`).
- Early draft PR stacked on the workflow branch authorized and created: PR #176 (draft, base verified).
- Design-stage history folds (triage/spec/plan/tasks) with archive branches and force-with-lease authorized.
- Operator id for approval records: `MOES-Media`.
- Stopping point: the final design gate; the operator reviews independently; no implementation, no merge, no
  parent-branch writes by this run.
- Max four concurrent subagents in this session.

## Carried from the spec check (all four notes, see research.md R-12)

SPEC-1-01 styles-file scope rule; SPEC-1-02 ownership test (R-9); SPEC-1-03 plant coverage rule (R-5);
SPEC-1-04 constraint-FR verification mapping (R-12).