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

The original implementation's affected Plants selection matched all 21 cases. The local `--skip-container` run completed 15 cases before it was stopped during the repository Axe case under the CI-first decision. The exit was 143. The review fix repeated the affected listing, which selected 21 of 326 cases and judged zero. Hosted Plants must judge the full set. [Latest affected Plants receipt](reviews/phase-1/plants.md)

## Review round 1 — Author-rendered closed panels

The shared walker follows the full panel when a closed `details` reports `content-visibility: visible` on its exact `::details-content` pseudo-element. Hidden and unknown values keep the first-summary traversal. Each nested disclosure is checked when the walk reaches it.

The test-only red commit `b2a2c9b817aa141edcc7761274417598b0c2518a` failed at the candidate and focus path assertion in both real overlays. In each test, Chromium confirmed that the disclosure had no `open` attribute and that the panel pseudo-element reported `visible`. The panel link passed `checkVisibility()` and its center hit the link. Both flat and sequential walks omitted the link, including a walk directly from the disclosure. The native hidden and open controls reached their expected paths on the fix base. The separate WebKit simulation now empties only the exact pseudo-element's content-visibility value and preserves other CSSOM lookups. [Canonical fix red](reviews/phase-1/red-fix-1.log)

The built strict-CSP Chromium fixture independently reproduced the exposed case with both overlays and themes on the previous bundle. On the rebuilt bundle, all 12 combinations of overlay, theme and panel state passed. Both bundles used Chromium 156.0.8078.4 and the standard fixture server and driver. The corrected rows retained one open modal and recorded zero CSP violations, unexpected requests, failed requests, or console messages.

| Exposed closed panel | Initial focus | Prior bundle, both themes and overlays | Corrected bundle, both themes and overlays |
|---|---|---|---|
| Tab | `summary` | `dlg[button] b1 summary dlg[button] b1` | `panel-link dlg[button] b1 summary panel-link` |
| Shift+Tab | `dlg[button]` | `summary b1 dlg[button] summary b1` | `panel-link summary b1 dlg[button] panel-link` |

To repeat, mount `details#details` as the last body item in `overlays.html`, after `#b1`. Add `summary#summary`, link `#panel-link`, and hidden and inert controls to the disclosure. Expose the closed panel with the driver stylesheet rule `#details::details-content { content-visibility: visible; }`. After the modal's entrance animation, read the pseudo style and center hit and run five trusted keys in each direction from the table. Run again in dark mode. For controls, omit the stylesheet override and measure both the native closed disclosure and the open disclosure.

| Review-fix runtime and artifact | Identity |
|---|---|
| Exact test and fixture checkout | `b2a2c9b817aa141edcc7761274417598b0c2518a` with the corrected source blob below |
| Corrected `focusable.ts` Git blob | `8b3953a849f79268d58d5c27eedd59a500839944` |
| Corrected `ocelle-elements.js` SHA-256 | `bdd39b6a17f6fae25a57a716b5b94c2bbccea7ac25b1c5dcdc983c3a26aab5cd` |
| Previous `ocelle-elements.js` SHA-256 | `78f092c74d9e96f1616bee2cbb71e3196a9edac737cea9ca4c5560ea5eb9fc43` |
| Exact WebKit runtime | WebKit 17.4 revision 1992, Linux x64, Playwright Core 1.43.1, Node 26.13.0, official image above |

All 64 exact WebKit floor rows passed again in the network-isolated image. The original corrected bundle and the review-fix bundle produced identical row records, including trusted focus paths, modal state and clean fixture diagnostics. The rebuilt candidate also passed 125 selected Chromium tests across five files, including the five retained tests and the shared in-process and strict-CSP controls. Repository typecheck and scoped source and test ESLint passed.

```bash
pnpm exec vitest run --project elements --project elements-browser packages/elements/test/focusable-details.test.ts packages/elements/test/dialog.test.ts packages/elements/test/drawer.test.ts packages/elements/test/browser/dialog.test.ts packages/elements/test/browser/drawer.test.ts -t 'Tab cycle with a <details> at the end|visible details focus cycle|authored panel children|CSS-rendered closed panel'
```

The original phase base selects ten changed source lines. Controlled Stryker 10.1.1 with the standard elements config and retained details test exited 0. It killed 17 mutants and reported ten compile errors, with zero survivors, timeouts, or uncovered mutants. Four executable mutants on the new visibility branch and all three mutants on the recursion line were killed. Full hosted Mutation remains required.

```bash
pnpm exec stryker run stryker.elements.config.json --mutate 'packages/elements/src/focusable.ts:123-130,packages/elements/src/focusable.ts:193-193,packages/elements/src/focusable.ts:208-208' --testFiles packages/elements/test/focusable-details.test.ts --concurrency 2
```

## Review round 2 — Painted panels using `auto`

The shared walker traverses a closed panel when the exact `::details-content` value is `visible` or `auto`. Existing candidate filters still apply. Hidden, empty and unrecognized values use the first-direct-summary path. Both the walk root and visited descendants use the same rule.

The signed tests-only commit `2c8e9f8f31408a8ce2b766ed0e1eb4344fc8fb0d` recorded two Chromium assertions before the source correction, one per overlay. Each test first verified the closed disclosure, computed `auto`, `checkVisibility({ contentVisibilityAuto: true })`, a center hit on the rendered link, and one open modal. The prior walker omitted the link from the actual candidate lists and focus cycles. The new witness checks both lists at the overlay and details roots and the full forward and reverse cycles. [Canonical fix red](reviews/phase-1/red-fix-2.log)

