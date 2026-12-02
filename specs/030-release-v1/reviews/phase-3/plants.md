# Plants of phase 3

- base: 3b4a8528fad7385d6ca61644182fcd71bca0fc65
- command: pnpm run gate:plants -- --affected 3b4a8528fad7385d6ca61644182fcd71bca0fc65
- exit: 2

The plants ran on the green commit `9781c30e`. They ran detached, with the working tree equal to that commit. Every plant
was selected, because `.github/actions/release-prepare/action.yml` is a path no class maps ("not mapped"). This
environment has no container engine, so the 46 visual plants were not run. The job exits 2 for that cause only, as it did
for phases 1 and 2. That exit is accepted for the phase record by `reviews/phase-0/operator-plants-decision.md` ("CI
decides plants").

362 plants were judged, and the job printed no problem line, so every one did what its plant.json expects. All 33
`release-workflow` plants are among them: 30 fail plants, `pass-repository`, `pass-local-action` and
`break-not-yaml`. CI's required Plants check judges every plant, the visual ones too.

"Release dry run" (`release-dry-run.yml`, not a required check) has not run yet. Its `prepare` job ends with the two
install-check steps of the release-prepare action (`install-check --from-tarballs` on a copy, then `install-check
--rehearse`). Both call `gates/bin/install-check.ts`, the US4 command, which does not exist yet (T042). So the verdict
is expected to be red only at those steps until phase 4 (T057). `release-base`, `gates` and the build, readiness, pack,
digest, pack-contents and dry-run steps of `prepare` come first. Their outcome on this branch's pull request is CI's to
show.

The output below is verbatim. Lines that run together, such as `note: plannote: plant time: ...`, are the job's
parallel writes, unchanged.

```text
$ node gates/bin/plants.ts -- --affected 3b4a8528fad7385d6ca61644182fcd71bca0fc65
note: affected: every plant, by .github/actions/release-prepare/action.yml (not mapped)
note: plant time: signoff/error-empty-range: 0.3 s
note: plant time: signoff/fail-no-trailer: 0.5 s
note: plant time: signoff/pass-agent-self-signoff: 0.7 s
note: plant time: brand-rules/a-monospace: 2.2 s
note: plant time: unit-tests/error-no-test-file: 3.4 s
note: plant time: brand-rules/b-link-equals-accent: 3.5 s
note: plant time: brand-rules/b-ochre-pair-not-excluded: 5.0 s
note: plant time: brand-rules/c-extra-radius: 5.1 s
note: plant time: signoff/fail-trailer-mismatch: 5.4 s
note: plant time: signoff/pass-unsigned-merge: 5.7 s
note: plant time: brand-rules/c-wrong-value: 7.4 s
note: plant time: brand-rules/d-rule-as-boundary: 8.1 s
note: plant time: brand-rules/e-light-chrome: 8.7 s
note: plant time: brand-rules/repository-values: 10.0 s
note: plant time: brand-rules/source-invalid: 10.7 s
note: plant time: manifest/break-missing: 12.2 s
note: plant time: sandbox-paths/error-no-tracked-file: 12.4 s
note: plant time: manifest/pass-repository: 14.0 s
note: plant time: release-readiness/break-shallow: 14.5 s
note: plant time: release-readiness/fail-secret-anthropic: 17.6 s
note: plant time: release-readiness/fail-secret-aws: 18.2 s
note: plant time: release-readiness/fail-secret-deleted-later: 20.6 s
note: plant time: release-readiness/fail-secret-env-assignment: 21.6 s
note: plant time: release-readiness/fail-secret-github: 24.2 s
note: plant time: release-readiness/fail-secret-google: 25.0 s
note: plant time: release-readiness/fail-secret-npm: 28.9 s
note: plant time: release-readiness/fail-secret-npmrc: 29.2 s
note: plant time: release-readiness/fail-secret-private-key: 33.9 s
note: plant time: release-readiness/fail-secret-openai: 34.0 s
note: plant time: release-readiness/fail-tag-mismatch: 38.6 s
note: plant time: release-readiness/fail-secret-slack: 38.7 s
note: plant time: release-workflow/pass-repository: 41.3 s
note: plant time: contrast/empty-list: 42.8 s
note: plant time: release-readiness/pass-repository: 43.5 s
note: plant time: contrast/excluded-without-reason: 45.6 s
note: plant time: contrast/exempt-disabled-ink: 45.8 s
note: plant time: contrast/exempt-not-disabled-ink: 48.3 s
note: plant time: contrast/figure-mismatch: 48.5 s
note: plant time: contrast/non-text-below-threshold: 50.8 s
note: plant time: contrast/missing-required-pair: 50.9 s
note: plant time: contrast/not-opaque: 53.3 s
note: plant time: contrast/repository-values: 53.4 s
note: plant time: contrast/required-pair-excluded: 55.7 s
note: plant time: contrast/unknown-token: 55.8 s
note: plant time: contrast/unparsable-list: 57.9 s
note: plant time: contrast/text-below-threshold: 58.1 s
note: plant time: release-readiness/pass-env-variable: 62.7 s
note: plant time: release-readiness/pass-npmrc-variable: 62.9 s
note: plant time: sandbox-paths/pass-near-misses: 63.2 s
note: plant time: sandbox-paths/pass-binary-file: 63.4 s
note: plant time: sandbox-paths/fail-gitattributes-diff: 63.6 s
note: plant time: prefix/pass-outside-packages: 64.3 s
note: plant time: release-readiness/pass-lockfile-integrity: 68.3 s
note: plant time: release-readiness/pass-rule-prose: 68.6 s
note: plant time: typecheck/fail-gate-source: 82.1 s
note: plant time: unit-tests/fail-gates-test: 86.8 s
note: plant time: unit-tests/pass-gates-only: 90.2 s
note: plant time: test-lint/fail-gate-test: 93.7 s
note: plant time: prefix/fail-storybook-html-multiline-monospace: 95.0 s
note: plant time: lint/fail-gate-source: 96.2 s
note: plant time: prefix/fail-storybook-monospace: 96.3 s
note: plant time: manifest/fail-lost-attribute: 99.8 s
note: plant time: style-lint/fail-styles-outside-src: 101.3 s
note: plant time: manifest/break-not-json: 101.5 s
note: plant time: release-readiness/break-gap-rows-invalid: 104.9 s
note: plant time: manifest/pass-reordered: 105.1 s
note: plant time: release-readiness/fail-allowlist-stale: 108.3 s
note: plant time: release-readiness/fail-allowlist-no-reason: 108.4 s
note: plant time: release-readiness/fail-version-skew: 112.1 s
note: plant time: release-readiness/fail-row-unmet: 112.1 s
note: plant time: release-workflow/fail-destructive-npm: 114.3 s
note: plant time: release-workflow/fail-digest-in-artifact: 115.5 s
note: plant time: release-readiness/pass-allowlisted: 116.0 s
note: plant time: release-workflow/fail-dry-run-can-publish: 117.4 s
note: plant time: release-workflow/fail-dry-run-gates-base: 117.8 s
note: plant time: release-workflow/fail-dry-run-graph-drift: 119.2 s
note: plant time: release-workflow/fail-dry-run-graph-extra-input: 120.1 s
note: plant time: release-workflow/fail-dry-run-verdict-not-always: 121.4 s
note: plant time: release-workflow/fail-dry-run-verdict-partial-needs: 121.8 s
note: plant time: release-workflow/fail-id-token-outside-publish: 123.1 s
note: plant time: release-workflow/break-not-yaml: 123.7 s
note: plant time: release-workflow/fail-install-check-needs-publish: 124.9 s
note: plant time: release-workflow/fail-persisted-credentials: 125.8 s
note: plant time: release-workflow/fail-prepare-needs-gates: 126.9 s
note: plant time: release-workflow/fail-prepare-no-setup: 127.8 s
note: plant time: release-workflow/fail-publish-extra-write: 129.2 s
note: plant time: release-workflow/fail-publish-needs-prepare: 129.9 s
note: plant time: release-workflow/fail-publish-node-pin: 131.3 s
note: plant time: release-workflow/fail-publish-not-in-environment: 131.9 s
note: plant time: release-workflow/fail-publish-order: 133.4 s
note: plant time: release-workflow/fail-publish-rebuilds: 134.1 s
note: plant time: release-workflow/fail-release-input-caller: 135.6 s
note: plant time: release-workflow/fail-secret-read: 136.2 s
note: plant time: release-workflow/fail-signoff-skipped-on-pr: 137.9 s
note: plant time: release-workflow/fail-token-env: 138.0 s
note: plant time: release-workflow/fail-trigger: 140.1 s
note: plant time: release-workflow/fail-unpinned-action: 140.2 s
note: plant time: release-workflow/fail-dry-run-no-concurrency: 142.5 s
note: plant time: release-workflow/fail-workflow-permissions: 142.5 s
note: plant time: pins/error-invalid-json: 142.7 s
note: plant time: pins/fail-allow-builds-entry: 142.9 s
note: plant time: pins/fail-allow-builds-missing: 143.1 s
note: plant time: pins/fail-allow-builds-other-version: 143.2 s
note: plant time: pins/fail-allow-builds-unpinned-approval: 143.5 s
note: plant time: pins/fail-allow-builds-unpinned-fsevents: 143.6 s
note: plant time: pins/fail-dangerously-allow-all-builds: 143.8 s
note: plant time: pins/fail-node-linker-hoisted: 144.0 s
note: plant time: pins/fail-node-version-missing: 144.2 s
note: plant time: pins/fail-node-version-not-exact: 144.3 s
note: plant time: pins/fail-package-manager-missing: 144.5 s
note: plant time: pins/fail-package-manager-not-exact: 144.6 s
note: plant time: pins/fail-public-hoist-pattern: 144.8 s
note: plant time: pins/fail-release-age-exclude: 145.0 s
note: plant time: pins/fail-release-age-missing: 145.1 s
note: plant time: pins/fail-release-age-strict-false: 145.3 s
note: plant time: pins/fail-release-age-short: 145.5 s
note: plant time: pins/fail-shamefully-hoist: 145.6 s
note: plant time: pins/fail-release-age-strict-missing: 145.8 s
note: plant time: pins/fail-workspace-star: 146.0 s
note: plant time: pins/fail-workspace-tilde: 146.1 s
note: plant time: pins/pass-approved-build: 146.4 s
note: plant time: pins/pass-matching: 146.5 s
note: plant time: pins/fail-workspace-version-differs: 146.8 s
note: plant time: typecheck/error-missing-reference: 160.3 s
note: plant time: typecheck/fail-implicit-any: 160.5 s
note: plant time: typecheck/fail-test-code: 173.2 s
note: plant time: typecheck/pass-fixture-excluded: 173.5 s
note: plant time: typecheck/pass-strict-file: 187.2 s
note: plant time: lint/error-unparsable: 201.1 s
note: plant time: lint/fail-floating-promise: 213.9 s
note: plant time: pins/fail-workspace-caret: 214.2 s
note: plant time: lint/pass-fixture-excluded: 229.7 s
note: plant time: unit-tests/fail-elements-chromium: 237.0 s
note: plant time: unit-tests/fail-styles-test: 240.6 s
note: plant time: lint/pass-voided-promise: 243.2 s
note: plant time: unit-tests/fail-tokens-colocated: 244.5 s
note: plant time: unit-tests/fail-tokens-test: 247.0 s
note: plant time: unit-tests/error-throws-while-loading: 250.2 s
note: plant time: unit-tests/pass-elements-only: 250.8 s
note: plant time: unit-tests/pass-styles-only: 253.2 s
note: plant time: unit-tests/pass-tokens-only: 253.8 s
note: plant time: test-lint/error-unparsable: 256.4 s
note: plant time: test-lint/fail-assertion-outside-test: 257.7 s
note: plant time: test-lint/fail-colocated-element-test: 260.6 s
note: plant time: test-lint/fail-focused: 261.0 s
note: plant time: test-lint/fail-no-assertion: 264.7 s
note: plant time: test-lint/fail-skipped: 265.1 s
note: plant time: test-lint/fail-snapshot-only: 269.2 s
note: plant time: test-lint/fail-conditional-assertion: 269.4 s
note: plant time: test-lint/fail-not-awaited: 274.3 s
note: plant time: test-lint/pass-real-assertion: 274.3 s
note: plant time: csp/fail-eval: 277.3 s
note: plant time: csp/error-unparsable: 277.3 s
note: plant time: csp/fail-indirect-eval: 279.7 s
note: plant time: csp/fail-inline-script: 279.9 s
note: plant time: csp/fail-new-function: 282.8 s
note: plant time: csp/fail-set-interval-string: 282.9 s
note: plant time: csp/fail-style-attribute: 285.4 s
note: plant time: csp/fail-style-attribute-after-newline: 285.5 s
note: plant time: csp/fail-event-handler: 288.1 s
note: plant time: csp/fail-set-timeout-string: 288.3 s
note: plant time: csp/fail-function-call: 290.9 s
note: plant time: csp/fail-style-element: 291.0 s
note: plant time: csp/pass-external-script: 293.9 s
note: plant time: csp/fail-svg-slash-onload: 294.0 s
note: plant time: csp/pass-inline-script-in-source: 296.8 s
note: plant time: csp/pass-storybook-out-of-scope: 296.9 s
note: plant time: prefix/error-invalid-utf8: 299.1 s
note: plant time: csp/pass-function-timer: 299.7 s
note: plant time: prefix/fail-custom-property-test-code: 301.4 s
note: plant time: prefix/fail-element-name: 302.0 s
note: plant time: prefix/fail-element-name-upper-case: 304.0 s
note: plant time: csp/pass-look-alike-names: 304.2 s
note: plant time: prefix/fail-generic-monospace: 306.4 s
note: plant time: prefix/fail-event-name-built-output: 306.5 s
note: plant time: prefix/pass-name-boundaries: 309.3 s
note: plant time: style-lint/element-property-clash: 312.5 s
note: plant time: style-lint/error-unparsable: 313.3 s
note: plant time: style-lint/fail-aspect-calc: 317.1 s
note: plant time: style-lint/fail-aspect-ratio-other: 317.6 s
note: plant time: config-copies/error-copy-missing: 318.8 s
note: plant time: style-lint/fail-calc-operand: 322.0 s
note: plant time: style-lint/fail-element-property-misspelt: 322.9 s
note: plant time: style-lint/fail-element-stylesheet: 326.5 s
note: plant time: style-lint/fail-element-template: 326.7 s
note: plant time: style-lint/fail-font-family: 331.0 s
note: plant time: style-lint/fail-font-weight: 331.0 s
note: plant time: style-lint/fail-fit-content-length: 335.2 s
note: plant time: style-lint/fail-gradient-angle: 335.4 s
note: plant time: prefix/fail-named-monospace: 336.7 s
note: plant time: style-lint/fail-gradient-hex: 340.3 s
note: plant time: style-lint/fail-gradient-length: 340.8 s
note: plant time: style-lint/fail-hex-colour: 344.9 s
note: plant time: style-lint/fail-iteration-count-fraction: 345.1 s
note: plant time: style-lint/fail-lh-calc-twice: 349.7 s
note: plant time: style-lint/fail-lh-multiple: 349.7 s
note: plant time: style-lint/fail-lh-paren-factor: 353.7 s
note: plant time: style-lint/fail-lh-multiple-calc: 353.9 s
note: plant time: pins/fail-lockfile-outdated: 354.3 s
note: plant time: style-lint/fail-minmax-auto: 358.4 s
note: plant time: style-lint/fail-lh-calc-factor: 358.4 s
note: plant time: style-lint/fail-ms-time: 362.6 s
note: plant time: style-lint/fail-named-colour: 362.7 s
note: plant time: style-lint/fail-rem-length: 367.0 s
note: plant time: style-lint/fail-radial-gradient: 367.2 s
note: plant time: style-lint/fail-rgb-colour: 371.8 s
note: plant time: style-lint/fail-scale-calc: 371.8 s
note: plant time: style-lint/fail-scale-factor: 376.4 s
note: plant time: style-lint/fail-styles-calc-line-height: 376.4 s
note: plant time: style-lint/fail-styles-normal-line-height: 381.0 s
note: plant time: style-lint/fail-styles-literal-line-height: 381.1 s
note: plant time: style-lint/fail-styles-percent-line-height: 385.3 s
note: plant time: style-lint/fail-styles-font-without-line-height: 385.6 s
note: plant time: style-lint/fail-styles-stylesheet: 390.1 s
note: plant time: style-lint/fail-scale-length: 390.1 s
note: plant time: style-lint/fail-styles-other-token-line-height: 394.7 s
note: plant time: style-lint/fail-translate-length: 394.7 s
note: plant time: style-lint/fail-unknown-token: 398.6 s
note: plant time: style-lint/fail-var-fallback: 398.8 s
note: plant time: style-lint/pass-anchor-name: 402.8 s
note: plant time: style-lint/fail-unitless-number: 403.1 s
note: plant time: style-lint/pass-aspect-square: 406.1 s
note: plant time: style-lint/pass-calc-tokens: 406.3 s
note: plant time: style-lint/pass-element-property: 409.4 s
note: plant time: style-lint/pass-empty-string: 409.5 s
note: plant time: style-lint/pass-fr: 412.8 s
note: plant time: style-lint/pass-iteration-count: 413.0 s
note: plant time: style-lint/pass-known-token: 416.5 s
note: plant time: style-lint/pass-grid-fit-content: 416.5 s
note: plant time: style-lint/pass-one-line: 420.2 s
note: plant time: style-lint/pass-linear-gradient-tokens: 420.2 s
note: plant time: style-lint/pass-one-line-calc: 423.9 s
note: plant time: style-lint/pass-line-height: 424.1 s
note: plant time: style-lint/pass-percentage: 428.4 s
note: plant time: style-lint/pass-scale-mirror: 428.6 s
note: plant time: style-lint/pass-story: 432.9 s
note: plant time: style-lint/pass-styles-line-height-token: 433.1 s
note: plant time: style-lint/pass-system-colour: 436.6 s
note: plant time: style-lint/pass-test-code: 436.7 s
note: plant time: style-lint/pass-translate-percentage: 440.6 s
note: plant time: style-lint/pass-token-definitions: 440.9 s
note: plant time: style-lint/pass-var-keyword-fallback: 444.4 s
note: plant time: style-lint/pass-var-token: 444.4 s
note: plant time: brand-rules/f-delay-marker-misplaced: 445.3 s
note: plant time: brand-rules/f-motion-not-ms: 446.1 s
note: plant time: brand-rules/f-motion-not-zero: 447.4 s
note: plant time: style-lint/pass-zero: 447.5 s
note: plant time: brand-rules/f-motion-spin-missing: 448.5 s
note: plant time: brand-rules/g-system-colour-mapping: 448.5 s
note: plant time: brand-rules/source-throws: 449.5 s
note: plant time: brand-rules/generator-throws: 449.6 s
note: plant time: manifest/fail-undescribed-css-property: 451.3 s
note: plant time: manifest/fail-undescribed-attribute: 451.4 s
note: plant time: brand-rules/g-forced-colours-override: 452.2 s
note: plant time: manifest/fail-undescribed-event: 453.0 s
note: plant time: manifest/fail-undescribed-css-part: 454.2 s
note: plant time: manifest/fail-undescribed-property: 454.8 s
note: plant time: manifest/fail-undescribed-slot: 456.7 s
note: plant time: manifest/fail-stale-property: 457.3 s
note: plant time: release-workflow/fail-digest-after-pack: 458.8 s
note: plant time: release-readiness/fail-rows-reworded: 459.7 s
note: plant time: release-workflow/fail-bare-dry-run: 460.5 s
note: plant time: release-workflow/fail-rehearse-in-prepare: 461.7 s
note: plant time: release-workflow/pass-local-action: 462.8 s
note: plant time: sandbox-paths/fail-store-and-repo-root: 463.1 s
note: plant time: pins/fail-caret-range: 463.4 s
note: plant time: contrast/source-throws: 463.8 s
note: plant time: pins/fail-tilde-range: 463.8 s
note: plant time: sandbox-paths/fail-file-url-in-json: 464.1 s
note: plant time: sandbox-paths/fail-allowed-name-elsewhere: 464.1 s
note: plant time: unit-tests/pass-fixture-not-run: 467.1 s
note: plant time: test-lint/pass-fixture-excluded: 467.3 s
note: plant time: config-copies/fail-test-pathspec-narrowed: 468.0 s
note: plant time: config-copies/fail-one-setting-differs: 468.7 s
note: plant time: config-copies/pass-equal-copies: 469.8 s
note: plant time: mutation/error-unresolvable-base: 472.2 s
note: plant time: pack-contents/fail-ofl-missing: 474.1 s
note: plant time: mutation/fail-gate-source-survivor: 503.4 s
note: plant time: mutation/error-checker-failure: 525.9 s
note: plant time: mutation/error-dry-run-fails: 537.2 s
note: plant time: mutation/error-zero-mutant-failing-test: 554.9 s
note: plant time: mutation/fail-disable-all: 565.6 s
note: plant time: mutation/fail-element-source-no-coverage: 592.8 s
note: plant time: mutation/fail-element-source-survivor: 605.1 s
note: plant time: mutation/fail-no-test-runs: 627.9 s
note: plant time: mutation/fail-record-without-reason: 637.5 s
note: plant time: mutation/fail-unchecked-line: 666.2 s
note: plant time: mutation/pass-element-source: 676.2 s
note: plant time: mutation/pass-compile-error: 700.6 s
note: plant time: mutation/pass-reasoned-record: 706.3 s
note: plant time: mutation/pass-fully-checked: 734.4 s
note: plant time: mutation/pass-zero-mutant: 736.0 s
note: plant time: mutation/pass-test-only-change: 736.1 s
note: plant time: sandbox-paths/pass-allowed-files: 736.2 s
note: plant time: pack-contents/fail-export-missing: 737.0 s
note: plant time: pack-contents/fail-extra-file: 737.3 s
note: plant time: pack-contents/fail-license-missing: 738.1 s
note: plant time: pack-contents/fail-notice-differs: 738.5 s
note: plant time: pack-contents/fail-npmrc: 739.2 s
note: plant time: pack-contents/fail-ofl-differs: 739.6 s
note: plant time: pack-contents/fail-peer-exact: 740.4 s
note: plant time: pack-contents/fail-private: 740.8 s
note: plant time: pack-contents/fail-repository-directory: 741.7 s
note: plant time: pack-contents/fail-sandbox-path: 742.3 s
note: plant time: pack-contents/fail-test-file: 743.3 s
note: plant time: pack-contents/fail-version-skew: 744.0 s
note: plant time: pack-contents/fail-workspace-peer: 744.9 s
note: plant time: pack-contents/pass-minimal: 745.5 s
note: plant time: pack-contents/pass-star-export: 746.5 s
note: plant time: pack-contents/break-tarball-unreadable: 747.1 s
note: plant time: release-readiness/fail-changelog-missing-token-group: 749.3 s
note: plant time: release-readiness/fail-changelog-undated: 749.6 s
note: plant time: release-readiness/fail-unreleased-not-empty: 752.3 s
note: plant time: release-readiness/fail-changelog-missing-element: 752.5 s
note: plant time: release-readiness/pass-token-prefix: 755.4 s
note: plant time: release-readiness/fail-row-spec-only: 755.6 s
note: plant time: pack-contents/break-manifest-invalid: 757.0 s
note: plant time: mutation/fail-mixed-survivors: 805.8 s
note: plant time: storybook-build/error-config-unreadable: 2.4 s
note: plant time: storybook-build/error-missing-dependencies: 1.5 s
note: plant time: storybook-build/error-no-build-script: 1.2 s
note: plant time: storybook-build/fail-empty-index: 3.5 s
note: plant time: storybook-build/fail-not-csf: 2.9 s
note: plant time: storybook-build/fail-syntax-error: 2.9 s
note: plant time: storybook-build/fail-unresolved-import: 3.4 s
note: plant time: storybook-build/pass-repository: 3.8 s
note: plant time: storybook-build/pass-type-error-only: 3.8 s
note: plant time: visual/error-host: 4.4 s
note: plant time: visual/error-no-engine: 0.9 s
note: plant time: axe/error-bad-exceptions: 1.4 s
note: plant time: axe/error-build-fails: 3.4 s
note: plant time: axe/error-exception-plan-not-a-plan: 1.4 s
note: plant time: axe/fail-closed-shadow-root: 592.6 s
note: plant time: axe/fail-empty: 596.2 s
note: plant time: axe/fail-excepted-second-node: 625.3 s
note: plant time: axe/fail-hover-near-fold: 621.8 s
note: plant time: axe/fail-hover-reveals-unlabelled: 649.0 s
note: plant time: axe/fail-incomplete: 641.1 s
note: plant time: axe/fail-no-box: 628.1 s
note: plant time: axe/fail-open-shadow-unlabelled: 633.7 s
note: plant time: axe/fail-outside-root: 677.8 s
note: plant time: axe/fail-pointer-target-below-fold: 695.7 s
note: plant time: axe/fail-render-throws: 615.9 s
note: plant time: axe/fail-stale-exception: 595.5 s
note: plant time: axe/fail-throws-on-load: 595.1 s
note: plant time: axe/fail-two-low-contrast: 588.1 s
note: plant time: axe/fail-unlabelled-button: 580.1 s
note: plant time: axe/fail-unrecorded-exception: 564.8 s
note: plant time: axe/pass-excepted: 607.3 s
note: plant time: axe/pass-excepted-incomplete: 647.5 s
note: plant time: axe/pass-excepted-shadow: 579.1 s
note: plant time: axe/pass-minor-only: 609.0 s
note: plant time: axe/pass-repository: 565.3 s
note: plant time: axe/pass-second-render: 567.6 s
note: plant time: plants/fail-affected-in-plant-check: 0.0 s
note: plant time: plants/fail-gate-without-entry: 0.0 s
note: plant time: plants/fail-gate-without-job: 0.0 s
note: plant time: plants/fail-shard-in-plant-check: 0.0 s
note: plant time: plants/fail-skip-container-in-ci: 0.0 s
note: plant time: plants/fail-skip-container-in-shard: 0.0 s
note: plant time: plants/pass-matching: 0.0 s
note: plant time: plants/pass-split-plant-jobs: 0.0 s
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
