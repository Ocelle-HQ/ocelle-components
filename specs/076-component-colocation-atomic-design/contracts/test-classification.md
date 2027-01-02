# Contract: test classification and vitest routing

## Suffix → project → environment map (R-05)

Co-located tests under `src/components/<layer>/<short>/` are classified by filename suffix; the
suffix determines the vitest project and therefore the execution environment, which must
equal today's:

| suffix | project | environment | today's equivalent |
|---|---|---|---|
| (none) `.test.ts` | `elements` | browser/chromium (`vitest.config.ts:198-201`) | `test/*.test.ts` top-level |
| `.entry.test.ts` | `elements` | browser/chromium (`vitest.config.ts:198-201`) | top-level `test/entry-*.test.ts` — 52 element-owned files in two families (9 `entry-ocelle-*`, 43 `entry-<short>`); variant suffixes kept (`ocelle-card-order.entry.test.ts`, `ocelle-card-order-reverse.entry.test.ts` — never collapsed, FR-006/FR-021; PLAN-FRESH-3-001); `entry-root.test.ts` stays (PLAN-TESTABILITY-1-002) |
| `.touch.test.ts` | `elements-touch` | browser/chromium + `hasTouch` (`:217-222`) | `test/*.touch.test.ts` top-level |
| `.touch.csp.test.ts` | `elements-browser` | node + Chromium on strict-CSP fixture pages (`:256-260`) — the elements-touch include does not match the compound name while `**/*.csp.test.ts` does, so routing silently preserves today's elements-browser; this row makes that normative (a map-faithful `.touch.test.ts` name would route to elements-touch ≠ today, FR-021) | `test/browser/*.touch.test.ts` — 2 scheduled moves: `tooltip.touch.csp.test.ts` (W5/T024), `data-table.touch.csp.test.ts` (W6/T027); the third (`harness.touch.test.ts`) stays (PLAN-FRESH-9-001) |
| `.csp.test.ts` | `elements-browser` | node + Chromium on strict-CSP fixture pages (`:256-260`) | `test/browser/*.test.ts` |
| `.node.test.ts` | `elements-node` | node (`:234`) | `test/node/*.test.ts` |
| `.build.test.ts` | `elements-build` | node, serial (`:244-248`) | `test/build/*.test.ts` |
| `.file.test.ts` | `elements-browser-file` | node + Chromium `--allow-file-access-from-files` (`:268-272`) | `test/browser-file/*.test.ts` |

## Glob changes (same wave as the moves they govern)

- `elements` include stays `packages/elements/**/*.test.ts` (recursive — picks up co-located
  `.test.ts` **and `.entry.test.ts`** automatically; `elementExcluded` (`vitest.config.ts:132-134`)
  does exclude the `test/node/`, `test/build/`, `test/browser/`, `test/browser-file/` dirs, and
  the top-level touch exclusion is the elements project's own extra exclude entry (`:200`) —
  the co-located suffixes are in neither list, so no new exclude is needed for entry tests
  (PLAN-FRESH-2-006)); its exclude list gains
  `packages/elements/src/components/**/*.touch.test.ts`, `**/*.csp.test.ts`, `**/*.node.test.ts`,
  `**/*.build.test.ts`, `**/*.file.test.ts` (co-located suffixed tests are excluded from the
  default browser project). `.entry.test.ts` is **not** excluded — it stays in `elements`.
- `elements-touch` include gains `packages/elements/src/components/**/*.touch.test.ts`;
  its include is otherwise top-level `test/*.touch.test.ts` only (`:218`) and its exclude is
  `elementExcluded` (`:219`), which **does** match `test/` subdirectories — today's routing is
  preserved exactly, riding on the directory-shaped **includes**, not on the excludes
  (PLAN-FRESH-2-006): the 7 top-level `test/*.touch.test.ts` stay in `elements-touch`, and the
  3 `test/browser/*.touch.test.ts` stay in `elements-browser` (`vitest.config.ts:200,218,258`).
  Both `harness.touch.test.ts` copies exist (`test/harness.touch.test.ts` and
  `test/browser/harness.touch.test.ts`, as do `data-table` and `tooltip`): three
  dual-basename pairs route the same basename to two projects each, so every inventory and
  reconciliation keys on **full paths**, never basenames (PLAN-TESTABILITY-1-001).
- `elements-node` / `elements-build` / `elements-browser` / `elements-browser-file` includes
  gain the corresponding component-dir suffix pattern.
- `gates/lib/test-evidence.ts:141-154` `measuredSeconds` keys updated for every relocated
  exact `[project, file]` string (shard-weight honesty; no gate depends on it).
- `test/browser/global-setup.ts` (7 hardcoded paths) and `test/browser/serve.ts` updated for
  moved element-owned fixtures; shared fixture paths untouched.
- `eslint.test.config.ts:20` files gain `**/*.scenarios.ts` and
  `packages/elements/src/components/**/fixtures/**/*.ts` (test-lint coverage for co-located
  test-only helpers; strengthening).
- Mutation scope (`gates/lib/mutation/ranges.ts:27-41`): co-located scenarios under
  `src/components/` stay in scope and are judged by their consuming tests. Relocated
  element-owned **fixtures** whose only consumers are mutation-excluded projects are excluded
  from the mutation scope pathspecs in the wave that first relocates a fixture (W5) — a
  targeted exclusion of test infrastructure whose consumers (`elements-browser` /
  `elements-browser-file`) never run under any mutation configuration, **not** a blanket
  exclusion of moved files (PLAN-TESTABILITY-1-005). Verified case:
  `test/browser/fixtures/anchored-popover.ts` (sole consumer `test/browser/global-setup.ts:107`).
  `test/fixtures/list-detail-controls.ts` stays in scope — `test/list-detail.test.ts:3`
  imports it, that test runs in the `elements` project under the elements mutation
  configuration, and its specifier is rewritten with the move, preserving coverage.

