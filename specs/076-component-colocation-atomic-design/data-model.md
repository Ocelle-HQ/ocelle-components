# Phase 1 Data Model: Component Co-location

Entities and invariants for the migration. All paths repository-relative at the pinned tree;
line anchors in `research.md` R-01..R-13.

## ComponentPlacement

| Field | Type | Meaning |
|---|---|---|
| tag | string | custom-element tag, `ocelle-<short>` (53 values, unchanged set) |
| short | string | tag without prefix (directory name) |
| layer | `atoms\|molecules\|organisms\|templates` | R-01 assignment |
| dir | path | `src/components/<layer>/<short>/` |
| elementFile | path | `<dir>ocelle-<short>.ts` — implementation + guarded `define()` |
| stylesFile | path \| null | `<dir>ocelle-<short>.styles.ts` — the moved declarations, exactly the ones that move (the `css` literal(s); for pill-tag additionally `interactiveStyles` + the constructed-sheet side effect), with the byte-exact `@ocelle-styles-record` header; staged-flatten reconstructs the element module exactly from it (PLAN-ARCHITECTURE-2-001), so it is never staged; null for the unstyled element (`ocelle-form-input`) |
| barrel | path | `<dir>index.ts` — declared public boundary |
| privateModules | path[] | helper modules owned by this component (R-07 single-importer rule) |
| publicExports | string[] | names re-exported by the barrel = the root barrel's export names for the tag **union** the names other components import through the barrel (`setContextSidebarCompact`, `setNavItemPresentation`, `Row` at base — exported `@internal` in the element modules, absent from the root barrel; PLAN-ARCHITECTURE-2-002); committed home `architecture.json` `placements[<tag>].publicExports` (PLAN-TESTABILITY-1-006); the preserved invariant is the root barrel's own name set (53 classes + 17 type names), not the union over placements |

