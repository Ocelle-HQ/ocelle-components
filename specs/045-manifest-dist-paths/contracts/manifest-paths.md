# Contract — the generator and the gate

## `packages/elements/scripts/manifest.ts` (exports)

- `shippedPath(reference: string, from: string, exists: (source: string) => boolean): string`. `from` is the referring
  module's source path (`src/…`). It returns `dist/<p>.js` or throws `Error` (FR-002, FR-003). Order, for all three
  forms (research R-02):
  1. normalise with `node:path/posix` (`./` against `dirname(from)`, `/src/…` and `src/…` against the package root;
     a `./<p>.js` reference is read as `./<p>.ts`);
  2. not under `src/`: throw `<from>: reference "<reference>" resolves outside src/`;
  3. not ending `.ts`: throw `<from>: reference "<reference>" is not a .ts source`;
  4. `exists(source)` is false: throw `<from>: reference "<reference>" names <source>, which does not exist`.

  `exists` is not called for steps 2 and 3.
- `sourcePath(shipped: string): string`. The inverse, `dist/<p>.js` → `src/<p>.ts`. It throws for any other input.
- `normalise(raw, names, exists)` gains the `exists` predicate. It rewrites paths and references, adds one definition
  export per element declaration with a tag name (none when the raw manifest already holds one for that tag), and
  keeps everything else as today.
- `generate(root)` is `async`. It passes `exists = (source) => existsSync(join(root, "packages/elements", source))`. A
  mapping error rejects the promise (today `generate` returns `Promise.resolve(normalise(...))`, so a throw would
  escape synchronously).
- `iconNames`, `serialise` and `writeManifest` are unchanged.

## `gates/bin/manifest.ts`

- The `no-description` location is `packages/elements/${sourcePath(element.path)}` (FR-008a).
- `stale` and exit 2 are unchanged. A mapping error reaches exit 2 as `manifest: could not run: <message>`.

## Plants (`gates/plants/manifest/`)

Each new tree adds a fully described `packages/elements/src/ocelle-plant.ts` (research R-06) so the only finding is the
planted one.

| Plant | Expect | Tree |
|---|---|---|
| `fail-source-path` (new) | fail: one `stale` at `packages/elements/custom-elements.json`, message `the committed manifest differs from the generated manifest` | `src/ocelle-plant.ts`, and its regenerated copy with its module path put back to `src/ocelle-plant.ts` |
| `fail-no-definition` (new) | fail: the same one `stale` | `src/ocelle-plant.ts`, and its regenerated copy with the `ocelle-plant` definition export removed |
| `break-outside-reference` (new) | error: cause `manifest: could not run: src/ocelle-plant.ts: reference "../outside.ts" resolves outside src/` | `src/ocelle-plant.ts` re-exports a type from `../outside.ts`, and `packages/elements/outside.ts` exists, so only the outside rule can reject it |
| `fail-lost-attribute`, `pass-reordered`, six `fail-undescribed-*` | unchanged | 8 copies regenerated (research R-06) |
| `break-missing`, `break-not-json`, `fail-stale-property`, `pass-repository` | unchanged | no regeneration |
| three `style-lint` plants | unchanged | hand-written copies left byte-for-byte unchanged |

`gates/lib/plant-judge.ts` passes an error plant on any stderr line that includes the cause, so the cause is the full
message above.
