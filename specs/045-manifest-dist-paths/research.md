# Research — 045 manifest dist paths

Facts from the current main branch (2026-12-04, base 0275440) that the plan relies on.

## R-01 Reference forms in today's manifest

Every object in `packages/elements/custom-elements.json` that has a string `module` key, by key and form:

| Where | Form | Count |
|---|---|---|
| `modules[].path` | `src/<name>.ts` | 52 |
| `exports[].declaration.module` (own class) | `src/<name>.ts` | 52 |
| `exports[].declaration.module` (re-export) | `./<name>.ts` | 12 (`./icons.ts` 1, `./workflow-canvas-types.ts` 11) |
| `inheritedFrom.module` | `src/<name>.ts` | 75 (`src/form-control.ts`, `src/overlay.ts`) |
| `superclass.module` | `/src/<name>.ts` | 5 |
| `superclass.package` | `lit` | 47 (no `module`; unchanged) |

**Decision.** One mapping function, `shippedPath(reference, from)`, handles the three forms (FR-002) and the generator
applies it to *every* object that has a string `module` and no `package`, plus `modules[].path`. It does not keep a
list of keys. **Rationale.** FR-002 says "any other module reference", and a generic walk cannot miss a key the
analyzer adds later. **Alternative rejected.** A per-key rewrite (`exports`, `inheritedFrom`, `superclass`) would miss
`mixins` or future keys silently.

## R-02 Mapping and existence

`packages/elements/tsconfig.json` has `rootDir: "src"` and `outDir: "dist"`, so `src/<p>.ts` is emitted as
`dist/<p>.js`, subdirectories kept. `tsconfig.base.json` allows `./x.js` specifiers (`nodenext`,
`rewriteRelativeImportExtensions`), though no source file uses one today.

**Decision.** The mapping runs in this order, for all three forms:

0. Before the walk calls this function, a named re-export (the export's own `name` is not `*`; `declaration.name` is
   not the test, because `export * as ns from "../outside2.ts"` gives `declaration.name: "ns"`) whose `module` does not start with `./`, `../`, `/` or
   `src/` is a package specifier and is moved to `declaration.package` unchanged (R-02a).
1. Resolve with `node:path/posix`: `./x.ts` and `../x.ts` against `dirname(from)`, a leading `/` and any other path
   against the package root, so `..` is resolved here and nowhere later. Then read a normalised `src/<p>.js` as
   `src/<p>.ts`. The analyzer 0.11.0 gives `/src/base.js` for an import, `src/icons.js` for `export *` and `./icons.js`
   for a named re-export (reproduced in squad round 2), so the reading applies to all three.
2. The result does not start with `src/`: throw the *outside* error.
3. The result does not end with `.ts`: throw the *not-a-source* error.
4. Only now call `exists(source)`; false throws the *missing* error. A path outside `src/` never reaches `exists`, so
   `generate()`'s `join(root, "packages/elements", source)` cannot probe outside the package.

The three errors have distinct messages, each naming the reference and `from` (FR-003):

- outside: `<from>: reference "<reference>" resolves outside src/`
- not a source: `<from>: reference "<reference>" is not a .ts source`
- missing: `<from>: reference "<reference>" names <source>, which does not exist`

Existence comes from an injected predicate, so unit tests use fixtures (SPEC-3-01). Tests for the outside and
not-a-source causes use an always-true predicate (a recording one that must not be called for outside), so dropping
either check cannot hide behind the existence check. Fixtures include `from` = `src/sub/a.ts`, so `dirname(from)` is
told from the constant `src`. `generate()` passes `existsSync` under the package. It is `async`, so a thrown mapping
error is a rejection, not a synchronous throw (today it returns `Promise.resolve(normalise(...))`). A
temporary-root `generate()` test with `./missing.ts` absent asserts the exact rejection, and a twin with the file
present asserts `dist/missing.js`, so the real base directory is exercised.

## R-02a Analyzer shapes (round 2)

- Named re-export from a package, double-quoted: `export { css } from "@lit/reactive-element"` gives
  `{ module: "@lit/reactive-element" }`, not `{ package }`, because the analyzer strips only `'`. Operator fork
  PLAN-FRESH-2-002 (a): the generator treats it as a package specifier and moves it to `package` (see step 0). No source
  re-exports from a package today.
- `export * as ns from "../outside2.ts"` gives `{ name: "*", declaration: { name: "ns", module: "outside2.ts" } }`;
  `export * as icons from "./icons.ts"` gives `declaration: { name: "icons", module: "src/icons.ts" }`;
  `export * as litns from "lit"` gives `package: "lit"`. The `export *` branch already writes `package` for bare
  specifiers, so step 0 never applies to an export named `*` (squad round 3).
- Parent-relative: `export type { X } from "../outside.ts"` gives `../outside.ts`; `export * from "../outside2.ts"` gives
  `outside2.ts` (leading slash stripped). Both are outside `src/`. From `src/sub/a.ts`, `../icons.ts` is valid.

## R-03 Definition exports

The schema's `CustomElementExport` is `{ kind: "custom-element-definition", name: <tag>, declaration: { name, module } }`.
`define()` in `src/define.ts` hides the `customElements.define` call from the analyzer, so the generator adds one per
declaration with `customElement: true` and a string `tagName`, after the analyzer's exports, in declaration order
(FR-004, FR-006). A raw manifest that already holds a `custom-element-definition` export for the tag keeps exactly
one, and a unit test shows it. All 52 element modules declare one element and define its tag in the same module (checked by the
spec check, SPEC-2-06).

