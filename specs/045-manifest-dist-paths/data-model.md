# Data model — 045 manifest dist paths

- **Shipped path.** `dist/<p>.js`, relative to the package root, where `src/<p>.ts` exists (`<p>` may hold `/`).
  Written in `modules[].path` and in every `{ module }` reference without `package`.
- **Source reference (input).** `./<q>` and `../<q>` resolve against the referring module's directory, a leading `/`
  and any other path against the package root (`src/<p>.ts`, `/src/<p>.ts`, a stripped `outside.ts`). A normalised
  `src/<p>.js` is read as `src/<p>.ts` and mapped when that file exists, whichever form the analyzer gave it
  (`/src/base.js`, `src/icons.js`, `./icons.js`). A path outside `src/` (including `../icons.ts` from `src/a.ts`), a
  non-`.ts` result (`src/x.css`) or a missing source file is an error naming the reference and its module. `../icons.ts`
  from `src/sub/a.ts` is valid and maps to `dist/icons.js`.
- **Package specifier.** A named re-export (an export whose own `name` is not `*`) whose `module` does not start with `./`, `../`, `/` or `src/` is a package
  reference: the generator moves it unchanged to `declaration.package`. It is never a shipped path.
- **Definition export.** `{ kind: "custom-element-definition", name: tagName, declaration: { module: <shipped path of
  the module>, name: <class name> } }`, one per element declaration with a tag, after the module's other exports, in
  declaration order.
- **Unchanged.** `schemaVersion` 1.0.0; members, attributes, events, slots, CSS parts and properties; `package`
  references (`lit`); module order by path by code point; sorted keys.
