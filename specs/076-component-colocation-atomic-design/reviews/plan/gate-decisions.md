# Operator decisions — plan stage (mission 076)

Recorded by the orchestrator from the operator's explicit answers (ask-form), 2026-12-29.
Operator id: `MOES-Media` (repo `git config ocelle.operator`).

## 1. Plan gate (workflow `review-plan`) — APPROVE

The operator approved the plan, its Constitution Check and the squad results, authorizing
tasks generation.

Squad summary at approval time (branch `feat/component-colocation-run4`, HEAD before fold):

- 6 squad rounds. The pinned workflow caps at 3 (`ocelle-plan-squad` `max_iterations: 3`);
  the operator pre-authorized rounds 4 and 5 individually, and further extra rounds in
  blanket form ("I authorize the next extra runs as well") after the round-3/4 closure
  deadlock (`plan-status --final`: "cap is not approval").
- 71 findings total; 59 confirmed (round-1 fork decisions by the operator, recorded in
  `reviews/plan/round-1/refute.md`: PLAN-A11Y-SECURITY-1-001 → (a) pinned devDep;
  PLAN-FRESH-1-004 → (a) amendment in mission scope; PLAN-ARCHITECTURE-1-002 → (a)
  styles extraction with staging inline), 2 refuted, 10 duplicates; every confirmed
  finding fixed and independently verified.
- Round 6 (fresh + architecture) returned complete zero-finding verdicts from both lenses;
  `plan-status --final` and `design-evidence.mjs assurance … --final` both exit 0
  (`ready:true`, `pending:[]`).
- Earlier operator decision on record: Storybook navigation freeze (2026-12-28) —
  research.md R-06.2, contracts/storybook-identity.md, design-assurance INV-005/IMP-013.

## 2. Amendment approval (SC-007 approved record at the design gate) — APPROVE

The operator approved the `constitution-amendment.md` proposal (Principle IX
"Component Co-location, Encapsulation and Atomic Design Boundaries", version 1.3.1 → 1.4.0
MINOR) as the design-gate approved record required by FR-025/US6/SC-007.

Adoption does NOT happen by this record: the `constitution.md` change lands only through the
prescribed flow (`/speckit-constitution` → own amendment PR → operator approval), tracked as a
Phase-2 governance item in tasks.md (PLAN-FRESH-3-008). W1–W9 carry this approved record only.

## 3. `<short>` naming ratification (execution review round 2 — EXEC-006 / analysis F1)

The operator **confirmed** (2026-12-29, ask-form answer "confirm", operator id `MOES-Media`):
the component-directory naming derivation `<short>` = the element tag minus the `ocelle-` prefix
(contracts/component-layout.md, data-model.md, the `packages/elements/architecture.json`
registry) is the intended reading of FR-002 ("named after its existing custom-element tag").
This ratification falls within the plan-gate approval of §1 (the approved plan artifacts carry
the derivation; this section makes it confirmable, as FR-028 requires, before any move wave
executes). Recorded by the orchestrator from the operator's explicit answer.

## 4. Design reopen — scenario-body census correction (execution review round 4 — check-4 EXEC-002 / ARCH-008 / REG-010)

The operator decided (2026-12-29, ask-form option b — design reopen, operator id `MOES-Media`;
recorded by the orchestrator): reopen the plan stage to correct the single-owner scenario-body
census before the execution stage continues.

**Census error.** The approved design enumerated two single-owner scenario bodies
(card→card W5, busy→button W4; stay: button, link — PLAN-FRESH-3-004). Round-4 evidence
(check-4 EXEC-002, mandatory HIGH; ≙ architecture-4 ARCH-008 ≙ regression-4 REG-010)
reproduced the defect: 27 single-owner bodies were neither relocated nor given a documented
stay decision. The normative rules (FR-005's single-clear-owner test, R-09's inventory-driven
classification) are correct; only the enumerations were wrong.

