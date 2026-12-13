# Tasks — The published manifest names the shipped modules

**Input** [plan.md](plan.md), [spec.md](spec.md), [contracts/manifest-paths.md](contracts/manifest-paths.md),
[research.md](research.md), [data-model.md](data-model.md). Tests are required (Principle VIII): each phase has a
tests-only red commit before its implementation. FR-012: no task changes `packages/elements/package.json` or
`gates/lib/plant-repo.ts`.

## Phase 1: User Story 1, 2 and 3 — Shipped paths, definition exports and the gate's new plants

Operator round 4 keeps the pre-merge red/green evidence for Phase 1, because `tdd-check.sh` cannot replay the phases with main pinned after #134.

**Goal.** The generator writes `dist/*.js` for every module path and module reference, adds one
`custom-element-definition` export per element, and the `manifest` gate and its plants guard both. **Independent
test.** `packages/elements/test/node/manifest.test.ts`, `packages/elements/test/build/manifest-paths.test.ts`,
`gates/test/manifest.test.ts`, `pnpm run gate:manifest` and the `manifest` plants (quickstart steps 1-5).

- [X] T001 [US1] Scaffold commit `chore(045-manifest-dist-paths): phase 1 scaffold` in `packages/elements/scripts/manifest.ts` only: export `shippedPath(reference, from, exists)` and `sourcePath(shipped)` that throw `Error("not implemented")`, and add an ignored third parameter `exists` to `normalise`. Record it with `.specify/extensions/story/scripts/scaffold.sh 1`. No test file in this commit.
- [X] T002 [US1] Red: in `packages/elements/test/node/manifest.test.ts`, edit the existing `src/` pins listed in plan.md Phase 1 "Existing-test inventory" (lines 116-157, 189-203, 437, 476, 858, 943, 1287, and each remaining `src/` line that reads the generated manifest) to their `dist/` expectations, each with the reason `the generator now writes dist/ paths`. Make the `:1287` overlay filter independent of the path form.
- [X] T003 [P] [US1] Red: in `packages/elements/test/node/readme.test.ts:1145`, change `src/ocelle-step-indicator.ts` to `dist/ocelle-step-indicator.js` with the same reason.
- [X] T004 [US1] Red: add `shippedPath` and `sourcePath` unit tests to `packages/elements/test/node/manifest.test.ts`, exactly the fixture list in plan.md Phase 1 "Red". Cover the three forms, `./p.js` and the analyzer's three `.js` shapes (`/src/base.js`, `src/base.js`, `./base.js`), subdirectory and `../` cases from `src/sub/a.ts`, and stripped `outside.ts`. Cover the three causes for each form against an always-true recording predicate that must not be called, `src/x.css` as not a source, and a missing source with a false predicate. Assert each cause's own message from contracts/manifest-paths.md.
- [X] T005 [US2] Red: add `normalise` fixture tests to `packages/elements/test/node/manifest.test.ts` (plan.md Phase 1 "Red", `normalise` bullet):
  - rewrite of `path`, export, re-export, `inheritedFrom` and `superclass.module`;
  - `package` references left alone;
  - named re-exports of `lit`, `@lit/reactive-element` and `lit/decorators.js` moved to `package` without calling `exists`, discriminated by `exports[].name !== "*"`;
  - the `export * from "../o3.ts"` and `export * as ns from "../outside2.ts"` shapes rejected as outside `src/`, `export * as icons from "./icons.ts"` mapped to `dist/icons.js`, `export * as litns from "lit"` left alone;
  - definition exports, one per tagged element in declaration order after the other exports, none for a non-element module or an element without `tagName`, and exactly one when the raw manifest already has one;
  - module order by the new paths;
  - a `{ module }` under a key the list above does not name (for example `mixins[]` and an unknown nested key), rewritten to `dist/`, so a per-key implementation fails (generic walk, research R-01);
  - the kept raw definition export sits after the analyzer's other exports, as FR-006 orders them.