**Invariants**: one placement per tag; layer ∈ the four values; barrel exports exactly
`publicExports` (no side effects beyond the element module's own `define()`);
`elementFile` basename == tag + `.ts`; basenames are unique across the **staged/shipped module
set** (element files, private helpers, shared modules, root `index.ts`, `browser.ts` —
barrels/tests/scenarios/fixtures/stories are never staged and are excluded; shipped-name
uniqueness, R-03/R-10, PLAN-ARCHITECTURE-1-004). Directory name = `<short>` per the recorded
interpretation (R-01/PLAN-ARCHITECTURE-1-005): the tag stays authoritative and the
prefix-stripped derivation is bijective.

## LayerRegistry (`packages/elements/architecture.json`)

| Field | Type | Meaning |
|---|---|---|
| layerOrder | array | `["templates","organisms","molecules","atoms"]` — index = depth; lower index = higher layer |
| placements | object | per tag: `{layer, publicExports}` — the committed home of ComponentPlacement (PLAN-TESTABILITY-1-006); the decidable source for the gate's `placement`/`barrel-missing` rules; `publicExports` derived from the root barrel's export lines plus the documented cross-component barrel imports (the root barrel's own name set is the preserved invariant, verified by `test/build/build.test.ts` root-index assertions — not the union over placements; PLAN-ARCHITECTURE-2-002) |
| sameLayer | edge[] | documented same-layer edges `{from, to, reason}` (seeds: app-shell→context-sidebar, app-shell→top-bar, nav-item→tooltip, pill-tag→tooltip) |
| skipLayer | edge[] | documented skip-layer edges (seeds: app-shell→nav-item, workflow-canvas→workflow-node, top-bar→brand-mark, top-bar→icon) |
| sharedBoundaries | edge[] | documented shared→component **element-module** side-effect edges (seed: overlay→ocelle-icon — no barrel exists at base; PLAN-FRESH-2-003) |

**Invariant**: every non-intra-component edge in the resolved import graph is either
downward-adjacent, or listed here; the gate fails on any undocumented edge (R-02). No
upward-exception list exists (FR-008 is absolute, R-02). The registry data is committed in W1;
the gate binary that reads it lands in W8 (R-08/R-10).

## DependencyEdge

| Field | Meaning |
|---|---|
| from / to | resolved source paths (component, shared module, or barrel) |
| kind | `intra` \| `sibling-barrel` \| `shared` \| `shared-to-shared` \| `root-barrel` \| `shared-to-component` \| `browser-entry` (`shared-to-shared` — e.g. form-control→live — is classification-only: no layer rule, no registry requirement; PLAN-ARCHITECTURE-2-003) |
| layerDelta | `to.layer - from.layer` in `layerOrder` (0 = same; **positive = downward; negative = upward** — PLAN-CORRECTNESS-1-006); defined **only for placed↔placed edges** (both endpoints placed component files); edges incident to shared modules, the root barrel or the browser entry carry no layerDelta (PLAN-ARCHITECTURE-2-003) |
| documented | true when listed in LayerRegistry |

**Invariants**: no cycles (static SCC over resolved edges is a single DAG); `kind=sibling-barrel`
requires `layerDelta ≥ 0` or `documented` (placed↔placed scope); `kind=shared-to-component`
requires `documented`;
DOM slot content never produces an edge (proof limit, R-02).

## ShippedMapping

| Field | Meaning |
|---|---|
| source | nested source path, e.g. `src/components/atoms/button/ocelle-button.ts`, `src/shared/control.ts`, `src/components/atoms/button/button-description.ts` |
| staged | flat build-tree path: `src/<basename>` (staging transform, R-03) |
| shipped | `dist/<basename>.js` (basename rule; identical to today's mapping for today's tree) |

**Invariant**: basenames are unique across the staged/shipped module set (the `source`s above;
barrels, tests, scenarios, fixtures and stories are never staged); extracted styles files are
never staged either (exact-reconstruction inlining — R-13; PLAN-ARCHITECTURE-2-001); the
mapping is total over staged files; every staged module's `.js`/`.d.ts` content is
byte-identical pre/post migration, and each `.map` keeps the base `names`/`mappings`/
`sourcesContent` with `sources` resolving to real nested source paths (P-1/P-2a/P-2b,
PLAN-FRESH-1-008).

## TestClassification

| Field | Meaning |
|---|---|
| file | current path (261 `.test.ts` under `packages/elements` **plus the 63 `test/scenarios/` bodies** — PLAN-FRESH-3-004) |
| owner | `element:<tag>` \| `shared-infra` \| `package-artifact` |
| project | today's vitest project (`elements`, `elements-touch`, `elements-node`, `elements-build`, `elements-browser`, `elements-browser-file`) — `n/a` for scenario-body rows (reconciled outside the plan join) |
| environment | browser/chromium, browser/touch, node, node+chromium-CSP, node+chromium-file |
| target | co-located path + suffix after migration, or `stay` |
| wave | scheduled move wave (`W4`..`W7`) or `stay` — drives the per-wave strictness of `check-test-inventory.ts <inventory> <plan> <wave>` (PLAN-FRESH-2-002) |

**Invariants (R-05/R-09)**: rows are keyed on **full paths** — three dual-basename touch pairs
(`harness`, `data-table`, `tooltip`) exist at both top level and `test/browser/` and route to
two projects each (PLAN-TESTABILITY-1-001); every file has exactly one row; `(project,
environment)` after migration == today for every test row (scenario-body rows carry project
`n/a`); the entry suffix `.entry.test.ts` routes
to `elements` unchanged (52 element-owned files in two naming families; `entry-root` stays);
the post-move `globTestSpecifications` identity (`[project, file]`,
`gates/bin/test-shards.ts:30-31`) joined against the committed inventory's test rows shows only
the intended relocations (scenario-body rows reconcile outside this join), and every relocated
file's project+environment is unchanged. Exact
join semantics (PLAN-FRESH-2-002, test-classification.md §Reconciliation): scope = the six
elements projects; join key = `file` ∪ `target`; undiscovered rows and extra scoped plan
entries (outside the committed mission-added allowlist) exit 1; target-absence strictness
applies only to rows scheduled for the current wave. The inventory extends to the 63
`test/scenarios/` bodies (owner via the single-clear-owner test + target: the 30 single-owner
bodies co-locate as body-qualified `<body>.scenarios.ts` — corrected census 2026-12-29
(round 7), enumerated at research R-05/R-08, W4:9/W5:17/W6:1/W7:3; the other 33 stay — 19
cross-component/multi-consumer element bodies incl. button and link + 14 non-element scenario
infrastructure files incl. layout; PLAN-FRESH-3-004, PLAN-FRESH-7-001/003,
PLAN-ARCHITECTURE-7-001),
and those relocations are reconciled **outside** the vitest plan join (tree existence of
`file`/`target` + a move-set entry per scheduled body; the undiscovered rule applies to test
rows only — PLAN-ARCHITECTURE-8-001).

## StoryIdentity

| Field | Meaning |
|---|---|
| title / name | CSF title + story name — **verbatim unchanged** |
| id | `slug(title)--slug(name)` — unchanged ⇒ baselines (`<id>.<theme>.png`), a11y-exception keys, hard-coded ID tests unchanged |
| location | `storybook/stories/<file>` (non-element) or `src/components/<layer>/<short>/<file>` (element-owned, R-06) |

**Invariant**: built `index.json` story-ID set and order-affecting titles are identical
pre/post migration (452 stories; P-4/P-5 evidence).

## ManifestModule (public surface, unchanged)

53 modules, paths `dist/ocelle-<short>.js`, one `custom-element-definition` export each,
`inheritedFrom` rewritten to nearest origin, `IconName` expanded — byte-identical regeneration
is the acceptance invariant (R-04).

## ArchitectureFinding (gate output)

| Field | Meaning |
|---|---|
| rule | `placement\|barrel-missing\|private-import\|upward-dependency\|undocumented-edge\|cycle\|duplicate-basename\|registry-missing` |
| location | `<path>` or `<path>#<key>` (keyed locations per plant-runner convention) |
| message | one line; gate wire format `<location>: architecture: <rule>: <message>` |

## ProbeEvidence

| Field | Meaning |
|---|---|
| probe | P-1, P-2a, P-2b, P-3..P-5 (research.md register) |
| assumption | the high-risk assumption it bounds |
| method | executable method at the same pin (1010cd62) |
| result / receipts | observed output; CI run ID + SHA + URL when CI-backed |
| limitations | what the probe does **not** prove; stop conditions it feeds |