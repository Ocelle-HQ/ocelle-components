# Contract — the generator and the gate

## `packages/elements/scripts/manifest.ts` (exports)

- `shippedPath(reference: string, from: string, exists: (source: string) => boolean): string`. `from` is the referring
  module's source path (`src/…`). It returns `dist/<p>.js` or throws `Error` (FR-002, FR-003). Order, for all three
  forms (research R-02):
  1. normalise with `node:path/posix`: `./` and `../` against `dirname(from)`, a leading `/` against the package root,
     and any other path against the package root (so `/src/b.ts`, `src/b.ts` and a stripped `outside.ts` are all
     package-root-relative). Then read a normalised `src/<p>.js` as `src/<p>.ts`. The analyzer emits `/src/base.js`
     for an import, `src/icons.js` for `export *` and `./icons.js` for a named re-export, so the `.js` reading applies
     to the normalised result of all forms, not only to the `./` form;
  2. not under `src/`: throw `<from>: reference "<reference>" resolves outside src/`;
  3. not ending `.ts`: throw `<from>: reference "<reference>" is not a .ts source`;
  4. `exists(source)` is false: throw `<from>: reference "<reference>" names <source>, which does not exist`.

  `exists` is not called for steps 2 and 3.
- **Package specifiers (before `shippedPath`).** The generator's walk first handles a named re-export (an
  export whose own `name` is not `*`; not `declaration.name`, which is the alias for `export * as ns from`) whose `module` does not start with `./`, `../`, `/` or `src/`. The
  analyzer loses the package marker for a double-quoted specifier (`export { css } from "@lit/reactive-element"` gives
  `{ module: "@lit/reactive-element" }`), so the generator moves the value unchanged to `declaration.package` and
  removes `module`. The walk never passes it to `shippedPath`. A `module` of an export whose `name` is `*` (such as the
  stripped `outside2.ts` of `export * from` or `export * as ns from`) goes to `shippedPath`, where it is package-root-relative and rejected as
  outside `src/`.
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
| `break-outside-reference` (new) | error: cause `manifest: could not run: src/ocelle-plant.ts: reference "../outside.ts" resolves outside src/` | `src/ocelle-plant.ts` re-exports a type from `../outside.ts` (the form the analyzer emits for a named re-export), and `packages/elements/outside.ts` exists, so only the outside rule can reject it |
| `fail-lost-attribute`, `pass-reordered`, six `fail-undescribed-*` | unchanged | 8 copies regenerated (research R-06) |
| `break-missing`, `break-not-json`, `fail-stale-property`, `pass-repository` | unchanged | no regeneration |
| three `style-lint` plants | unchanged | hand-written copies left byte-for-byte unchanged |

`gates/lib/plant-judge.ts` passes an error plant on any stderr line that includes the cause, so the cause is the full
message above.
