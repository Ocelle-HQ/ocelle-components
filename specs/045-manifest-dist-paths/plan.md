# Implementation Plan — The published manifest names the shipped modules

**Git branch** `claude/027-manifest-dist-paths` | **Date** 2026-12-04 | **Spec** [spec.md](spec.md) | **Triage** 045 (#27)

## Summary

The generator `packages/elements/scripts/manifest.ts` maps every module path and module reference of the manifest from
the source files it analyses to the shipped `dist/*.js` (FR-001, FR-002). It rejects a reference it cannot map
(FR-003). It adds one `custom-element-definition` export per element (FR-004). The `manifest` gate keeps its
`no-description` finding at the source module (FR-008a). The committed manifest and every plant copy are regenerated
(FR-007, FR-009). New tests are written first: unit tests on fixtures, a repository test over the real source, a
packed-package test and three plants (FR-008, FR-010, FR-013). Facts are in [research.md](research.md). The interface
is in [contracts/manifest-paths.md](contracts/manifest-paths.md).

## Technical context

- **Language.** TypeScript run by Node 24 directly, as today. The analyzer is `@custom-elements-manifest/analyzer`
  0.11.0, in process. No new dependency.
- **Tests.** Vitest projects `elements-node` (`test/node/manifest.test.ts`, mutated), `elements-build`
  (`test/build/`, not mutated, builds and packs) and the gates' unit tests (`gates/test/manifest.test.ts`). Plants run
  with `gate:plants`.
- **Constraints.** The output stays deterministic (FR-006). Nothing changes in `packages/elements/package.json` or
  `gates/lib/plant-repo.ts` (FR-012). Hosted CI runs are kept to the pull request's own.

## Constitution check

- **VII Semantic versioning.** Definition exports are an addition to the manifest, and the paths change from files
  that never shipped to files that do: MINOR, recorded under Unreleased (FR-011). Before 1.0.0 the surface may change
  anyway.
- **VIII Test-first.** Each unit has a tests-only red commit that fails on the missing behaviour. Phase 1 has a separate recorded scaffold commit before it. The plants are gate proofs written in green. Changed
  `scripts/manifest.ts` and `gates/bin/manifest.ts` are mutation-tested by their existing configurations. The gate
  gains plants for each new failure it must detect.
- **Gates proven.** The `manifest` gate's new failure modes each have a plant (FR-008, FR-003).
- Principles I–VI are not affected: no element, token, style or story changes.

**Result:** pass, no violations. Re-checked after design: pass.

## Phase 1 — US1, US2 and US3: shipped paths, definition exports and the new plants (P1)

US1 and US2 change the same function and the same committed file. The new plants (US3) are proofs of the gate
behaviour this phase lands, so they belong to the same phase (fork PLAN-FRESH-3-003 (a)): there is no separate plant
phase.

**Scaffold (its own commit, before the red commit).** `scripts/manifest.ts` already exists, so the red tests must fail
on behaviour, not on a missing import. The scaffold exports `shippedPath` and `sourcePath`, both throwing
`not implemented`, and adds the ignored `exists` parameter to `normalise`. Nothing else changes. It changes
`packages/elements/scripts/manifest.ts`, which is outside `test_pathspec`, so it is not part of the red commit
(Principle VIII: a red commit changes only test files). It is the commit `chore(045-manifest-dist-paths): phase 1
scaffold`, recorded with `scaffold.sh 1` before the red commit (`scaffold.sh` refuses once a red commit exists). It
contains no test file. The red commit then changes only `test_pathspec` paths (`**/*.test.ts`, `**/test/**`) and the
feature directory.

**Existing-test inventory (red commit).** These pins encode the `src/` form and break when the generator changes. Each
is edited in the red commit with its new expected value and a recorded reason, never in the green commit, so green does
not change a test's meaning (Principle VIII). The overlay exclusion is made independent of the path form.

| File:line | Today | New expectation and reason |
|---|---|---|
| `packages/elements/test/node/manifest.test.ts:116-157` | two-argument `normalise(raw, [])`, module `src/helper.ts` | three arguments with an `exists` predicate; ordering and junk fixtures keep their meaning under `dist/` paths |
| `…/manifest.test.ts:189-203` | superclass and `inheritedFrom` "kept as given" | rewritten to `dist/…`: the opposite of FR-002 |
| `…/manifest.test.ts:437` (`declared(path)`), `:476` (52-path list) | `src/<name>.ts` | `dist/<name>.js` |
| `…/manifest.test.ts:858`, `:943` | `superclass: { module: "/src/form-control.ts" }` | `dist/form-control.js` |
| `…/manifest.test.ts:1287` | filters `path === "src/overlay.ts"`; its `modules: []` half goes vacuous | filter on the path's base name, either form, so the dialog, drawer and tooltip half and the empty half both still bite |
| `packages/elements/test/node/readme.test.ts:1145` | `path === "src/ocelle-step-indicator.ts"` | `dist/ocelle-step-indicator.js`. It breaks in Phase 1, not Phase 2 (documentation), and the file is in the #121 overlap (R-08) |
| the remaining `src/` lines of `manifest.test.ts` (162 in all) | `src/` | each reviewed, and changed only where it reads the generated manifest |

**Red (tests only).** In `packages/elements/test/node/manifest.test.ts`:

- Unit tests of `shippedPath` on fixture inputs:
  - the three forms, and `./p.js` mapping to `dist/p.js` when `src/p.ts` exists and rejected when it does not;
  - the analyzer's three shapes of one `.js` import, all mapping to `dist/base.js`: `/src/base.js`, `src/base.js` and
    `./base.js` (from `src/a.ts`), plus each rejected when `src/base.ts` is missing;
  - a subdirectory (`./sub/x.ts` from `src/a.ts` and from `src/sub/a.ts`, so `dirname(from)` differs from the constant
    `src`), and `../icons.ts` from `src/sub/a.ts` mapping to `dist/icons.js`;
  - `outside.ts` from `src/a.ts` (the stripped `export *` shape) rejected as outside `src/`;
  - the three causes, each with its own message (contract), for each of the three forms: `../outside.ts`,
    `src/../outside.ts` and `/src/../outside.ts` against a recording predicate that is always true and must not be
    called (normalisation precedes the `src/` check and the `exists` call); a non-`.ts` reference (`src/x.css`,
    always-true predicate; `.js` is a source reading, not a rejection); a missing source (a false predicate). Each assertion matches the cause's own message, so
    dropping any one check fails a test.
- Unit tests of `sourcePath`, including that it rejects other input.
- `normalise` on a fixture raw manifest:
  - rewrites `path`, export, re-export, `inheritedFrom` and `superclass.module`;
  - leaves `package` references alone;
  - moves a named re-export whose raw `module` is `lit`, `@lit/reactive-element` or `lit/decorators.js` to `package`
    unchanged, with no `module` and without calling `exists`. The discriminator is the export's own `name`
    (`exports[].name !== "*"`), not `declaration.name`, because the analyzer gives `export * as ns from "<m>"` a
    `declaration.name` of `ns`. Raw-shape fixtures: `export * from "../o3.ts"` (`name: "*"`, `declaration.name: "*"`,
    module `o3.ts`) and `export * as ns from "../outside2.ts"` (`name: "*"`, `declaration: { name: "ns", module:
    "outside2.ts" }`) are each not moved and are rejected as outside `src/`; `export * as icons from "./icons.ts"`
    (`declaration: { name: "icons", module: "src/icons.ts" }`) maps to `dist/icons.js`; `export * as litns from "lit"`
    arrives with `package: "lit"` and is left alone;
  - adds one definition export per tagged element, in declaration order after the other exports;
  - adds none for a module with no element, or for an element without `tagName`;
  - keeps exactly one when the raw manifest already holds a definition export for the tag;
  - keeps modules ordered by the new paths.
- Repository tests over `generate(root)`:
  - 52 modules, every path and every `module` reference a `dist/*.js` whose `src/*.ts` exists;
  - one definition export per element, with no duplicate tag;
  - each definition export agrees with the module's `define(<tag>, <Class>)` call, parsed from each
    `src/ocelle-*.ts` with `satisfies` unwrapped (fork PLAN-FRESH-1-004 (a));
  - each element module's path equals the `exports` target `./dist/<name>.js` of `package.json`, which is read and
    not changed;
  - the exact ordered exports of `dist/ocelle-icon.js` and `dist/ocelle-workflow-canvas.js` (FR-006's order, which
    fails on main);
  - two runs serialise byte-identically. This is a characterisation test and is not red: `normalise` already sorts
    modules and keys on main.
- Temporary-root `generate()` tests: with `./missing.ts` absent it rejects with the exact missing-source message (a
  rejection, not a synchronous throw); with the file present it maps to `dist/missing.js`. They exercise the real
  `existsSync(join(root, "packages/elements", source))` wiring.
- `packages/elements/test/build/manifest-paths.test.ts` (FR-013): remove `packages/elements/dist`, build,
  `pnpm pack --dry-run --json`. Then collect every module path and every `{ module }` without `package`, assert each
  starts with `dist/`, pin SC-001's counts (52 paths, 52 own-class exports, 12 re-exports, 52 definitions, 75
  `inheritedFrom`, 5 superclass, 47 `lit` unchanged), and assert each is in the packed list. The `dist/` prefix
  assertion and the counts fail on main (the committed manifest names `src/`); the packed-list assertion alone would
  hold on main and is not the red claim.

