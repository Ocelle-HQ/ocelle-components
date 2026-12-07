---
op: 060
triage: triage/060-pixel-text-rendering.md
issues: [63]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 060 — Match hosted text rendering in local pixel tests

## Intent

Give contributors a reproducible opt-in run of the exact source and built Chromium pixel tests using the raster mode observed on the current hosted Unit runner. A local check proves the effective mode before running the product assertions. [Issue #63](https://github.com/Ocelle-HQ/ocelle-components/issues/63) · [Approved triage](../../triage/060-pixel-text-rendering.md)

## Acceptance

- A small receipt from the existing hosted Unit shard shows what both normal browser paths launched and how they rasterized the same glyph inputs. It binds the browser and font pins, observed pixels and job identity to the actual tested checkout.
- One opt-in local invocation verifies the receipt and checks an independent screenshot preflight before running the exact focused cases through both launch paths. It detects a missing or mismatched executable, wrong font input, empty sample or overridden raster mode and reports an actionable cause.
- In a genuine hostile test, the same pinned Chromium with the RGB config emits grayscale when LCD text is disabled. An RGB expectation rejects it before product execution. If the measured hosted mode is grayscale, record that and keep the separately named LCD compatibility run and the reverse mismatch control.
- The focused tests retain their exact color, keyboard, CSP, request and clipboard assertions. The independent `link-subpixel.test.ts` guard still proves colored glyph pixels and exercises US5-7. Required Unit tests and Mutation keep their normal launch. Visual keeps its published engines, pin and PNG baselines.

## Constitution principles touched

- Principles IV and V preserve strict CSP and browser-visible evidence. Principle VII keeps the op outside the package surface. Principle VIII requires an independently failing preflight, unchanged exact assertions, and test-first replay.