**Decision (operator, fork PLAN-FRESH-1-004 (a)).** The tag name stays the class's `@tagname`. The registration is
`define("<tag>" satisfies ..., Class)` (for example `ocelle-form-textarea.ts:166`), and a gate that compares generated
with committed output would pass a wrong `@tagname`. So a repository test parses each `src/ocelle-*.ts` for its
`define(<tag>, <Class>)` call (unwrapping `satisfies`) and compares tag and class with the definition export.

## R-04 The gate's `no-description` location

`gates/bin/manifest.ts` line 106 builds the location as `packages/elements/${element.path}`. After FR-001 that is
`dist/…`. **Decision.** The generator exports the inverse, `sourcePath(shipped)` (`dist/<p>.js` → `src/<p>.ts`), and
the gate uses it (FR-008a). The six `fail-undescribed-*` plants' `plant.json` stay unchanged (attribute, css-part, css-property, event, property, slot).

## R-05 The gate's `stale` finding

The gate compares element members and, when they agree, the whole files: a difference only in paths or exports is the
existing whole-file `stale` finding at the committed manifest (FR-008). No gate change is needed for it; the new
plants prove it. A generator `Error` already reaches the gate's exit 2 ("could not run"), as `break-*` plants show.

## R-06 Plants that carry a manifest copy

`gates/plants/manifest/` holds 12 plants. Three new ones make 15.

| Plant | Copy | Action |
|---|---|---|
| `break-missing` | none | unchanged |
| `break-not-json` | the 2 bytes `{\n` | unchanged |
| `fail-stale-property` | none (its tree holds only `src/ocelle-icon.ts`) | unchanged |
| `pass-repository` | none | unchanged |
| `fail-lost-attribute`, `pass-reordered` | yes | regenerate from the plant's tree, then re-apply the planted difference |
| `fail-undescribed-{attribute,css-part,css-property,event,property,slot}` | yes | regenerate from the plant's tree |

That is 8 regenerable overlays. `tooling/speckit/bin/component-preflight.ts` `checkManifest` reports each overlay's
unexpected and missing findings, and is the check for them (`manifest --base <phase-base-sha>`).

The three `style-lint` plants (`pass-element-property`, `fail-element-property-misspelt`, `element-property-clash`)
carry hand-written copies (`schemaVersion` "2.1.0", module `src/button.ts`) with trees that hold only `src/x.css`.
Their outcomes depend on `--ocelle-button-gap` and `--ocelle-space-2`, which the committed manifest does not declare.
Regenerating them would break FR-009 and SC-004, so they stay byte-for-byte unchanged.

**New plant trees (operator, fork PLAN-CORRECTNESS-1-005 (b)).** `src/ocelle-plant.ts` does not exist in the
repository. Each new tree that needs one gets a fully described `packages/elements/src/ocelle-plant.ts` (every public
member with a description, `@tagname ocelle-plant`, one `define` call), its copy is regenerated from that tree, and
then the one planted change is applied. With no undescribed member, the gate reports only the planted finding.
`fail-source-path` and `fail-no-definition` each expect one `stale`, message `the committed manifest differs from the
generated manifest` (the whole-file message of `gates/bin/manifest.ts`), at `packages/elements/custom-elements.json`.

## R-07 Shipped-file proof (FR-013)

`packages/elements/test/build/` is the Vitest project `elements-build` that already builds the package and runs
`pnpm pack --dry-run --json` (`pack.test.ts`, `package-build.ts`). **Decision.** A new file there,
`manifest-paths.test.ts`, packs the built package and asserts that every `dist/` path of the committed manifest is in
the packed list. A new file avoids `pack.test.ts`. It runs one file at a time like the others.

**Clean build (operator, fork PLAN-FRESH-1-008 (a)).** `vite.browser.config.ts` sets `emptyOutDir: false`, tsc does
not delete stale outputs and `buildPackage()` does not clean, so a leftover `dist/` file could satisfy the test
locally. The new test removes `packages/elements/dist` before it builds.

**Red.** The committed manifest has no `"dist/` string today, so "every `dist/` path is packed" holds on main and
cannot be the red claim. The test first collects every module path and every `{ module }` without `package`, asserts
each starts with `dist/` (this fails on main, which writes `src/`, `./` and `/src/`), pins SC-001's counts (52 paths,
52 own-class exports, 12 re-exports, 52 definitions, 75 `inheritedFrom`, 5 superclass, 47 `lit` unchanged), and only
then checks each is in the packed list.

## R-08 Overlap with pull request #121

- #121 does not touch `scripts/manifest.ts`, `gates/bin/manifest.ts`, `gates/test/manifest.test.ts`, the manifest
  plants or `test/build/`.
- `gates/test/plant-runner.test.ts` pins the plant count read from disk (`others: 253` on main; #121 makes it 335). This
  feature's three new plants make main's 256, so the same line conflicts. #121's owner resolves it to 338 when merging
  main. Four shards of at most 80 still hold 256.
- #121 edits `packages/elements/CHANGELOG.md`, `README.md`, `test/node/changelog.test.ts` and `readme.test.ts`. This
  feature adds one Unreleased changelog entry and one README sentence (FR-011), so a small textual conflict is likely
  there too.
- #121's 25 `pack-contents` and `release-readiness` plant copies of the manifest read only tags or treat the file as
  packed; they are not regenerated here.
