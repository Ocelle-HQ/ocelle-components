# Implementation Plan: Submit the form-select default before the first render

**Branch** `codex/59-form-select-initial-value`  
**Date** 2026-12-04  
**Specification** [spec.md](spec.md)

## Approach

1. Reuse the textarea test precedent for a page-safe synchronous probe. Extend `packages/elements/test/scenarios/form-select.ts` with a self-contained function that can run directly in the in-process tests and in the built fixture via Playwright. Mount the forms after creating the options and take both snapshots in one synchronous call. Read entries, including the empty entry, directly from `FormData`. Record whether the custom inner control existed at each read. Capture reset errors and emitted select change events. Use positive native expectations so an empty result from both sides cannot pass.
2. Exercise the probe in `packages/elements/test/form-select.test.ts` in the `elements` project and `packages/elements/test/browser/form-select.test.ts` in the built `elements-browser` project. Keep the existing strict-CSP page recorder and select case assertions. Do not change the shared browser driver, fixture route or project configuration.
3. Keep the implementation local to `packages/elements/src/ocelle-form-select.ts`. Initialize the pre-render form value on connection using the existing light-DOM option listing and default selection. Reuse the early value path for reset and honor an explicit selection already written before rendering. Keep the constructor-safe branch independent of the shadow control. For pre-render submission, use the presence and success of the chosen option to decide whether to submit its value, including a legitimate empty value. Let browser form association handle the control name and disabled state. Leave the existing rendered-path behavior and shared `FormControl` untouched. Update the source comments for the pre-render branch.
4. Record the patch in `packages/elements/CHANGELOG.md` under the current unreleased section. Verify the existing generated manifest contract and leave the manifest unchanged when the public API is unchanged.

## Verification

- Use the pinned Node, pnpm and Playwright Chromium. Record the phase base and prove red with the new test-only commit. The positive form-data cases must fail on missing custom entries while the native controls and construction checks pass.
- Run the focused in-process and built form-select suites, then the applicable type, lint, test-quality and manifest checks. Run affected Plants and source-scoped Mutation with the phase base, recording results for review. The built fixture must report clean network and strict-CSP observations.
- Preserve the existing rendered and reset cases. Complete the normal red/green replay, independent review, required hosted CI and landing verification.

## Constitution Check

Approved triage 051 governs a one-phase PATCH. The change adds no public surface, styles, assets, I/O or dependency. Existing events and form controls retain their contracts. The observed red assertion, phase replay, Mutation and affected Plants satisfy the test-first policy.
