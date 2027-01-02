# Contract: architecture gate

Gate id `architecture`. Proves the committed source tree satisfies the Atomic-Design
placement and dependency contract. Follows the repo's gate conventions exactly
(`gates/lib/cli.ts` args/`--root`, `gates/lib/findings.ts` `emit`, exit 0/1/2).

## Module-graph scope

The gate's edge analysis and every rule operate on the **staged/shipped module set plus
the component barrels**: element files (`ocelle-<short>.ts`), component-private helpers,
component barrels (`index.ts` inside component directories — parsed as graph nodes;
their re-exports count as edges, so a sibling-barrel edge never ends at an unparsed
sink and barrel-mediated inter-component cycles, including the same-layer compound-family
cycles FR-009 requires the gate to reject, are visible to the SCC; equivalently,
sibling-barrel edges resolve transitively to the sibling element module;
PLAN-ARCHITECTURE-4-001), shared modules (`src/shared/`), the root `index.ts` and
`browser.ts` — everything except the barrels is the set the staging transform compiles
(build-mechanism.md §Pipeline: barrels are not staged). Co-located non-shipped files
(`*.test.ts`, `*.scenarios.ts`, `*.styles.ts`, `fixtures/`, `*.stories.ts` under
`src/components/`) are **excluded from the graph**: their imports (vitest, `test/`
drivers, `@storybook/html-vite`, the sibling styles module) produce no edges and no
rule fires on them — they are test/story infrastructure judged by the test suites and
the mutation gate, not by the shipped architecture (round-1 finding PLAN-FRESH-1-006);
the element→own-styles edge is intra-component and rule-free (PLAN-ARCHITECTURE-3-001).
One plant proves the
exclusion (a co-located test file with a finding-shaped import does not fail the gate).

## Input

- `packages/elements/src/**/*.ts` (recursive — including the component barrels
  `components/<layer>/<short>/index.ts`, which are graph nodes per §Module-graph scope),
  parsed with the TypeScript 6.0.3 compiler API (pinned devDependency; no new deps).
- `packages/elements/architecture.json` — the LayerRegistry (data-model.md): `layerOrder`,
  `placements` (per tag: `layer` + `publicExports` — the committed home of
  ComponentPlacement, making the placement and barrel-missing rules decidable against
  declared inputs; round-1 finding PLAN-TESTABILITY-1-006; `publicExports` = the root
  barrel's export names for the tag ∪ the names other components import through the barrel —
  `setContextSidebarCompact`, `setNavItemPresentation`, `Row` at base, absent from the root
  barrel; PLAN-ARCHITECTURE-2-002), `sameLayer`, `skipLayer`,
  `sharedBoundaries` exception list (documented shared→component **element-module**
  side-effect edges — seed overlay→ocelle-icon; PLAN-FRESH-2-003). The registry data is
  committed in W1 as inventory data; the gate binary that reads it lands in W8.

## Rules (one finding per violation; wire format `<location>: architecture: <rule>: <message>`)

| rule | condition | location |
|---|---|---|
| `registry-missing` | `architecture.json` absent or unparseable | `packages/elements/architecture.json` |
| `placement` | an element module (`ocelle-<short>.ts` with a `define()` call or custom-element class) is not at `src/components/<layer>/<short>/ocelle-<short>.ts`, or the short name (element basename minus the `ocelle-` prefix) ≠ directory name, or the directory's layer ≠ `placements[<tag>].layer` (the registry is keyed by the full tag `ocelle-<short>`; `<short>` = the data-model's `short` field — PLAN-FRESH-3-002) | the file |
| `barrel-missing` | a component directory has no `index.ts`, or its barrel re-exports anything beyond `placements[<tag>].publicExports`, or the barrel itself contains implementation | the directory's `index.ts` |
| `private-import` | any import resolving into another component's non-barrel files (shipped module set), exempting documented `sharedBoundaries` shared→component side-effect edges (PLAN-FRESH-2-003) | the importing file + specifier line |
| `upward-dependency` | resolved **placed↔placed** edge with `layerDelta < 0` (upward; `layerDelta = to.layer - from.layer` over `layerOrder`, **positive = downward**). Layer rules apply only to edges whose endpoints are both placed component files; edges incident to shared modules, the root barrel or the browser entry are classified by kind only and carry no layerDelta (PLAN-ARCHITECTURE-2-003). FR-008 is absolute: the registry carries no upward-exception list and no documented entry clears an upward edge | the importing file |
| `undocumented-edge` | placed↔placed same-layer or downward skip-layer edge, or shared→component side-effect edge, absent from the registry; shared→shared edges (e.g. form-control→live) are classified by kind only — no layer rule, no registry requirement (PLAN-ARCHITECTURE-2-003) | the importing file |
| `cycle` | edge participates in a static import cycle (SCC > 1 — barrels are graph nodes, so barrel-mediated cycles count; PLAN-ARCHITECTURE-4-001) | each file of the cycle |
| `duplicate-basename` | two files of the **staged/shipped module set** (element files, private helpers, shared modules, root `index.ts`, `browser.ts`) share a basename; component barrels, tests, scenarios, fixtures and stories are excluded — they are never staged (round-1 finding PLAN-ARCHITECTURE-1-004) | both files |