**Gate-suite pins (in this phase, so the gate suite is green at the Phase 1 green commit).** The regenerated
committed manifest and the generator now write `dist/` paths, so these existing pins change in the red commit with the
reason `the generator now writes dist/ paths`, and a new test asserts that a generated manifest with `dist/` paths gives
the `no-description` location `packages/elements/src/<name>.ts` (fails on main, which writes
`packages/elements/dist/...`):

| File:line | Today | New expectation |
|---|---|---|
| `gates/test/manifest.test.ts:80` `iconOf` | finds the `src/` icon module | the `dist/` module |
| `:69` `committed()` fallback | `src/` | `dist/` |
| `:265` `manifestFindings` fixtures | `src/` paths, with the throwing `sourcePath` rejecting them | `dist/` paths |

Green additionally: in `gates/bin/manifest.ts` the location uses `sourcePath`; the 8 `manifest` overlays are
regenerated from their own trees (`fail-lost-attribute`, `pass-reordered` and the six `fail-undescribed-*`), then the
planted difference is re-applied where a plant plants one (`fail-lost-attribute`, `pass-reordered`; research R-06) and
checked with `node tooling/speckit/bin/component-preflight.ts manifest --base <full-phase-base-sha>`.
`break-not-json`, `fail-stale-property` and the three `style-lint` copies stay unchanged. The `it.each` overlay test
(`:155`) and the preflight receipt test (`:196`) therefore pass at this commit.

