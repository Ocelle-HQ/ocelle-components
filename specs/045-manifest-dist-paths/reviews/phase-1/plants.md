# Plants of phase 1

- base: bd232e11b4f73d5c445b0e19b2f5dc7f83116c09
- command: `OCELLE_CHROMIUM_PATH=/opt/pw-browsers/chromium pnpm run gate:plants -- --shard N` for N = 1, 2, 3, 4, at 90531025da5b64ba2894390077ef12057bcb4948
- exit: 0 (each of the four shards)

## Selection and scope (operator ruling (a), relayed by the orchestrator)

`gate:plants -- --affected bd232e11b4f73d5c445b0e19b2f5dc7f83116c09 --list` selects all 329 plants, because `packages/elements/scripts/manifest.ts` is not mapped to a plant group. The partition (`gates/lib/plant-runner.ts`, `shardSize` 1 for visual and axe) puts the 256 other plants in shards 1-4 (64 each) and one `axe` or `visual` plant in each of shards 5-77.

- **Run locally: 256 of 256 as expected.** They include all 15 `manifest` plants (break-missing, break-not-json, break-outside-reference, fail-lost-attribute, fail-no-definition, fail-source-path, fail-stale-property, fail-undescribed-attribute, fail-undescribed-css-part, fail-undescribed-css-property, fail-undescribed-event, fail-undescribed-property, fail-undescribed-slot, pass-reordered, pass-repository) and the three `style-lint` plants pass-element-property, element-property-clash and fail-element-property-misspelt.
- **NOT run locally, deferred to CI's Plants check on the draft PR: the 73 `axe` (25) and `visual` (48) plants**, exactly the directories under `gates/plants/axe/` and `gates/plants/visual/`. Each takes about 8-10 minutes in this container. The ocelle-land pass quotes CI's Plants verdict for them, and no merge happens if it is red.

Why none of the 73 reads the changed code:

- The import closure of `gates/bin/axe.ts` (18 files) and `gates/bin/visual.ts` (11 files), relative imports followed, holds no file that mentions `custom-elements` or `scripts/manifest`.
- In `gates/`, `storybook/` (outside `node_modules` and `.visual`) and `tooling/`, the only code that reads the manifest or the generator is `gates/bin/manifest.ts`, `gates/lib/plant-runner.ts` (selection only), `gates/lib/plant-repo.ts` (copies the files into plant repositories) and `tooling/speckit/bin/component-preflight.ts`. In `storybook/`, `dialog.stories.ts:44` and `drawer.stories.ts:56` mention "the custom-elements manifest" in prose only; no Storybook config calls `setCustomElementsManifest`.
- No `plant.json` under `gates/plants/axe` or `gates/plants/visual` names the element manifest; the one hit, `visual/error-index-pin`, means a container image manifest.

Deferred plants:

- axe/error-bad-exceptions
- axe/error-build-fails
- axe/error-exception-plan-not-a-plan
- axe/fail-closed-shadow-root
- axe/fail-empty
- axe/fail-excepted-second-node
- axe/fail-hover-near-fold
- axe/fail-hover-reveals-unlabelled
- axe/fail-incomplete
- axe/fail-no-box
- axe/fail-open-shadow-unlabelled
- axe/fail-outside-root
- axe/fail-pointer-target-below-fold
- axe/fail-render-throws
- axe/fail-stale-exception
- axe/fail-throws-on-load
- axe/fail-two-low-contrast
- axe/fail-unlabelled-button
- axe/fail-unrecorded-exception
- axe/pass-excepted
- axe/pass-excepted-incomplete
- axe/pass-excepted-shadow
- axe/pass-minor-only
- axe/pass-repository
- axe/pass-second-render
- visual/error-build-fails
- visual/error-host
- visual/error-index-pin
- visual/error-no-engine
- visual/error-tag-pin
- visual/fail-beacon
- visual/fail-below-fold
- visual/fail-cache-api
- visual/fail-clipboard-write
- visual/fail-closed-shadow-root
- visual/fail-cookie
- visual/fail-exec-copy
- visual/fail-font-file-missing
- visual/fail-font-not-loaded
- visual/fail-hover-style-changed
- visual/fail-indexeddb
- visual/fail-input-system-font
- visual/fail-local-storage
- visual/fail-missing-baseline
- visual/fail-network
- visual/fail-one-pixel
- visual/fail-other-font
- visual/fail-overflow-changed
- visual/fail-pointer-target-below-fold
- visual/fail-pointer-target-missing
- visual/fail-popover-changed
- visual/fail-press-style-changed
- visual/fail-random
- visual/fail-render-throws
- visual/fail-same-origin-fetch
- visual/fail-same-pixels-other-bytes
- visual/fail-session-storage
- visual/fail-storage-left-by-worker
- visual/fail-storage-property
- visual/fail-stray-baseline
- visual/fail-throws-on-load
- visual/fail-token-changed
- visual/fail-websocket
- visual/fail-xhr
- visual/pass-animation-and-caret
- visual/pass-below-fold
- visual/pass-focus-below-fold
- visual/pass-hover-and-press
- visual/pass-input-font
- visual/pass-overflow-and-popover
- visual/pass-repository
- visual/pass-second-render
- visual/pass-unused-face

## Output

