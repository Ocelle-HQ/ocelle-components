# Contract — pre/post-migration compatibility proofs

The compatibility contracts (FR-018..FR-025, SC-004..SC-007) and the artifacts that prove each. "Before" = the pinned base `14bf265d`; "after" = the mission candidate.

## C-1 Entry points and registration (SC-004)

- **Contract**: `@ocelle/elements` (root) defines all 53 tags and exports 70 root names (53 classes + 17 types) via 61 export statements; every `@ocelle/elements/ocelle-<tag>.js` resolves to one module whose own single `define` names exactly its tag, with each entry's full registered-tag set preserved exactly as at the pinned base — composite entries also register the elements they render through side-effect imports (`entry-dialog.test.ts` pins dialog+icon, "and no other"); `@ocelle/elements/browser.js` resolves to the self-contained bundle defining all 53; `@ocelle/elements/custom-elements.json` resolves to the manifest.
- **Proof**: the packed-package tests (`packages/elements/test/build/pack.test.ts` extended) resolve every specifier from the packed tarball and assert the pinned per-entry registered-tag set; the second-copy proof packs the candidate, installs the tarball into a temp directory, imports each element module from the tarball copy and from the source tree, and asserts `customElements.get` resolves the tag for both with no throw — a real second copy, because a second import of the same resolved specifier is an ESM cache hit and proves nothing; `define.test.ts` stays as the unit-level guard; a mutation/plant case fails if the guarded `define` is removed. Under PD-1 the export *values* change (nested targets); the keys and semantics do not — the test records both the pinned and the new expected values with the decision id.

## C-2 Manifest equivalence (SC-005)

- **Contract**: the regenerated manifest has 53 declarations, one `custom-element-definition` export per declaration, unchanged member/event/slot/part/CSS-custom-property sets per element (the pinned manifest's declaration set is the reference), deterministic byte-identical regeneration, and every module/reference path (module paths, export modules, `inheritedFrom`, superclass) resolving to a file in the packed package.
- **Proof**: `test/node/manifest.test.ts` (semantic comparison against the committed pinned reference, plus the Spec 045 scenario-4 entry-mapping equality — "gives each element module the path of its package.json exports target" — which lives in this test, not in the manifest gate), `test/build/manifest-paths.test.ts` (dist-prefix + packed-list resolution, Spec 045 FR-013 pattern extended to nested paths), `gate:manifest` (in-process regeneration equality + no-description locations at the new source paths; it emits no entry-mapping findings). Under PD-1 the module-path strings change shape (`dist/components/<layer>/<tag>/<tag>.js`); `pack.test.ts` is the only test whose assertions change (it pins the `entry` literal and `published` flag) and is re-pinned to the PD-1 mapping with the decision id recorded; the entry-mapping equality and `dist/`-prefix assertions hold under nesting.

## C-3 Tests, scenarios and environments (SC-006)

- **Contract**: every pre-migration test file maps to exactly one post-migration file with identical test-case names and assertion semantics; every execution environment keeps its project (unit/interaction in-process, touch, node, build, browser, browser-file); no test is skipped, weakened or deleted; shared scenario bodies keep their owners (op-065 rows).
- **Proof**: a mapping test (pre-migration inventory committed as a fixture; post-migration tree reconciled against it, name-for-name); the vitest/mutation/test-lint classification tests; the red/green TDD checks per phase; the mutation gate's diff selection over moved lines (re-pin proof, R-10).

## C-4 Storybook identity and visuals (SC-007)

- **Contract** (PD-2, decided): titles re-layer to `<Layer>/<Component>`; story ids pinned via `parameters.__id` (proven supported in the pinned Storybook 10.6.5) so ids, counts, variants, the `<storyId>.<theme>.png` baseline keys and their image bytes stay byte-identical — no re-capture, no key rename; the story-id-keyed axe-exception chain (122 of 132 entries) stays valid without rewriting historical records; the `@media (forced-colors: active)` blocks move verbatim into the co-located styles.
- **Proof**: story-index comparison (ids/counts/variants byte-identical; titles changed only per PD-2), baseline hash comparison for all 904 committed baselines (no re-capture), `gate:storybook-build`, `gate:visual` against the unchanged committed baselines, `gate:axe` inventory plus exception-chain resolution proof (no stale/unrecorded-exception findings), and a before/after css-template equivalence check keyed by tag covering the forced-colours media blocks as well as the `@cssprop` sets.

## C-5 Quality gates (SC-008)

- **Contract**: every gate active at the mission base passes on the candidate with unchanged thresholds, run policies and coverage; `gate:architecture` joins the set (FR-016); moved files carry no blanket exemptions.
- **Proof**: the CI run on the exact candidate SHA (all gates), the plants run (existing plants keep their outcomes + the new architecture plants), and the local focused checks per phase.

## C-6 Supply chain and package policy (FR-025)

- **Contract**: `files` still ships `dist`, `custom-elements.json`, licences and README/CHANGELOG; no test, scenario, story or test-only helper ships — co-located tests/stories (PD-3) are excluded from build emit and devDependencies never enter `files`; dependency versions unchanged (no upgrades — issue Non-goals; the `@storybook/html-vite` elements devDependency is an already-pinned workspace package); provenance/publish policy untouched.
- **Proof**: the packed-tarball listing test (C-1) asserts the shipped set contains no test/story paths; `gate:pins` and the lockfile diff stay empty.