- [X] T006 [US2] Red: add repository tests over `generate(root)` to `packages/elements/test/node/manifest.test.ts`:
  - 52 modules, each path and `module` reference `dist/*.js` with an existing `src/*.ts`;
  - one definition export per element, with no duplicate tag;
  - each definition export agrees with the module's `define(<tag>, <Class>)` call, parsed from `src/ocelle-*.ts` with `satisfies` unwrapped;
  - each element path equals its `package.json` `exports` target `./dist/<name>.js` (read only);
  - exact ordered exports of `dist/ocelle-icon.js` and `dist/ocelle-workflow-canvas.js`;
  - the two-run byte-identity test, recorded as a characterisation test that is not red.
- [X] T007 [US1] Red: add temporary-root `generate()` tests to `packages/elements/test/node/manifest.test.ts`. With `./missing.ts` absent, `generate` rejects (a promise rejection, not a synchronous throw) with the exact missing-source message. With the file present, it maps to `dist/missing.js`.
- [X] T008 [P] [US1] Red: create `packages/elements/test/build/manifest-paths.test.ts` (FR-013, SC-001). Remove `packages/elements/dist`, build with `buildPackage()` from `package-build.ts`, and run `pnpm pack --dry-run --json`. Collect every module path and every `{ module }` without `package`, assert each starts with `dist/`, and pin the counts: 52 paths, 52 own-class exports, 12 re-exports, 52 definitions, 75 `inheritedFrom`, 5 superclass, 47 `lit` unchanged. Assert each is in the packed list.
- [X] T009 [P] [US3] Red: in `gates/test/manifest.test.ts`, update `iconOf` (`:80`), the `committed()` fallback (`:69`) and the `manifestFindings` fixtures (`:265`) to `dist/` paths, with the reason. Add a test that passes a hand-built fixture manifest, with module path `dist/ocelle-plant.js` and one undescribed member, to `manifestFindings` and expects the `no-description` location `packages/elements/src/ocelle-plant.ts`. It must not regenerate: at red the scaffold still writes `src/` paths, so a regenerating test would pass vacuously.
- [X] T010 [US1] Commit T002-T009 as the tests-only red commit, changing only `test_pathspec` paths. Record and prove it with the story's `red.sh`. Every red test fails on its behaviour (`not implemented`, or `src/` in the committed manifest), except the two-run characterisation test.
- [X] T011 [US1] Green: implement the contract in `packages/elements/scripts/manifest.ts`:
  - `shippedPath` in the contract's order: package step 0 for named re-exports; normalise with `node:path/posix` (`./` and `../` against `dirname(from)`, everything else against the package root); read `src/<p>.js` as `src/<p>.ts`; then the outside-`src/` check, the `.ts` check and `exists`, each with its own message;
  - `sourcePath`;
  - the generic walk over objects with a string `module` and no `package`, plus `modules[].path`;
  - definition exports;
  - `async generate` wiring `existsSync(join(root, "packages/elements", source))`;
  - an updated header comment.
- [X] T012 [US1] Green: regenerate `packages/elements/custom-elements.json` with `pnpm --filter @ocelle/elements run manifest`. Run it twice and confirm `git diff` is empty after the second run (SC-005). Never hand-edit it.
- [X] T013 [US3] Green: in `gates/bin/manifest.ts`, build the `no-description` location as `packages/elements/${sourcePath(element.path)}` (FR-008a).
- [X] T014 [US3] Green: regenerate the 8 overlay copies `gates/plants/manifest/{fail-lost-attribute,pass-reordered,fail-undescribed-*}/tree/packages/elements/custom-elements.json` from their own trees, then re-apply the planted difference of `fail-lost-attribute` and `pass-reordered` (research R-06). Check them with `node tooling/speckit/bin/component-preflight.ts manifest --base <full-phase-base-sha>`. Leave `break-not-json`, `fail-stale-property` and the three `style-lint` copies byte-for-byte unchanged.
- [X] T015 [US3] Green: create the plants `gates/plants/manifest/fail-source-path/`, `fail-no-definition/` and `break-outside-reference/` as in the contracts/manifest-paths.md table:
  - each tree holds a fully described `packages/elements/src/ocelle-plant.ts` and its regenerated copy with the one planted change;
  - `break-outside-reference` also holds `packages/elements/outside.ts`;
  - each `plant.json` pins the exact stale message or cause.