**New plants (written in green, not red).** `gates/plants/**` is outside `test_pathspec`, so plant files in the red
commit would make it not tests-only, and `fullManifestOverlays` names added in red would make `manifestPlant` throw
ENOENT (a setup failure, the wrong reason). The plants, the list entries and the count pin therefore land together in
the green commit as gate proofs run by this phase's `gate:plants`:

- `gates/test/manifest.test.ts`: `fullManifestOverlays` (`:22-31`) gains `fail-source-path` and `fail-no-definition`
  (`tooling/speckit/bin/component-preflight.ts:124-156` picks up any non-error plant that has a tree manifest, so the
  two fail plants must join that list).
- New plants (contract table): `fail-source-path`, `fail-no-definition`, `break-outside-reference`. Each tree holds a
  fully described `src/ocelle-plant.ts` (research R-06) and a regenerated copy with the one planted change;
  `break-outside-reference` also holds `packages/elements/outside.ts`. Their `plant.json` pins the exact causes of the
  contract.
- `gates/test/plant-runner.test.ts`: the plant count pin goes from 253 to 256. That test file changes only in that
  number (research R-08).
- `gates/README.md` row 37 (`manifest`): add the three new plants and the unmappable-reference exit 2 to the plants
  and exit-2 cells.

These additions fail against the Phase 1 base (the plants need the new generator, and the count is 253 there), so
tdd-check's old-code run holds. They cannot be red-proven on their own, since they are not test-pathspec files.

