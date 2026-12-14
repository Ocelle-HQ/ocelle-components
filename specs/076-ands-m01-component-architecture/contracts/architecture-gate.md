# Contract: `gate:architecture`

Follows the repository gate CLI contract (specs/001-repository-foundation/contracts/gate-cli.md, gates/README.md).

## Invocation

`pnpm run gate:architecture` from the repository root; every run accepts `--root <dir>`. Exit contract:

| Exit | Meaning |
|---|---|
| 0 | checked, no findings — one summary line |
| 1 | findings — one line per finding `<location>: architecture: <rule>: <message>`, then a summary |
| 2 | could not run — missing/unreadable/unparsable inventory or source, invalid configuration |

## Rules and findings

| Rule | id | Checks | Finding message names |
|---|---|---|---|
| R1 | `placement` | component-owned files live inside `src/components/<layer>/<tag>/`; shared modules inside `src/shared/`; no orphan component-specific file; Storybook composition stories that are not elements may stay in the Storybook workspace | the offending path and its required home |
| R2 | `private-import` | no component imports another component's private module (anything other than the target's barrel `index.ts`) | importer, target, resolved path |
| R3 | `layer-direction` | every implementation/registration edge flows downward or skips levels; atoms never import higher layers | source tag, target tag, their layers |
| R4 | `cycle` | no directed cycle among components (including via shared modules) | the cycle's member tags in order |
| R5 | `undeclared-edge` | every cross-component edge is declared in the inventory with kind + justification; same-layer edges always require declaration | the edge and the missing/insufficient declaration |
| R6 | `shared-boundary` | `src/shared/**` imports no component; shared modules are not used to route an upward dependency | the importing shared path and the component target |
| R7 | `barrel` | each component barrel's export set equals its CEM-declared class plus the frozen pre-migration export-surface baseline's public members (`architecture/public-api-baseline.json`, R-05) | the barrel path and the differing member names |
| R8 | `inventory` | `architecture/inventory.json` is complete and consistent: every exported element exactly once, every tracked source file owned, layers match directory placement, generated data matches the tree (stale inventory is a finding) | the missing/duplicate/stale record |

## Plants (gates/plants/architecture/, repo-tree form)

One violation plant per rule (`fail-placement`, `fail-private-import`, `fail-layer-direction`, `fail-cycle`, `fail-undeclared-edge`, `fail-shared-boundary`, `fail-barrel`, `fail-inventory-stale`), one error plant (`error-missing-inventory` → exit 2 — the plants job requires a fail, a pass and an error plant for every gate directory) and pass controls: `pass-repository` (the valid migrated repository, zero exemptions — it presupposes the known conflicts, R-03, are resolved through their scheduled escalations: the overlay→icon edge and the three component→component `@internal` member imports) and `pass-shared-usage` (a component importing shared modules and a declared same-layer compound-family edge are accepted). The plants job runs every plant through the gate on a temporary repository built from the plant plus the repository's own configuration; `gates/lib/plant-repo.ts` copies `packages/elements/src` and must also copy `packages/elements/architecture` (element files), or the gate exits 2 (missing inventory) on every plant. Inventory consistency: a plant run rewrites files the inventory records (`owned`, `imports`), so each plant fixture carries an inventory regenerated for the planted tree, and each fail plant expects exactly its own rule's findings — no extra stale-inventory finding.

## Registry coordination

The same PR adds: the `gates/gates.json` entry (18 → 19 entries; id `architecture`, check "Architecture"), the `gates/lib/registry.ts` fr020 list entry, the `ci.yml` Architecture job, the `specs/001-repository-foundation/contracts/ci-checks.md` rows ("Gate IDs: 18" → 19, "Required check names: 19" → 20), and the `gates/README.md` row. The plants gate enforces `gates.json` ↔ `ci.yml` ↔ `ci-checks.md` ↔ the registry fr020 list as one set; the README row is documentation the plants gate does not read. Adding "Architecture" to the branch-protection required checks on `main` is the operator's landing action for the 20th required check name; until then the job runs on the PR like every other check.

## What the gate does not prove

Static imports, re-exports, side-effect imports and declared composition edges. Runtime-only composition, dynamic tag creation and host-provided behaviour remain the browser suites' and review's responsibility (issue #151 requires this documentation; the README row states it).