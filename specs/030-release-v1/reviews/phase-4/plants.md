# Plants of phase 4

- base: 4009aca211b9f5beae2d6c72ae6746de205c8641
- command: pnpm run gate:plants -- --affected 4009aca211b9f5beae2d6c72ae6746de205c8641
- exit: 2

The plants ran on the green commit `fe66ed8c`. They ran detached, with the working tree equal to that commit.

**Selection.** Every plant was selected, because the root `THIRD_PARTY_NOTICES` is a path no class maps ("not
mapped"). So `--affected` selected every `gates/plants/pack-contents/` plant, as T057 asks after T055 (analysis C2),
and no full run was needed for them.

**Result.** 362 plants were judged, and the job printed no problem line, so every one did what its plant.json expects.
Among them:
- all 18 `pack-contents` plants, judged against the new root `THIRD_PARTY_NOTICES`, which the plant builder copies
  into their trees (R-17);
- all 25 `axe` plants, at about 9 minutes each here;
- all 33 `release-workflow` plants.

**Why exit 2.** This environment has no container engine, so the 46 visual plants were not run. The job exits 2 for
that cause only, as it did for phases 1 to 3, and `reviews/phase-0/operator-plants-decision.md` ("CI decides plants")
accepts that exit for the phase record. CI's required Plants check judges every plant, the visual ones too.

**The install check outside the plants.** `install-check` is not a merge gate and has no plants (contract
`install-check.md`). Its proof is the offline tests and the two rehearsals that the release dry run's `prepare` job
runs. Both rehearsals ran locally on the green commit:
- `node gates/bin/install-check.ts --rehearse` against the public registry and Sigstore printed
  "install-check: rehearse: 6 of 6 cases behave" (exit 0);
- `node gates/bin/install-check.ts --from-tarballs <dir>` on the three packages, freshly built and packed with
  `pnpm pack`, printed "no finding" (exit 0).

T056 confirmed that the composite action's two install-check steps and `release.yml`'s `install-check` job already
call this command with the contract's options. So the "Release dry run" verdict, red at those two steps since phase 3,
is expected to turn green. Its run on the pull request is CI's to show, and `reviews/phase-4/dry-run.md` is written
once it has run (T057).

The output below is verbatim (the redaction script changed nothing). Lines that run together are the job's parallel
writes, unchanged.

```text
$ node gates/bin/plants.ts -- --affected 4009aca211b9f5beae2d6c72ae6746de205c8641
note: affected: every plant, by THIRD_PARTY_NOTICES (not mapped)
note: plant time: signoff/error-empty-range: 0.2 s
note: plant time: signoff/fail-no-trailer: 0.3 s
note: plant time: signoff/fail-trailer-mismatch: 0.5 s
note: plant time: signoff/pass-agent-self-signoff: 0.6 s
note: plant time: signoff/pass-unsigned-merge: 0.8 s
note: plant time: brand-rules/a-monospace: 2.0 s
note: plant time: unit-tests/error-no-test-file: 2.4 s
note: plant time: brand-rules/b-link-equals-accent: 3.4 s
note: plant time: brand-rules/b-ochre-pair-not-excluded: 3.9 s
note: plant time: brand-rules/c-extra-radius: 4.8 s
note: plant time: brand-rules/c-wrong-value: 5.3 s
note: plant time: brand-rules/d-rule-as-boundary: 6.2 s
note: plant time: brand-rules/e-light-chrome: 6.7 s
note: plant time: brand-rules/repository-values: 7.5 s
note: plant time: brand-rules/source-invalid: 8.1 s
note: plant time: contrast/empty-list: 8.9 s
note: plant time: contrast/excluded-without-reason: 9.4 s
note: plant time: contrast/exempt-disabled-ink: 10.4 s
note: plant time: contrast/exempt-not-disabled-ink: 11.0 s
note: plant time: contrast/figure-mismatch: 11.9 s
note: plant time: contrast/missing-required-pair: 12.4 s
note: plant time: contrast/non-text-below-threshold: 13.3 s
note: plant time: contrast/not-opaque: 13.9 s
note: plant time: contrast/repository-values: 14.8 s
note: plant time: contrast/required-pair-excluded: 15.3 s
note: plant time: contrast/text-below-threshold: 16.3 s
note: plant time: contrast/unknown-token: 16.8 s
note: plant time: contrast/unparsable-list: 17.6 s
note: plant time: manifest/break-missing: 18.4 s
note: plant time: sandbox-paths/error-no-tracked-file: 18.6 s
note: plant time: manifest/pass-repository: 19.5 s
note: plant time: release-readiness/break-shallow: 21.0 s
note: plant time: release-readiness/fail-secret-anthropic: 21.9 s
note: plant time: release-readiness/fail-secret-aws: 23.7 s
note: plant time: release-readiness/fail-secret-deleted-later: 24.3 s
note: plant time: release-readiness/fail-secret-env-assignment: 26.4 s
note: plant time: release-readiness/fail-secret-github: 26.9 s
note: plant time: release-readiness/fail-secret-google: 29.2 s
note: plant time: release-readiness/fail-secret-npm: 29.7 s
note: plant time: release-readiness/fail-secret-npmrc: 31.7 s
note: plant time: release-readiness/fail-secret-openai: 32.4 s
note: plant time: release-readiness/fail-secret-private-key: 34.6 s
note: plant time: release-readiness/fail-secret-slack: 35.2 s
note: plant time: release-readiness/fail-tag-mismatch: 37.2 s
note: plant time: release-readiness/pass-repository: 37.8 s
note: plant time: release-workflow/pass-repository: 38.5 s
note: plant time: release-readiness/pass-env-variable: 40.5 s
note: plant time: release-readiness/pass-npmrc-variable: 41.1 s
note: plant time: sandbox-paths/fail-gitattributes-diff: 41.3 s
note: plant time: sandbox-paths/pass-binary-file: 41.4 s
note: plant time: sandbox-paths/pass-near-misses: 41.6 s
note: plant time: prefix/pass-outside-packages: 41.9 s
note: plant time: release-readiness/pass-lockfile-integrity: 44.3 s
note: plant time: release-readiness/pass-rule-prose: 44.5 s
note: plant time: typecheck/fail-gate-source: 50.3 s
note: plant time: unit-tests/fail-gates-test: 53.0 s
note: plant time: unit-tests/pass-gates-only: 55.7 s
note: plant time: lint/fail-gate-source: 58.6 s
note: plant time: style-lint/fail-styles-outside-src: 58.7 s
note: plant time: prefix/fail-storybook-html-multiline-monospace: 59.8 s
note: plant time: prefix/fail-storybook-monospace: 60.0 s
note: plant time: pins/error-invalid-json: 60.0 s
note: plant time: pins/fail-allow-builds-missing: 60.3 s
note: plant time: pins/fail-allow-builds-unpinned-fsevents: 60.5 s
note: plant time: pins/fail-allow-builds-unpinned-approval: 60.7 s
note: plant time: pins/fail-allow-builds-other-version: 60.9 s
note: plant time: pins/fail-allow-builds-entry: 61.1 s
note: plant time: pins/fail-dangerously-allow-all-builds: 61.3 s
note: plant time: pins/fail-lockfile-outdated: 61.5 s
note: plant time: pins/fail-node-linker-hoisted: 61.7 s
note: plant time: pins/fail-node-version-not-exact: 62.0 s
note: plant time: pins/fail-package-manager-missing: 62.2 s
note: plant time: test-lint/fail-gate-test: 62.5 s
note: plant time: pins/fail-package-manager-not-exact: 62.5 s
note: plant time: pins/fail-node-version-missing: 62.6 s
note: plant time: pins/fail-public-hoist-pattern: 62.6 s
note: plant time: pins/fail-release-age-exclude: 62.8 s
note: plant time: pins/fail-release-age-missing: 62.8 s
note: plant time: pins/fail-release-age-short: 63.0 s
note: plant time: pins/fail-release-age-strict-false: 63.0 s
note: plant time: pins/fail-release-age-strict-missing: 63.2 s
note: plant time: pins/fail-shamefully-hoist: 63.2 s
note: plant time: pins/fail-workspace-caret: 63.4 s
note: plant time: pins/fail-workspace-star: 63.4 s
note: plant time: pins/fail-workspace-tilde: 63.5 s
note: plant time: pins/fail-workspace-version-differs: 63.6 s
note: plant time: pins/pass-approved-build: 63.7 s
note: plant time: pins/pass-matching: 63.8 s
note: plant time: manifest/break-not-json: 65.2 s
note: plant time: manifest/fail-lost-attribute: 65.8 s
note: plant time: manifest/pass-reordered: 67.4 s
note: plant time: release-readiness/break-gap-rows-invalid: 67.8 s
note: plant time: release-readiness/fail-allowlist-no-reason: 69.9 s
note: plant time: release-readiness/fail-allowlist-stale: 70.0 s
note: plant time: release-readiness/pass-allowlisted: 72.7 s
note: plant time: release-readiness/fail-row-unmet: 72.9 s
note: plant time: release-workflow/break-not-yaml: 74.2 s
note: plant time: release-readiness/fail-version-skew: 75.5 s
note: plant time: release-workflow/fail-destructive-npm: 75.6 s
note: plant time: release-workflow/fail-dry-run-can-publish: 77.1 s
note: plant time: release-workflow/fail-digest-in-artifact: 77.2 s
note: plant time: release-workflow/fail-dry-run-gates-base: 78.6 s
note: plant time: release-workflow/fail-dry-run-graph-drift: 78.6 s
note: plant time: release-workflow/fail-dry-run-graph-extra-input: 79.9 s
note: plant time: release-workflow/fail-dry-run-no-concurrency: 80.0 s
note: plant time: release-workflow/fail-dry-run-verdict-partial-needs: 81.2 s
note: plant time: release-workflow/fail-dry-run-verdict-not-always: 81.3 s
note: plant time: release-workflow/fail-id-token-outside-publish: 82.6 s
note: plant time: release-workflow/fail-install-check-needs-publish: 82.7 s
note: plant time: release-workflow/fail-persisted-credentials: 83.9 s
note: plant time: release-workflow/fail-prepare-needs-gates: 84.0 s
note: plant time: release-workflow/fail-publish-extra-write: 85.2 s
note: plant time: release-workflow/fail-prepare-no-setup: 85.3 s
note: plant time: release-workflow/fail-publish-needs-prepare: 86.6 s
note: plant time: release-workflow/fail-publish-node-pin: 86.7 s
note: plant time: release-workflow/fail-publish-order: 87.9 s
note: plant time: release-workflow/fail-publish-not-in-environment: 88.0 s
note: plant time: release-workflow/fail-publish-rebuilds: 89.2 s
note: plant time: release-workflow/fail-release-input-caller: 89.3 s
note: plant time: release-workflow/fail-secret-read: 90.6 s
note: plant time: release-workflow/fail-signoff-skipped-on-pr: 90.7 s
note: plant time: release-workflow/fail-token-env: 91.9 s
note: plant time: release-workflow/fail-trigger: 92.0 s
note: plant time: release-workflow/fail-unpinned-action: 93.2 s
note: plant time: release-workflow/fail-workflow-permissions: 93.2 s
note: plant time: typecheck/fail-implicit-any: 99.3 s
note: plant time: typecheck/error-missing-reference: 99.8 s
note: plant time: typecheck/fail-test-code: 105.4 s
note: plant time: typecheck/pass-fixture-excluded: 106.1 s
note: plant time: typecheck/pass-strict-file: 111.5 s
note: plant time: lint/fail-floating-promise: 120.5 s
note: plant time: lint/error-unparsable: 127.8 s
note: plant time: lint/pass-fixture-excluded: 135.1 s
note: plant time: unit-tests/error-throws-while-loading: 137.8 s
note: plant time: unit-tests/fail-elements-chromium: 141.7 s
note: plant time: lint/pass-voided-promise: 142.1 s
note: plant time: unit-tests/fail-styles-test: 144.0 s
note: plant time: unit-tests/fail-tokens-test: 144.6 s
note: plant time: unit-tests/fail-tokens-colocated: 146.1 s
note: plant time: unit-tests/pass-styles-only: 148.2 s
note: plant time: unit-tests/pass-elements-only: 148.3 s
note: plant time: style-lint/element-property-clash: 150.7 s
note: plant time: style-lint/fail-aspect-calc: 150.8 s
note: plant time: unit-tests/pass-tokens-only: 152.5 s
note: plant time: style-lint/error-unparsable: 152.8 s
note: plant time: style-lint/fail-aspect-ratio-other: 155.1 s
note: plant time: style-lint/fail-calc-operand: 155.2 s
note: plant time: style-lint/fail-element-stylesheet: 157.3 s
note: plant time: style-lint/fail-element-property-misspelt: 157.4 s
note: plant time: style-lint/fail-fit-content-length: 159.8 s
note: plant time: style-lint/fail-element-template: 159.9 s
note: plant time: style-lint/fail-font-family: 162.6 s
note: plant time: style-lint/fail-font-weight: 162.6 s
note: plant time: style-lint/fail-gradient-hex: 164.8 s
note: plant time: style-lint/fail-gradient-angle: 164.9 s
note: plant time: style-lint/fail-gradient-length: 167.1 s
note: plant time: style-lint/fail-hex-colour: 167.2 s
note: plant time: style-lint/fail-lh-calc-factor: 169.3 s
note: plant time: style-lint/fail-iteration-count-fraction: 169.4 s
note: plant time: style-lint/fail-lh-calc-twice: 171.7 s
note: plant time: style-lint/fail-lh-multiple: 171.7 s
note: plant time: style-lint/fail-lh-paren-factor: 173.9 s
note: plant time: style-lint/fail-lh-multiple-calc: 174.0 s
note: plant time: style-lint/fail-minmax-auto: 176.1 s
note: plant time: style-lint/fail-ms-time: 176.2 s
note: plant time: style-lint/fail-named-colour: 178.3 s
note: plant time: style-lint/fail-radial-gradient: 178.4 s
note: plant time: style-lint/fail-rem-length: 180.6 s
note: plant time: style-lint/fail-rgb-colour: 180.6 s
note: plant time: style-lint/fail-scale-calc: 182.8 s
note: plant time: style-lint/fail-scale-factor: 182.9 s
note: plant time: style-lint/fail-scale-length: 185.1 s
note: plant time: style-lint/fail-styles-calc-line-height: 185.1 s
note: plant time: style-lint/fail-styles-font-without-line-height: 187.6 s
note: plant time: style-lint/fail-styles-literal-line-height: 187.6 s
note: plant time: style-lint/fail-styles-normal-line-height: 189.8 s
note: plant time: style-lint/fail-styles-other-token-line-height: 189.9 s
note: plant time: style-lint/fail-styles-percent-line-height: 192.3 s
note: plant time: style-lint/fail-styles-stylesheet: 192.5 s
note: plant time: style-lint/fail-translate-length: 194.6 s
note: plant time: style-lint/fail-unitless-number: 194.8 s
note: plant time: style-lint/fail-var-fallback: 197.1 s
note: plant time: style-lint/fail-unknown-token: 197.1 s
note: plant time: style-lint/pass-aspect-square: 199.4 s
note: plant time: style-lint/pass-anchor-name: 199.5 s
note: plant time: style-lint/pass-element-property: 201.8 s
note: plant time: style-lint/pass-calc-tokens: 201.9 s
note: plant time: style-lint/pass-fr: 204.2 s
note: plant time: style-lint/pass-empty-string: 204.4 s
note: plant time: style-lint/pass-grid-fit-content: 206.7 s
note: plant time: style-lint/pass-iteration-count: 206.7 s
note: plant time: style-lint/pass-line-height: 208.9 s
note: plant time: style-lint/pass-known-token: 209.0 s
note: plant time: style-lint/pass-linear-gradient-tokens: 211.3 s
note: plant time: style-lint/pass-one-line: 211.4 s
note: plant time: style-lint/pass-percentage: 213.8 s
note: plant time: style-lint/pass-one-line-calc: 213.9 s
note: plant time: style-lint/pass-scale-mirror: 216.3 s
note: plant time: style-lint/pass-story: 216.4 s
note: plant time: style-lint/pass-styles-line-height-token: 218.7 s
note: plant time: style-lint/pass-system-colour: 218.8 s
note: plant time: style-lint/pass-test-code: 221.2 s
note: plant time: style-lint/pass-token-definitions: 221.2 s
note: plant time: style-lint/pass-translate-percentage: 223.5 s
note: plant time: style-lint/pass-var-keyword-fallback: 223.6 s
note: plant time: style-lint/pass-zero: 225.9 s
note: plant time: style-lint/pass-var-token: 226.0 s
note: plant time: csp/fail-eval: 226.9 s
note: plant time: csp/error-unparsable: 227.0 s
note: plant time: csp/fail-event-handler: 228.1 s
note: plant time: csp/fail-function-call: 228.2 s
note: plant time: csp/fail-inline-script: 229.2 s
note: plant time: csp/fail-indirect-eval: 229.3 s
note: plant time: csp/fail-new-function: 230.5 s
note: plant time: csp/fail-set-interval-string: 230.6 s
note: plant time: csp/fail-set-timeout-string: 231.9 s
note: plant time: csp/fail-style-attribute: 231.9 s
note: plant time: csp/fail-style-element: 233.4 s
note: plant time: csp/fail-style-attribute-after-newline: 233.4 s
note: plant time: csp/fail-svg-slash-onload: 235.0 s
note: plant time: csp/pass-external-script: 235.1 s
note: plant time: csp/pass-inline-script-in-source: 236.7 s
note: plant time: csp/pass-function-timer: 236.8 s
note: plant time: csp/pass-storybook-out-of-scope: 238.5 s
note: plant time: csp/pass-look-alike-names: 238.5 s
note: plant time: prefix/error-invalid-utf8: 239.9 s
note: plant time: prefix/fail-custom-property-test-code: 240.0 s
note: plant time: prefix/fail-element-name: 241.3 s
note: plant time: prefix/fail-element-name-upper-case: 241.4 s
note: plant time: prefix/fail-event-name-built-output: 242.8 s
note: plant time: prefix/fail-generic-monospace: 242.9 s
note: plant time: prefix/pass-name-boundaries: 244.2 s
note: plant time: prefix/fail-named-monospace: 244.3 s
note: plant time: config-copies/error-copy-missing: 245.8 s
note: plant time: test-lint/error-unparsable: 247.1 s
note: plant time: test-lint/fail-assertion-outside-test: 248.8 s
note: plant time: test-lint/fail-colocated-element-test: 249.6 s
note: plant time: test-lint/fail-conditional-assertion: 251.7 s
note: plant time: test-lint/fail-focused: 252.1 s
note: plant time: test-lint/fail-no-assertion: 254.7 s
note: plant time: test-lint/fail-not-awaited: 254.8 s
note: plant time: test-lint/fail-snapshot-only: 257.5 s
note: plant time: test-lint/fail-skipped: 257.6 s
note: plant time: brand-rules/f-delay-marker-misplaced: 259.0 s
note: plant time: test-lint/pass-real-assertion: 260.2 s
note: plant time: brand-rules/f-motion-not-ms: 260.6 s
note: plant time: brand-rules/f-motion-not-zero: 261.6 s
note: plant time: brand-rules/f-motion-spin-missing: 262.1 s
note: plant time: brand-rules/g-forced-colours-override: 263.1 s
note: plant time: brand-rules/g-system-colour-mapping: 263.6 s
note: plant time: brand-rules/generator-throws: 264.5 s
note: plant time: brand-rules/source-throws: 265.0 s
note: plant time: contrast/source-throws: 265.9 s
note: plant time: manifest/fail-stale-property: 267.0 s
note: plant time: manifest/fail-undescribed-attribute: 268.0 s
note: plant time: manifest/fail-undescribed-css-part: 269.4 s
note: plant time: manifest/fail-undescribed-css-property: 270.3 s
note: plant time: manifest/fail-undescribed-property: 271.8 s
note: plant time: manifest/fail-undescribed-slot: 272.5 s
note: plant time: manifest/fail-undescribed-event: 274.1 s
note: plant time: release-readiness/fail-rows-reworded: 274.7 s
note: plant time: release-workflow/fail-bare-dry-run: 275.7 s
note: plant time: release-workflow/fail-digest-after-pack: 276.2 s
note: plant time: release-workflow/fail-rehearse-in-prepare: 277.1 s
note: plant time: pins/fail-caret-range: 277.3 s
note: plant time: pins/fail-tilde-range: 277.5 s
note: plant time: release-workflow/pass-local-action: 277.7 s
note: plant time: sandbox-paths/fail-store-and-repo-root: 277.7 s
note: plant time: sandbox-paths/fail-allowed-name-elsewhere: 277.9 s
note: plant time: sandbox-paths/fail-file-url-in-json: 277.9 s
note: plant time: unit-tests/pass-fixture-not-run: 280.8 s
note: plant time: test-lint/pass-fixture-excluded: 280.8 s
note: plant time: mutation/error-unresolvable-base: 282.5 s
note: plant time: config-copies/fail-one-setting-differs: 283.4 s
note: plant time: config-copies/pass-equal-copies: 284.5 s
note: plant time: config-copies/fail-test-pathspec-narrowed: 285.8 s
note: plant time: pack-contents/fail-ofl-missing: 286.9 s
note: plant time: mutation/fail-gate-source-survivor: 311.1 s
note: plant time: mutation/error-checker-failure: 327.7 s
note: plant time: mutation/error-dry-run-fails: 339.7 s
note: plant time: mutation/error-zero-mutant-failing-test: 353.5 s
note: plant time: mutation/fail-disable-all: 365.0 s
note: plant time: mutation/fail-element-source-survivor: 384.8 s
note: plant time: mutation/fail-element-source-no-coverage: 397.8 s
note: plant time: mutation/fail-no-test-runs: 414.4 s
note: plant time: mutation/fail-record-without-reason: 422.1 s
note: plant time: mutation/pass-element-source: 444.5 s
note: plant time: mutation/fail-unchecked-line: 451.3 s
note: plant time: mutation/pass-compile-error: 475.0 s
note: plant time: mutation/pass-reasoned-record: 479.0 s
note: plant time: mutation/pass-fully-checked: 504.6 s
note: plant time: mutation/pass-zero-mutant: 505.7 s
note: plant time: mutation/pass-test-only-change: 506.0 s
note: plant time: pack-contents/fail-extra-file: 507.0 s
note: plant time: sandbox-paths/pass-allowed-files: 507.1 s
note: plant time: pack-contents/fail-export-missing: 507.2 s
note: plant time: pack-contents/fail-license-missing: 508.1 s
note: plant time: pack-contents/fail-npmrc: 508.2 s
note: plant time: pack-contents/fail-ofl-differs: 509.4 s
note: plant time: pack-contents/fail-peer-exact: 509.4 s
note: plant time: pack-contents/fail-repository-directory: 510.2 s
note: plant time: pack-contents/fail-private: 510.3 s
note: plant time: pack-contents/fail-test-file: 511.0 s
note: plant time: pack-contents/fail-sandbox-path: 511.0 s
note: plant time: pack-contents/fail-workspace-peer: 511.6 s
note: plant time: pack-contents/fail-version-skew: 511.7 s
note: plant time: pack-contents/pass-minimal: 512.4 s
note: plant time: pack-contents/pass-star-export: 512.5 s
note: plant time: pack-contents/break-tarball-unreadable: 513.3 s
note: plant time: pack-contents/fail-notice-differs: 513.3 s
note: plant time: release-readiness/fail-changelog-missing-element: 515.0 s
note: plant time: release-readiness/fail-changelog-missing-token-group: 515.1 s
note: plant time: release-readiness/fail-changelog-undated: 517.0 s
note: plant time: release-readiness/fail-row-spec-only: 517.1 s
note: plant time: release-readiness/pass-token-prefix: 519.2 s
note: plant time: release-readiness/fail-unreleased-not-empty: 519.3 s
note: plant time: pack-contents/break-manifest-invalid: 520.3 s
note: plant time: mutation/fail-mixed-survivors: 560.1 s
note: plant time: storybook-build/error-config-unreadable: 2.3 s
note: plant time: storybook-build/error-missing-dependencies: 1.3 s
note: plant time: storybook-build/error-no-build-script: 1.2 s
note: plant time: storybook-build/fail-empty-index: 2.9 s
note: plant time: storybook-build/fail-not-csf: 2.4 s
note: plant time: storybook-build/fail-syntax-error: 2.5 s
note: plant time: storybook-build/fail-unresolved-import: 2.9 s
note: plant time: storybook-build/pass-repository: 3.3 s
note: plant time: storybook-build/pass-type-error-only: 3.3 s
note: plant time: visual/error-host: 4.0 s
note: plant time: visual/error-no-engine: 1.4 s
note: plant time: axe/error-bad-exceptions: 1.5 s
note: plant time: axe/error-build-fails: 2.9 s
note: plant time: axe/error-exception-plan-not-a-plan: 1.5 s
note: plant time: axe/fail-closed-shadow-root: 545.3 s
note: plant time: axe/fail-empty: 542.3 s
note: plant time: axe/fail-excepted-second-node: 534.4 s
note: plant time: axe/fail-hover-near-fold: 539.0 s
note: plant time: axe/fail-hover-reveals-unlabelled: 529.1 s
note: plant time: axe/fail-incomplete: 529.5 s
note: plant time: axe/fail-no-box: 517.3 s
note: plant time: axe/fail-open-shadow-unlabelled: 517.2 s
note: plant time: axe/fail-outside-root: 528.8 s
note: plant time: axe/fail-pointer-target-below-fold: 518.1 s
note: plant time: axe/fail-render-throws: 511.8 s
note: plant time: axe/fail-stale-exception: 532.6 s
note: plant time: axe/fail-throws-on-load: 549.0 s
note: plant time: axe/fail-two-low-contrast: 528.3 s
note: plant time: axe/fail-unlabelled-button: 532.1 s
note: plant time: axe/fail-unrecorded-exception: 545.0 s
note: plant time: axe/pass-excepted: 556.6 s
note: plant time: axe/pass-excepted-incomplete: 537.6 s
note: plant time: axe/pass-excepted-shadow: 523.5 s
note: plant time: axe/pass-minor-only: 517.5 s
note: plant time: axe/pass-repository: 527.8 s
note: plant time: axe/pass-second-render: 533.9 s
note: plant time: plants/fail-gate-without-entry: 0.0 s
note: plant time: plants/fail-affected-in-plant-check: 0.0 s
note: plant time: plants/fail-shard-in-plant-check: 0.0 s
note: plant time: plants/fail-gate-without-job: 0.0 s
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
