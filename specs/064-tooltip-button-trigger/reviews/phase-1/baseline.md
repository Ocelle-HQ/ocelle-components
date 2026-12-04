# Phase 1 baseline and test ownership

`.specify/extensions/story/scripts/base.sh 1` ran on the clean published #56 head and returned phase `1` and base `a71681895a15b788b7b8e1df75839f2b0fcc76d2`. [Exact phase base](base.sha)

## Ordinary test entry points

| Project | Entry point and evidence |
|---|---|
| `elements` | The existing Vitest Playwright Chromium browser-mode project uses the in-process driver. T004's composition file explicitly imports `packages/elements/src/ocelle-tooltip.ts` and `packages/elements/src/ocelle-button.ts`. T003's two new source-order files get fresh registries. The two existing source standalone files each import their own defining module and check reciprocal peer absence in isolation. |
| `elements-browser` | The existing Vitest Node project launches real Playwright Chromium through `test/browser/serve.ts` and drives the built page with `test/browser/driver.ts`. The `elementsFixture` global setup builds the ordinary aggregate at `<fixture>/dist/browser/ocelle-elements.js` and compiles `<fixture>/host/module/ocelle-tooltip.js` and `<fixture>/host/module/ocelle-button.js` from the corresponding defining sources. Use two fresh shared-chunk orders with the external compiled entries and a separate pair of fresh same-revision independent-build orders with the ordinary aggregate and one independently bundled standalone entry. The latter can reuse the existing read-only standalone bundling patterns in `step-indicator.test.ts` and `workflow-canvas.test.ts`. |

The ordinary built `tooltip.html` serves external CSS and scripts under `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'`. Built evidence includes the actual policy, same-origin module inventory, first registry constructor and retained node identity, plus zero unexpected requests, failed loads, page or console errors and policy violations. The staged fixture needs external compiled entries without preloading the aggregate.

The existing shared `Driver` contracts are `ax(id: string): Promise<AxNode[]>`, `axSubtree(id: string): Promise<AxNode[]>`, `axDetails(id: string): Promise<AxDetail[]>`, and `axState(id: string, inner?: string): Promise<AxState>`. The inner and subtree readings use the real AX tree. Trusted input and focus use `press(key: string, modifiers?: readonly Modifier[]): Promise<void>`, `hover(id: string, options?: Target): Promise<void>`, `pointer(path: readonly PointerStep[]): Promise<void>`, `focusPath(): Promise<string>`, and `activeElement(): Promise<ActiveElement>` through `test/in-process.ts` and `test/browser/driver.ts`. The shared tooltip probe already exposes `track`, `frames`, `bubbleOpen` and `tabFrom`. Use page-local comparisons for actual author objects, the native control and managed element, including identity, connection, root, order and live assignment. Export plain observations for assertions and observe actual paint separately from AX and reflected references.

Retain the native-trigger behavior, visible titled SVG with the explicit button name, both isolated standalone entries and author-only reference and naming controls. The phase's runnable file list includes all three baseline consumers of the shared tooltip scenario in addition to the six composition, upgrade and entry files. Only the two planned source upgrade files are new. The in-process touch project is retained coverage for the shared helper. [Phase replay scope](test-scope.txt)

## Write assignments before dispatch

| Owner | Write assignment |
|---|---|
| T002 | Single owner of `packages/elements/test/scenarios/tooltip.ts` for both stories and both harnesses. Hand off the exact page-local observation contract to T004 and T005 before their work. Existing APIs are the baseline. If an extension becomes necessary, only T002 may write `packages/elements/test/scenarios/driver.ts`, `packages/elements/test/scenarios/driver-commands.ts`, `packages/elements/test/commands.ts` and `packages/elements/test/browser/driver.ts` as needed. Record the exact new declaration, parameters, return, adapters and callers and refresh the peer comparison before any shared write. |
| T003 | Own `packages/elements/test/tooltip-upgrade.test.ts`, `packages/elements/test/tooltip-upgrade-button-first.test.ts`, `packages/elements/test/entry-tooltip.test.ts` and `packages/elements/test/entry-button.test.ts`. Use the existing APIs while T002 works. |
| T004 | Own `packages/elements/test/tooltip.test.ts` and use the T002 contract read-only. |
| T005 | Own `packages/elements/test/browser/tooltip.test.ts` and `packages/elements/test/browser/fixtures/tooltip.html` plus the dedicated `packages/elements/test/browser/fixtures/tooltip-upgrade.html` if needed. Use the T002 contract, ordinary build, server and existing standalone bundling precedents read-only. |
| T006 | Integrate the disjoint returns. Compare actual changed paths and consumers with the scope, update affected consumers if the shared API changed and run the canonical red receipt through the normal projects. |

`vitest.config.ts`, `test/in-process.ts`, `test/browser/global-setup.ts`, `test/browser/serve.ts` and the existing read-only preservation suites are outside these write assignments. The manifest and its #27 coordination belong to the later documentation phase.

## Peer comparison

Compared published peer revisions with current main `65bf0c8745488d16d20ea98db3139517128da598` before dispatch. [Shared test-driver handoff](https://github.com/Ocelle-HQ/ocelle-components/blob/65bf0c8745488d16d20ea98db3139517128da598/tooling/speckit/README.md#shared-test-driver-handoff)

| Peer and exact revision | Dependency or write intersection |
|---|---|
| #61 `1387e580b987f4c4dbfa6b0099fabd6f21cf490e` | The overlay suites and overlay witness are disjoint. The tooltip scenario imports `DialogScenario`, `Inspected` and `defineDialogStandIns` from #61's shared `test/scenarios/dialog.ts` read-only. |
| #63 `2bb04fb3ebad67aa24185779ca0d80fea75136ae` | It owns `observePixelText()` in `test/commands.ts`, exposed to tests as `() => Promise<RasterMode>` for RGB, BGR and grayscale. T002 has no proposed write to that declaration. If T002 needs a separate declaration in the same file, keep each declaration owner and agree an integration sequence with #63 before dispatching that shared write. The existing project config remains a read dependency for #56. |
| #70 `4e0e386d83fd35c16404daae09abccb42c9585d0` | Selection icon-name suites and `test/scenarios/selection-icon-names.ts` have distinct paths. Preserve the existing titled-icon control from landed #57 at `8f9f306d07152725fe413f479440f0f70905d89b`. |
| #71 `8e2b5b4ce5c190056e9a5a8d0ac363812479ba45` | The WebKit closed-details witness is in `test/focusable-details.test.ts`, outside the Phase 1 assignments. |
| #95 `adb5a9d6c0bbe1bba0a1de4eee3fb827bbc3251a` | Canvas test writes are disjoint. The existing workflow-canvas strict-CSP standalone bundling pattern is read-only for T005. |

This checkpoint records configuration and ownership. The tests, fixture builds and red receipt are pending T002–T006.