The same `overlays.html` fixture on pinned Chromium 156.0.8078.4 passed all 16 built cases after the correction. The round 1 bundle passed all 12 retained hidden, open, and `visible` controls and failed all four painted `auto` rows. Both overlays and both themes reached the same paths after the correction. Every corrected row retained one open modal with zero CSP violations, unexpected requests, failed requests, or console messages.

| Painted `auto` panel on a closed disclosure | Initial focus | Round 1 bundle | Corrected bundle |
|---|---|---|---|
| Tab | `summary` | `dlg[button] b1 summary dlg[button] b1` | `panel-link dlg[button] b1 summary panel-link` |
| Shift+Tab | `dlg[button]` | `summary b1 dlg[button] summary b1` | `panel-link summary b1 dlg[button] panel-link` |

To repeat, use the fixture and controls from round 1 and add a row with `#details::details-content { content-visibility: auto; }`. After the modal's entrance animation, confirm the computed `auto` value, a painted link with the explicit visibility check and a center hit. Repeat the trusted cycles in both themes for each overlay.

| Review-fix runtime and artifact | Identity |
|---|---|
| Exact test and fixture checkout | `2c8e9f8f31408a8ce2b766ed0e1eb4344fc8fb0d` with the corrected source blob below |
| Corrected `focusable.ts` Git blob | `3a91b0a1848a4bd36e7cf4d64e5ae7b02778484f` |
| Corrected `ocelle-elements.js` SHA-256 | `d28bdeddd45973b027dd10680ef6c1390937629e7b57f01ff7fd15ef88dbcd0c` |
| Previous `ocelle-elements.js` SHA-256 | `bdd39b6a17f6fae25a57a716b5b94c2bbccea7ac25b1c5dcdc983c3a26aab5cd` |
| Chromium runtime | Chromium 156.0.8078.4, Node 26.13.0 |
| WebKit runtime | WebKit 17.4 revision 1992, Linux x64, Playwright Core 1.43.1, Node 26.13.0, official image above |

The network-isolated WebKit run passed all 64 floor rows. These include 60 shared scenario rows and four supplemental first-summary rows. The complete row records match round 1 byte for byte, including trusted keyboard paths, modal state, and clean fixture diagnostics. WebKit reported no selector support for `details::details-content`.

All 127 focused Chromium tests passed across five files, including seven retained tests and the existing in-process and strict-CSP `details` rows. Repository typecheck and scoped source and test ESLint passed.

```bash
pnpm exec vitest run --project elements --project elements-browser packages/elements/test/focusable-details.test.ts packages/elements/test/dialog.test.ts packages/elements/test/drawer.test.ts packages/elements/test/browser/dialog.test.ts packages/elements/test/browser/drawer.test.ts -t 'Tab cycle with a <details> at the end|visible details focus cycle|authored panel children|CSS-rendered closed panel|painted CSS auto closed panel'
```

The normal Mutation planner selected one shard with 11 source lines from the recorded phase base. Controlled Stryker 10.1.1 used the standard elements config and the seven retained focus tests. It exited 0 with 20 killed, 12 compile errors, and zero survivors, timeouts, or uncovered mutants. The visibility line accounts for six killed and three compile errors. The recursion line accounts for three killed. Full hosted Mutation remains required.

| Controlled change | Result |
|---|---|
| Replace the `visible` comparison with `false` (mutant 9) | Killed by the `visible` dialog witness |
| Replace the `auto` comparison with `false` (mutant 12) | Killed by the painted `auto` dialog witness |
| Allow an empty value into the full panel traversal (mutants 13 and 14) | Killed by the omitted-signal dialog witness |
| Lose the return from a descendant visit by replacing `||` with `&&` (mutant 30) | Killed by the overflowing container's eligible-descendant witness |

```bash
pnpm run gate:mutation -- --base b02181df321238a96421db44b263cb4034b2bbd4 --files packages/elements/src/focusable.ts --plan
pnpm exec stryker run stryker.elements.config.json --mutate 'packages/elements/src/focusable.ts:123-131,packages/elements/src/focusable.ts:194-194,packages/elements/src/focusable.ts:209-209' --testFiles packages/elements/test/focusable-details.test.ts --concurrency 2
```

## Independent landing

The integrated preview passed the seven focused Chromium checks and two strict-CSP first-summary probes. The reviewer verified the exact archived WebKit floor, built Chromium cases, mutation receipts and the folded replay. The final candidate requires full hosted CI, including Mutation and Plants. [Landing review](reviews/landing/round-1.md) · [PR #129 checks](https://github.com/Ocelle-HQ/ocelle-components/pull/129/checks)

## Integration after PR #126

The independent landing approval and all 19 required checks passed before main advanced. The new main merge preserves both changelog entries and both workflow log and run index entries. The historical fix overlays needed a process-scoped Git merge attribute for the changelog only. All source and test paths merged normally. The canonical replay passed on the new integration, including the original and both follow-up assertion sets. [Previous hosted CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47266282497) · [Integrated replay](reviews/phase-1/tdd-check.json)
