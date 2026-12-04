# Verification — Closed-details focus wrapping in WebKit

## WebKit 17.4

The same strict-CSP fixture and trusted keyboard cases passed 64 of 64 rows on the corrected browser bundle. The baseline passed 58 of 64. Both overlays had the same three failures, all on Shift+Tab paths where a hidden link became the active element. The corrected paths preserve the existing first-summary, opaque host, open panel, and footer controls. The browser recorded no out-of-fixture requests, CSP violations, failed requests, or console messages. [Full baseline paths](reviews/phase-1/floor-baseline.md)

| Candidate evidence | Value |
|---|---|
| Engine | WebKit 17.4, browser revision 1992, Linux x64 |
| Runtime | Playwright Core 1.43.1 and Node 26.13.0 |
| Image | `mcr.microsoft.com/playwright@sha256:c5ac43242674b2ae56bf2c91aaee3b188f2ffdb7b242c11ffeeeea6e994fd7b3` |
| Candidate `focusable.ts` Git blob | `b0a1935f95cb589b4a9a2ffe8f6cef29bfeb177d` |
| Candidate `ocelle-elements.js` SHA-256 | `78f092c74d9e96f1616bee2cbb71e3196a9edac737cea9ca4c5560ea5eb9fc43` |

| Corrected Shift+Tab case in both overlays | Initial focus | Observed path |
|---|---|---|
| Plain link inside closed details | Summary | `b1 dlg[button] s b1 dlg[button]` |
| Plain link inside closed details | Close control | `s b1 dlg[button] s b1` |
| Link wrapped by an opaque light-DOM custom element inside closed details | Summary | `b1 dlg[button] s b1 dlg[button]` |

All 60 existing rows reported exactly the expected focus path and one open modal. Four supplemental rows used a closed-shadow `display: contents` control inside the first summary, another inside its hidden panel, and both directions in each overlay. Forward reached both visible inner controls and then Close. Reverse from Close reached the two visible inner controls and then Summary.

### Repeat the floor measurement

- Install the repository dependencies with pinned Node and pnpm. Build the browser bundle with `pnpm exec vite build --config packages/elements/vite.browser.config.ts --outDir "$floor/dist"`.
- Supply the Playwright Core 1.43.1 package to the pinned image and run Node 26.13.0 inside the image with `--network none`. Mount the checkout at `/checkout`, the scratch bundle directory at `/floor-results`, and the extracted Playwright package at `/floor-core`. The fixture listener and browser run in the same network-isolated container.
- Use the fixture's unmodified server and browser driver. With the two stand-in definitions, select scenario names starting with `Tab cycle with a <details> at the end`. Run each case on its own `overlays.html` page. Compare the full observed object and fixture diagnostics with the named expected object. The expected comparison includes the initial target, ordered keyboard focus path, open/modal flags, top-layer count and absence of inline style.
- For the supplemental control, mount a visible closed-shadow host in the first summary and another as a direct sibling in the closed details. Give both `display: contents` with the driver's stylesheet helper. Press Tab five times from the summary and Shift+Tab five times from Close. Confirm that only the summary's inner controls appear in the paths. Repeat in a freshly mounted drawer.

This evidence describes the scoped keyboard rows in the pinned Linux Playwright WebKit runtime.

## Chromium and focused gates

The test-only red commit `55e88247a3f76fbb1690f924d8809abb5be9c4ae` produced three assertion failures through the repository's focused replay. The injected conditions reproduce only the missing pseudo visibility signal and the closed link's positive visibility reading observed in WebKit. The real walker added the hidden link and hidden opaque host to the overlay cycle. A directly walked closed details without an authored summary also retained its hidden link. [Canonical red receipt](reviews/phase-1/red-phase.log)

The corrected source passed 123 selected tests across five Chromium files. The selected tests cover the new witness and the existing shared dialog and drawer rows in both the in-process and built strict-CSP projects. The three retained tests passed again after recording both initial focus targets and adding the control for an overflowing container with a descendant stop. Repository typecheck and scoped source and test ESLint also passed.

```bash
pnpm exec vitest run --project elements --project elements-browser packages/elements/test/focusable-details.test.ts packages/elements/test/dialog.test.ts packages/elements/test/drawer.test.ts packages/elements/test/browser/dialog.test.ts packages/elements/test/browser/drawer.test.ts -t 'Tab cycle with a <details> at the end|visible details focus cycle|authored panel children'
pnpm exec vitest run --project elements packages/elements/test/focusable-details.test.ts
pnpm run gate:typecheck
pnpm exec eslint --config eslint.config.ts packages/elements/src/focusable.ts
pnpm exec eslint --config eslint.test.config.ts packages/elements/test/focusable-details.test.ts
```

## Mutation and Plants

The mutation planner selected one shard with nine changed lines in `packages/elements/src/focusable.ts`. An advisory Stryker run with the standard elements config and the retained test file selected lines 123–129, 192, and 207. It killed 12 mutants, reported nine compile errors, and found one survivor. The survivor made recursion lose the fact that a descendant is a stop. The strengthened witness asserts that an overflowing container with an eligible descendant does not become a second stop. Replaying line 192 killed all three mutants on that line, including the original survivor. Full hosted Mutation remains required.

```bash
pnpm run gate:mutation -- --base b02181df321238a96421db44b263cb4034b2bbd4 --plan
pnpm exec stryker run stryker.elements.config.json --mutate 'packages/elements/src/focusable.ts:123-129,packages/elements/src/focusable.ts:192-192,packages/elements/src/focusable.ts:207-207' --testFiles packages/elements/test/focusable-details.test.ts --concurrency 2
pnpm exec stryker run stryker.elements.config.json --mutate 'packages/elements/src/focusable.ts:192-192' --testFiles packages/elements/test/focusable-details.test.ts --concurrency 2
```

The affected Plants selection matched all 21 cases. The local `--skip-container` run completed 15 cases before it was stopped during the repository Axe case under the CI-first decision. The exit was 143. Hosted Plants must judge the full set. [Affected Plants receipt](reviews/phase-1/plants.md)
