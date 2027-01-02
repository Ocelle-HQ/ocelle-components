# Quickstart: verifying the component co-location migration

Runbook for implementers and reviewers. Repo-relative paths; run from the repository root.
Pinned toolchain: Node 26.13.0 (`.node-version`), pnpm 12.16.1 (`packageManager`).

## 0. Setup (once)

```sh
pnpm install --frozen-lockfile        # setup:online (package.json)
pnpm exec playwright install chromium # browser suites
```

## 1. Baseline evidence (before any move)

```sh
pnpm --filter "./packages/elements" run build   # dist/ as-is (build script lives in the package, not the root)
pnpm --filter "./packages/elements" run manifest # regenerate manifest (compare, do not commit)
git status --porcelain                          # record tree state
node gates/bin/test-shards.ts plan /tmp/baseline-plan.json 6  # vitest inventory via the repo primitive (R-09); 6 = the CI shard count (ci.yml:58)
pnpm run gate:storybook-build                   # story index: 452 stories
```

Record: dist file list + hashes for the **staged dist set** (the comparison scope —
PLAN-FRESH-1-008), `custom-elements.json` hash, story-ID list, vitest inventory. The §5
comparison uses this record — `dist/` is gitignored, so a `git diff` against it is vacuous
(PLAN-TESTABILITY-1-007).

## 2. Focused checks while migrating (cheap, local)

```sh
pnpm run gate:typecheck                        # tsc --noEmit (recursive include)
pnpm run gate:architecture                     # new gate: placement/edges/cycles (from W8 — registration deferred, R-08/R-10)
node packages/elements/scripts/flatten-for-build.ts && pnpm exec tsc -p packages/elements/tsconfig.build.json
# compare the staged dist set against the baseline hashes recorded in §1
pnpm run gate:manifest                         # stale/no-description vs regenerated
pnpm exec vitest run --project elements-touch  # environment spot-check after glob waves
pnpm run gate:test-lint                        # co-located test helpers covered
```

## 3. Wave gate (per migration wave, before merge)

```sh
pnpm run gate:typecheck && pnpm run gate:lint && pnpm run gate:architecture   # architecture from W8 on
node packages/elements/scripts/manifest.ts && pnpm run gate:manifest
pnpm run gate:test-lint && pnpm run gate:prefix && pnpm run gate:config-copies && pnpm run gate:pins
# executable R-09 reconciliation, every wave gate: post-move plan joined against the committed inventory
node gates/bin/test-shards.ts plan /tmp/post-move-plan.json <count>
node packages/elements/scripts/check-test-inventory.ts \
  specs/076-component-colocation-atomic-design/inventory/test-classification.json /tmp/post-move-plan.json <wave>
# <wave> = the wave being gated (W4..W7); scope = the six elements projects; join key =
# inventory file ∪ target; extra scoped plan entries need the committed mission-added allowlist
# (PLAN-FRESH-2-002)
```

## 4. Full verification (CI, on the PR)

The PR's `ci.yml` run is the authority: all 19 gates (the 18 base gates + the W8 `architecture`
registration) incl. `visual` (904 story-themes, docker
+ podman), `axe` (904 runs), `mutation` (changed-line shards), `plants` (fail/pass/error per
gate, incl. the new `architecture` plants), `storybook-build`. No baseline updates are
permitted in this mission: a `visual` baseline diff = failure.

## 5. Compatibility statement evidence (W9)

```sh
pnpm --filter "./packages/elements" run build
# compare the rebuilt staged-dist file list + hashes against the §1 baseline record (the P-2b
# mechanism, migrated tree; PLAN-FRESH-2-004). Do NOT git-diff dist/: it is gitignored, so
# that check is vacuous (PLAN-TESTABILITY-1-007).
pnpm run gate:storybook-build                                 # rebuild Storybook on the migrated tree so the count below reads post-migration evidence — §1's build is the pre-migration baseline and reading it here would be vacuous (PLAN-TESTABILITY-1-007 class; PLAN-FRESH-4-004)
node -e 'const i=require("./storybook/dist/index.json");console.log(i.entries.filter(e=>e.type==="story").length)'  # 452 — post-migration build; cross-checks the §1 baseline record and §4's CI storybook-build run
```

Exported paths (`package.json` exports map), manifest bytes, story IDs, and test
environments are the four compatibility surfaces; each must show zero diff against the baseline
evidence from step 1.

## Stop conditions

- P-2a red (staging of the **unmigrated** tree not byte-identical) → W2 not merged (PLAN-FRESH-2-004).
- P-2b red (staged dist set on the migrated tree not byte-identical) → waves W4+ blocked; do not merge moves.
- P-4 shows no ID-preserving navigation mechanism → stop for operator decision (R-06.2).
- Any test inventory diff showing a lost/re-environmented test, or `check-test-inventory`
  exiting 1 → stop, fix classification.
- Any gate weakened (exclusion, disabled assertion, skipped plant) → reject; gates are not
  negotiation surfaces in this mission.