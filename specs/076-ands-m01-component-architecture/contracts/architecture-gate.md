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
| R7 | `barrel` | each component barrel's export set equals its CEM/package-declared public member set (R-05) | the barrel path and the differing member names |
| R8 | `inventory` | `architecture/inventory.json` is complete and consistent: every exported element exactly once, every tracked source file owned, layers match directory placement, generated data matches the tree (stale inventory is a finding) | the missing/duplicate/stale record |

## Plants (gates/plants/architecture/, repo-tree form)

One violation plant per rule (`fail-placement`, `fail-private-import`, `fail-layer-direction`, `fail-cycle`, `fail-undeclared-edge`, `fail-shared-boundary`, `fail-barrel`, `fail-inventory-stale`), each with exactly its expected findings; pass controls: `pass-repository` (the valid migrated repository, zero exemptions) and `pass-shared-usage` (a component importing shared modules and a declared same-layer compound-family edge are accepted). The plants job runs every plant through the gate on a temporary repository built from the plant plus the repository's own configuration.

## Registry coordination

The same PR adds: `gates/gates.json` entry (id `architecture`, check "Architecture"), `gates/lib/registry.ts` fr020 list, the `ci.yml` Architecture job, and the `gates/README.md` row. The plants gate verifies the three inputs stay one set. Adding "Architecture" to the branch-protection required checks on `main` is an operator action at landing; until then the job runs on the PR like every other check.

## What the gate does not prove

Static imports, re-exports, side-effect imports and declared composition edges. Runtime-only composition, dynamic tag creation and host-provided behaviour remain the browser suites' and review's responsibility (issue #151 requires this documentation; the README row states it).