`export * from` and re-exports count as edges; type-only imports count (the graph is the
module graph). DOM slot content is never an edge (documented proof limit). Shipped-name
uniqueness is enforced over the same set by the staging transform's collision check and
by this rule, so the two checks cannot drift apart.

## Exit codes

0 = no findings; 1 = findings; 2 = cannot run (missing tree, unreadable registry, compiler
crash) — matching the repo's gate convention.

## Registration (six places) — deferred to W8

Registration is **deferred to W8**, the first wave whose tree is placement-conforming
(after the last move wave W7): the gate binary, the plants and every registration land in
W8, not W1 (round-1 finding PLAN-ARCHITECTURE-1-003 — the gate would otherwise be red on
every pre-move wave while each wave must merge gate-green).

1. `gates/gates.json` entry: `id: "architecture"`, `check` string = ci.yml job name,
   `command`, `plantCommand`, `plantForm: "repo-tree"`, `scope` text.
2. `.github/workflows/ci.yml` job named exactly as the `check` string (runs the gate command;
   SHA-pinned actions, `./.github/actions/setup`, `permissions: contents: read`).
3. `gates/lib/registry.ts` `fr020` list.
4. `specs/001-repository-foundation/contracts/ci-checks.md` row.
5. The `gates/test/integration/plants-robustness.test.ts:186` count pin
   (`{ others: 16, plants: 39 }` → `{ others: 17, plants: <39 + the architecture plant count> }`)
   — round-1 finding PLAN-FRESH-1-007; updated in the same wave (W8).
6. The root `package.json` `gate:architecture` script — the gates.json `command`
   convention (`pnpm run gate:<id>` on all 18 gates), the ci.yml invocation style and
   quickstart.md all run `pnpm run gate:<id>`; 18 `gate:*` scripts match the 18 gates.json
   ids at base (plus `gate:plants`). **No gate mechanically enforces places 5–6**
   (checkRegistry compares gates.json ids, ci.yml jobs and the fr020 list only;
   plants-robustness counts plant directories) — the W8 same-wave checklist must carry
   both explicitly (PLAN-FRESH-3-006). Places 1–4 are
   mechanically enforced by the registry check (`gates/lib/registry.ts:170-186` +
   `ci-checks-contract.ts:281`); place 5 by the plants-robustness test itself.

## Plants (`gates/plants/architecture/`)

`plantForm: repo-tree`; each plant overlays `tree/` on the configuration set and expects
keyed findings (`<path>#<key>`):

- fail cases (≥1 per rule): misplaced element; barrel with extra export (against
  `placements[<tag>].publicExports` from the committed registry); cross-component private
  import; upward edge; undocumented same-layer edge; two-file cycle (in the legal barrel
  form: each element imports the sibling's barrel — barrels are graph nodes, so the cycle
  is decidable; PLAN-ARCHITECTURE-4-001); duplicate basename
  (staged-set collision); missing registry.
- pass cases: a conforming nested fixture (the gate passes on the migrated real tree); a
  co-located `*.test.ts` whose imports would be findings if counted, which the gate must
  ignore (module-graph-scope exclusion, PLAN-FRESH-1-006); the documented `sharedBoundaries`
  seed case — a shared module side-effect-importing a component element module → no finding
  (PLAN-FRESH-2-003).
- error case: malformed `architecture.json` → exit 2.

Plants must not contain sandbox-path-matching lines (`gates/lib/sandbox-paths.ts:16`) and
must not add dependencies (pins gate).

## Non-goals

The gate does not enforce the constitution amendment itself, does not analyse runtime slot
usage, does not classify non-shipped test/scenario/fixture/story/styles files (excluded from
the graph), and does not replace the manifest gate (module-surface correctness stays with
`manifest`). Proof limit recorded alongside the slot limit (PLAN-ARCHITECTURE-3-001): imports
resolving into **any** component's styles file produce no finding — a cross-component import of
another component's `*.styles.ts` (an FR-010 private-implementation leak) is invisible to the
gate because styles files are neither staged nor shipped; test-lint/mutation keep judging the
files that import them.