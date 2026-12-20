# Contract: CI checks (FR-020)

Workflow `.github/workflows/ci.yml`, trigger `pull_request`, every action pinned by commit SHA. One job per row; the
job name is the check name.

Security (research.md R-16):

- top-level `permissions: contents: read`, and no other permission at workflow or job level;
- every `actions/checkout` step sets `persist-credentials: false`;
- no job references a secret (`secrets.*`), including `GITHUB_TOKEN` beyond checkout's own use.

## Required checks

Gate IDs: 19
Required check names: 20

| Check | Job id | Job runs | Checkout and limits |
| --- | --- | --- | --- |
| Typecheck | `typecheck` | `pnpm run gate:typecheck` | |
| Code lint | `lint` | `pnpm run gate:lint` | |
| Style lint | `style-lint` | `pnpm run gate:style-lint` | |
| Unit tests | `unit-tests` | verdict job `unit-tests`: checks helper results, downloads the inventory and shard reports, and runs `node gates/bin/test-shards.ts verify "$RUNNER_TEMP/unit-test-plan.json" "$RUNNER_TEMP/unit-test-results" "${args[@]}"`, passing the full-suite report when comparison is requested | |
| Test lint | `test-lint` | `pnpm run gate:test-lint` | |
| Mutation testing | `mutation` | verdict job `mutation`: `needs: [mutation-plan, mutation-shard]`, `if: always()`; passes only when `mutation-plan` succeeded and `mutation-shard` succeeded, or was skipped because the plan had zero shards (research.md R-08) | |
| Content security | `csp` | `pnpm --filter "./packages/*" -r build && pnpm run gate:csp` | |
| Prefix | `prefix` | `pnpm -r build && pnpm run gate:prefix` | |
| Story config copies | `config-copies` | `pnpm run gate:config-copies` | |
| Install and pins | `pins` | `pnpm run gate:pins` | |
| Sign-off | `signoff` | `pnpm run gate:signoff -- --range ${{ github.event.pull_request.base.sha }}..${{ github.event.pull_request.head.sha }}` | `fetch-depth: 0` |
| Contrast | `contrast` | `pnpm run gate:contrast` (job id `contrast`; since 002) | |
| Brand rules | `brand-rules` | `pnpm run gate:brand-rules` (job id `brand-rules`; since 002) | |
| Custom-elements manifest | `manifest` | `pnpm run gate:manifest` (job id `manifest`; since 005) | |
| Storybook build | `storybook-build` | `pnpm run gate:storybook-build` (job id `storybook-build`; since 006) | |
| Visual regression | `visual` | `pnpm run gate:visual -- --engine both --remove-docker-image` (job id `visual`; since 006); then the pin record step, uploaded as the artifact `pin-record`, and on failure the artifact `visual` (`storybook/.visual/`) (006 contracts/gates.md § The registry) | |
| Accessibility | `axe` | `pnpm run gate:axe` (job id `axe`; since 006) | |
| Sandbox paths | `sandbox-paths` | `pnpm run gate:sandbox-paths` (job id `sandbox-paths`; since op 023); binary files are skipped by content alone, so no `.gitattributes` exempts a file (op 023 operator round 4) | |
| Architecture | `architecture` | `pnpm run gate:architecture` (job id `architecture`; since 076) | |
| Plants | `plants` | verdict job `plants`: `needs: [plants-plan, plants-shard]`, `if: always()`; downloads every `plant-shard-*` artifact into `storybook/.visual/plant-shards/` (`actions/download-artifact` pinned by SHA, `merge-multiple`) and runs `pnpm run gate:plants -- --verdict storybook/.visual/plant-shards` (since 006; 006 contracts/gates.md § The registry) | |

## Helper jobs

The Unit tests and Mutation testing helpers are declared as `helperJobs` in `gates/gates.json`. The Plants helpers
are declared as `plantHelperJobs` in `gates/lib/registry.ts`. The ruleset requires the verdict jobs.

