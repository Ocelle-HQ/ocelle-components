# Phase 1 authoring red

The joined tests-only commit preserved all 18 named red assertions across the in-process browser, strict package and built Storybook suites. The exact scaffold replay failed at the recorded assertions. The pre-scaffold base reported the exact absent host as a collection-only missing module. Typecheck, code lint and test lint passed. [Focused red and scaffold proof](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46492419622)

The first joined run exposed a Vitest browser wrapper that hid the absent module's path. The corrected test reports the exact missing file from its suite collector when the literal host is unavailable. The same 18 behavior assertion identities remain. [First run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46490850789)
