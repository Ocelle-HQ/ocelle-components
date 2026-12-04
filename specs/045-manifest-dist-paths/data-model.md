# Data model — 045 manifest dist paths

- **Shipped path.** `dist/<p>.js`, relative to the package root, where `src/<p>.ts` exists (`<p>` may hold `/`).
  Written in `modules[].path` and in every `{ module }` reference without `package`.
- **Source reference (input).** One of `src/<p>.ts`, `/src/<p>.ts` (package root), `./<q>.ts` (relative to the
  referring module's directory) or `./<q>.js`, read as `./<q>.ts` and mapped to `src/<q>.ts` when that file exists. Anything else, a path outside `src/`, or a missing source file is an error naming the
  reference and its module.
- **Definition export.** `{ kind: "custom-element-definition", name: tagName, declaration: { module: <shipped path of
  the module>, name: <class name> } }`, one per element declaration with a tag, after the module's other exports, in
  declaration order.
- **Unchanged.** `schemaVersion` 1.0.0; members, attributes, events, slots, CSS parts and properties; `package`
  references (`lit`); module order by path by code point; sorted keys.