**Red evidence.** Each red test fails on its behaviour (the scaffold throws `not implemented`, or the committed
manifest has `src/` paths). Only the two-run test is recorded as not red (a characterisation test). The repository
tests and the temporary-root `generate()` tests fail on the scaffold.

**Green.** Implement the contract in `scripts/manifest.ts`, with `generate` made `async`. Use a generic walk over
objects with a string `module` and no `package` (research R-01), first moving the package specifier of a named re-export (`exports[].name !== "*"`) to
`package` (research R-02, step 0). Run `pnpm --filter @ocelle/elements run manifest` to
regenerate `custom-elements.json`. Update the file's header comment. Then apply the gate-suite green and write the new
plants above.

## Phase 2 — Documentation

FR-011's content is pinned by tests (`changelog.test.ts:21-30`, `readme.test.ts:66-85`), so a test can fail for it and
this phase is not exempt.

**Red (tests only).** Add a statement to `packages/elements/test/node/changelog.test.ts` (the Unreleased MINOR entry
for #27) and one to `readme.test.ts` (the **Manifest** sentence: module paths are the shipped `dist/` files, each
element has a definition export, and a `dist/<name>.js` element module is imported as `@ocelle/elements/<name>.js`). They fail on the current text.

**Green.** `packages/elements/CHANGELOG.md`: one Unreleased MINOR entry for #27. `packages/elements/README.md`: one
sentence in **Manifest**, with the import-specifier mapping (fork PLAN-FRESH-2-004 (a)). No `package.json` change; the
`./dist/*.js` subpath export is recorded as a follow-up in the spec's Assumptions.

## Project structure

```text
specs/045-manifest-dist-paths/   spec.md plan.md research.md data-model.md quickstart.md contracts/ tasks.md
packages/elements/scripts/manifest.ts             generator (changed)
packages/elements/custom-elements.json            regenerated
packages/elements/test/node/manifest.test.ts      unit and repository tests (changed)
packages/elements/test/build/manifest-paths.test.ts   packed-package test (new)
gates/bin/manifest.ts                             no-description location (changed)
gates/test/manifest.test.ts                       gate unit test (changed)
gates/test/plant-runner.test.ts                   plant count pin only (253 → 256)
packages/elements/test/node/{readme,changelog}.test.ts   existing pin at readme:1145; new statements
gates/plants/manifest/{fail-source-path,fail-no-definition,break-outside-reference}/   new plants
gates/plants/manifest/*/tree/…/custom-elements.json   8 overlays regenerated (Phase 1) (style-lint copies unchanged)
gates/README.md                                   manifest row (new plants, exit 2)
packages/elements/CHANGELOG.md, packages/elements/README.md   one entry, one sentence
```

## Risks

- **Conflicts with #121** (research R-08): the plant count line, the changelog and the README. #121's owner resolves
  them when merging main. They are reported to the orchestrator, not fixed on #121.
- **Mutation.** The generic walk and the path mapping have equivalent-looking mutants, for example the `./` handling
  when `from` is at the root. Unit tests cover each branch with a fixture whose result differs, and each rejection cause has its own message.

## Complexity tracking

None.
