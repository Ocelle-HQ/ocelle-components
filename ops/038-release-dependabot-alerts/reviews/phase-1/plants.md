# Plants of phase 1

- base: be0a842e8d04066f01d2e3d778c1081312b53db2
- command: `pnpm run gate:plants -- --affected be0a842e8d04066f01d2e3d778c1081312b53db2 --list`
- exit: 0 for the selection list

The lockfile is an unmapped path, so the affected command selects all 326 plants. Repeated the list on the round 2 corrected lockfile, blob `7b883ac9`, and obtained the same selection. The standing CI-first decision in [op 022, decision 9](../../../022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf) leaves the full set to the required hosted Plants check before merge. The list records the selection without judging it.

```text
$ node gates/bin/plants.ts -- --affected be0a842e8d04066f01d2e3d778c1081312b53db2 --list
note: affected: every plant, by pnpm-lock.yaml (not mapped)
plants: affected since be0a842e8d04066f01d2e3d778c1081312b53db2: 326 of 326 plants selected, none judged (--list)
```

Before the round 2 dependency correction, the earlier local run, `OCELLE_VISUAL_ENGINE=docker pnpm run gate:plants -- --affected be0a842e8d04066f01d2e3d778c1081312b53db2`, was stopped under that decision after 107 timing lines. It exited 143 on SIGTERM and produced no overall Plants verdict.

