---
triage: 060
issues: [63]
decision: op
target: "local CI-equivalent text rendering for pixel tests"
in_scope: [63]
out_of_scope: [14, 34, 48, 71, 112]
semver: none
spec_prompt: "Op for #63 (triage/060-pixel-text-rendering.md): provide one opt-in local Chromium pixel-test run matching the measured CI raster mode with a pixel preflight and focused in-process and strict-CSP fixture coverage, keep the existing link guard, and preserve required Visual capture and its baselines."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T03:31:09Z
---

# Triage 060 — Match CI text rendering in local pixel tests

## Issues read

#63 is open, assigned and claimed. It reports that a one-channel shift from LCD antialiasing broke the exact forced-colors focus-ring sample in `ocelle-link` US5-7, in both the in-process and built harnesses. The in-process failure also blocked Mutation's initial test execution. Mission 014 reproduced the failure in the official Playwright image and changed the shared test fixture to space the link by `0.75em` while keeping the exact pixel assertion. PR #54 merged that repair and the permanent `link-subpixel.test.ts` guard at `1b8b0b2b`. The guard applies a committed RGB fontconfig only to its browser, first demonstrates colored glyph pixels, then runs the shared US5-7 body. [Issue #63](https://github.com/Ocelle-HQ/ocelle-components/issues/63) · [PR #54](https://github.com/Ocelle-HQ/ocelle-components/pull/54) · [Original hosted failure](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/44419041559/job/135206837145)

On `b8969c59`, ordinary in-process Vitest uses the optional `OCELLE_CHROMIUM_PATH` through `vitest.config.ts:134–137,196–205`. The ordinary built fixture launcher re-exported by `packages/elements/test/browser/serve.ts:38` reads the same option in `packages/tokens/test/browser/serve.ts:104–106`. Both default to the Playwright-managed executable and inherit the launching environment. The elements Mutation configuration reuses the in-process projects. The unit shard from PR #124 ran on the hosted `ubuntu-24.04` runner and installed the pinned browser into the Playwright cache. The historical failing unit job also ran on `ubuntu-24.04`. The official image reproduced the LCD mismatch for PR #54. The ambient fontconfig and rendered sample on the current hosted runner still need measurement. [Current Unit shard log](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47250764421/job/144765822155) · [Original LCD reproduction](../specs/014-selection-input/reviews/phase-6/round-3.md)

The required Visual workflow is a separate execution. It runs `gate:visual -- --engine both --remove-docker-image` from the GitHub runner. Capture uses Docker then Podman, with the official `mcr.microsoft.com/playwright:v1.64.1-noble` image pinned by its digest for Linux amd64, no container network, and the checked `chromium_headless_shell-1248` executable under `/ms-playwright`. It does not take a local browser override. [Current Visual job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47250764421/job/144765602814) · [Container contract](../specs/006-storybook-workbench/contracts/container.md)

A local smoke probe used raw Playwright 1.64.1 Chromium and headless shell, revision 1248, browser version `156.0.8078.4`, at device scale 1. The historical `/opt/pw-browsers` wrapper was absent in this workspace. Ambient Linux fontconfig reported `rgba=none`, and both the stock headless launch and the explicit full Chromium launch produced zero colored pixels in the black-on-white sample. The committed config selected `rgba=rgb`, and both raw executable paths produced 2,764 colored pixels at the existing guard's channel-difference threshold of greater than 8. Adding `--disable-lcd-text` to the full Chromium launch reduced that result to zero despite the RGB config. This establishes a remaining local mode gap and a working local alternative with the current pin. It measures a synthetic glyph sample, with no new product test failure asserted.

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| [#14](https://github.com/Ocelle-HQ/ocelle-components/issues/14), [PR #54](https://github.com/Ocelle-HQ/ocelle-components/pull/54) | Closed mission and merged PR | Predecessor | Owns the fixed US5-7 fixture and its separate LCD regression. The others still use ordinary browser launch. |
| [#112 and PR #124](https://github.com/Ocelle-HQ/ocelle-components/pull/124) | Landed tooling | Out of scope | Observes required Visual tools and pin. The local parity command leaves that evidence and renderer alone. |
| [#48](https://github.com/Ocelle-HQ/ocelle-components/issues/48), [#34](https://github.com/Ocelle-HQ/ocelle-components/issues/34) | Issues | Out of scope | Hosted Plants sharding and runner capacity are a separate workstream. |
| [#71](https://github.com/Ocelle-HQ/ocelle-components/issues/71) | Issue | Out of scope | The WebKit 17.4 keyboard floor work is separate from Chromium rasterization. |

## Decision

Use one op. The remaining result is a reproducible opt-in local pixel-test invocation using the same observed text raster mode as hosted Chromium, with an explicit current-runner comparison. It has no public surface and does not require a Visual renderer or baseline change. PR #54 already resolves the one known component-specific mismatch. The current default local launch still leaves ordinary pixel probes on a different profile from the measured LCD path.

## Scope

- First record the current required Unit runner's actual browser selection and a black-on-white glyph sample with its ordinary environment. Compare the default local launch and the pinned local RGB launch using the same sample, with the known blocked-LCD override as a negative control. Record browser revision and flavor, OS and fontconfig settings, actual relevant launch options and channel counts. Use official-image results as a separate comparison if available. The checked Visual pin identifies a capture environment and cannot establish the Unit runner's ambient fontconfig by itself.
- Add a locally scoped invocation and documentation that reuse the audited RGB config where it matches the measured hosted mode. Feed it to both native launch paths through their normal test entry points. Fail early with an actionable cause when the selected executable or wrapper defeats the requested profile. Test first against a genuine profile mismatch and verify a known RGB case and the standard default path. Prefer the current raw pinned shell if it passes the pixel preflight. This preserves CI's executable flavor while making the historical wrapper's incompatible flags discoverable.
- Keep both shared US5-7 routes and the permanent independent subpixel guard. Exercise other real screenshot assertions near a text-bearing control, starting with forced-colors Copy field US4-11 (`scenarios/copy-field.ts:692–725`), the segmented-choice 3.5 px ring probes (`scenarios/segmented-choice.ts:367–375,1000–1009`), and the listbox and tabs edge-ring samples (`scenarios/listbox.ts:177–187,956–958`, `scenarios/tabs.ts:237–247,1186–1190`). Run each through the in-process or built fixture path where it is already registered, preserving strict CSP and exact expectations. These are candidate cases for the parity check. US5-7 is the observed historical regression.
- Leave required Visual capture flags, image and baseline PNGs unchanged. Keep the normal hosted Unit and Mutation launch and the default local invocation available. A new exact mismatch belongs in a focused test-first fixture correction or separate triage according to its verified cause. It does not justify replacing precise pixel assertions with broader tolerances.

## Risks and open questions

Fontconfig files inherit installed fonts and system defaults. In the local probe the committed override changed the channel mode, but numbers from that sample cannot establish parity for every font, Chromium build or hosted image. Do not silently substitute a different executable or assume that `FONTCONFIG_FILE` overrides browser arguments. Record the actual hosted result and retain both the operational negative and the existing non-vacuous link guard.

## What would change this decision

If the current hosted Unit runner proves grayscale, document that result and keep the opt-in LCD invocation as explicit compatibility coverage rather than claiming ambient CI parity. A proposal to change required hosted rendering or the pinned Visual environment requires its own measured baseline impact and operator decision under the container contract.