| Job id | Runs | Checkout and limits |
| --- | --- | --- |
| `unit-tests-plan` | Runs `node gates/bin/test-shards.ts plan "$RUNNER_TEMP/unit-test-plan.json" 6`, outputs the shard indices, and uploads `unit-test-plan` | |
| `unit-tests-shard` | Runs the matrix from `unit-tests-plan` with `fail-fast: false`. Downloads `unit-test-plan`, runs `node gates/bin/test-shards.ts run "$RUNNER_TEMP/unit-test-plan.json" "$SHARD" "$RUNNER_TEMP/result.json"`, and always uploads `unit-test-shard-<index>` | |
| `unit-tests-full` | Runs `pnpm run gate:unit-tests --reporter=./gates/reporters/unit-test-inventory.ts`, writes `OCELLE_TEST_REPORT`, and always uploads `unit-test-full` | Same-repository pull requests with the `<!-- verify-unit-test-parity -->` marker only |
| `mutation-plan` | `pnpm run gate:mutation -- --base ${{ github.event.pull_request.base.sha }} --plan`; outputs the shards (the JSON array on stdout, unchanged; the cut count `--plan` writes to stderr only reaches the job log, research.md R-08) | `fetch-depth: 0` |
| `mutation-shard` | matrix over the plan's shards, skipped when there are none: `pnpm run gate:mutation -- --base ${{ github.event.pull_request.base.sha }} --files <the shard's files>`, the shard's `files` value passed unchanged (its comma-separated entries, `path` or `path:start-end`, research.md R-08) | `fetch-depth: 0`; `timeout-minutes: 10` per shard, or 75 for a shard with a `packages/elements/src/` entry (op 015, 2026-11-15; FR-013 amendment; mission 010 operator rounds 6 and 8, 2026-11-18), or 40 for a shard with a `gates/` entry (mission 076 phase 8 round 2, 2026-12-20) |
| `plants-plan` | `pnpm --silent run gate:plants -- --plan`, the shard numbers as the job output `shards` (since 006) | |
| `plants-shard` | matrix `shard: ${{ fromJSON(needs.plants-plan.outputs.shards) }}`, `fail-fast: false`; `df -h /`; the toolset removal step with `df -h /`; `pnpm run gate:plants -- --shard "$SHARD"` with `SHARD` from the matrix and `OCELLE_VISUAL_ENGINE=both`; `df -h /` always; uploads `plant-shard-<k>` (`storybook/.visual/plant-shards/<k>.json`) always and `plants-<k>` (`storybook/.visual/plants/`) on failure (since 006) | |

## Workflow setup and ruleset

Every job: checkout (`persist-credentials: false`), Node and pnpm from the pins, restore (never save) the pnpm store
and Playwright cache, `pnpm run setup:online`.

Cache warming (research.md R-16; operator decision, plan squad round 3): a second workflow,
`.github/workflows/cache.yml`, trigger `push` to `main`, top-level `permissions: contents: read`, checkout with
`persist-credentials: false`, no secret, every action pinned by commit SHA. One job: Node and pnpm from the pins,
`pnpm run setup:online`, then save the pnpm store under a key from the hash of `pnpm-lock.yaml` and the Playwright
browser cache under a key from the pinned Playwright version, the keys `ci.yml` restores. Pull requests can restore
caches saved on their base branch, so after the first run on `main` every pull request starts with both caches.
It is not a gate, reports no check that the ruleset requires, and the registry check does not read it.

Plants checks the current required rows and their job names against `gates/gates.json` and the CI workflow. The gate ID
count excludes Plants, and the required check count includes it. Plants also compares the gate IDs with `fr020` in
`gates/lib/registry.ts` and verifies that each declared helper is documented and exists in the workflow.

Required checks: a ruleset (or branch protection) on `main` requires the nineteen check names of the first table. The
operator configures it in the feature verification (plan.md § Verification); `gates/README.md` lists the same
nineteen names. The registry check cannot stop one pull request from removing a gate from `ci.yml`, `gates.json` and
`registry.ts` together; the ruleset does, since the removed check then never reports.

## Historical notes

Mission 002 (specs/002-design-tokens, note of 2026-11-04, landing review L1-02 of PR #19): 002 FR-020 added the
`Contrast` and `Brand rules` checks, so the first table has fourteen rows (it had twelve). The ruleset on `main` must
add the two check names `Contrast` and `Brand rules`; until the operator does so, neither gate blocks a merge
(`gates/README.md` § Required checks on `main`).

Mission 005 (specs/005-icons-brand-mark, note of 2026-11-12, landing review L1-01 of PR #26, operator round OP2-01):
005 FR-009 added the `Custom-elements manifest` check, so the first table has fifteen rows. The ruleset on `main` must
add the check name `Custom-elements manifest`; until the operator does so, the gate does not block a merge
(`gates/README.md` § Required checks on `main`).

Mission 006 (specs/006-storybook-workbench, note of 2026-11-13, landing review L1-01 of PR #24, operator round
`reviews/phase-5/round-2.md` O2-02): 006 FR-020 added the `Storybook build`, `Visual regression` and `Accessibility`
checks, so the first table has eighteen rows. The ruleset on `main` must add the three check names `Storybook build`,
`Visual regression` and `Accessibility`; until the operator does so, none of the three gates blocks a merge
(`gates/README.md` § Required checks on `main`).

Op 023 (ops/023-public-repo-hygiene, note of 2026-11-20, #60): op 023 added the `Sandbox paths` check, so the first
table has nineteen rows. The ruleset on `main` must add the check name `Sandbox paths`; until the operator does so,
the gate does not block a merge (`gates/README.md` § Required checks on `main`).