**Corrected scan (independent re-run, planner role, pinned tree `2f3dcb169`).** Repo-wide scan
of every tracked `.ts` file, resolving static + dynamic relative `.ts` import specifiers
(both `scenarios/<b>.ts` and same-dir `./<b>.ts` patterns) against the move-map: of the 63
`packages/elements/test/scenarios/` bodies, **29 are single-owner** (all consumers are tests of
one element; dual-basename touch pairs count as one owner) — W4 (9): brand-mark, busy→button,
empty-state, icon-set→icon, metric, ocelle-link→link, progress,
workflow-node-inspection→workflow-node, workflow-node-navigation→workflow-node; W5 (16):
action-row, card, code-block, copy-field, disclosure, event-timeline, evidence-chain, facts,
form-select-initial-submission→form-select, form-textarea, listbox, pill-tag-interactive→
pill-tag, pill-tag-truncation→pill-tag, row-states→action-row, segmented-choice, tabs; W6 (1):
list-detail; W7 (3): context-sidebar, page-header, personal-rail. **34 stay**: 20
cross-component/multi-consumer element bodies (button, link, board, section-header,
status-indicator, pill-tag, data-table, drawer, tooltip, dialog, form-input, form-select,
form-twins, icon, lane, notice, notice-matrix, overflow-block, scroller, workflow-node) + 14
non-element scenario infrastructure files (driver, driver-additions, driver-commands,
driver-recorders, harness, harness-scenarios, harness-status, layout — 8 same-dir importers,
probe, frames, consumers, slot, selection-icon-names, overlay-entry-toggle-witness). Confirms
the round-4 reviewer figures (29 single-owner incl. card+busy; layout stays via 8 importers;
the multi-consumer stay list).

**Note for re-review.** Three owners receive two single-owner bodies each (action-row:
action-row + row-states; pill-tag: pill-tag-interactive + pill-tag-truncation; workflow-node:
workflow-node-inspection + workflow-node-navigation) — the `<short>.scenarios.ts` co-location
naming needs body qualification for those; the W1 inventory (full-path keys) records each
body's target.

**Scope of this correction.** research.md R-05/R-08/R-09, data-model.md,
contracts/component-layout.md, contracts/test-classification.md — enumerations corrected to
the full census, inventory-driven, normative rules unchanged. spec.md (FR-005 is correct),
quickstart.md, design-assurance.json, architecture-gate.md, tasks.md, execution-contract.json
and all receipts are untouched here; the tasks/contract move-set extension follows as a
separate execution-stage remediation. Plan-squad re-review + re-approval follow this record.