## Staying put

`test/harness/`, shared browser suites (plants, frames, driver*, scrollbar, live-capture,
link-subpixel, harness*), the three staying-body-consuming browser suites
overflow-region-block, overlay-entry-toggle and selection-icon-names (PLAN-FRESH-8-004),
`commands*`, `exports`, `consumers`, `chromium`, `entry-root`,
`in-process`, `live*`, `test/node/` + `test/build/` package-artifact tests, `scenarios/`
bodies that are **not** single-owner (33 at the pin — corrected census 2026-12-29, round 7:
tooltip is a mover, PLAN-FRESH-7-001; the 19 cross-component/multi-consumer element bodies —
button (button+metric+pill-tag×3+status-indicator), link (action-row+button+pill-tag), board,
section-header, status-indicator, pill-tag, data-table, drawer, dialog, form-input,
form-select, form-twins, icon, lane, notice, notice-matrix, overflow-block, scroller,
workflow-node — plus the 14 non-element scenario infrastructure files: driver,
driver-additions, driver-commands, driver-recorders, harness, harness-scenarios,
harness-status, layout (8 same-dir importers), probe, frames, consumers, slot,
selection-icon-names, overlay-entry-toggle-witness),
`fixtures/` shared pages. Single-owner scenario bodies (30 at the pin — full enumeration at
research R-05/R-08) do **not** stay: they co-locate as body-qualified `<body>.scenarios.ts`
per FR-005's single-clear-owner test — `scenarios/card.ts` (card tests only) → card's
directory as `card.scenarios.ts` (W5) and `scenarios/busy.ts` (button tests only) → button's
directory as `busy.scenarios.ts` (W4) are two of the 30 (PLAN-FRESH-3-004,
PLAN-ARCHITECTURE-7-001).

## Reconciliation proof (R-09) — executable, not a bare plan diff

- W1 commits the pre-move inventory as JSON at
  `specs/076-component-colocation-atomic-design/inventory/test-classification.json`
  (TestClassification rows keyed on full paths: file, owner, project, environment, target,
  suffix, scheduled move wave — three dual-basename touch pairs make basename keys ambiguous —
  plus a committed mission-added allowlist, e.g. W2's `flatten.test.ts`; PLAN-FRESH-2-002;
  the inventory extends to the 63 `test/scenarios/` bodies with owner + target + each moving
  body's own outgoing-specifier rewrites (corrected census 2026-12-29, round 7: 30 single-owner
  movers per research R-05/R-08, 33 stays — see §Staying put); those non-`.test.ts`
  relocations are reconciled **outside** the vitest plan join — tree existence of `file`/`target`
  plus a move-set entry per scheduled body, the undiscovered rule applying to test rows only
  (the carve-out below) — PLAN-FRESH-3-004, PLAN-FRESH-7-003/004, PLAN-ARCHITECTURE-8-001).
- Reconciliation script: `packages/elements/scripts/check-test-inventory.ts` (no root
  `scripts/` dir exists; the elements package already owns `scripts/manifest.ts`), with a
  red-first unit test at `packages/elements/test/node/check-test-inventory.test.ts`.
  Run at **every wave gate** (quickstart §3):
  1. `node gates/bin/test-shards.ts plan <plan> <count>` — the repo's own inventory primitive
     (identity `[project, file]`, `gates/bin/test-shards.ts:30-31`; the earlier citation to
     `gates/lib/test-evidence.ts:30-33` named the `TestRun` interface, not the identity);
  2. `node packages/elements/scripts/check-test-inventory.ts <inventory> <plan> <wave>` —
     exact exit-1 semantics (PLAN-FRESH-2-002): **scope** = the six elements projects
     (`elements`, `elements-touch`, `elements-node`, `elements-build`, `elements-browser`,
     `elements-browser-file`); plan entries from the other nine projects are out of scope and
     never fail the check; **join key** = inventory `file` ∪ `target` (full paths); a row is
     satisfied by a plan entry matching its `file` (move not yet scheduled) or its `target`
     (move scheduled for ≤ `<wave>`); **undiscovered**: a row whose `file` and `target` are
     both absent from the scoped plan exits 1; **extra plan entries** inside scope exit 1
  unless on the committed mission-added allowlist; **per-wave strictness**: target-absence
  applies only to rows scheduled for the current wave, later-wave rows are judged on `file`;
  **scenario-body rows** (the 63 bodies) are reconciled **outside** the plan join — vitest
  includes are `*.test.ts`-shaped, so a body can never match a plan `file`/`target` (project
  n/a): a row is satisfied by tree existence of its `file` (move not yet scheduled) or of its
  `target` at ≤ `<wave>` (move scheduled); every scheduled body must carry a move-set entry;
  the undiscovered rule applies to test rows only (PLAN-ARCHITECTURE-8-001).
- Every relocation maps to the same `(project, environment)`; the check contains no lost,
  duplicated, or re-environmented test.
- Red condition: any unclassified file, any environment change, any undiscovered file, any
  extra scoped plan entry outside the allowlist.
- The primitive alone is not sufficient as the proof (PLAN-TESTABILITY-1-003): the join
  against the committed inventory is the executable check. The semantics are pinned by the
  red-first unit test `packages/elements/test/node/check-test-inventory.test.ts` with the
  five cases PLAN-FRESH-2-002 names: lost file, re-environmented file, extra plan entry,
  mission-added file, intermediate wave — plus a scenario-body row whose scheduled target is
  absent from the move set (PLAN-ARCHITECTURE-8-001).