```text
$ node gates/bin/plants.ts -- --affected be0a842e8d04066f01d2e3d778c1081312b53db2
note: affected: every plant, by pnpm-lock.yaml (not mapped)
note: plant time: typecheck/fail-test-code: 6.6 s
note: plant time: typecheck/fail-gate-source: 6.9 s
note: plant time: typecheck/fail-implicit-any: 12.0 s
note: plant time: typecheck/pass-strict-file: 12.4 s
note: plant time: typecheck/error-missing-reference: 22.5 s
note: plant time: typecheck/pass-fixture-excluded: 23.7 s
note: plant time: style-lint/element-property-clash: 26.1 s
note: plant time: style-lint/error-unparsable: 27.9 s
note: plant time: style-lint/fail-aspect-calc: 30.0 s
note: plant time: style-lint/fail-aspect-ratio-other: 32.3 s
note: plant time: style-lint/fail-calc-operand: 35.3 s
note: plant time: style-lint/fail-element-property-misspelt: 36.5 s
note: plant time: style-lint/fail-element-stylesheet: 40.1 s
note: plant time: style-lint/fail-element-template: 41.1 s
note: plant time: style-lint/fail-fit-content-length: 44.3 s
note: plant time: style-lint/fail-font-family: 47.0 s
note: plant time: style-lint/fail-font-weight: 49.8 s
note: plant time: style-lint/fail-gradient-angle: 52.9 s
note: plant time: style-lint/fail-gradient-length: 55.6 s
note: plant time: style-lint/fail-hex-colour: 57.6 s
note: plant time: style-lint/fail-iteration-count-fraction: 60.1 s
note: plant time: style-lint/fail-lh-calc-factor: 61.5 s
note: plant time: style-lint/fail-lh-calc-twice: 63.7 s
note: plant time: style-lint/fail-lh-multiple: 65.1 s
note: plant time: style-lint/fail-lh-multiple-calc: 67.6 s
note: plant time: style-lint/fail-lh-paren-factor: 69.0 s
note: plant time: style-lint/fail-ms-time: 72.3 s
note: plant time: style-lint/fail-minmax-auto: 74.7 s
note: plant time: style-lint/fail-radial-gradient: 78.3 s
note: plant time: style-lint/fail-named-colour: 80.3 s
note: plant time: style-lint/fail-gradient-hex: 84.0 s
note: plant time: style-lint/fail-rem-length: 86.9 s
note: plant time: style-lint/fail-rgb-colour: 90.3 s
note: plant time: style-lint/fail-scale-calc: 92.0 s
note: plant time: style-lint/fail-scale-factor: 95.5 s
note: plant time: style-lint/fail-scale-length: 95.8 s
note: plant time: style-lint/fail-styles-calc-line-height: 101.2 s
note: plant time: style-lint/fail-styles-font-without-line-height: 102.5 s
note: plant time: style-lint/fail-styles-normal-line-height: 107.2 s
note: plant time: style-lint/fail-styles-other-token-line-height: 108.1 s
note: plant time: style-lint/fail-styles-stylesheet: 111.3 s
note: plant time: style-lint/fail-translate-length: 112.9 s
note: plant time: style-lint/fail-unitless-number: 117.1 s
note: plant time: style-lint/fail-var-fallback: 119.5 s
note: plant time: style-lint/fail-unknown-token: 120.6 s
note: plant time: style-lint/pass-anchor-name: 123.2 s
note: plant time: style-lint/pass-aspect-square: 124.7 s
note: plant time: style-lint/pass-calc-tokens: 127.7 s
note: plant time: style-lint/pass-element-property: 128.4 s
note: plant time: style-lint/pass-empty-string: 131.8 s
note: plant time: style-lint/pass-fr: 132.0 s
note: plant time: style-lint/pass-grid-fit-content: 135.2 s
note: plant time: style-lint/pass-iteration-count: 135.9 s
note: plant time: style-lint/pass-known-token: 139.0 s
note: plant time: style-lint/pass-line-height: 139.3 s
note: plant time: style-lint/pass-linear-gradient-tokens: 142.3 s
note: plant time: style-lint/pass-one-line: 142.7 s
note: plant time: style-lint/pass-percentage: 146.5 s
note: plant time: style-lint/pass-one-line-calc: 146.8 s
note: plant time: style-lint/pass-scale-mirror: 151.2 s
note: plant time: style-lint/pass-styles-line-height-token: 152.0 s
note: plant time: style-lint/pass-system-colour: 154.2 s
note: plant time: style-lint/pass-test-code: 154.8 s
note: plant time: style-lint/pass-story: 157.6 s
note: plant time: style-lint/pass-token-definitions: 158.7 s
note: plant time: style-lint/pass-translate-percentage: 160.3 s
note: plant time: style-lint/pass-var-keyword-fallback: 161.2 s
note: plant time: style-lint/pass-var-token: 162.5 s
note: plant time: style-lint/pass-zero: 163.7 s
note: plant time: test-lint/error-unparsable: 164.9 s
note: plant time: test-lint/fail-assertion-outside-test: 166.0 s
note: plant time: test-lint/fail-colocated-element-test: 167.1 s
note: plant time: test-lint/fail-conditional-assertion: 168.7 s
note: plant time: test-lint/fail-focused: 170.9 s
note: plant time: test-lint/fail-gate-test: 171.9 s
note: plant time: test-lint/fail-no-assertion: 174.0 s
note: plant time: test-lint/fail-not-awaited: 174.7 s
note: plant time: test-lint/fail-snapshot-only: 177.0 s
note: plant time: test-lint/fail-skipped: 177.8 s
note: plant time: test-lint/pass-fixture-excluded: 180.0 s
note: plant time: test-lint/pass-real-assertion: 181.4 s
note: plant time: lint/fail-floating-promise: 204.8 s
note: plant time: lint/error-unparsable: 207.2 s
note: plant time: lint/pass-fixture-excluded: 237.2 s
note: plant time: lint/pass-voided-promise: 240.7 s
note: plant time: unit-tests/error-no-test-file: 248.4 s
note: plant time: unit-tests/fail-elements-chromium: 272.4 s
note: plant time: unit-tests/error-throws-while-loading: 277.7 s
note: plant time: unit-tests/fail-gates-test: 283.7 s
note: plant time: unit-tests/fail-styles-test: 288.0 s
note: plant time: unit-tests/fail-tokens-test: 294.4 s
note: plant time: unit-tests/pass-elements-only: 306.7 s
note: plant time: lint/fail-gate-source: 307.0 s
note: plant time: unit-tests/pass-fixture-not-run: 312.1 s
note: plant time: unit-tests/fail-tokens-colocated: 313.2 s
note: plant time: unit-tests/pass-gates-only: 319.1 s
note: plant time: unit-tests/pass-styles-only: 319.7 s
note: plant time: unit-tests/pass-tokens-only: 323.0 s
note: plant time: mutation/error-dry-run-fails: 398.8 s
note: plant time: mutation/error-unresolvable-base: 404.7 s
note: plant time: mutation/error-checker-failure: 429.2 s
note: plant time: mutation/error-zero-mutant-failing-test: 489.4 s
note: plant time: mutation/fail-element-source-no-coverage: 522.2 s
note: plant time: mutation/fail-disable-all: 559.5 s
note: plant time: mutation/fail-element-source-survivor: 629.4 s
note: plant time: mutation/fail-gate-source-survivor: 658.0 s
note: plant time: mutation/fail-no-test-runs: 732.1 s
[ELIFECYCLE] Command failed with signal SIGTERM.
```
