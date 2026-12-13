# Implementation plan — Closed-details focus wrapping at the WebKit floor

## Constitution Check

The approved triage limits this op to the shared modal keyboard behavior and existing engine floor. Use the built strict-CSP fixture without relaxing its policy. Any focus fix follows test-first Principle VIII and gets a package PATCH note. A verification-only pass records why there is no behavior change to put under red and green.

## Exercise the exact floor

Use the isolated official Linux Playwright WebKit 17.4 runtime from `playwright-core@1.43.1`, browser revision 1992, with image `mcr.microsoft.com/playwright@sha256:c5ac43242674b2ae56bf2c91aaee3b188f2ffdb7b242c11ffeeeea6e994fd7b3`. The initial network-isolated launch reported WebKit 17.4 and no support for `selector(details::details-content)`. Read the package's `browsers.json` and record the loaded browser's reported version, revision, platform, source checkout SHA and browser bundle identity. Use the matching Playwright launcher and keep the runtime and any scratch runner outside the repository's dependency graph. This evidence covers that Playwright WebKit runtime. It does not establish behavior in the Safari app or every WKWebView and WebKitGTK environment.

Build the exact baseline with `packages/elements/vite.browser.config.ts` into a temporary fixture output. Serve the built `overlays.html` fixture through its existing strict-CSP server. Reuse the dialog and drawer stand-ins, the fixture driver and the shared scenario functions where the matching launcher provides the needed browser operations. The `detailsRows` group in `packages/elements/test/scenarios/dialog.ts` supplies the existing named paths and both directions. The drawer inherits the same group via `packages/elements/test/scenarios/drawer.ts`. These rows use trusted keyboard input and focus inspection. Avoid using Chromium DevTools-specific operations as the WebKit outcome oracle.

Record expected and observed focus paths, initial target, modal state, CSP and request diagnostics for both overlay tags. Include the plain link, wrapped opaque host, direct opaque boxed and `display: contents` hosts, open counterparts, and footer control. Include a visible first-summary opaque descendant and an ordinary rendered opaque host as controls. Record the actual OS and runtime constraints, including any unavailable rows. Distinguish a browser launch or fixture failure from an observed focus assertion failure.

## Conditional red and correction

If the baseline reproduces a mismatch, add a focused in-process Chromium witness in `packages/elements/test/focusable-details.test.ts`. Keep the actual focus walker and native keyboard path in the test. Locally suppress only the unsupported pseudo-element lookup signal and restore the original browser function after the witness. Assert on the original and rendered candidate identities, full initial and resulting focus paths and modal state. Do not assert on mock calls. Include the first-summary, open, rendered opaque, and closed-outer nested controls. Record the intended assertion failure before changing production code.

Limit the correction to `packages/elements/src/focusable.ts`. If a semantic closed-details check is needed, distinguish descendants of the first direct summary from the hidden panel, honoring nested ancestors and the existing tree traversal. Preserve the ordinary rendered opaque branch and existing visibility checks. Rebuild the candidate and rerun the exact same pinned WebKit scenario rows. Add a patch note in `packages/elements/CHANGELOG.md`.

If the exact baseline passes, the op produces the verification record only. If exact-floor evidence cannot distinguish the behavior, retain the measured results and the blocker without a speculative production patch.

## Verify the candidate

Retain the standard Chromium project for the in-process regression and the existing built dialog and drawer suites. Run the affected existing details rows through both harnesses. If source changed, run focused red and green replay, applicable lint and type checks, and `pnpm run gate:mutation -- --base <phase-base> --files packages/elements/src/focusable.ts`. Record the selected lines and result. Record affected Plants and require the ordinary hosted CI and independent phase and landing reviews. Keep outbound requests and the CSP allowance set unchanged.
