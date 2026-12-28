# Architecture contract: Atomic Design boundaries and the architecture gate

## Layer order (total)

`templates > organisms > molecules > atoms > foundations` (`foundations` = `src/shared/`).

## Rules (each with the finding the gate emits)

| # | Rule | Finding cause |
|---|------|---------------|
| A1 | Every custom element module lives at `src/components/<layer>/<tag>/<tag>.ts`; every file of the element's owned set (styles, co-located tests, owned stories, owned helpers) lives in that directory | `misplaced-file` |
| A2 | A component imports another component only through that component's `index.ts` barrel | `private-import` |
| A3 | A component→component edge never goes upward: `layer(importer) ≥ layer(imported)` | `upward-dependency` |
| A4 | A same-layer component→component edge requires a justification entry (compound families only) | `undocumented-same-layer` |
| A5 | The component graph has no cycles | `dependency-cycle` |
| A6 | `src/shared/` modules never import component modules — only `src/shared/`, `lit`, and node built-ins — except a documented **registration side-effect import of a component's public barrel** (the `overlay.ts` → `ocelle-icon` pattern: the import exists only to guarantee the element is defined before render; it must name the barrel, never an internal module, and carry a justification comment the gate checks) | `shared-imports-component` |
| A7 | A barrel `index.ts` exports only public symbols (the element class, public types, owned public helpers) | `barrel-exports-internal` |
| A8 | Registration follows the existing guarded `define()` side-effect pattern; no new registration mechanism | `registration-drift` |

Edge kinds counted: static `import`, `export ... from`, side-effect `import`, and the `define()` call path
through `src/define.ts` (registration = an edge to the defining component). Consumer-provided light-DOM slots
are NOT edges (documented proof limit, with the gate's other limits: name-based layer detection is not
accepted as evidence — layers come from directory placement, which is checked by A1; dynamic `import()` is
reported as an edge kind if present).

## Acceptance (positive controls — must pass)

1. The migrated tree: every rule A1–A8 holds on the real source; the gate exits 0 with zero findings.
2. A valid-control plant: a repo-tree plant of the migrated shape passes.

## Rejection (negative controls — must fail, one plant per rule)

1. `misplaced-file`: an element-owned file outside its component directory (e.g. a `<tag>.styles.ts` left in
   `src/shared/` or a test at the old flat path) → gate exits 1 naming the file and A1.
2. `private-import`: a component importing another component's non-barrel module (e.g. `./ocelle-tooltip.ts`
   instead of the barrel) → A2.
3. `upward-dependency`: an atom importing a molecule (planted edge) → A3.
4. `undocumented-same-layer`: a same-layer edge without justification → A4.
5. `dependency-cycle`: a two-component import cycle → A5.
6. `shared-imports-component`: a `src/shared/` module importing a component module → A6.
7. `barrel-exports-internal`: a barrel re-exporting a non-public symbol → A7.
8. `registration-drift`: a component registering via a new mechanism (e.g. a direct `customElements.define`
   outside the guarded helper) → A8.

## Error controls

1. Gate cannot run (missing source tree, unreadable module): exit 2, `could not run: <cause>` — never a pass.
2. A plant whose violation is not detected must fail the plants check (the gate registry's plants job proves
   each plant fires for its intended rule, not merely that the gate exits non-zero).

## Proof limits stated by the gate

- Layers are derived from directory placement (A1-checked), not from names or comments.
- Runtime-only relationships (event dispatch between elements, slot content) are not dependency edges.
- The gate proves structure and import boundaries; it does not prove visual or accessibility behavior (the
  existing visual/axe gates keep those contracts).