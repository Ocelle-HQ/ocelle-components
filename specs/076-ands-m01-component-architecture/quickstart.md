# Quickstart: validating the ANDS M01 migration

Runnable proof that the migration delivered the spec. Prerequisites: pinned Node/pnpm (`pnpm install --frozen-lockfile`, `playwright install chromium` per `setup:online`), docker or podman for the visual container.

## 1. The architecture gate is real

```sh
pnpm run gate:architecture            # exit 0 on the migrated repository, no exemptions
pnpm run gate:plants                  # every architecture plant fails for exactly its expected findings; pass controls accepted
```

Expected: plants job reports `architecture` plants detected (fail, error and pass kinds); the gates.json/ci.yml/ci-checks.md/registry sets agree (the README row is documentation).

## 2. Nothing public changed

```sh
pnpm run gate:manifest                # committed custom-elements.json matches generation; module paths resolve to shipped files
pnpm --filter @ocelle/elements run build && node -e "…exports/entry comparison…"   # packed package: every ./ocelle-<tag>.js entry, dist/index.js, dist/browser/ocelle-elements.js and declarations present at the pre-migration paths
node -e "…forced-colours preservation…"   # extract each element module's `@media (forced-colors: active)` block set before and after the migration and compare per module — the mechanical FR-015 check for the ~12 element modules and shared control/form-control/overlay/overflow-region that no forced-colours scenario drives
pnpm run gate:typecheck && pnpm run gate:lint && pnpm run gate:style-lint && pnpm run gate:test-lint
```

Expected: manifest gate green; a before/after comparison of the packed `dist/` file list and export map shows only the intended moves (element modules at the same `dist/<tag>.js` stems, shared modules at their pre-migration flat paths); the forced-colours block sets are identical per module; static gates green.

## 3. Behaviour and pixels are unchanged

```sh
pnpm run gate:unit-tests              # same test inventory, every execution environment
pnpm run gate:csp && pnpm run gate:prefix && pnpm run gate:contrast && pnpm run gate:brand-rules
pnpm run gate:storybook-build         # story ID set, counts and variants identical to the baseline index
pnpm run gate:visual -- --engine both --remove-docker-image   # passes against the existing committed baselines, no refresh
pnpm run gate:axe
```

Expected: visual regression passes byte-for-byte against baselines committed before the migration; `git status` shows no baseline file touched.

## 4. Mutation still catches moved code

```sh
pnpm run gate:mutation -- --base <reconciled-base-sha>   # 587e2c3b9 post-#145; f99bd33fc is triage-time evidence only (IR-005)
```

Expected: changed-line selection accounts for relocations; the `gates/plants/mutation/` rename-delta plant (base/head rename delta) proves moved-file detection permanently; representative plants on moved files fail for the right reason; no survivor in new or changed code without a recorded equivalent-mutant reason (#40/#55 timing limits respected).

## 5. The full required suite and the record

```sh
pnpm run gate:pins && pnpm run gate:config-copies && pnpm run gate:sandbox-paths && pnpm run gate:signoff -- --range <base>..HEAD
```

Then the PR carries: migration inventory, architecture decisions, before/after API/test/story evidence, gate receipts, the constitutional amendment (Principle IX, 1.4.0), unresolved findings and the explicit compatibility statement — and says the operator merges.

## Negative checks (must fail)

- Delete a component directory's `index.ts` export of a public type → `gate:architecture` R7 finding (the type is in the frozen declaration-surface baseline, so R7 fires).
- Add an atom importing a molecule → R3 finding.
- Mark a baseline "updated" after a visual diff → `gate:visual` `differs` (baselines are committed pre-migration; any refresh is a review finding).