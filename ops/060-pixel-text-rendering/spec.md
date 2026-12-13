# Spec — Match hosted text rendering in local pixel tests

## User story — Reproduce text-sensitive pixel checks locally

As a contributor, I want one opt-in command that shows whether my pinned Chromium draws text like the hosted Unit runner, then exercises the same exact pixel assertions in both test harnesses.

### Acceptance scenarios

1. Given the current hosted Unit runner, when the operator requests the small same-run observation, then the receipt identifies the tested commit, workflow run, attempt and job. It records the launched Chromium revision, flavor and render options, font evidence and actual nonempty glyph pixels in both harnesses. The receipt classifies the measured raster mode independently of the Visual renderer and of historical results.
2. Given that receipt, the pinned executable, and verified font inputs, when the local run starts, then it proves a mode match before starting product tests. Each normal product-test launcher also supplies an actual observation under that local profile. The diagnostics distinguish unsupported or contradictory evidence from a tested mismatch.
3. Given a grayscale launch produced by a real override of an RGB launch, when the preflight expects LCD output, then the measured pixels show the mismatch and the product tests never start. If the hosted measured mode is grayscale, the local command reports the actual mode and labels the explicitly requested LCD compatibility run separately.
4. Given the selected source and built product cases, when run through the verified local profile, then they preserve their existing exact color assertions, force-colors and theme conditions, keyboard outcomes, and the fixture's strict CSP and request controls. The independent link guard continues to verify its own mode and exact case.

## Requirements

- **OR-001.** Compare only observations bound to the exact browser pin, captured font inputs and normal launcher. Record the runner and actual sanitized raster options, never relying on action setup logs or an executable name alone.
- **OR-002.** Offer a local command with a validated hosted reference, an independent real-pixel preflight, missing/mismatch diagnostics, a focused case inventory and scoped environment. Preserve the standard invocations and keep overrides out of other jobs and shells.
- **OR-003.** Retain actual independent browser evidence for both paths, reject a blank or fallback-font sample, and prove a real opposite-mode control. Keep all existing exact color and strict-CSP assertions.
- **OR-004.** Use the ordinary Unit runner for the hosted observation, without changing required jobs' launch defaults or adding a hosted job. Keep required Visual and Mutation, the renderer pins, PNG baselines, product CSS and public package APIs under their existing contracts.
