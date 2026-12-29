# Contract: manifest discovery and shipped-path mapping

## Generator changes (`packages/elements/scripts/manifest.ts`)

- **Discovery**: `selectSources` walks `packages/elements/src` recursively (replaces the
  non-recursive `readdirSync` at `:297`); a source is an element module iff its basename
  matches `/^ocelle-[\w-]+\.ts$/` at any depth (replaces `isElementModule`'s
  `dirname === "src"` condition, `:314-316`). The "no element module under
  `packages/elements/src/`" throw (`:398`) is preserved. Extracted styles files
  (`ocelle-<t>.styles.ts`, FR-004) never enter the generator's inputs: the element regex
  excludes dotted basenames and styles modules are never superclass sources — the
  recursive-discovery change is therefore unaffected by the styles extraction (verified
  against the generator's filters; recorded in the P-3 receipt).
- **Shipped mapping**: `shippedPath` maps every source to `dist/<basename>.js` (flat by
  basename). For today's flat tree this is identical to the current behaviour; for the
  migrated tree it reproduces the same paths because basenames are unique across the
  staged/shipped module set (enforced by the staging transform and the `duplicate-basename`
  gate rule over the same set — PLAN-ARCHITECTURE-1-004). `sourcePath` inverse unchanged in
  behaviour. Subdirectory-preserving behaviour of `:114-122` is **replaced** by the basename
  rule — the spec-045 contract text (`specs/045-manifest-dist-paths/contracts/manifest-paths.md`)
  stays historical; this mission's contract supersedes it for element placement, with the
  shipped output identical.
- **Unchanged**: superclass-chain `visit`/`load` (`:238-306`; nested superclass sources inside
  `src/` already resolve — `realpathSync` inside `src/`), `inheritedOriginPlugin`
  (`:353-392`), one-definition rule (`shippedModule`, `:162-179`), `normalise` sorting,
  `serialise` (2-space JSON + newline), `writeManifest`, `import.meta.main` guard.
- **`sourcePath` inverse (finding F-3)**: `sourcePath` (`:124-128`) maps a shipped `dist/<basename>.js`
  back to `src/<basename>.ts`; post-migration that flat path does not exist, and
  `gates/bin/manifest.ts:109` reports no-description findings at the source path. The inverse
  must resolve through a basename→real-nested-path index built by the recursive walk; the gate's
  rules and exit codes stay unchanged.

## Gate (`gates/bin/manifest.ts`)

Unchanged: `stale` and `no-description` rules, exit 2 cases. The no-description locations are
**not** automatically the nested source path: `sourcePath`'s flat inverse (`:124-128`) does not
resolve on the migrated tree, so resolving the location through the basename→real-nested-path
index is an explicit **W3 obligation** (plan finding F-3; round-1 finding
PLAN-ARCHITECTURE-1-007 — the earlier "automatically" claim was false under the basename
mapping this same contract mandates). The gate's rules and exit codes stay unchanged.

## Acceptance (invariants)

- Regenerating on the migrated tree is **byte-identical** to the committed
  `custom-elements.json` (P-3 evidence on a nested fixture before moves; full-tree regeneration
  in W3/W4 gates).
- `test/build/manifest-paths.test.ts` counts `{paths: 53, own: 53, reexports: 12, definitions:
  53, inheritedFrom: 75, superclass: 5, lit: 48}` hold unchanged; every module path starts
  `dist/`; every name is in the packed list.
- `test/node/manifest.test.ts` repository assertions (53 modules, dist paths with existing
  `src/*.ts` counterparts — the counterpart lookup uses the ShippedMapping inverse, updated in
  the same wave), definition-export matching, byte-identical double run: all pass unchanged.
- All 15 `gates/plants/manifest/` plants keep their expected findings: `src/ocelle-plant.ts`
  is still discovered (any-depth rule); `break-outside-reference` error message path stays
  valid; `fail-stale-property`/`fail-source-path` semantics unchanged.

## Failure behaviour

Generator throws (escaping superclass reference, missing source, ambiguous superclass) →
manifest gate exit 2, as today.