- [X] T016 [US3] Green: add `fail-source-path` and `fail-no-definition` to `fullManifestOverlays` (`gates/test/manifest.test.ts:22-31`). Change the plant count pin in `gates/test/plant-runner.test.ts` from `others: 253` to `others: 256`; no other change to that file.
- [X] T017 [US3] Green: in `gates/README.md`, add the three new plants and the unmappable-reference exit 2 to the `manifest` row (row 37).
- [X] T018 [US1] Verify the phase:
  - `pnpm run gate:manifest`;
  - `pnpm run gate:typecheck` and `pnpm run gate:lint`;
  - the `elements-node`, `elements-build` and gates unit-test projects;
  - the full plant run `pnpm run gate:plants` (SC-004), which includes every `manifest` plant and the three `style-lint` plants `pass-element-property`, `element-property-clash` and `fail-element-property-misspelt`;
  - changed-source mutation of `scripts/manifest.ts` and `gates/bin/manifest.ts`.

  Record any surviving equivalent mutant with its reason. Confirm that `packages/elements/package.json` and `gates/lib/plant-repo.ts` are unchanged.

  Note: the 256 non-visual, non-axe plants were run and judged as expected (shards 1-4). The 73 axe and visual plants are deferred to CI's Plants check on the draft PR, under operator ruling (a) as recorded in `reviews/phase-1/plants.md`; the landing pass quotes CI's verdict for them.
- [X] T022 [US1] Operator round 4, finding O4-01: add the `normalise` coverage test for a named re-export (export `name`, not `*`) whose module is `../outside.ts`, expecting the exact `<from>: reference "../outside.ts" resolves outside src/` rejection without calling `exists`. It is a behaviour-neutral coverage fix with hand-applied-mutant evidence (the test fails with the mutant applied by hand and passes without it, and a mutation run leaves no survivor), per operator round 4, finding O4-01 (`reviews/phase-1/round-4.md`), and it kills the surviving mutant at `packages/elements/scripts/manifest.ts:131`.
- [X] T023 [US3] Operator round 6, finding O6-01: give the `no-description` sort in `gates/bin/manifest.ts:108` an explicit code-unit compare `(a, b) => (a < b ? -1 : a > b ? 1 : 0)` that keeps today's order exactly (SonarCloud S2871). Add a test in `gates/test/manifest.test.ts` pinning the finding order for messages whose code-unit and locale orders differ. It is a behaviour-neutral fix with hand-applied evidence: the test fails with a `localeCompare` comparator and passes with the code-unit compare, per operator round 6 (`reviews/phase-1/round-6.md`). The implemented compare is the two-way `(a, b) => (a < b ? -1 : 1)`, per `reviews/phase-1/round-6-fixes.md` and round 7.

## Phase 2: Documentation (FR-011)

**Goal.** The changelog and README describe the change. **Independent test.**
`packages/elements/test/node/changelog.test.ts` and `readme.test.ts`.

- [X] T019 Red (tests only):
  - add to `packages/elements/test/node/changelog.test.ts` the statement for the Unreleased MINOR entry for #27;
  - add to `packages/elements/test/node/readme.test.ts` the **Manifest** sentence: module paths are the shipped `dist/` files, each element has a definition export, and a `dist/<name>.js` element module is imported as `@ocelle/elements/<name>.js`.

  Commit and prove red with `red.sh`.
- [X] T020 Green: add the entry under Unreleased in `packages/elements/CHANGELOG.md` and the sentence in the **Manifest** paragraph of `packages/elements/README.md`, worded to pass T019 unchanged. No `package.json` change.
- [X] T021 Verify: the `elements-node` project, `pnpm run gate:lint`, and the sandbox-paths and signoff gates on the branch. Confirm again that `packages/elements/package.json` and `gates/lib/plant-repo.ts` are unchanged (FR-012).

## Dependencies

- **Phase 1:** T001 comes first. T002-T009 are tests-only and can run in parallel where marked [P] (different files); T002 and T004-T007 share `manifest.test.ts`, so they run in order. T010 seals red. T011 comes before T012-T017, which come before T018.
- **Phase 2:** it depends on Phase 1, because the README sentence describes the regenerated manifest.

## Implementation strategy

Phase 1 is the whole fix (MVP): after it, the published manifest is correct and guarded. Phase 2 documents it. Each
phase is reviewed independently (Opus) and folded once approved.
