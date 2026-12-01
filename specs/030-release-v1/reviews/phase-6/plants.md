# Plants of phase 6

- base: 7af6180b2ac3027f565c296db3c03facfea86aaa (the mission base: phase 0's `base.sha`, as T067 asks for
  `--affected <mission base>`; phase 6's own base is bfda199cde57ca7a9c5757d3af1cd2a745110aa3)
- command: pnpm run gate:plants -- --affected 7af6180b2ac3027f565c296db3c03facfea86aaa
- exit: 2

The plants ran detached on commit `011c4bba` (the phase 6 docs commit), with the working tree equal to that commit, and
took 12393 s. Every plant was selected (`.github/actions/release-prepare/action.yml` is a path no class maps). Of the
408 plants, 362 were judged and none printed an unexpected verdict; the 46 visual plants were not run, because this
environment has no container engine. That is the exit 2's only cause.

Accepted by the orchestrator for this run ("the 46 visual plants exit 2 for want of a container engine (accepted)"),
as for phase 0 (`reviews/phase-0/operator-plants-decision.md`, "CI decides plants"). CI's required Plants check judges
every plant, the visual ones included; it is pending in `specs/030-release-v1/verification.md`.

Output, verbatim, passed through `tooling/speckit/bin/redact-sandbox-paths.sh` (which changed no line):

```text
$ node gates/bin/plants.ts -- --affected 7af6180b2ac3027f565c296db3c03facfea86aaa
note: affected: every plant, by .github/actions/release-prepare/action.yml (not mapped)
note: plant time: signoff/error-empty-range: 0.2 s
note: plant time: signoff/fail-no-trailer: 0.4 s
note: plant time: signoff/fail-trailer-mismatch: 0.5 s
note: plant time: signoff/pass-agent-self-signoff: 0.7 s
note: plant time: signoff/pass-unsigned-merge: 0.8 s
note: plant time: contrast/empty-list: 1.4 s
note: plant time: unit-tests/error-no-test-file: 1.8 s
note: plant time: contrast/excluded-without-reason: 1.9 s
note: plant time: contrast/exempt-disabled-ink: 2.5 s
note: plant time: contrast/exempt-not-disabled-ink: 2.6 s
note: plant time: contrast/missing-required-pair: 3.2 s
note: plant time: contrast/figure-mismatch: 3.2 s
note: plant time: contrast/non-text-below-threshold: 4.0 s
note: plant time: contrast/not-opaque: 4.0 s
note: plant time: contrast/repository-values: 4.9 s
note: plant time: contrast/required-pair-excluded: 5.0 s
note: plant time: contrast/unknown-token: 6.0 s
note: plant time: contrast/text-below-threshold: 6.1 s
note: plant time: contrast/unparsable-list: 6.9 s
note: plant time: brand-rules/a-monospace: 7.0 s
note: plant time: brand-rules/b-link-equals-accent: 7.9 s
note: plant time: brand-rules/b-ochre-pair-not-excluded: 8.0 s
note: plant time: brand-rules/c-wrong-value: 9.0 s
note: plant time: brand-rules/c-extra-radius: 9.0 s
note: plant time: brand-rules/e-light-chrome: 9.9 s
note: plant time: brand-rules/d-rule-as-boundary: 9.9 s
note: plant time: brand-rules/source-invalid: 10.7 s
note: plant time: brand-rules/repository-values: 10.8 s
note: plant time: manifest/break-missing: 12.0 s
note: plant time: sandbox-paths/error-no-tracked-file: 12.1 s
note: plant time: manifest/pass-repository: 12.4 s
note: plant time: release-workflow/pass-repository: 13.2 s
note: plant time: release-readiness/break-shallow: 14.5 s
note: plant time: release-readiness/fail-secret-anthropic: 15.2 s
note: plant time: release-readiness/fail-secret-aws: 17.2 s
note: plant time: release-readiness/fail-secret-deleted-later: 17.8 s
note: plant time: release-readiness/fail-secret-env-assignment: 19.8 s
note: plant time: release-readiness/fail-secret-github: 20.1 s
note: plant time: release-readiness/fail-secret-google: 22.3 s
note: plant time: release-readiness/fail-secret-npm: 22.5 s
note: plant time: release-readiness/fail-secret-npmrc: 24.9 s
note: plant time: release-readiness/fail-secret-openai: 25.0 s
note: plant time: release-readiness/fail-secret-slack: 27.5 s
note: plant time: release-readiness/fail-secret-private-key: 27.6 s
note: plant time: release-readiness/fail-tag-mismatch: 30.0 s
note: plant time: release-readiness/pass-repository: 30.2 s
note: plant time: release-readiness/pass-env-variable: 32.5 s
note: plant time: release-readiness/pass-npmrc-variable: 32.7 s
note: plant time: sandbox-paths/fail-gitattributes-diff: 32.8 s
note: plant time: sandbox-paths/pass-binary-file: 33.0 s
note: plant time: sandbox-paths/pass-near-misses: 33.1 s
note: plant time: prefix/pass-outside-packages: 33.8 s
note: plant time: release-readiness/pass-lockfile-integrity: 35.8 s
note: plant time: release-readiness/pass-rule-prose: 36.6 s
note: plant time: typecheck/fail-gate-source: 41.2 s
note: plant time: unit-tests/fail-gates-test: 44.2 s
note: plant time: unit-tests/pass-gates-only: 46.8 s
note: plant time: lint/fail-gate-source: 49.9 s
note: plant time: style-lint/fail-styles-outside-src: 49.9 s
note: plant time: prefix/fail-storybook-monospace: 50.9 s
note: plant time: test-lint/fail-gate-test: 52.0 s
note: plant time: prefix/fail-storybook-html-multiline-monospace: 52.1 s
note: plant time: pins/fail-allow-builds-entry: 52.2 s
note: plant time: pins/error-invalid-json: 52.2 s
note: plant time: pins/fail-allow-builds-other-version: 52.3 s
note: plant time: pins/fail-allow-builds-missing: 52.4 s
note: plant time: pins/fail-allow-builds-unpinned-approval: 52.5 s
note: plant time: pins/fail-allow-builds-unpinned-fsevents: 52.6 s
note: plant time: pins/fail-lockfile-outdated: 52.6 s
note: plant time: pins/fail-dangerously-allow-all-builds: 52.8 s
note: plant time: pins/fail-node-version-missing: 52.8 s
note: plant time: pins/fail-node-linker-hoisted: 52.9 s
note: plant time: pins/fail-node-version-not-exact: 53.0 s
note: plant time: pins/fail-package-manager-missing: 53.1 s
note: plant time: pins/fail-public-hoist-pattern: 53.2 s
note: plant time: pins/fail-release-age-exclude: 53.3 s
note: plant time: pins/fail-package-manager-not-exact: 53.4 s
note: plant time: pins/fail-release-age-missing: 53.5 s
note: plant time: pins/fail-release-age-short: 53.6 s
note: plant time: pins/fail-release-age-strict-false: 53.7 s
note: plant time: pins/fail-release-age-strict-missing: 53.8 s
note: plant time: pins/fail-shamefully-hoist: 53.9 s
note: plant time: pins/fail-workspace-caret: 54.0 s
note: plant time: pins/fail-workspace-tilde: 54.0 s
note: plant time: pins/pass-approved-build: 54.1 s
note: plant time: pins/fail-workspace-version-differs: 54.2 s
note: plant time: pins/pass-matching: 54.3 s
note: plant time: pins/fail-workspace-star: 54.4 s
note: plant time: manifest/break-not-json: 55.7 s
note: plant time: manifest/fail-lost-attribute: 56.2 s
note: plant time: release-workflow/break-not-yaml: 57.4 s
note: plant time: manifest/pass-reordered: 57.7 s
note: plant time: release-workflow/fail-destructive-npm: 58.7 s
note: plant time: release-workflow/fail-digest-in-artifact: 58.8 s
note: plant time: release-workflow/fail-dry-run-can-publish: 59.9 s
note: plant time: release-workflow/fail-dry-run-gates-base: 60.0 s
note: plant time: release-workflow/fail-dry-run-graph-drift: 61.0 s
note: plant time: release-workflow/fail-dry-run-graph-extra-input: 61.0 s
note: plant time: release-workflow/fail-dry-run-verdict-not-always: 61.9 s
note: plant time: release-workflow/fail-dry-run-no-concurrency: 62.0 s
note: plant time: release-workflow/fail-dry-run-verdict-partial-needs: 62.9 s
note: plant time: release-workflow/fail-install-check-needs-publish: 63.0 s
note: plant time: release-workflow/fail-persisted-credentials: 63.9 s
note: plant time: release-workflow/fail-id-token-outside-publish: 64.0 s
note: plant time: release-workflow/fail-prepare-needs-gates: 64.9 s
note: plant time: release-workflow/fail-prepare-no-setup: 64.9 s
note: plant time: release-workflow/fail-publish-extra-write: 65.9 s
note: plant time: release-workflow/fail-publish-not-in-environment: 65.9 s
note: plant time: release-workflow/fail-publish-node-pin: 66.9 s
note: plant time: release-workflow/fail-publish-needs-prepare: 67.0 s
note: plant time: release-workflow/fail-publish-order: 67.9 s
note: plant time: release-workflow/fail-publish-rebuilds: 68.0 s
note: plant time: release-workflow/fail-secret-read: 69.1 s
note: plant time: release-workflow/fail-release-input-caller: 69.1 s
note: plant time: release-workflow/fail-trigger: 70.0 s
note: plant time: release-workflow/fail-token-env: 70.0 s
note: plant time: release-workflow/fail-workflow-permissions: 71.0 s
note: plant time: release-workflow/fail-unpinned-action: 71.1 s
note: plant time: release-workflow/fail-signoff-skipped-on-pr: 72.0 s
note: plant time: release-readiness/break-gap-rows-invalid: 73.0 s
note: plant time: release-readiness/fail-allowlist-stale: 74.1 s
note: plant time: release-readiness/fail-row-unmet: 75.2 s
note: plant time: release-readiness/fail-version-skew: 76.3 s
note: plant time: release-readiness/fail-allowlist-no-reason: 77.3 s
note: plant time: release-readiness/pass-allowlisted: 78.3 s
note: plant time: typecheck/error-missing-reference: 82.5 s
note: plant time: typecheck/fail-implicit-any: 83.7 s
note: plant time: typecheck/pass-fixture-excluded: 88.4 s
note: plant time: typecheck/pass-strict-file: 89.3 s
note: plant time: lint/fail-floating-promise: 100.9 s
note: plant time: lint/error-unparsable: 101.8 s
note: plant time: unit-tests/error-throws-while-loading: 102.8 s
note: plant time: typecheck/fail-test-code: 108.8 s
note: plant time: unit-tests/fail-elements-chromium: 112.3 s
note: plant time: lint/pass-fixture-excluded: 113.6 s
note: plant time: unit-tests/fail-tokens-colocated: 115.9 s
note: plant time: unit-tests/fail-styles-test: 118.3 s
note: plant time: unit-tests/fail-tokens-test: 120.5 s
note: plant time: unit-tests/pass-elements-only: 124.2 s
note: plant time: lint/pass-voided-promise: 124.4 s
note: plant time: unit-tests/pass-styles-only: 126.1 s
note: plant time: unit-tests/pass-tokens-only: 126.3 s
note: plant time: style-lint/element-property-clash: 128.5 s
note: plant time: style-lint/fail-aspect-calc: 128.9 s
note: plant time: style-lint/error-unparsable: 130.5 s
note: plant time: style-lint/fail-aspect-ratio-other: 130.9 s
note: plant time: style-lint/fail-calc-operand: 132.8 s
note: plant time: style-lint/fail-element-property-misspelt: 133.0 s
note: plant time: style-lint/fail-element-template: 135.1 s
note: plant time: style-lint/fail-font-family: 135.2 s
note: plant time: style-lint/fail-fit-content-length: 137.5 s
note: plant time: style-lint/fail-element-stylesheet: 137.5 s
note: plant time: style-lint/fail-font-weight: 139.7 s
note: plant time: style-lint/fail-gradient-angle: 139.8 s
note: plant time: style-lint/fail-gradient-hex: 141.9 s
note: plant time: style-lint/fail-iteration-count-fraction: 142.1 s
note: plant time: style-lint/fail-gradient-length: 144.0 s
note: plant time: style-lint/fail-hex-colour: 144.1 s
note: plant time: style-lint/fail-lh-calc-factor: 146.3 s
note: plant time: style-lint/fail-lh-calc-twice: 146.3 s
note: plant time: style-lint/fail-lh-multiple-calc: 148.3 s
note: plant time: style-lint/fail-lh-multiple: 148.4 s
note: plant time: style-lint/fail-minmax-auto: 150.5 s
note: plant time: style-lint/fail-lh-paren-factor: 150.6 s
note: plant time: style-lint/fail-ms-time: 152.7 s
note: plant time: style-lint/fail-radial-gradient: 152.8 s
note: plant time: style-lint/fail-named-colour: 155.0 s
note: plant time: style-lint/fail-rem-length: 155.0 s
note: plant time: style-lint/fail-scale-calc: 157.1 s
note: plant time: style-lint/fail-rgb-colour: 157.1 s
note: plant time: style-lint/fail-scale-factor: 159.2 s
note: plant time: style-lint/fail-scale-length: 159.3 s
note: plant time: style-lint/fail-styles-font-without-line-height: 161.4 s
note: plant time: style-lint/fail-styles-calc-line-height: 161.4 s
note: plant time: style-lint/fail-styles-other-token-line-height: 163.6 s
note: plant time: style-lint/fail-styles-literal-line-height: 163.6 s
note: plant time: style-lint/fail-styles-percent-line-height: 165.9 s
note: plant time: style-lint/fail-styles-normal-line-height: 165.9 s
note: plant time: style-lint/fail-translate-length: 167.8 s
note: plant time: style-lint/fail-unitless-number: 167.9 s
note: plant time: style-lint/fail-var-fallback: 169.9 s
note: plant time: style-lint/fail-unknown-token: 169.9 s
note: plant time: style-lint/pass-anchor-name: 171.9 s
note: plant time: style-lint/fail-styles-stylesheet: 172.0 s
note: plant time: style-lint/pass-calc-tokens: 174.1 s
note: plant time: style-lint/pass-element-property: 174.2 s
note: plant time: style-lint/pass-aspect-square: 176.3 s
note: plant time: style-lint/pass-empty-string: 176.4 s
note: plant time: style-lint/pass-grid-fit-content: 178.6 s
note: plant time: style-lint/pass-fr: 178.7 s
note: plant time: style-lint/pass-known-token: 180.8 s
note: plant time: style-lint/pass-iteration-count: 180.9 s
note: plant time: style-lint/pass-linear-gradient-tokens: 183.0 s
note: plant time: style-lint/pass-line-height: 183.2 s
note: plant time: style-lint/pass-one-line-calc: 185.4 s
note: plant time: style-lint/pass-percentage: 185.4 s
note: plant time: style-lint/pass-scale-mirror: 187.7 s
note: plant time: style-lint/pass-styles-line-height-token: 187.7 s
note: plant time: style-lint/pass-one-line: 189.7 s
note: plant time: style-lint/pass-story: 189.8 s
note: plant time: style-lint/pass-system-colour: 191.9 s
note: plant time: style-lint/pass-test-code: 192.0 s
note: plant time: style-lint/pass-token-definitions: 194.1 s
note: plant time: style-lint/pass-var-keyword-fallback: 194.2 s
note: plant time: style-lint/pass-translate-percentage: 196.5 s
note: plant time: style-lint/pass-var-token: 196.6 s
note: plant time: test-lint/error-unparsable: 198.4 s
note: plant time: style-lint/pass-zero: 198.7 s
note: plant time: test-lint/fail-assertion-outside-test: 200.2 s
note: plant time: test-lint/fail-colocated-element-test: 200.3 s
note: plant time: test-lint/fail-conditional-assertion: 202.0 s
note: plant time: test-lint/fail-focused: 202.1 s
note: plant time: test-lint/fail-not-awaited: 203.8 s
note: plant time: test-lint/fail-no-assertion: 203.9 s
note: plant time: test-lint/fail-skipped: 205.6 s
note: plant time: test-lint/fail-snapshot-only: 205.7 s
note: plant time: csp/error-unparsable: 206.6 s
note: plant time: test-lint/pass-real-assertion: 207.4 s
note: plant time: csp/fail-eval: 207.7 s
note: plant time: csp/fail-event-handler: 208.3 s
note: plant time: csp/fail-function-call: 208.7 s
note: plant time: csp/fail-indirect-eval: 209.3 s
note: plant time: csp/fail-inline-script: 209.7 s
note: plant time: csp/fail-set-timeout-string: 210.1 s
note: plant time: csp/fail-set-interval-string: 210.7 s
note: plant time: csp/fail-style-attribute: 211.0 s
note: plant time: csp/fail-new-function: 211.7 s
note: plant time: csp/fail-svg-slash-onload: 212.0 s
note: plant time: csp/fail-style-attribute-after-newline: 212.8 s
note: plant time: csp/fail-style-element: 213.1 s
note: plant time: csp/pass-external-script: 213.9 s
note: plant time: csp/pass-function-timer: 214.1 s
note: plant time: csp/pass-inline-script-in-source: 214.8 s
note: plant time: csp/pass-storybook-out-of-scope: 215.0 s
note: plant time: prefix/error-invalid-utf8: 215.4 s
note: plant time: prefix/fail-element-name: 215.7 s
note: plant time: prefix/fail-custom-property-test-code: 216.1 s
note: plant time: prefix/fail-event-name-built-output: 216.5 s
note: plant time: prefix/fail-element-name-upper-case: 217.1 s
note: plant time: csp/pass-look-alike-names: 217.2 s
note: plant time: prefix/fail-generic-monospace: 217.9 s
note: plant time: prefix/fail-named-monospace: 218.0 s
note: plant time: config-copies/error-copy-missing: 218.6 s
note: plant time: prefix/pass-name-boundaries: 218.7 s
note: plant time: contrast/source-throws: 219.3 s
note: plant time: brand-rules/f-motion-not-zero: 219.4 s
note: plant time: brand-rules/f-delay-marker-misplaced: 220.2 s
note: plant time: brand-rules/f-motion-not-ms: 220.3 s
note: plant time: brand-rules/g-system-colour-mapping: 221.1 s
note: plant time: brand-rules/g-forced-colours-override: 221.1 s
note: plant time: brand-rules/generator-throws: 221.9 s
note: plant time: brand-rules/f-motion-spin-missing: 221.9 s
note: plant time: brand-rules/source-throws: 222.7 s
note: plant time: manifest/fail-stale-property: 223.4 s
note: plant time: manifest/fail-undescribed-css-part: 224.2 s
note: plant time: manifest/fail-undescribed-attribute: 225.1 s
note: plant time: manifest/fail-undescribed-event: 225.6 s
note: plant time: manifest/fail-undescribed-css-property: 226.6 s
note: plant time: manifest/fail-undescribed-property: 227.4 s
note: plant time: manifest/fail-undescribed-slot: 228.0 s
note: plant time: release-workflow/fail-bare-dry-run: 228.3 s
note: plant time: release-workflow/fail-digest-after-pack: 228.8 s
note: plant time: release-workflow/fail-rehearse-in-prepare: 229.2 s
note: plant time: release-workflow/pass-local-action: 229.7 s
note: plant time: pins/fail-caret-range: 229.9 s
note: plant time: pins/fail-tilde-range: 230.0 s
note: plant time: sandbox-paths/fail-store-and-repo-root: 230.1 s
note: plant time: sandbox-paths/fail-allowed-name-elsewhere: 230.3 s
note: plant time: sandbox-paths/fail-file-url-in-json: 230.4 s
note: plant time: release-readiness/fail-rows-reworded: 231.1 s
note: plant time: unit-tests/pass-fixture-not-run: 231.9 s
note: plant time: test-lint/pass-fixture-excluded: 232.6 s
note: plant time: mutation/error-unresolvable-base: 233.8 s
note: plant time: config-copies/fail-test-pathspec-narrowed: 234.5 s
note: plant time: config-copies/fail-one-setting-differs: 235.3 s
note: plant time: config-copies/pass-equal-copies: 236.2 s
note: plant time: pack-contents/fail-ofl-missing: 237.2 s
note: plant time: mutation/fail-gate-source-survivor: 259.6 s
note: plant time: mutation/error-checker-failure: 276.1 s
note: plant time: mutation/error-dry-run-fails: 287.8 s
note: plant time: mutation/fail-element-source-no-coverage: 305.5 s
note: plant time: mutation/error-zero-mutant-failing-test: 311.8 s
note: plant time: mutation/fail-element-source-survivor: 336.0 s
note: plant time: mutation/fail-disable-all: 336.6 s
note: plant time: mutation/fail-record-without-reason: 361.4 s
note: plant time: mutation/fail-no-test-runs: 363.1 s
note: plant time: mutation/fail-unchecked-line: 389.7 s
note: plant time: mutation/pass-element-source: 392.2 s
note: plant time: mutation/pass-compile-error: 419.1 s
note: plant time: mutation/pass-fully-checked: 421.4 s
note: plant time: mutation/pass-test-only-change: 423.1 s
note: plant time: mutation/pass-reasoned-record: 445.7 s
note: plant time: sandbox-paths/pass-allowed-files: 445.9 s
note: plant time: pack-contents/fail-export-missing: 446.8 s
note: plant time: pack-contents/fail-extra-file: 447.8 s
note: plant time: pack-contents/fail-license-missing: 448.7 s
note: plant time: mutation/pass-zero-mutant: 449.4 s
note: plant time: pack-contents/fail-npmrc: 449.5 s
note: plant time: pack-contents/fail-peer-exact: 450.2 s
note: plant time: pack-contents/fail-notice-differs: 450.2 s
note: plant time: pack-contents/fail-ofl-differs: 450.9 s
note: plant time: pack-contents/fail-private: 450.9 s
note: plant time: pack-contents/fail-sandbox-path: 451.6 s
note: plant time: pack-contents/fail-repository-directory: 451.6 s
note: plant time: pack-contents/fail-test-file: 452.3 s
note: plant time: pack-contents/fail-version-skew: 452.4 s
note: plant time: pack-contents/pass-star-export: 453.0 s
note: plant time: pack-contents/fail-workspace-peer: 453.0 s
note: plant time: pack-contents/break-tarball-unreadable: 453.6 s
note: plant time: pack-contents/pass-minimal: 453.6 s
note: plant time: release-readiness/fail-changelog-undated: 455.1 s
note: plant time: release-readiness/fail-changelog-missing-token-group: 455.2 s
note: plant time: release-readiness/fail-row-spec-only: 456.9 s
note: plant time: release-readiness/fail-unreleased-not-empty: 457.1 s
note: plant time: release-readiness/fail-changelog-missing-element: 458.9 s
note: plant time: release-readiness/pass-token-prefix: 459.0 s
note: plant time: pack-contents/break-manifest-invalid: 459.6 s
note: plant time: mutation/fail-mixed-survivors: 501.5 s
note: plant time: storybook-build/error-config-unreadable: 2.0 s
note: plant time: storybook-build/error-missing-dependencies: 1.2 s
note: plant time: storybook-build/error-no-build-script: 1.1 s
note: plant time: storybook-build/fail-empty-index: 3.0 s
note: plant time: storybook-build/fail-not-csf: 2.5 s
note: plant time: storybook-build/fail-syntax-error: 2.4 s
note: plant time: storybook-build/fail-unresolved-import: 2.6 s
note: plant time: storybook-build/pass-repository: 3.2 s
note: plant time: storybook-build/pass-type-error-only: 3.3 s
note: plant time: visual/error-host: 4.1 s
note: plant time: visual/error-no-engine: 1.0 s
note: plant time: axe/error-bad-exceptions: 1.4 s
note: plant time: axe/error-build-fails: 3.0 s
note: plant time: axe/error-exception-plan-not-a-plan: 1.3 s
note: plant time: axe/fail-closed-shadow-root: 538.5 s
note: plant time: axe/fail-empty: 554.8 s
note: plant time: axe/fail-excepted-second-node: 523.4 s
note: plant time: axe/fail-hover-near-fold: 526.1 s
note: plant time: axe/fail-hover-reveals-unlabelled: 540.1 s
note: plant time: axe/fail-incomplete: 538.5 s
note: plant time: axe/fail-no-box: 527.5 s
note: plant time: axe/fail-open-shadow-unlabelled: 530.2 s
note: plant time: axe/fail-outside-root: 519.6 s
note: plant time: axe/fail-pointer-target-below-fold: 542.1 s
note: plant time: axe/fail-render-throws: 572.1 s
note: plant time: axe/fail-stale-exception: 552.4 s
note: plant time: axe/fail-throws-on-load: 553.4 s
note: plant time: axe/fail-two-low-contrast: 515.8 s
note: plant time: axe/fail-unlabelled-button: 519.1 s
note: plant time: axe/fail-unrecorded-exception: 517.0 s
note: plant time: axe/pass-excepted: 529.2 s
note: plant time: axe/pass-excepted-incomplete: 552.1 s
note: plant time: axe/pass-excepted-shadow: 553.0 s
note: plant time: axe/pass-minor-only: 554.8 s
note: plant time: axe/pass-repository: 544.3 s
note: plant time: axe/pass-second-render: 554.2 s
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