```text
$ node gates/bin/plants.ts -- --shard 1
note: plant time: typecheck/fail-implicit-any: 4.8 s
note: plant time: style-lint/element-property-clash: 6.8 s
note: plant time: style-lint/fail-calc-operand: 8.8 s
note: plant time: style-lint/fail-fit-content-length: 10.5 s
note: plant time: lint/pass-fixture-excluded: 11.5 s
note: plant time: style-lint/fail-gradient-hex: 12.3 s
note: plant time: style-lint/fail-lh-calc-factor: 13.2 s
note: plant time: style-lint/fail-lh-paren-factor: 14.0 s
note: plant time: style-lint/fail-scale-factor: 14.9 s
note: plant time: style-lint/fail-radial-gradient: 15.8 s
note: plant time: style-lint/fail-styles-percent-line-height: 16.7 s
note: plant time: style-lint/fail-unknown-token: 17.5 s
note: plant time: style-lint/pass-calc-tokens: 18.5 s
note: plant time: style-lint/pass-grid-fit-content: 19.3 s
note: plant time: style-lint/pass-linear-gradient-tokens: 20.1 s
note: plant time: style-lint/fail-styles-literal-line-height: 21.2 s
note: plant time: style-lint/pass-scale-mirror: 21.9 s
note: plant time: style-lint/pass-test-code: 23.2 s
note: plant time: unit-tests/fail-styles-test: 23.3 s
note: plant time: unit-tests/error-no-test-file: 24.2 s
note: plant time: style-lint/pass-var-token: 25.0 s
note: plant time: unit-tests/pass-fixture-not-run: 25.6 s
note: plant time: test-lint/fail-colocated-element-test: 26.5 s
note: plant time: test-lint/fail-no-assertion: 26.8 s
note: plant time: test-lint/pass-fixture-excluded: 27.7 s
note: plant time: mutation/error-zero-mutant-failing-test: 51.2 s
note: plant time: mutation/fail-gate-source-survivor: 54.0 s
note: plant time: mutation/pass-reasoned-record: 76.6 s
note: plant time: mutation/fail-unchecked-line: 76.8 s
note: plant time: csp/fail-eval: 77.2 s
note: plant time: csp/fail-inline-script: 77.3 s
note: plant time: csp/fail-style-attribute: 77.7 s
note: plant time: csp/pass-external-script: 77.7 s
note: plant time: prefix/fail-custom-property-test-code: 78.0 s
note: plant time: csp/pass-storybook-out-of-scope: 78.2 s
note: plant time: prefix/fail-generic-monospace: 78.2 s
note: plant time: config-copies/pass-equal-copies: 78.4 s
note: plant time: prefix/pass-name-boundaries: 78.4 s
note: plant time: pins/fail-allow-builds-entry: 78.6 s
note: plant time: pins/fail-allow-builds-unpinned-fsevents: 78.6 s
note: plant time: pins/fail-node-linker-hoisted: 78.7 s
note: plant time: pins/fail-package-manager-not-exact: 78.7 s
note: plant time: signoff/fail-trailer-mismatch: 78.8 s
note: plant time: pins/fail-tilde-range: 78.9 s
note: plant time: contrast/exempt-not-disabled-ink: 79.1 s
note: plant time: contrast/not-opaque: 79.3 s
note: plant time: contrast/text-below-threshold: 79.4 s
note: plant time: brand-rules/a-monospace: 79.6 s
note: plant time: brand-rules/c-wrong-value: 79.8 s
note: plant time: pins/fail-release-age-short: 79.8 s
note: plant time: brand-rules/source-throws: 80.4 s
note: plant time: brand-rules/g-system-colour-mapping: 80.4 s
note: plant time: brand-rules/f-motion-not-ms: 80.9 s
note: plant time: manifest/fail-stale-property: 81.5 s
note: plant time: manifest/fail-undescribed-event: 82.0 s
note: plant time: sandbox-paths/fail-file-url-in-json: 82.2 s
note: plant time: sandbox-paths/pass-binary-file: 82.4 s
note: plant time: manifest/pass-repository: 82.7 s
note: plant time: pins/fail-workspace-version-differs: 82.9 s
note: plant time: manifest/break-outside-reference: 83.3 s
note: plant time: storybook-build/error-missing-dependencies: 0.5 s
note: plant time: storybook-build/fail-syntax-error: 1.5 s
note: plant time: plants/fail-skip-container-in-shard: 0.0 s
note: plant time: plants/fail-gate-without-entry: 0.0 s
plants: shard 1 of 77: 64 plants judged, every plant as expected
$ node gates/bin/plants.ts -- --shard 2
note: plant time: lint/pass-voided-promise: 13.4 s
note: plant time: lint/error-unparsable: 13.4 s
note: plant time: style-lint/error-unparsable: 15.4 s
note: plant time: style-lint/fail-element-property-misspelt: 17.6 s
note: plant time: typecheck/fail-test-code: 18.2 s
note: plant time: style-lint/fail-font-family: 19.6 s
note: plant time: style-lint/fail-gradient-length: 20.0 s
note: plant time: style-lint/fail-lh-calc-twice: 21.3 s
note: plant time: style-lint/fail-minmax-auto: 21.9 s
note: plant time: style-lint/fail-rem-length: 22.9 s
note: plant time: style-lint/fail-styles-normal-line-height: 23.5 s
note: plant time: style-lint/fail-scale-length: 24.9 s
note: plant time: style-lint/fail-var-fallback: 25.4 s
note: plant time: style-lint/pass-element-property: 26.7 s
note: plant time: style-lint/pass-iteration-count: 27.1 s
note: plant time: style-lint/pass-one-line: 28.5 s
note: plant time: style-lint/pass-story: 28.8 s
note: plant time: style-lint/pass-token-definitions: 30.3 s
note: plant time: style-lint/fail-styles-stylesheet: 30.7 s
note: plant time: unit-tests/error-throws-while-loading: 31.7 s
note: plant time: unit-tests/fail-tokens-colocated: 32.1 s
note: plant time: style-lint/pass-zero: 33.4 s
note: plant time: unit-tests/pass-gates-only: 33.6 s
note: plant time: test-lint/fail-conditional-assertion: 34.7 s
note: plant time: test-lint/pass-real-assertion: 35.4 s
note: plant time: test-lint/fail-not-awaited: 36.9 s
note: plant time: mutation/fail-disable-all: 57.4 s
note: plant time: mutation/error-checker-failure: 73.4 s
note: plant time: prefix/fail-element-name: 74.0 s
note: plant time: prefix/fail-named-monospace: 74.6 s
note: plant time: prefix/pass-outside-packages: 75.2 s
note: plant time: csp/fail-event-handler: 76.3 s
note: plant time: csp/fail-new-function: 77.2 s
note: plant time: mutation/pass-compile-error: 103.8 s
note: plant time: mutation/pass-test-only-change: 105.4 s
note: plant time: csp/fail-style-attribute-after-newline: 106.0 s
note: plant time: csp/pass-function-timer: 107.0 s
note: plant time: config-copies/error-copy-missing: 107.5 s
note: plant time: pins/fail-allow-builds-missing: 107.8 s
note: plant time: pins/fail-caret-range: 108.0 s
note: plant time: pins/fail-public-hoist-pattern: 108.5 s
note: plant time: pins/fail-release-age-strict-false: 108.8 s
note: plant time: pins/fail-node-version-missing: 109.0 s
note: plant time: pins/fail-workspace-caret: 109.2 s
note: plant time: pins/pass-approved-build: 109.5 s
note: plant time: contrast/empty-list: 110.1 s
note: plant time: contrast/figure-mismatch: 110.8 s
note: plant time: contrast/repository-values: 111.3 s
note: plant time: mutation/fail-mixed-survivors: 111.7 s
note: plant time: signoff/pass-agent-self-signoff: 111.8 s
note: plant time: contrast/unknown-token: 111.9 s
note: plant time: brand-rules/d-rule-as-boundary: 112.3 s
note: plant time: brand-rules/b-link-equals-accent: 112.3 s
note: plant time: brand-rules/f-motion-not-zero: 112.9 s
note: plant time: brand-rules/generator-throws: 112.9 s
note: plant time: sandbox-paths/fail-gitattributes-diff: 113.0 s
note: plant time: sandbox-paths/pass-near-misses: 113.1 s
note: plant time: manifest/fail-lost-attribute: 113.9 s
note: plant time: manifest/fail-undescribed-property: 114.4 s
note: plant time: manifest/fail-undescribed-attribute: 115.0 s
note: plant time: storybook-build/error-no-build-script: 0.4 s
note: plant time: storybook-build/fail-unresolved-import: 1.9 s
note: plant time: plants/fail-gate-without-job: 0.0 s
note: plant time: plants/pass-matching: 0.0 s
plants: shard 2 of 77: 64 plants judged, every plant as expected
$ node gates/bin/plants.ts -- --shard 3
note: plant time: typecheck/error-missing-reference: 5.4 s
note: plant time: typecheck/pass-fixture-excluded: 5.7 s
note: plant time: style-lint/fail-aspect-calc: 7.8 s
note: plant time: style-lint/fail-element-stylesheet: 9.6 s
note: plant time: style-lint/fail-font-weight: 11.2 s
note: plant time: style-lint/fail-lh-multiple: 13.0 s
note: plant time: style-lint/fail-hex-colour: 14.7 s
note: plant time: style-lint/fail-ms-time: 16.2 s
note: plant time: lint/fail-floating-promise: 17.7 s
note: plant time: style-lint/fail-rgb-colour: 17.8 s
note: plant time: style-lint/fail-translate-length: 19.3 s
note: plant time: style-lint/fail-styles-calc-line-height: 19.3 s
note: plant time: style-lint/pass-empty-string: 20.9 s
note: plant time: style-lint/pass-anchor-name: 21.0 s
note: plant time: style-lint/pass-one-line-calc: 22.6 s
note: plant time: style-lint/pass-known-token: 22.8 s
note: plant time: style-lint/pass-styles-line-height-token: 24.1 s
note: plant time: style-lint/pass-translate-percentage: 24.4 s
note: plant time: unit-tests/fail-tokens-test: 25.5 s
note: plant time: unit-tests/fail-elements-chromium: 26.4 s
note: plant time: unit-tests/pass-styles-only: 26.6 s
note: plant time: test-lint/error-unparsable: 27.6 s
note: plant time: test-lint/fail-focused: 28.0 s
note: plant time: test-lint/fail-skipped: 28.8 s
note: plant time: mutation/error-dry-run-fails: 51.2 s
note: plant time: mutation/fail-element-source-no-coverage: 57.6 s
note: plant time: mutation/fail-no-test-runs: 79.3 s
note: plant time: mutation/pass-element-source: 87.2 s
note: plant time: prefix/fail-element-name-upper-case: 87.5 s
note: plant time: prefix/fail-storybook-html-multiline-monospace: 87.8 s
note: plant time: csp/fail-function-call: 88.4 s
note: plant time: csp/fail-set-interval-string: 89.1 s
note: plant time: csp/fail-style-element: 89.7 s
note: plant time: config-copies/fail-one-setting-differs: 89.9 s
note: plant time: csp/pass-inline-script-in-source: 90.6 s
note: plant time: pins/fail-allow-builds-other-version: 90.9 s
note: plant time: pins/fail-dangerously-allow-all-builds: 91.1 s
note: plant time: pins/fail-node-version-not-exact: 91.4 s
note: plant time: pins/fail-release-age-exclude: 91.7 s
note: plant time: pins/fail-release-age-strict-missing: 92.1 s
note: plant time: pins/fail-workspace-star: 92.3 s
note: plant time: pins/pass-matching: 92.6 s
note: plant time: signoff/error-empty-range: 92.8 s
note: plant time: signoff/pass-unsigned-merge: 93.1 s
note: plant time: contrast/excluded-without-reason: 93.5 s
note: plant time: contrast/missing-required-pair: 94.0 s
note: plant time: contrast/required-pair-excluded: 94.4 s
note: plant time: manifest/break-missing: 95.1 s
note: plant time: contrast/unparsable-list: 95.5 s
note: plant time: manifest/fail-no-definition: 97.3 s
note: plant time: manifest/fail-undescribed-css-part: 98.5 s
note: plant time: manifest/fail-undescribed-slot: 99.5 s
note: plant time: brand-rules/b-ochre-pair-not-excluded: 99.9 s
note: plant time: brand-rules/e-light-chrome: 100.3 s
note: plant time: brand-rules/f-motion-spin-missing: 100.6 s
note: plant time: mutation/pass-zero-mutant: 100.6 s
note: plant time: sandbox-paths/error-no-tracked-file: 100.7 s
note: plant time: brand-rules/repository-values: 100.8 s
note: plant time: sandbox-paths/fail-store-and-repo-root: 100.8 s
note: plant time: style-lint/fail-styles-other-token-line-height: 102.3 s
note: plant time: storybook-build/fail-empty-index: 1.9 s
note: plant time: storybook-build/pass-repository: 2.4 s
note: plant time: plants/pass-split-plant-jobs: 0.0 s
note: plant time: plants/fail-shard-in-plant-check: 0.0 s
plants: shard 3 of 77: 64 plants judged, every plant as expected
$ node gates/bin/plants.ts -- --shard 4
note: plant time: typecheck/pass-strict-file: 5.5 s
note: plant time: typecheck/fail-gate-source: 5.7 s
note: plant time: unit-tests/fail-gates-test: 7.5 s
note: plant time: unit-tests/pass-elements-only: 10.6 s
note: plant time: test-lint/fail-assertion-outside-test: 12.1 s
note: plant time: test-lint/fail-gate-test: 13.7 s
note: plant time: test-lint/fail-snapshot-only: 15.1 s
note: plant time: unit-tests/pass-tokens-only: 16.4 s
note: plant time: mutation/error-unresolvable-base: 17.3 s
note: plant time: lint/fail-gate-source: 18.3 s
note: plant time: mutation/fail-record-without-reason: 43.9 s
note: plant time: mutation/fail-element-source-survivor: 50.1 s
note: plant time: csp/fail-indirect-eval: 50.9 s
note: plant time: csp/fail-set-timeout-string: 51.7 s
note: plant time: csp/fail-svg-slash-onload: 52.5 s
note: plant time: csp/pass-look-alike-names: 53.2 s
note: plant time: prefix/error-invalid-utf8: 53.5 s
note: plant time: prefix/fail-event-name-built-output: 53.9 s
note: plant time: prefix/fail-storybook-monospace: 54.1 s
note: plant time: config-copies/fail-test-pathspec-narrowed: 54.4 s
note: plant time: pins/error-invalid-json: 54.6 s
note: plant time: pins/fail-lockfile-outdated: 54.9 s
note: plant time: pins/fail-allow-builds-unpinned-approval: 55.2 s
note: plant time: pins/fail-package-manager-missing: 55.4 s
note: plant time: pins/fail-release-age-missing: 55.7 s
note: plant time: pins/fail-shamefully-hoist: 55.9 s
note: plant time: style-lint/fail-aspect-ratio-other: 58.5 s
note: plant time: style-lint/fail-element-template: 61.0 s
note: plant time: style-lint/fail-gradient-angle: 63.5 s
note: plant time: pins/fail-workspace-tilde: 63.7 s
note: plant time: style-lint/fail-iteration-count-fraction: 65.3 s
note: plant time: style-lint/fail-lh-multiple-calc: 67.5 s
note: plant time: mutation/pass-fully-checked: 68.5 s
note: plant time: style-lint/fail-named-colour: 69.6 s
note: plant time: style-lint/fail-scale-calc: 70.5 s
note: plant time: style-lint/fail-styles-font-without-line-height: 71.5 s
note: plant time: style-lint/fail-styles-outside-src: 72.1 s
note: plant time: style-lint/fail-unitless-number: 73.0 s
note: plant time: style-lint/pass-fr: 73.7 s
note: plant time: style-lint/pass-line-height: 74.8 s
note: plant time: style-lint/pass-percentage: 75.3 s
note: plant time: style-lint/pass-system-colour: 76.3 s
note: plant time: signoff/fail-no-trailer: 76.4 s
note: plant time: contrast/non-text-below-threshold: 76.7 s
note: plant time: style-lint/pass-var-keyword-fallback: 76.9 s
note: plant time: contrast/exempt-disabled-ink: 77.0 s
note: plant time: contrast/source-throws: 77.2 s
note: plant time: brand-rules/c-extra-radius: 77.2 s
note: plant time: brand-rules/f-delay-marker-misplaced: 77.4 s
note: plant time: brand-rules/g-forced-colours-override: 77.5 s
note: plant time: brand-rules/source-invalid: 77.7 s
note: plant time: manifest/break-not-json: 77.9 s
note: plant time: manifest/fail-source-path: 78.7 s
note: plant time: manifest/fail-undescribed-css-property: 78.8 s
note: plant time: sandbox-paths/fail-allowed-name-elsewhere: 78.9 s
note: plant time: sandbox-paths/pass-allowed-files: 79.0 s
note: plant time: manifest/pass-reordered: 79.6 s
note: plant time: csp/error-unparsable: 80.0 s
note: plant time: style-lint/pass-aspect-square: 80.6 s
note: plant time: storybook-build/error-config-unreadable: 0.9 s
note: plant time: storybook-build/fail-not-csf: 1.4 s
note: plant time: storybook-build/pass-type-error-only: 2.2 s
note: plant time: plants/fail-affected-in-plant-check: 0.0 s
note: plant time: plants/fail-skip-container-in-ci: 0.0 s
plants: shard 4 of 77: 64 plants judged, every plant as expected
```
