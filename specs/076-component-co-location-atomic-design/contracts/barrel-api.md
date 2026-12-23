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

1. **Surface equality**: the set of names exported by the package root (`src/index.ts`) is identical before and after the migration, name-for-name (SC-004): 70 names (53 classes + 17 types) carried by 61 export statements. A repository test compares the root barrel's export names (and their kind: value vs type) against the pinned baseline list committed with the test; the runtime surface (53 class names) is asserted separately by `exports.test.ts` (types are erased at runtime).
2. **Per-component surface**: for every element, the root barrel's exports attributable to that element (class + its public types) equal exactly that component's barrel exports. Attributability: the pinned root barrel's import path per export name. Exception: the documented internal-export registry (`setContextSidebarCompact`, `setNavItemPresentation`, `Row` — cross-element non-barrel symbols that are not public surface, ARCH-6) is excluded from both name sets.
3. **No private leakage**: no barrel exports a name declared in another component's non-barrel module; a name declared in a shared module is exported only where the pinned root barrel already re-exports it per element (`IconName` via icon, the nine `WorkflowCanvas*` via workflow-canvas) — the manifest's export kinds per element (pinned base) are the explicit reference.
4. **Registration semantics**: the implementation module's own single `define` call names exactly its own tag, and each entry's full registered-tag set — including elements transitively registered through side-effect imports (e.g. `ocelle-dialog` also registers `ocelle-icon`, pinned by `entry-dialog.test.ts`) — is preserved exactly as at the pinned base (ARCH-8; proven by the entry-point contract tests, C-1).

## Reference: public types per element (from the pinned root barrel)

The root `src/index.ts` has 61 export statements: 53 class exports plus 8 type-export statements carrying 17 type names — `AppShellTier` (app-shell), `BreadcrumbItem` (breadcrumbs), `FormInputType` (form-input), `IconName` (icon), `NavPillItem` (nav-pill), `NoticeSize`/`NoticeTone` (notice), `StepIndicatorStep` (step-indicator), and the nine `WorkflowCanvas*` types (workflow-canvas, declared in shared `workflow-canvas-types.ts` under R-05). Every other root export is a class. The tasks phase verifies this list against the pinned file before slicing per-component barrels; any drift is a blocking finding.