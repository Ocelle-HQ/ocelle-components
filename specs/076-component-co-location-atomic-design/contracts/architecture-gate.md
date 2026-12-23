# Contract — `gate:architecture`

The gate's rule contract (FR-015/FR-016, research R-07). Rules are identified by stable ids; findings and plants name them.

## Invocation

- `pnpm run gate:architecture` → `node gates/bin/architecture.ts` (repository root), exit 0 when the tree violates no rule, exit 1 with one finding line per violation (`ARCH-<n> <file>: <detail>`), exit 2 on an unusable tree (missing `src/`, unreadable file).
- Registered in `gates/gates.json` (`plantForm: "repo-tree"`, plant command `node gates/bin/architecture.ts --root {root}`), run by the plants gate and by `ci.yml` like every other gate.

## Rules

| id | rule | fails when |
|----|------|-----------|
| ARCH-1 | placement | a component-owned file (element implementation, `<tag>.styles.ts`, component-owned test/scenario/fixture) sits outside `src/components/<layer>/<tag>/`, or a legacy flat `src/ocelle-*.ts` element module remains |
| ARCH-2 | barrel | a component directory lacks `index.ts`, or the root barrel is missing |
| ARCH-3 | downward | an edge runs from a lower layer to a higher one (upward). Direction function: atoms=1 < molecules=2 < organisms=3 < templates=4; allowed edges run templates→organisms→molecules→atoms (skips allowed); an edge with `layer(target) > layer(source)` fails |
| ARCH-4 | same-layer | a same-layer edge lacks a documented registry entry (file `packages/elements/src/components/architecture-registry.json`: `{ "sameLayer": [ { "from": "<tag>", "to": "<tag>", "rationale": "..." } ] }`) |
| ARCH-5 | acyclic | the component graph (edges of any mechanism, any layer) contains a directed cycle |
| ARCH-6 | private imports | an element module imports another element's non-barrel module, or a component-owned module outside its own directory; the root barrel `src/index.ts` and `src/browser.ts` are exempt entry points |
| ARCH-7 | shared boundary | `src/shared/` imports a component's non-barrel module, or an upward-layer component, or appears in any barrel's public surface |
| ARCH-8 | registration | an element module's `define` call names a tag other than its own; a component directory contains a `define` for a foreign tag; a side-effect import pulls in an element module without going through its barrel |

## Modeled mechanisms and limits

- **Modeled**: static value imports, type imports, side-effect imports, re-exports (`export … from`), `<ocelle-*>` tags inside the source's template literals, `define(...)` call targets.
- **Not modeled (documented)**: consumer markup and slots (outside the package), Storybook compositions (outside the package), dynamic `customElements.define` outside `define`, runtime reflection. The gate's output and README state these limits; the gate never claims more than it proves (FR-012).
- **Evidence**: every rule reads file content (AST/regex over the actual source), never directory names alone (FR-016).

## Plants (non-vacuity proof)

`gates/plants/architecture/`: `pass-repository`, `pass-documented-same-layer`, `fail-upward`, `fail-cycle`, `fail-undocumented-same-layer`, `fail-private-import`, `fail-placement`, `fail-shared-backdoor`, `fail-missing-barrel`, `fail-foreign-registration`. Each `fail-*` copy carries exactly one planted violation and the plant runner asserts the gate exits non-zero naming that rule's id; `pass-*` copies exit 0. The plants are added to the plants gate's registry and CI shard plan; the full plant run is green on the candidate (SC-003, SC-008).