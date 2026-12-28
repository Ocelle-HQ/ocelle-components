# Quickstart: validating the co-location migration

How a reviewer proves the mission end to end. All commands run from the repository root at the candidate
commit; the baseline is `d59b3e45` on `workflow/design-evidence-and-execution-review`.

## 1. Structure

```sh
# every element lives in its layer directory; no ocelle-*.ts remains in src/ root
ls packages/elements/src/components/*/ocelle-*/ocelle-*.ts | wc -l   # expect 53
ls packages/elements/src/ocelle-*.ts 2>/dev/null | wc -l             # expect 0
ls packages/elements/src/shared/                                      # multi-owner modules (R-9)
```

## 2. Architecture gate (red-first proof)

```sh
pnpm run gate:architecture          # exit 0 on the migrated tree
pnpm run gate:plants                # all 10 architecture plants fire/pass as designed
                                   # (8 rule violations + valid control + error control) (FR-015)
```

A plant that stops firing (e.g. after a rule loosening) fails `gate:plants` — the gate cannot go vacuous.

## 3. Published contracts (P1–P8, contracts/preservation.md)

```sh
pnpm run gate:manifest              # manifest regenerated; byte-identical to committed (P3)
node -e "const p=require('./packages/elements/package.json');console.log(Object.keys(p.exports).length)"  # expect 56 (P2: . + 53 + browser + manifest)
pnpm --filter @ocelle/elements run build   # tsc + relayout + vite browser build (R-1)
# packed package file list = base file set + the sanctioned per-element styles emissions (P1):
pnpm --filter @ocelle/elements run manifest
```

The CI probe receipts (run URL, tested SHA, assertions, exit codes) for P1/P2/P4/P5/P7/P12 live in
`contracts/probe-evidence/` and `design-assurance.json`.

## 4. Tests keep their environments (P7)

```sh
pnpm run gate:typecheck && pnpm run gate:lint && pnpm run gate:test-lint
pnpm run gate:unit-tests            # full suite; shard plan identity diff vs base shows moves only;
                                   # the committed (project, file) inventory-equivalence check (elements-node
                                   # unit test) runs in every migration phase (R-7), so a dropped, skipped or
                                   # re-pathed test fails immediately (SC-006)
pnpm run gate:mutation -- --base d59b3e4522d0992802f75085d20fd26534e5475f   # selection + kills (P12)
```

Touch rows still run in `elements-touch` (`vitest.config.ts` patterns, R-3): a moved `*.touch.test.ts` must
not appear in the `elements` project's inventory.

## 5. Storybook identity (P5/P6/P9)

```sh
pnpm run gate:storybook-build       # build succeeds; index ids pinned (R-4)
pnpm run gate:visual                # byte-compare against the 904 committed baselines (P6)
pnpm run gate:axe                   # accessibility unchanged (P9)
```

Story ids in `storybook/dist/index.json` equal the baseline key set exactly; titles regrouped by layer.

## 6. Untouched surfaces (P10/P11)

```sh
git diff --stat d59b3e45..HEAD -- packages/tokens packages/styles   # empty (P10)
git diff --name-only d59b3e45..HEAD -- specs/ ops/ triage/         # only this feature's directory + new records (P11)
```

## 7. Governance

- Constitution amendment proposal (FR-026) attached to the PR for operator review; the migration phases
  themselves are checked against constitution 1.3.1 (plan.md Constitution Check).
- Compatibility statement in the PR body: P1–P12 results, probe receipts, proof limits of the architecture
  gate (contracts/architecture.md § Proof limits), and the classification inventory with rationales
  (data-model.md, finalized as the migration inventory in the tasks phase).