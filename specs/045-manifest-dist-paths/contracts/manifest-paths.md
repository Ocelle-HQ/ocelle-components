# Contract — the generator and the gate

## `packages/elements/scripts/manifest.ts` (exports)

- `shippedPath(reference: string, from: string, exists: (source: string) => boolean): string`. `from` is the referring
  module's source path (`src/…`). It returns `dist/<p>.js` or throws `Error` with a message that names `reference` and
  `from` (FR-002, FR-003).
- `sourcePath(shipped: string): string`. The inverse, `dist/<p>.js` → `src/<p>.ts`. It throws for any other input.
- `normalise(raw, names, exists)` gains the `exists` predicate. It rewrites paths and references, adds definition
  exports, and keeps everything else as today.
- `generate(root)` passes `exists = (source) => existsSync(join(root, "packages/elements", source))`. A thrown mapping
  error rejects the promise.
- `iconNames`, `serialise` and `writeManifest` are unchanged.

## `gates/bin/manifest.ts`

- The `no-description` location is `packages/elements/${sourcePath(element.path)}` (FR-008a).
- `stale` and exit 2 are unchanged.

## Plants (`gates/plants/manifest/`)

| Plant | Expect | Tree |
|---|---|---|
| `fail-source-path` (new) | fail: one `stale` at `packages/elements/custom-elements.json` | regenerated copy with one module path put back to `src/ocelle-plant.ts` |
| `fail-no-definition` (new) | fail: one `stale`, same | regenerated copy with its definition export removed |
| `break-outside-reference` (new) | error: cause names the reference | `src/ocelle-plant.ts` re-exports a type from `../outside.ts` |
| existing 13 | unchanged | copies regenerated (research R-06) |
