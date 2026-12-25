# Quickstart — validation guide (076)

Runnable validation scenarios proving the mission works end-to-end. Prerequisites: `pnpm install --frozen-lockfile` (Node 26.13.0, pnpm 12.16.1 pinned); Playwright chromium for browser suites (`pnpm run setup:online` once). Run from the repository root on the mission branch.

## V-1 Inventory and classification are complete

```sh
node gates/bin/test.ts --project elements-node   # includes the inventory reconciliation test
pnpm run gate:architecture                       # exit 0 on the migrated tree
```

Expected: the reconciliation test verifies 53 inventory entries ↔ 53 manifest declarations ↔ 53 component directories (contracts/classification-inventory.md completeness rules); the gate exits 0.

## V-2 Public surface is unchanged

```sh
pnpm --filter @ocelle/elements run build
pnpm run gate:manifest
node gates/bin/test.ts --project elements-build   # elements-build project: pack/manifest-paths/build-output suites (vitest 5 --project passthrough); full-suite variant: pnpm run gate:unit-tests
```

Expected: every export specifier resolves from the packed tarball; each element import defines exactly its tag; the manifest regenerates byte-identically; every manifest path resolves to a shipped file (C-1, C-2).

## V-3 Test and Storybook equivalence

```sh
pnpm run gate:unit-tests          # all projects: unit/interaction, touch, node, build, browser, browser-file
pnpm run gate:storybook-build
pnpm run gate:visual -- --engine both --remove-docker-image
pnpm run gate:axe
```

Expected: the mapping test reconciles every pre-migration test against the candidate (C-3); story IDs/counts per the R-02 decision; visual regression green against the committed baselines with no re-capture (C-4); axe reports no serious/critical finding.

## V-4 The gate is non-vacuous

```sh
pnpm run gate:plants              # full plant run, incl. gates/plants/architecture/*
```

Expected: every `fail-*` architecture plant exits the gate non-zero naming its planted rule id; `pass-*` plants exit 0; all pre-existing plants keep their outcomes (C-5).

## V-5 Full quality gates on the candidate

```sh
pnpm run gate:typecheck && pnpm run gate:lint && pnpm run gate:style-lint && pnpm run gate:test-lint
pnpm run gate:csp && pnpm run gate:prefix && pnpm run gate:contrast && pnpm run gate:brand-rules
pnpm run gate:config-copies && pnpm run gate:pins && pnpm run gate:sandbox-paths
pnpm run gate:mutation -- --base 14bf265d54c1afe588ea3f30de6c8adb130f0120   # CI runs the sharded form
pnpm run gate:signoff -- --range 14bf265d54c1afe588ea3f30de6c8adb130f0120..HEAD
```

Expected: every gate exits 0 with unchanged thresholds (SC-008). Expensive gates (mutation, plants, visual, axe, browser) run in CI on the exact candidate SHA per the issue's resource rules; the local run is the focused subset.

## V-6 Strict CSP and offline

```sh
pnpm run gate:csp
```

Expected: built output runs under the constitution's CSP with no exception; the browser bundle imports nothing (C-1/C-5).