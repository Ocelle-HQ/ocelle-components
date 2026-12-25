# Contract — classification inventory and dependency graph

The inventory's format and completeness contract (FR-013, spec US1, SC-001). The inventory itself is research.md § R-03 (53 rows) plus § R-04 (the graph); this contract fixes what "complete" means and how it is machine-checked.

## Format

One entry per custom element:

| field | content |
|---|---|
| tag | the custom-element tag (directory name under `components/<layer>/`) |
| layer | `atoms` \| `molecules` \| `organisms` \| `templates` (exactly one; foundations are not layers) |
| directory | `packages/elements/src/components/<layer>/<tag>/` |
| owned | element implementation, `<tag>.styles.ts` per the plan's FR-003 applicability rule, component-owned tests/scenarios/helpers/fixtures and stories (PD-3); R-05's 13 single-owner shared modules land here; the per-element style outcome is recorded in the `style-applicability` field (SPEC-1-03) |
| shared-deps | the `src/shared/` modules it imports (direct) |
| element-deps | element→element edges with mechanism (R-04) and legitimacy (downward / documented same-layer) |
| entry-points | the package export specifier (`./ocelle-<tag>.js`) and the manifest module path (nested under PD-1) |
| rationale | required for ambiguous elements, compound-family members, same-layer edges (the R-03 table's rationale column) |
| style-applicability | `styled` \| `unstyled` — the per-element outcome of the plan's FR-003 rule (Lit `css` template present → `<tag>.styles.ts`), machine-checked (SPEC-1-03) |

## Completeness (both directions, machine-checked by a repository test)

1. **Inventory → tree**: every entry's directory exists and contains its implementation declaring exactly that tag; no `components/<layer>/<tag>/` directory exists that the inventory does not list.
2. **Tree → inventory**: every element module under `src/components/` is listed; every legacy flat `src/ocelle-*.ts` is gone.
3. **Manifest reconciliation**: the inventory's tag set equals the manifest's declaration tag set (53 = 53 at the pinned base); every entry's entry-point specifier exists in `package.json` exports.
4. **Graph reconciliation**: every element→element edge in the source (static, side-effect, template-tag) appears in the inventory with its legitimacy — R-04's 18-unique-pair list is the authoritative edge set; every documented same-layer edge has a registry entry (ARCH-4).
5. **Count invariant**: the mission's records state 53 (derived from the pinned base: 53 manifest modules = 53 unique tags = 53 element sources, 1:1 verified 2026-12-23); any drift between the pinned derivation and the candidate's pre-migration tree is a blocking finding, not a silent recount.

## Ambiguity register

R-03 records the rationale for every judgment call (card, fact/metric, pill-tag attachment, action-row, disclosure, workflow-lane, workflow-board vs templates, scroller). A reviewer may challenge any entry; a changed classification is a design change and reopens the plan gate (not a task-local fix).