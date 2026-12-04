# Feature Specification — The published manifest names the shipped modules

**Git branch** `claude/027-manifest-dist-paths`
**Feature directory** `specs/045-manifest-dist-paths`
**Created** 2026-12-04
**Status** Draft
**Input** Issue #27, approved triage 045 (`triage/045-manifest-dist-paths.md`), and the 005 landing review note L1-03.

## User Scenarios & Testing

### User Story 1 — Tools resolve every manifest path to a file in the installed package (Priority P1)

A tool that reads `@ocelle/elements/custom-elements.json` from an installed copy of the package, such as an IDE
plugin, a documentation generator or a framework wrapper generator, follows each module path and each export's module.
Today all 52 modules and all 64 exports name source files (`src/*.ts`) or module-relative files (`./icons.ts`),
and the package does not ship any of them. After this feature, every path names a JavaScript module that the package
ships, written relative to the package root.

**Why this priority**: A path that leads to no file is the defect the issue reports. Every other use of the manifest
builds on it. The named need is the 1.0.0 release (#11, pull request #121), which holds its merge until this lands, and
the generic tools that read the published manifest: IDE plugins, documentation generators and wrapper generators.

**Independent test.** Generate the manifest from the repository's element source. For each module path and each
export's module, check that it names a `dist/` JavaScript module relative to the package root and that the element
source has the matching source module. Check that each element module's path is also the target of the package's
public entry point for that element. Build the package and check that every `dist/` path in the manifest, including
`inheritedFrom` and superclass targets, is a file in the build output that the package ships.

1. **Given** the generated manifest, **when** a tool reads any module's path, **then** the path has the form
   `dist/<name>.js`, relative to the package root, and `src/<name>.ts` exists in the element source.
1a. **Given** the built package, **when** a test reads every `dist/` path in the manifest (module paths, export
   modules, `inheritedFrom` and superclass references), **then** each is a file in the built output that the package
   ships.
2. **Given** an element module's JavaScript export of its class, **when** a tool reads the export's module, **then**
   it is the same `dist/<name>.js` path as the module that declares the class.
3. **Given** a module that re-exports a name from another source module, such as `ocelle-icon`'s `IconName` from
   `./icons.ts` or `ocelle-workflow-canvas`'s eleven types from `./workflow-canvas-types.ts`, **when** a tool reads
   the export's module, **then** it is the re-exported module's shipped path relative to the package root
   (`dist/icons.js`, `dist/workflow-canvas-types.js`). It is never relative to the re-exporting module.
4. **Given** each element module in the manifest, **when** its path is compared with the package's public entry
   points, **then** the entry point `./<name>.js` maps to that same `dist/<name>.js`.

### User Story 2 — Tools map each tag to its class (Priority P1)

A tool that builds a tag-to-class map reads the manifest's custom-element-definition exports, as the
custom-elements manifest schema defines them. The library registers its tags through an internal guarded definition
helper, which the analyzer does not see, so today the manifest has none. After this feature, every element module
declares exactly one definition export for its tag.

**Why this priority**: The issue names the tag-to-class mapping as part of the fix. Without it, a schema-following
tool cannot connect a tag in a document to its class.

**Independent test.** Generate the manifest. For each element declaration, find exactly one
custom-element-definition export in the same module whose name is the declaration's tag name and whose declaration
names the class and that module's shipped path.

1. **Given** an element declaration with tag `ocelle-x` and class `OcelleX` in module `dist/ocelle-x.js`, **when** a
   tool reads that module's exports, **then** it finds exactly one custom-element-definition export named
   `ocelle-x`, whose declaration is `OcelleX` in `dist/ocelle-x.js`.
2. **Given** the whole manifest, **when** a tool counts the definition exports, **then** there is one per element
   declaration (52 today), no two share a tag, and no module that declares no element has one. The last clause is shown by a generator unit test on a fixture with a
   non-element module, not by the repository test, because every real module declares exactly one element.
3. **Given** the generator runs twice on the same source, **when** the outputs are compared, **then** they are
   byte-identical, including the order of each module's exports.

### User Story 3 — The repository keeps the published manifest correct (Priority P2)

A maintainer changes element source and forgets to regenerate the manifest, or a hand edit puts a source path back.
The `manifest` gate catches either case, as it already catches stale members. The gate's `no-description` finding
keeps pointing at the element's source module, not at a build artefact.

**Why this priority**: Without a guard, the defect could come back unnoticed. The gate and its plants are the
repository's guard.

**Independent test.** Run the `manifest` gate and its plants. A committed manifest that names a source path, or that
lacks a definition export, makes the gate fail with a `stale` finding at the committed manifest. The committed
manifest regenerated from the source passes.

1. **Given** the committed manifest is regenerated from the source, **when** the `manifest` gate runs, **then** it
   passes.
2. **Given** a committed manifest that still names `src/<name>.ts` for a module or an export, **when** the gate runs,
   **then** it fails with a `stale` finding at the committed manifest and the existing regeneration remedy.
3. **Given** a committed manifest without the definition exports, **when** the gate runs, **then** it fails in the
   same way.
4. **Given** the existing `manifest` plants and the `style-lint` plants `pass-element-property`,
   `element-property-clash` and `fail-element-property-misspelt`, **when** the plant run executes, **then** each one
   keeps its expected outcome. A `manifest` plant whose copy of the manifest must agree with a regeneration outside
   its planted defect (`fail-lost-attribute`, `pass-reordered` and the six `fail-undescribed-*` plants) carries one
   that matches the new generator. The three `style-lint` plants hold hand-written copies (`schemaVersion` "2.1.0",
   module `src/button.ts`) that declare the custom properties the plants depend on (`--ocelle-button-gap`,
   `--ocelle-space-2`). They never expect agreement with a regeneration, so they stay byte-for-byte unchanged.
   `break-not-json` (its copy is not JSON) and `fail-stale-property` (no copy) are unchanged too.

5. **Given** an element without a description, **when** the `manifest` gate runs, **then** its `no-description`
   finding is at `packages/elements/src/<name>.ts`, the source the maintainer edits, although the manifest names
   `dist/<name>.js`. The six `fail-undescribed-*` plants keep their expected location unchanged.

### Edge Cases

- **Type-only re-exports.** `IconName` and the eleven workflow canvas types are TypeScript types, which the compiled
  JavaScript does not export at runtime. They stay in the manifest's exports, with their module fixed to the shipped
  JavaScript path. The shipped type declarations sit beside it under the same name. A tool that loads the JavaScript
  module and looks for the name at runtime finds none. That is the accepted behaviour, decided by the operator on 2026-12-04 and
  recorded in Assumptions, and the tests assert only that the named file is shipped.
- **Internal bases.** The internal bases (`form-control`, `overlay`) are not published modules. The members an element
  inherits from them keep their `inheritedFrom`, and that reference's module also names a shipped path. A
  superclass reference that names a base module also names its shipped path. References to non-element modules
  (`dist/icons.js`, `dist/workflow-canvas-types.js`, `dist/form-control.js`, `dist/overlay.js`) name files in the
  package that no entry point exports, so Node cannot import them by package name. This is accepted, because the
  feature does not change `package.json`.
- **Importing an element module.** `package.json` `exports` maps `./<name>.js` to `./dist/<name>.js` and has no
  `./dist/*`. The manifest's `dist/<name>.js` is a path inside the package, not an import specifier:
  `import.meta.resolve("@ocelle/elements/dist/ocelle-button.js")` throws `ERR_PACKAGE_PATH_NOT_EXPORTED`, while
  `@ocelle/elements/ocelle-button.js` resolves to that file. A tool imports an element module as
  `@ocelle/elements/<name>.js` (operator decision, fork PLAN-FRESH-2-004 (a)). A `./dist/*.js` subpath export is not
  added, because FR-012 forbids changing `package.json` while #121 is open.
- **`.js` specifiers.** `tsconfig.base.json` allows `./x.js` import specifiers (`nodenext`,
  `rewriteRelativeImportExtensions`), though no element module uses one today. `./<p>.js` maps to `src/<p>.ts` when
  that source exists, and then to `dist/<p>.js`. Without that source it is a generator error. The analyzer writes the
  same specifier as `./p.js` (named re-export), `/src/p.js` (import) or `src/p.js` (`export *`). The reading applies to
  the normalised `src/<p>.js` result of all three forms.
- **Subdirectories and parent-relative re-exports.** A reference that resolves to a file inside a subdirectory of the
  element source maps to `dist/<sub>/<name>.js`. A reference that resolves outside the element source directory (`../x.ts` from `src/a.ts`), or
  to a source file that does not exist, is a generator error. A `../` reference from a subdirectory that stays inside
  `src/` (`../icons.ts` from `src/sub/a.ts`) maps to `dist/icons.js`. It is never written as a guessed path.
- **External references.** A reference to another package, such as `lit`'s `LitElement` superclass, keeps its package
  reference unchanged. A named re-export from a package, such as `export { css } from "@lit/reactive-element"`, comes
  from the analyzer as a bare `module` (`@lit/reactive-element`) because it strips only single quotes. The generator
  moves it unchanged to `package`. No source does this today.
- **Ordering.** Modules stay ordered by path, by code point, after the rewrite. Every object's keys stay sorted. The
  file stays stable across runs and locales. Locale independence is the existing code-point sort guarantee, which this
  feature leaves unchanged.
- **An element without a tag name.** A class the analyzer marks as a custom element but that has no tag name gets no
  definition export. No such element exists today, and adding one is outside this feature.

## Requirements

### Functional Requirements

- **FR-001.** Every module path in the published manifest names the shipped JavaScript module, relative to the
  package root: `src/<name>.ts` becomes `dist/<name>.js`.
- **FR-002.** Every reference to a module inside the manifest names the shipped path in the same form. This covers
  export declarations, re-export declarations, `inheritedFrom`, superclass and any other module reference that names
  a file of the element source. The generator accepts three input forms: `src/<name>.ts`, which is relative to the
  package root; `./<name>.ts` and `../<name>.ts`, which are resolved against the referring module's directory; and
  `/src/<name>.ts`, which is resolved against the package root. Any other path is package-root-relative. A normalised
  `src/<name>.js` (from any form) maps to the `.ts` source of the same name. Each maps to `dist/<name>.js`, with any
  subdirectory kept. A named re-export from a package is a package reference, not a path (Edge Cases). The path is normalised first, for all three forms, before the
  `src/` check and before the existence check.
- **FR-003.** A reference whose resolved source file under `packages/elements/src/` does not exist, or that
  resolves outside the element source directory, makes the generator fail with a message that names the reference and its module and says which of three causes
  applies (outside `src/`, not a `.ts` source, source missing). The existence check never sees a path outside `src/`.
  It never writes the path unmapped. The generator reads the source only, not the build output. When the `manifest`
  gate's in-process regeneration fails this way, the gate exits 2 and reports no finding, and a plant proves it.
- **FR-004.** Each element declaration with a tag name gets exactly one export of kind
  `custom-element-definition` in its own module. Its name is the tag name, and its declaration names the class and
  that module's shipped path. The tag name comes from the class's `@tagname` tag. A repository test checks it against
  the tag in the module's `define("<tag>", <Class>)` call. A raw manifest that already holds a definition export for
  the tag keeps exactly one.
- **FR-005.** Type-only re-exports stay in the exports, with their module mapped under FR-002.
- **FR-006.** The output stays deterministic: modules ordered by path by code point, keys sorted, and within a
  module, the exports ordered as the analyzer gives them, followed by the definition exports in declaration order.
- **FR-007.** The committed `packages/elements/custom-elements.json` is regenerated by the generator, never edited by
  hand. The `manifest` gate passes on it.
- **FR-008.** The `manifest` gate fails with `stale` when the committed manifest differs from a regeneration only in
  paths or definition exports. New plants prove it: one where the committed manifest names a source path, and one
  where it lacks a definition export.
- **FR-008a.** The `manifest` gate's `no-description` finding stays at the element's source module
  `packages/elements/src/<name>.ts`, whatever module path the manifest names. The six `fail-undescribed-*` plants
  keep their expected location unchanged.
- **FR-009.** The existing `manifest` plants, and any other plant whose copy of the manifest must agree with a
  regeneration, keep their expected outcomes.
- **FR-010.** Every new behaviour is proven test-first: the generator's unit tests and a repository test over the
  real element source fail on the current generator before the change.
- **FR-011.** The package changelog records the fix under Unreleased as a MINOR change, because definition exports
  are a new public manifest kind and the paths change. The package README's **Manifest** paragraph gains one
  sentence that says the manifest's module paths are the shipped `dist/` files, that each element has a
  definition export, and that a `dist/<name>.js` element module is imported as `@ocelle/elements/<name>.js`.
- **FR-012.** This feature changes neither `packages/elements/package.json` nor `gates/lib/plant-repo.ts`. Open pull
  request #121 edits both.
- **FR-013.** A lasting repository test builds the package and asserts that every `dist/` path in the manifest,
  including `inheritedFrom` and superclass targets, is a file in the build output that the package ships (the build output filtered by `package.json` `files`, as the
  packed package contains it), so the path
  rule cannot drift from the shipped files. The test removes `packages/elements/dist` before it builds, so a stale
  output file cannot satisfy it. It also asserts that every module path and every `{ module }` without `package`
  starts with `dist/`, so it fails on a `src/` or `./` regression.

### Key Entities

- **Module entry** — One published element module. It has a path, its declarations and its exports.
- **Module reference** — A `{ module, name }` pair inside the manifest that points at a declaration in a module.
- **Definition export** — The schema's tag-to-class record: the tag name and a reference to the class.

## Success Criteria

- **SC-001.** 100% of the module paths and module references in the published manifest that name this package's
  files resolve to files in the packed package, meaning the build output filtered by `package.json` `files`: 52 modules, 64 existing exports, 75 `inheritedFrom` references and 5 superclass
  references today. The 47 `lit` references stay unchanged. A test over the built package shows it.
- **SC-002.** The manifest declares exactly one definition export per element: 52 of 52 today, each naming the
  element's own class and module.
- **SC-003.** The generator's new tests and the repository test fail on the current main before the change and pass
  after it. The one exception is the two-run byte-identity test (SC-005), a characterisation test that already passes
  on main and is recorded as not red. Red evidence is recorded for every other new test.
- **SC-004.** The `manifest` gate passes on the committed manifest. Each new plant fails as expected, each existing
  plant keeps its outcome, and the full plant run is green.
- **SC-005.** Two consecutive generator runs produce byte-identical files.

## Assumptions

- **Type-only re-exports (operator decision, 2026-12-04, answer to SPEC-1-03 and SPEC-2-02: "Keep, kind js").**
  Keep them in the exports as `kind: "js"`, with their module rewritten to `dist/icons.js` and
  `dist/workflow-canvas-types.js`. The record is `reviews/spec/operator-decisions.md`.
- The definition export sits in the module that declares the class, which today is also the module that defines the
  tag. Each of the 52 element modules defines one tag, and no tag is defined twice.
- The compiler's layout maps `src/<name>.ts` to `dist/<name>.js`, because `rootDir` is `src` and `outDir` is `dist`.
  `dist/icons.js` and `dist/workflow-canvas-types.js` are emitted, and FR-013 proves it with a build.
- The manifest schema version stays 1.0.0, and the package's `customElements` field and its export of the manifest
  are unchanged.
- Release pull request #121 reads the manifest only for tags and members, which this feature does not change. Its
  plants' own manifest copies are its owner's to refresh after merging main. The changelog entry this feature adds
  under Unreleased is #121's to carry into its release section.
- A `./dist/*.js` subpath export, so that manifest paths import as written, is a follow-up to record as an issue once
  #121 has merged. It is out of scope here (FR-012).
- Issue #58, which edits another part of the same generator, is out of scope. Whichever lands second rebases.
