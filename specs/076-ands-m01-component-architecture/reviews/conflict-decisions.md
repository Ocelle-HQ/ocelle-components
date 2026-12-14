# Architectural conflict resolutions — operator decisions 2026-12-14

Escalation path: research R-03 / tasks T008 scheduled governance escalations on issue #151 for the four known architectural dependency conflicts before the architecture gate lands. Escalated to the operator 2026-12-14 with repository evidence; decisions recorded here and in the issue thread. Implementation: T011 (shared-infrastructure move). Gate impact: `pass-repository` stays zero-exemption; T019's exit-0 proof prerequisite (analysis E1) is closed by these decisions.

## Evidence gathered (pinned tree `587e2c3b9`)

- `src/overlay.ts:14` — `import "./ocelle-icon.ts";` (side-effect registration for the `<ocelle-icon name="close">` close button in overlay's template); `src/ocelle-icon.ts:90` — `define("ocelle-icon", OcelleIcon)`.
- `src/ocelle-context-sidebar.ts:36` — `setContextSidebarCompact(sidebar, compact)`: `WeakSet<OcelleContextSidebar>` membership + `sidebar.requestUpdate()`; `@internal`.
- `src/ocelle-nav-item.ts:15,20` — `setNavItemPresentation` / `setNavItemCompact`: `WeakMap<OcelleNavItem, NavItemPresentation>` + `item.requestUpdate()`; `@internal`.
- `src/ocelle-segment.ts:42` — `export interface Row`, `@internal` (lines 39–41); imported as a type by `src/ocelle-segmented-choice.ts:33`. The same module's `OcellleSegment` **class** import (`:30`) is a public cross-component edge declared under R3/R5 — not escalated.
- All three helpers are instance-keyed state plus `requestUpdate()` — structural parameter types (`{ requestUpdate(): void }`) reproduce them without importing the component class.

## Decisions

| # | Conflict | Decision | Consequence |
|---|----------|----------|-------------|
| 1 | shared/overlay → ocellle-icon registration (R6) | **Remove the side-effect import** | `dist/overlay.js` direct consumers no longer transitively register `ocelle-icon`; root-barrel consumers unaffected. Operator accepted the behaviour risk over an R6 exception list. |
| 2 | app-shell → `setContextSidebarCompact`, `setNavItemPresentation`/`setNavItemCompact` (R2, `@internal`) | **Move to `src/shared/`** with structural parameter types | `@internal` exports leave the component modules; public surface unchanged; behaviour unchanged. |
| 3 | segmented-choice → type `Row` (R2, `@internal`) | **Move the interface to `src/shared/`** | Surface-neutral; segment and segmented-choice import from shared. |

Rejected alternatives: R2/R6 exception lists (weaken the zero-exemption gate design); barrel promotion (grows the public API inside the frozen window); structural duplication of `Row` (drift risk).