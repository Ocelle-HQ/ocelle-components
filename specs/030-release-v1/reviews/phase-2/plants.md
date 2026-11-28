# Plants of phase 2

- base: 7bf0d39216d4ab83147c90352bec028555a6e1d6
- command: pnpm run gate:plants -- --affected 7bf0d39216d4ab83147c90352bec028555a6e1d6
- exit: 2

This run is for review round 1's fixes. It ran detached on the working tree of the fix commit, on top of red commit
`040e393c`. Every plant is selected (`gates/bin/evidence-reuse-shadow.ts` is shared gate source). This environment
has no container engine, so the 46 visual plants were not run. The job exits 2 for that cause, as it did for the green
commit. That exit is accepted for the phase record by `reviews/phase-0/operator-plants-decision.md` ("CI decides
plants").

329 plants were judged. All 31 `release-readiness` plants are among them, `break-shallow` included. 328 were judged as
expected. One was not: `unit-tests/fail-elements-chromium` exited 2 with "Vitest reported errors outside tests:
Failed to run the test" instead of its planted Chromium failure. It ran while the job held other plants in parallel.
Its shard was then run again on the same tree, detached: `node gates/bin/plants.ts --shard 1` judged 76 plants,
that plant among them (23.3 s), and printed `plants: shard 1 of 77: 76 plants judged, every plant as expected` (exit 0).
None of this round's changes touch the unit-tests gate or the repository-tree builder its plants use. CI's required
Plants check judges every plant. The output below is verbatim, with one exception: that plant's temporary root is
redacted to `<plant root>`, as op 023 redacts logs.

```text
$ node gates/bin/plants.ts -- --affected 7bf0d39216d4ab83147c90352bec028555a6e1d6
note: affected: every plant, by gates/bin/evidence-reuse-shadow.ts (shared gate source)
note: plant time: signoff/error-empty-range: 0.2 s
note: plant time: signoff/fail-no-trailer: 0.3 s
note: plant time: signoff/fail-trailer-mismatch: 0.4 s
note: plant time: signoff/pass-agent-self-signoff: 0.6 s
note: plant time: signoff/pass-unsigned-merge: 0.7 s
note: plant time: contrast/empty-list: 1.3 s
note: plant time: contrast/excluded-without-reason: 1.8 s
note: plant time: unit-tests/error-no-test-file: 1.9 s
note: plant time: contrast/exempt-not-disabled-ink: 2.5 s
note: plant time: contrast/exempt-disabled-ink: 2.5 s
note: plant time: contrast/missing-required-pair: 3.2 s
note: plant time: contrast/figure-mismatch: 3.2 s
note: plant time: contrast/non-text-below-threshold: 4.0 s
note: plant time: contrast/not-opaque: 4.1 s
note: plant time: contrast/required-pair-excluded: 4.8 s
note: plant time: contrast/repository-values: 4.8 s
note: plant time: contrast/unknown-token: 5.6 s
note: plant time: contrast/text-below-threshold: 5.7 s
note: plant time: contrast/unparsable-list: 6.6 s
note: plant time: brand-rules/a-monospace: 6.7 s
note: plant time: brand-rules/b-link-equals-accent: 7.7 s
note: plant time: brand-rules/b-ochre-pair-not-excluded: 7.8 s
note: plant time: brand-rules/c-extra-radius: 8.8 s
note: plant time: brand-rules/c-wrong-value: 8.9 s
note: plant time: brand-rules/d-rule-as-boundary: 9.9 s
note: plant time: brand-rules/e-light-chrome: 10.0 s
note: plant time: brand-rules/repository-values: 11.0 s
note: plant time: brand-rules/source-invalid: 11.0 s
note: plant time: manifest/break-missing: 12.3 s
note: plant time: sandbox-paths/error-no-tracked-file: 12.4 s
note: plant time: manifest/pass-repository: 12.8 s
note: plant time: release-readiness/break-shallow: 14.4 s
note: plant time: release-readiness/fail-secret-anthropic: 14.9 s
note: plant time: release-readiness/fail-secret-aws: 16.7 s
note: plant time: release-readiness/fail-secret-deleted-later: 17.0 s
note: plant time: release-readiness/fail-secret-env-assignment: 19.2 s
note: plant time: release-readiness/fail-secret-github: 19.4 s
note: plant time: release-readiness/fail-secret-google: 21.7 s
note: plant time: release-readiness/fail-secret-npm: 21.8 s
note: plant time: release-readiness/fail-secret-npmrc: 24.2 s
note: plant time: release-readiness/fail-secret-openai: 24.3 s
note: plant time: release-readiness/fail-secret-private-key: 26.8 s
note: plant time: release-readiness/fail-secret-slack: 26.9 s
note: plant time: release-readiness/pass-repository: 29.6 s
note: plant time: release-readiness/fail-tag-mismatch: 29.6 s
note: plant time: release-readiness/pass-env-variable: 32.2 s
note: plant time: release-readiness/pass-npmrc-variable: 32.3 s
note: plant time: sandbox-paths/fail-gitattributes-diff: 32.4 s
note: plant time: sandbox-paths/pass-binary-file: 32.5 s
note: plant time: sandbox-paths/pass-near-misses: 32.7 s
note: plant time: prefix/pass-outside-packages: 33.4 s
note: plant time: release-readiness/pass-lockfile-integrity: 35.4 s
note: plant time: release-readiness/pass-rule-prose: 36.1 s
note: plant time: unit-tests/fail-gates-test: 38.6 s
note: plant time: typecheck/fail-gate-source: 41.3 s
note: plant time: unit-tests/pass-gates-only: 41.4 s
note: plant time: test-lint/fail-gate-test: 44.2 s
note: plant time: style-lint/fail-styles-outside-src: 47.5 s
note: plant time: prefix/fail-storybook-html-multiline-monospace: 48.4 s
note: plant time: prefix/fail-storybook-monospace: 49.4 s
note: plant time: pins/error-invalid-json: 49.6 s
note: plant time: pins/fail-allow-builds-entry: 49.8 s
note: plant time: pins/fail-allow-builds-missing: 50.1 s
note: plant time: pins/fail-allow-builds-other-version: 50.4 s
note: plant time: pins/fail-allow-builds-unpinned-approval: 50.5 s
note: plant time: pins/fail-allow-builds-unpinned-fsevents: 50.8 s
note: plant time: pins/fail-dangerously-allow-all-builds: 51.0 s
note: plant time: pins/fail-lockfile-outdated: 51.2 s
note: plant time: pins/fail-node-linker-hoisted: 51.4 s
note: plant time: pins/fail-node-version-missing: 51.6 s
note: plant time: pins/fail-node-version-not-exact: 51.8 s
note: plant time: pins/fail-package-manager-missing: 52.1 s
note: plant time: pins/fail-package-manager-not-exact: 52.3 s
note: plant time: pins/fail-public-hoist-pattern: 52.6 s
note: plant time: pins/fail-release-age-exclude: 52.8 s
note: plant time: pins/fail-release-age-missing: 53.0 s
note: plant time: pins/fail-release-age-short: 53.2 s
note: plant time: pins/fail-release-age-strict-false: 53.4 s
note: plant time: pins/fail-release-age-strict-missing: 53.7 s
note: plant time: pins/fail-shamefully-hoist: 53.9 s
note: plant time: pins/fail-workspace-caret: 54.1 s
note: plant time: pins/fail-workspace-star: 54.3 s
note: plant time: pins/fail-workspace-tilde: 54.6 s
note: plant time: pins/fail-workspace-version-differs: 54.8 s
note: plant time: pins/pass-approved-build: 55.0 s
note: plant time: pins/pass-matching: 55.2 s
note: plant time: lint/fail-gate-source: 55.8 s
note: plant time: manifest/break-not-json: 56.4 s
note: plant time: manifest/fail-lost-attribute: 57.6 s
note: plant time: manifest/pass-reordered: 58.5 s
note: plant time: release-readiness/fail-allowlist-stale: 60.1 s
note: plant time: release-readiness/fail-allowlist-no-reason: 60.7 s
note: plant time: release-readiness/fail-row-unmet: 62.5 s
note: plant time: release-readiness/break-gap-rows-invalid: 62.8 s
note: plant time: release-readiness/pass-allowlisted: 64.9 s
note: plant time: release-readiness/fail-version-skew: 65.2 s
note: plant time: typecheck/error-missing-reference: 71.6 s
note: plant time: typecheck/fail-implicit-any: 71.7 s
note: plant time: typecheck/fail-test-code: 78.6 s
note: plant time: typecheck/pass-fixture-excluded: 78.8 s
note: plant time: unit-tests/error-throws-while-loading: 81.1 s
note: plant time: unit-tests/fail-styles-test: 83.4 s
note: plant time: typecheck/pass-strict-file: 84.6 s
note: plant time: unit-tests/fail-tokens-test: 85.8 s
note: plant time: unit-tests/pass-elements-only: 88.6 s
note: plant time: unit-tests/fail-tokens-colocated: 90.7 s
note: plant time: unit-tests/pass-styles-only: 92.9 s
note: plant time: lint/error-unparsable: 103.9 s
note: plant time: unit-tests/pass-tokens-only: 105.7 s
note: plant time: lint/fail-floating-promise: 117.0 s
note: plant time: lint/pass-fixture-excluded: 128.2 s
note: plant time: lint/pass-voided-promise: 139.8 s
note: plant time: test-lint/error-unparsable: 142.2 s
note: plant time: test-lint/fail-assertion-outside-test: 144.4 s
note: plant time: test-lint/fail-colocated-element-test: 147.0 s
note: plant time: unit-tests/fail-elements-chromium: 148.0 s
note: plant time: test-lint/fail-conditional-assertion: 149.9 s
note: plant time: test-lint/fail-focused: 150.8 s
note: plant time: test-lint/fail-no-assertion: 152.6 s
note: plant time: test-lint/fail-skipped: 153.3 s
note: plant time: test-lint/fail-not-awaited: 155.1 s
note: plant time: test-lint/fail-snapshot-only: 155.6 s
note: plant time: test-lint/pass-real-assertion: 157.5 s
note: plant time: style-lint/element-property-clash: 158.3 s
note: plant time: style-lint/error-unparsable: 159.8 s
note: plant time: style-lint/fail-aspect-calc: 160.4 s
note: plant time: style-lint/fail-aspect-ratio-other: 162.2 s
note: plant time: style-lint/fail-element-property-misspelt: 162.5 s
note: plant time: style-lint/fail-calc-operand: 164.5 s
note: plant time: style-lint/fail-element-stylesheet: 164.7 s
note: plant time: style-lint/fail-element-template: 166.7 s
note: plant time: style-lint/fail-fit-content-length: 166.9 s
note: plant time: style-lint/fail-font-family: 169.0 s
note: plant time: style-lint/fail-font-weight: 169.1 s
note: plant time: style-lint/fail-gradient-hex: 171.3 s
note: plant time: style-lint/fail-gradient-angle: 171.4 s
note: plant time: style-lint/fail-gradient-length: 173.5 s
note: plant time: style-lint/fail-hex-colour: 173.6 s
note: plant time: style-lint/fail-lh-calc-factor: 175.7 s
note: plant time: style-lint/fail-iteration-count-fraction: 175.8 s
note: plant time: style-lint/fail-lh-multiple: 178.0 s
note: plant time: style-lint/fail-lh-calc-twice: 178.1 s
note: plant time: style-lint/fail-lh-paren-factor: 180.3 s
note: plant time: style-lint/fail-lh-multiple-calc: 180.4 s
note: plant time: style-lint/fail-ms-time: 182.6 s
note: plant time: style-lint/fail-minmax-auto: 182.7 s
note: plant time: style-lint/fail-named-colour: 184.9 s
note: plant time: style-lint/fail-radial-gradient: 185.0 s
note: plant time: style-lint/fail-rem-length: 187.2 s
note: plant time: style-lint/fail-rgb-colour: 187.3 s
note: plant time: style-lint/fail-scale-calc: 189.4 s
note: plant time: style-lint/fail-scale-factor: 189.4 s
note: plant time: style-lint/fail-styles-calc-line-height: 191.6 s
note: plant time: style-lint/fail-styles-font-without-line-height: 191.7 s
note: plant time: style-lint/fail-scale-length: 193.8 s
note: plant time: style-lint/fail-styles-literal-line-height: 193.9 s
note: plant time: style-lint/fail-styles-other-token-line-height: 196.0 s
note: plant time: style-lint/fail-styles-normal-line-height: 196.1 s
note: plant time: style-lint/fail-styles-percent-line-height: 198.3 s
note: plant time: style-lint/fail-styles-stylesheet: 198.3 s
note: plant time: style-lint/fail-translate-length: 200.6 s
note: plant time: style-lint/fail-unitless-number: 200.6 s
note: plant time: style-lint/fail-var-fallback: 202.9 s
note: plant time: style-lint/fail-unknown-token: 202.9 s
note: plant time: style-lint/pass-anchor-name: 205.0 s
note: plant time: style-lint/pass-aspect-square: 205.2 s
note: plant time: style-lint/pass-calc-tokens: 207.5 s
note: plant time: style-lint/pass-element-property: 207.5 s
note: plant time: style-lint/pass-fr: 209.7 s
note: plant time: style-lint/pass-empty-string: 209.7 s
note: plant time: style-lint/pass-grid-fit-content: 211.9 s
note: plant time: style-lint/pass-iteration-count: 211.9 s
note: plant time: style-lint/pass-line-height: 214.2 s
note: plant time: style-lint/pass-known-token: 214.3 s
note: plant time: style-lint/pass-linear-gradient-tokens: 216.4 s
note: plant time: style-lint/pass-one-line: 216.5 s
note: plant time: style-lint/pass-one-line-calc: 218.8 s
note: plant time: style-lint/pass-percentage: 218.8 s
note: plant time: style-lint/pass-scale-mirror: 221.0 s
note: plant time: style-lint/pass-story: 221.0 s
note: plant time: style-lint/pass-styles-line-height-token: 223.2 s
note: plant time: style-lint/pass-system-colour: 223.3 s
note: plant time: style-lint/pass-test-code: 225.4 s
note: plant time: style-lint/pass-token-definitions: 225.5 s
note: plant time: style-lint/pass-translate-percentage: 227.7 s
note: plant time: style-lint/pass-var-keyword-fallback: 227.7 s
note: plant time: style-lint/pass-zero: 230.0 s
note: plant time: style-lint/pass-var-token: 230.1 s
note: plant time: csp/fail-eval: 231.0 s
note: plant time: csp/error-unparsable: 231.1 s
note: plant time: csp/fail-function-call: 232.0 s
note: plant time: csp/fail-event-handler: 232.0 s
note: plant time: csp/fail-inline-script: 232.9 s
note: plant time: csp/fail-indirect-eval: 233.0 s
note: plant time: csp/fail-set-interval-string: 233.8 s
note: plant time: csp/fail-new-function: 233.9 s
note: plant time: csp/fail-set-timeout-string: 234.8 s
note: plant time: csp/fail-style-attribute-after-newline: 234.9 s
note: plant time: csp/fail-svg-slash-onload: 235.8 s
note: plant time: csp/fail-style-element: 235.8 s
note: plant time: csp/pass-look-alike-names: 236.7 s
note: plant time: csp/pass-external-script: 236.8 s
note: plant time: csp/pass-inline-script-in-source: 237.7 s
note: plant time: csp/pass-storybook-out-of-scope: 237.8 s
note: plant time: prefix/error-invalid-utf8: 238.5 s
note: plant time: csp/fail-style-attribute: 238.8 s
note: plant time: csp/pass-function-timer: 239.7 s
note: plant time: prefix/fail-custom-property-test-code: 239.7 s
note: plant time: prefix/fail-element-name: 240.5 s
note: plant time: prefix/fail-element-name-upper-case: 240.6 s
note: plant time: prefix/fail-event-name-built-output: 241.6 s
note: plant time: prefix/fail-generic-monospace: 241.6 s
note: plant time: prefix/pass-name-boundaries: 242.7 s
note: plant time: prefix/fail-named-monospace: 242.7 s
note: plant time: contrast/source-throws: 243.8 s
note: plant time: config-copies/error-copy-missing: 243.9 s
note: plant time: brand-rules/f-delay-marker-misplaced: 245.0 s
note: plant time: brand-rules/f-motion-not-zero: 245.1 s
note: plant time: brand-rules/f-motion-not-ms: 246.2 s
note: plant time: brand-rules/f-motion-spin-missing: 246.3 s
note: plant time: brand-rules/generator-throws: 247.4 s
note: plant time: brand-rules/g-forced-colours-override: 247.5 s
note: plant time: brand-rules/source-throws: 248.6 s
note: plant time: brand-rules/g-system-colour-mapping: 248.6 s
note: plant time: manifest/fail-stale-property: 250.7 s
note: plant time: manifest/fail-undescribed-attribute: 250.8 s
note: plant time: manifest/fail-undescribed-css-property: 253.0 s
note: plant time: manifest/fail-undescribed-css-part: 253.1 s
note: plant time: manifest/fail-undescribed-event: 255.0 s
note: plant time: manifest/fail-undescribed-property: 255.1 s
note: plant time: manifest/fail-undescribed-slot: 257.0 s
note: plant time: release-readiness/fail-rows-reworded: 257.3 s
note: plant time: pins/fail-caret-range: 257.3 s
note: plant time: sandbox-paths/fail-store-and-repo-root: 257.4 s
note: plant time: pins/fail-tilde-range: 257.5 s
note: plant time: sandbox-paths/fail-allowed-name-elsewhere: 257.5 s
note: plant time: sandbox-paths/fail-file-url-in-json: 257.6 s
note: plant time: unit-tests/pass-fixture-not-run: 259.8 s
note: plant time: test-lint/pass-fixture-excluded: 260.0 s
note: plant time: mutation/error-unresolvable-base: 261.3 s
note: plant time: config-copies/fail-one-setting-differs: 261.9 s
note: plant time: config-copies/fail-test-pathspec-narrowed: 262.5 s
note: plant time: config-copies/pass-equal-copies: 263.1 s
note: plant time: pack-contents/fail-ofl-missing: 264.1 s
note: plant time: mutation/fail-gate-source-survivor: 289.0 s
note: plant time: mutation/fail-disable-all: 291.1 s
note: plant time: mutation/error-zero-mutant-failing-test: 316.4 s
note: plant time: mutation/error-checker-failure: 333.7 s
note: plant time: mutation/error-dry-run-fails: 349.2 s
note: plant time: mutation/fail-element-source-survivor: 369.2 s
note: plant time: mutation/fail-element-source-no-coverage: 382.0 s
note: plant time: mutation/fail-no-test-runs: 400.7 s
note: plant time: mutation/pass-compile-error: 410.9 s
note: plant time: mutation/pass-element-source: 433.5 s
note: plant time: mutation/fail-unchecked-line: 441.7 s
note: plant time: mutation/pass-fully-checked: 462.9 s
note: plant time: mutation/fail-record-without-reason: 468.0 s
note: plant time: mutation/pass-test-only-change: 469.9 s
note: plant time: mutation/pass-reasoned-record: 488.6 s
note: plant time: sandbox-paths/pass-allowed-files: 488.8 s
note: plant time: pack-contents/fail-export-missing: 489.8 s
note: plant time: pack-contents/fail-extra-file: 491.0 s
note: plant time: pack-contents/fail-license-missing: 492.1 s
note: plant time: pack-contents/fail-notice-differs: 493.3 s
note: plant time: pack-contents/fail-npmrc: 494.0 s
note: plant time: pack-contents/fail-ofl-differs: 494.6 s
note: plant time: pack-contents/fail-peer-exact: 495.2 s
note: plant time: pack-contents/fail-private: 495.9 s
note: plant time: mutation/pass-zero-mutant: 496.1 s
note: plant time: pack-contents/fail-sandbox-path: 496.7 s
note: plant time: pack-contents/fail-repository-directory: 496.8 s
note: plant time: pack-contents/fail-workspace-peer: 497.4 s
note: plant time: pack-contents/fail-version-skew: 497.4 s
note: plant time: pack-contents/pass-star-export: 498.1 s
note: plant time: pack-contents/fail-test-file: 498.1 s
note: plant time: pack-contents/break-tarball-unreadable: 498.8 s
note: plant time: pack-contents/pass-minimal: 498.8 s
note: plant time: release-readiness/fail-changelog-missing-token-group: 500.4 s
note: plant time: release-readiness/fail-changelog-undated: 500.5 s
note: plant time: release-readiness/fail-row-spec-only: 502.2 s
note: plant time: release-readiness/fail-changelog-missing-element: 502.4 s
note: plant time: release-readiness/pass-token-prefix: 504.3 s
note: plant time: release-readiness/fail-unreleased-not-empty: 504.4 s
note: plant time: pack-contents/break-manifest-invalid: 505.0 s
note: plant time: mutation/fail-mixed-survivors: 549.1 s
note: plant time: storybook-build/error-config-unreadable: 3.0 s
note: plant time: storybook-build/error-missing-dependencies: 1.4 s
note: plant time: storybook-build/error-no-build-script: 1.6 s
note: plant time: storybook-build/fail-empty-index: 3.9 s
note: plant time: storybook-build/fail-not-csf: 2.8 s
note: plant time: storybook-build/fail-syntax-error: 3.0 s
note: plant time: storybook-build/fail-unresolved-import: 2.8 s
note: plant time: storybook-build/pass-repository: 3.5 s
note: plant time: storybook-build/pass-type-error-only: 3.3 s
note: plant time: visual/error-host: 3.6 s
note: plant time: visual/error-no-engine: 0.9 s
note: plant time: axe/error-bad-exceptions: 1.2 s
note: plant time: axe/error-build-fails: 2.8 s
note: plant time: axe/error-exception-plan-not-a-plan: 1.1 s
note: plant time: axe/fail-closed-shadow-root: 621.4 s
note: plant time: axe/fail-empty: 599.7 s
note: plant time: axe/fail-excepted-second-node: 632.6 s
note: plant time: axe/fail-hover-near-fold: 677.7 s
note: plant time: axe/fail-hover-reveals-unlabelled: 599.6 s
note: plant time: axe/fail-incomplete: 648.3 s
note: plant time: axe/fail-no-box: 679.8 s
note: plant time: axe/fail-open-shadow-unlabelled: 636.2 s
note: plant time: axe/fail-outside-root: 634.3 s
note: plant time: axe/fail-pointer-target-below-fold: 634.4 s
note: plant time: axe/fail-render-throws: 606.9 s
note: plant time: axe/fail-stale-exception: 635.9 s
note: plant time: axe/fail-throws-on-load: 655.0 s
note: plant time: axe/fail-two-low-contrast: 696.1 s
note: plant time: axe/fail-unlabelled-button: 632.2 s
note: plant time: axe/fail-unrecorded-exception: 673.4 s
note: plant time: axe/pass-excepted: 709.6 s
note: plant time: axe/pass-excepted-incomplete: 673.7 s
note: plant time: axe/pass-excepted-shadow: 597.7 s
note: plant time: axe/pass-minor-only: 597.1 s
note: plant time: axe/pass-repository: 632.2 s
note: plant time: axe/pass-second-render: 589.0 s
note: plant time: plants/fail-skip-container-in-ci: 0.0 s
note: plant time: plants/fail-affected-in-plant-check: 0.0 s
note: plant time: plants/fail-gate-without-entry: 0.0 s
note: plant time: plants/fail-skip-container-in-shard: 0.0 s
note: plant time: plants/fail-shard-in-plant-check: 0.0 s
note: plant time: plants/fail-gate-without-job: 0.0 s
note: plant time: plants/pass-matching: 0.0 s
note: plant time: plants/pass-split-plant-jobs: 0.0 s
gates/plants/unit-tests/fail-elements-chromium: plants: not-caught: expected exit 1 with the plant's 1 finding, got exit 2 (unit-tests: could not run: Vitest reported errors outside tests: Error: Failed to run the test <plant root>/packages/elements/test/x.test.ts.)
plants: not run (no container engine): gates/plants/visual/error-build-fails
plants: not run (no container engine): gates/plants/visual/error-index-pin
plants: not run (no container engine): gates/plants/visual/error-tag-pin
plants: not run (no container engine): gates/plants/visual/fail-beacon
plants: not run (no container engine): gates/plants/visual/fail-below-fold
plants: not run (no container engine): gates/plants/visual/fail-cache-api
plants: not run (no container engine): gates/plants/visual/fail-clipboard-write
plants: not run (no container engine): gates/plants/visual/fail-closed-shadow-root
plants: not run (no container engine): gates/plants/visual/fail-cookie
plants: not run (no container engine): gates/plants/visual/fail-exec-copy
plants: not run (no container engine): gates/plants/visual/fail-font-file-missing
plants: not run (no container engine): gates/plants/visual/fail-font-not-loaded
plants: not run (no container engine): gates/plants/visual/fail-hover-style-changed
plants: not run (no container engine): gates/plants/visual/fail-indexeddb
plants: not run (no container engine): gates/plants/visual/fail-input-system-font
plants: not run (no container engine): gates/plants/visual/fail-local-storage
plants: not run (no container engine): gates/plants/visual/fail-missing-baseline
plants: not run (no container engine): gates/plants/visual/fail-network
plants: not run (no container engine): gates/plants/visual/fail-one-pixel
plants: not run (no container engine): gates/plants/visual/fail-other-font
plants: not run (no container engine): gates/plants/visual/fail-overflow-changed
plants: not run (no container engine): gates/plants/visual/fail-pointer-target-below-fold
plants: not run (no container engine): gates/plants/visual/fail-pointer-target-missing
plants: not run (no container engine): gates/plants/visual/fail-popover-changed
plants: not run (no container engine): gates/plants/visual/fail-press-style-changed
plants: not run (no container engine): gates/plants/visual/fail-random
plants: not run (no container engine): gates/plants/visual/fail-render-throws
plants: not run (no container engine): gates/plants/visual/fail-same-origin-fetch
plants: not run (no container engine): gates/plants/visual/fail-same-pixels-other-bytes
plants: not run (no container engine): gates/plants/visual/fail-session-storage
plants: not run (no container engine): gates/plants/visual/fail-storage-left-by-worker
plants: not run (no container engine): gates/plants/visual/fail-storage-property
plants: not run (no container engine): gates/plants/visual/fail-stray-baseline
plants: not run (no container engine): gates/plants/visual/fail-throws-on-load
plants: not run (no container engine): gates/plants/visual/fail-token-changed
plants: not run (no container engine): gates/plants/visual/fail-websocket
plants: not run (no container engine): gates/plants/visual/fail-xhr
plants: not run (no container engine): gates/plants/visual/pass-animation-and-caret
plants: not run (no container engine): gates/plants/visual/pass-below-fold
plants: not run (no container engine): gates/plants/visual/pass-focus-below-fold
plants: not run (no container engine): gates/plants/visual/pass-hover-and-press
plants: not run (no container engine): gates/plants/visual/pass-input-font
plants: not run (no container engine): gates/plants/visual/pass-overflow-and-popover
plants: not run (no container engine): gates/plants/visual/pass-repository
plants: not run (no container engine): gates/plants/visual/pass-second-render
plants: not run (no container engine): gates/plants/visual/pass-unused-face
plants: could not run: no container engine for 46 visual plants; start docker or podman, or run a partial job with --skip-container
[ELIFECYCLE] Command failed with exit code 2.
```
