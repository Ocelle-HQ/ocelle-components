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
- **VIII Test-first.** Each unit has a tests-only red commit that fails on the missing behaviour. Changed
  `scripts/manifest.ts` and `gates/bin/manifest.ts` are mutation-tested by their existing configurations. The gate
  gains plants for each new failure it must detect.
- **Gates proven.** The `manifest` gate's new failure modes each have a plant (FR-008, FR-003).
- Principles I–VI are not affected: no element, token, style or story changes.

**Result:** pass, no violations. Re-checked after design: pass.

## Phase 1 — US1 and US2: the generator writes shipped paths and definition exports (P1)

US1 and US2 change the same function and the same committed file, so they are one phase.

**Red (tests only).** In `packages/elements/test/node/manifest.test.ts`:

- Unit tests of `shippedPath` on fixture inputs:
  - the three forms;
  - a subdirectory (`./sub/x.ts` from `src/a.ts` → `dist/sub/x.js`);
  - errors for `../outside.ts`, a missing source and a non-`.ts` reference, each message naming the reference and its
    module (SPEC-3-01).
- Unit tests of `sourcePath`, including that it rejects other input.
- `normalise` on a fixture raw manifest:
  - rewrites `path`, export, re-export, `inheritedFrom` and `superclass.module`;
  - leaves `package` references alone;
  - adds one definition export per tagged element, in declaration order after the other exports;
  - adds none for a module with no element, or for an element without `tagName`;
  - keeps modules ordered by the new paths.
- Repository tests over `generate(root)`:
  - 52 modules, every path and every `module` reference a `dist/*.js` whose `src/*.ts` exists;
  - one definition export per element, with no duplicate tag;
  - each element module's path equals the `exports` target `./dist/<name>.js` of `package.json`, which is read and
    not changed;
  - two runs serialise byte-identically.
- `packages/elements/test/build/manifest-paths.test.ts` (FR-013): build, `pnpm pack --dry-run --json`, then every
  `dist/` path of the committed manifest is in the packed list. It fails on main because the committed manifest names
  `src/`.

All of these fail on main: the functions are missing, or paths are `src/`.

**Green.** Implement the contract in `scripts/manifest.ts`. Use a generic walk over objects with a string `module` and
no `package` (research R-01). Run `pnpm --filter @ocelle/elements run manifest` to regenerate `custom-elements.json`.
Update the file's header comment.

## Phase 2 — US3: the gate and its plants (P2)

**Red (tests only).**

- `gates/test/manifest.test.ts`: a generated manifest with `dist/` paths gives the `no-description` location
  `packages/elements/src/<name>.ts`. This fails on main, which writes `packages/elements/dist/…`.
- New plants (contract table):
  - `fail-source-path`;
  - `fail-no-definition`;
  - `break-outside-reference`.

  The plant count pin in `gates/test/plant-runner.test.ts` goes from 253 to 256. That test file changes only in that
  number (research R-08).
**Green.**

- In `gates/bin/manifest.ts`, the location uses `sourcePath`.
- Regenerate each plant's manifest copy from its own tree, then re-apply the planted difference (research R-06). That
  covers 9 `manifest` copies and 3 `style-lint` copies.
- Write the new plants' trees and `plant.json`.

## Phase 3 — Documentation (no behaviour; exemption stated in its review)

- `packages/elements/CHANGELOG.md`: one Unreleased MINOR entry for #27.
- `packages/elements/README.md`: one sentence in **Manifest**. If `test/node/readme.test.ts` pins that paragraph,
  update its expected text in the same commit.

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
gates/plants/manifest/{fail-source-path,fail-no-definition,break-outside-reference}/   new plants
gates/plants/manifest/*/tree/…/custom-elements.json, gates/plants/style-lint/*/tree/…/custom-elements.json   regenerated
packages/elements/CHANGELOG.md, packages/elements/README.md   one entry, one sentence
```

## Risks

- **Conflicts with #121** (research R-08): the plant count line, the changelog and the README. #121's owner resolves
  them when merging main. They are reported to the orchestrator, not fixed on #121.
- **Mutation.** The generic walk and the path mapping have equivalent-looking mutants, for example the `./` handling
  when `from` is at the root. Unit tests cover each branch with a fixture whose result differs.

## Complexity tracking

None.
