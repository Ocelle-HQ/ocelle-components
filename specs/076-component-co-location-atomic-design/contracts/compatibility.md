# Contract — pre/post-migration compatibility proofs

The compatibility contracts (FR-018..FR-025, SC-004..SC-007) and the artifacts that prove each. "Before" = the pinned base `14bf265d`; "after" = the mission candidate.

## C-1 Entry points and registration (SC-004)

- **Contract**: `@ocelle/elements` (root) defines all 53 tags and exports the 61 root names; every `@ocelle/elements/ocelle-<tag>.js` resolves to one module that defines exactly its tag (guarded `define`, second-copy safe); `@ocelle/elements/browser.js` resolves to the self-contained bundle defining all 53; `@ocelle/elements/custom-elements.json` resolves to the manifest.
- **Proof**: the packed-package tests (`packages/elements/test/build/pack.test.ts` extended) resolve every specifier from the packed tarball and assert tag registration per entry; the registration-semantics test imports each element module twice (simulating a second package copy) and asserts no throw and no redefinition. Under R-01 the export *values* change (nested targets); the keys and semantics do not — the test records both the pinned and the new expected values with the operator decision id.

## C-2 Manifest equivalence (SC-005)

- **Contract**: the regenerated manifest has 53 declarations, one `custom-element-definition` export per declaration, unchanged member/event/slot/part/CSS-custom-property sets per element (the pinned manifest's declaration set is the reference), deterministic byte-identical regeneration, and every module/reference path (module paths, export modules, `inheritedFrom`, superclass) resolving to a file in the packed package.
- **Proof**: `test/node/manifest.test.ts` (semantic comparison against the committed pinned reference), `test/build/manifest-paths.test.ts` (dist-prefix + packed-list resolution, Spec 045 FR-013 pattern extended to nested paths), `gate:manifest` (in-process regeneration equality + no-description locations at the new source paths). Under R-01 the module-path strings change shape (`dist/components/<layer>/<tag>/<tag>.js`); the manifest gate's entry-mapping check (Spec 045 scenario 4) is updated to the R-01 mapping with the decision id recorded.

## C-3 Tests, scenarios and environments (SC-006)

- **Contract**: every pre-migration test file maps to exactly one post-migration file with identical test-case names and assertion semantics; every execution environment keeps its project (unit/interaction in-process, touch, node, build, browser, browser-file); no test is skipped, weakened or deleted; shared scenario bodies keep their owners (op-065 rows).
- **Proof**: a mapping test (pre-migration inventory committed as a fixture; post-migration tree reconciled against it, name-for-name); the vitest/mutation/test-lint classification tests; the red/green TDD checks per phase; the mutation gate's diff selection over moved lines (re-pin proof, R-10).

## C-4 Storybook identity and visuals (SC-007)

- **Contract**: per the R-02 operator decision — under (a): titles, IDs and baseline keys byte-identical, layer tags added; under (b): titles re-layered, IDs and baseline keys renamed mechanically, image bytes identical (hash proof), story counts and variants unchanged.
- **Proof**: story-index comparison (IDs/counts/variants before/after), baseline hash comparison for every renamed key (no re-capture), `gate:storybook-build`, `gate:visual` against the (renamed or unchanged) committed baselines, `gate:axe` inventory over the same story set.

## C-5 Quality gates (SC-008)

- **Contract**: every gate active at the mission base passes on the candidate with unchanged thresholds, run policies and coverage; `gate:architecture` joins the set (FR-016); moved files carry no blanket exemptions.
- **Proof**: the CI run on the exact candidate SHA (all gates), the plants run (existing plants keep their outcomes + the new architecture plants), and the local focused checks per phase.

## C-6 Supply chain and package policy (FR-025)

- **Contract**: `files` still ships `dist`, `custom-elements.json`, licences and README/CHANGELOG; no test, scenario, story or test-only helper ships; dependency versions unchanged (no upgrades — issue Non-goals); provenance/publish policy untouched.
- **Proof**: the packed-tarball listing test (C-1) asserts the shipped set contains no test/story paths; `gate:pins` and the lockfile diff stay empty.