**Correction note (2026-12-29 — plan-squad round 7; fixes PLAN-FRESH-7-001/003/004 +
PLAN-ARCHITECTURE-7-001; PLAN-FRESH-7-002 REFUTED — ocelle-link stays a W4 mover and slot
stays non-element infrastructure, no action owed).** This section's census figures are
corrected as follows: **30 single-owner / 33 stay** (W4: 9, W5: 17, W6: 1, W7: 3; stays =
19 cross-component/multi-consumer element bodies + 14 non-element scenario infrastructure
files) — tooltip is a mover (all 7 of its importers are tooltip-element tests: test/ +
test/browser/ dual pairs, no-popover, upgrade, upgrade-button-first; PLAN-FRESH-7-001).
Target naming is body-qualified `<body>.scenarios.ts` (entry-test precedent; dual-owner
bodies keep distinct qualified targets — workflow-node-inspection/-navigation (W4,
workflow-node), row-states (W5, action-row), pill-tag-interactive/-truncation (W5, pill-tag);
busy's target is `busy.scenarios.ts` in button's directory; basename uniqueness verified;
the contract's FR-006 proof carries the rule) (PLAN-ARCHITECTURE-7-001). The execution
artifacts are extended in this same correction (PLAN-FRESH-7-003): T002's inventory
instruction and the contract move set now carry all 30 bodies (28 new moves; every moved body
in its owning wave's write scope) — the deferral above is hooked, not dangling. The moved
bodies' own outgoing-specifier rewrite classes are documented as same-wave obligations
(research R-05 collateral + R-08, test-classification §Reconciliation): test-local
infrastructure imports (busy.ts:41-45, icon-set.ts:12-16 style) and the tokens/test expected
table — verified direct importers: 3 movers (metric.ts:29, pill-tag-interactive.ts,
pill-tag-truncation.ts); the round-7 lens figure of 17 counted every `tokens/test` mention
including comments (its own example scenarios/icon.ts:20 is a staying body; bare grep returns
28 files, actual importers 8); the depth shift for scenario files is +2 levels (3-level →
5-level), R-09's join is blind to specifier breakage — the root-project typecheck gate catches
broken relative specifiers with TS2307 (the elements project is run by no gate post-W2;
rationale restated at round 8 — PLAN-FRESH-8-001). Importer simulation re-run at the extended
move set: zero unowned
importers — mover bodies' importers are same-wave mover tests plus the staying file
link-subpixel.test.ts; test/browser/icon-set.test.ts was pulled into T020's write scope by the
extended simulation and is scheduled as a mover (icon-set.csp.test.ts in icon's directory —
PLAN-FRESH-8-004); test/icon-set.test.ts and
scenarios/icon.ts's icon-set mention are already owned / comment-only (no edge).

**Correction note (2026-12-29 — plan-squad round 8; fixes PLAN-FRESH-8-001/002/003/004 +
PLAN-ARCHITECTURE-8-001; PLAN-ARCHITECTURE-8-002 is a duplicate of FRESH-8-002;
PLAN-ARCHITECTURE-8-003 REFUTED — the contract writes of T020/T024/T027/T030 already name
eslint.test.config.ts, the tasks.md/R-08 prose omission is cosmetic).** (8-001) The
typecheck rationale above is restated: the wave gate runs the ROOT tsconfig
(`gates/bin/typecheck.ts:15-16` → `tsc -p tsconfig.json`, `include **/*.ts` — already contains
all 63 scenario bodies at the pin; probe `--listFiles`=63, exit 0); the mechanism catching
broken outgoing specifiers post-move is root-project **TS2307**, not the elements project
(`rootDir=src`, `include=["src"]` — run by no gate after W2: the build uses
`tsconfig.build.json`; a depth-exact replica errors TS6059 on the documented
`../../../../test/...` form). The verified +2-level shift half is unchanged. (8-002) Third
same-wave rewrite class documented (research R-05 collateral + R-08, test-classification,
T002/T020): `?raw` asset imports — brand-mark.ts:19-20 (W4, specs/005 SVG) and
personal-rail.ts:35-37 (W7, README.md?raw) — invisible to typecheck (vite/client
`declare module '*?raw'` matches any path; probe: broken path typechecks green), detection =
the wave's vitest run; personal-rail's unstated content dependency on the README T044 rewrites
recorded in R-12/T044 (US4-10 runs the `matchMedia("(width < Npx)")` orientation example;
readme.test.ts:476-477 pins the same fragment). (8-003) The tokens/src class: 4 of 13
importers are scenario bodies at +2, not +3 (code-block, empty-state, facts, progress —
three-level `../../../tokens/src/` → the same five-level form); caveat added to the R-05
bullet + R-08 + T020. (8-004) test/browser/icon-set.test.ts is scheduled as a mover
(icon-set.csp.test.ts in icon's directory, W4/T020 — the element-owned-moves rule; STAY_BROWSER
corrected in the contract generator); the three staying-body-consuming browser suites
(overflow-region-block, overlay-entry-toggle, selection-icon-names) are enumerated in
§Staying put; the "staying file" label above is corrected. (PLAN-ARCHITECTURE-8-001) R-09 join
mechanism: the 63 scenario-body rows are reconciled **outside** the vitest plan join (includes
are `*.test.ts`-shaped; identity `[project, file]`; project n/a) against tree existence + the
move set; T006 gains the scenario-row red case, T007's green wording is fixed, and the FR-005/
FR-006 negatives cite real mechanisms. Importer simulation re-run with the extended move set
(394 moves): zero unowned importers; W4 residual back to 19 (the icon-set browser suite is now
a mover importing the icon-set body in the same wave).

**Correction note (2026-12-30 — plan-squad round 10; fixes PLAN-ARCHITECTURE-10-002;
PLAN-ARCHITECTURE-10-001 REFUTED — the artifacts already handle the moved-tests' own-rewrite
class generally, so no census change).** The TS2307 detection statements above are scoped to
`.ts` specifiers: the two moved-test rows carrying wildcard-declared asset imports —
`test/link.test.ts:6` (`?url` woff2, W4/T020) and `test/personal-rail.test.ts:7`
(`rail-items.css?raw`, W7/T030), the only two non-`.ts` relative import targets across the full
261-test-file census (the original round-10 probe scanned the undefined 239-file subset — 175
top-level + 63 browser + 1 browser-file, excluding 10 node + 8 harness + 4 build; the
two-target claim was re-verified against the full 261 corpus at round 11) — typecheck
**green** when broken (vite/client.d.ts:249/254 `*?raw`/`*?url` wildcards
match any path; probe: root `tsc -p tsconfig.json --noEmit` exit 0 with the `?url` broken) and
are detected by the wave's vitest run only. Recorded in research R-05 collateral (detection
note) + T002/T020.