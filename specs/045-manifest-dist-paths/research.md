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
`dist/<p>.js`, subdirectories kept. The mapping normalises the path (`node:path/posix`): `./x.ts` against
`dirname(from)`, `/src/x.ts` and `src/x.ts` against the package root. A result that does not start with `src/`, does
not end with `.ts`, or names a source file that does not exist is an `Error` whose message names the reference and the
module it is in (FR-003). Existence comes from an injected predicate, so unit tests use fixtures (SPEC-3-01) and
`generate()` passes `existsSync` under the package.

## R-03 Definition exports

The schema's `CustomElementExport` is `{ kind: "custom-element-definition", name: <tag>, declaration: { name, module } }`.
`define()` in `src/define.ts` hides the `customElements.define` call from the analyzer, so the generator adds one per
declaration with `customElement: true` and a string `tagName`, after the analyzer's exports, in declaration order
(FR-004, FR-006). All 52 element modules declare one element and define its tag in the same module (checked by the
spec check, SPEC-2-06).

## R-04 The gate's `no-description` location

`gates/bin/manifest.ts` line 106 builds the location as `packages/elements/${element.path}`. After FR-001 that is
`dist/…`. **Decision.** The generator exports the inverse, `sourcePath(shipped)` (`dist/<p>.js` → `src/<p>.ts`), and
the gate uses it (FR-008a). The seven `fail-undescribed-*` plants' `plant.json` stay unchanged.

## R-05 The gate's `stale` finding

The gate compares element members and, when they agree, the whole files: a difference only in paths or exports is the
existing whole-file `stale` finding at the committed manifest (FR-008). No gate change is needed for it; the new
plants prove it. A generator `Error` already reaches the gate's exit 2 ("could not run"), as `break-*` plants show.

## R-06 Plants that carry a manifest copy

`gates/plants/manifest/*/tree/packages/elements/custom-elements.json` (9 copies) and three `style-lint` plants carry
their own manifest. Each copy is regenerated from its own plant tree with the new generator, then the plant's planted
difference is re-applied where the plant plants one (`pass-reordered`, `fail-lost-attribute`, `fail-stale-property`).
The `style-lint` gate reads only `cssProperties` (`gates/stylelint/token-lists.ts`), so those copies are refreshed only
for consistency.

## R-07 Shipped-file proof (FR-013)

`packages/elements/test/build/` is the Vitest project `elements-build` that already builds the package and runs
`pnpm pack --dry-run --json` (`pack.test.ts`, `package-build.ts`). **Decision.** A new file there,
`manifest-paths.test.ts`, packs the built package and asserts that every `dist/` path of the committed manifest is in
the packed list. A new file avoids `pack.test.ts`. It runs one file at a time like the others.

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
