# Contract — component barrel APIs

The per-component `index.ts` contract (FR-002, research R-06). The tasks phase enumerates the exact export list per component from the pinned root barrel and the manifest; this contract fixes the shape and the invariants.

## Shape

```ts
// packages/elements/src/components/<layer>/<tag>/index.ts
export { Ocelle<Tag> } from "./<tag>.ts";
export type { <PublicType> } from "./<tag>.ts";   // only where the root barrel exported one
```

- Relative `.ts` specifiers with `rewriteRelativeImportExtensions` (the repository's existing convention).
- No `export *`; no re-export of any internal module (`control.ts`, `overlay.ts`, `define.ts`, `internals.ts`, …).
- No import of another component except through that component's `index.ts` (ARCH-6).

## Invariants (each machine-checked)

1. **Surface equality**: the set of names exported by the package root (`src/index.ts`) is identical before and after the migration, name-for-name (SC-004). A repository test compares the root barrel's export names (and their kind: value vs type) against the pinned baseline list committed with the test.
2. **Per-component surface**: for every element, the root barrel's exports attributable to that element (class + its public types) equal exactly that component's barrel exports. Attributability: the pinned root barrel's import path per export name.
3. **No private leakage**: no barrel exports a name declared in a shared module or another component's non-barrel module (the manifest's export kinds per element, pinned base, are the reference).
4. **Registration semantics**: importing a component barrel defines exactly that component's tag (the implementation module's single `define` call), same as importing the pinned flat module (ARCH-8; proven by the entry-point contract tests).

## Reference: public types per element (from the pinned root barrel)

The root `src/index.ts` has 61 export statements: 53 class exports plus 8 type-export statements carrying 17 type names — `AppShellTier` (app-shell), `BreadcrumbItem` (breadcrumbs), `FormInputType` (form-input), `IconName` (icon), `NavPillItem` (nav-pill), `NoticeSize`/`NoticeTone` (notice), `StepIndicatorStep` (step-indicator), and the nine `WorkflowCanvas*` types (workflow-canvas, declared in shared `workflow-canvas-types.ts` under R-05). Every other root export is a class. The tasks phase verifies this list against the pinned file before slicing per-component barrels; any drift is a blocking finding.