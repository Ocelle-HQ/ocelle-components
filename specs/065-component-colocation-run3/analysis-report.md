---
analyzed_at: 2026-12-28T17:10:41Z
head: 8b813a0f05c889b3b99ef9289db0667e9688a5e9
input_digest: c5c257697be2b4e009e39579eb843e49386b1a744e148fbdee6adcd4d61b3915
critical: 0
high: 0
medium: 3
low: 1
coverage: 100
---

# Specification Analysis Report — 065-component-colocation-run3

Cross-artifact analysis of spec.md, plan.md, tasks.md, research.md, data-model.md, contracts/,
quickstart.md, execution-contract.json and design-assurance.json after the tasks stage
(`/speckit-analyze` steps 1–7 + 9; no extension hooks registered — `hooks: {}`).

## Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| A1 | Duplication | MEDIUM | design-assurance.json RISK-008 vs RISK-005; research.md R-16 | RISK-008 ("Rules A1–A8 are expressible with the typescript 6.0.3 compiler API plus node:fs/node:path only") restates the narrowed RISK-005 claim, which R-16 records as the updated design assumption with a passed CI probe. RISK-008 carries no probe and no status, leaving two assumptions for one claim. | Drop RISK-008 or mark it superseded by RISK-005/R-16 in design-assurance.json. |
| I1 | Inconsistency | MEDIUM | tasks.md T033 vs T014/T019/T024/T029; research.md R-7 phase (3) | T033 (Phase 7) says "Co-locate the 45 element-titled stories", but the wave tasks T014/T019/T024/T029 and R-7 phase (3) already co-locate each element's owned `<tag>.stories.ts` with the element during Phases 3–6. Phase 7's actual scope per R-4/R-7 phase (4) is retitle-by-layer + pin explicit ids + nav roles for the 9 composition stories. The contract's T033 `establishes: storybook-layer-titles` matches the retitle reading, so only the T033 wording drifts. | Reword T033 (and any checkpoint prose repeating it) to "retitle the 45 element-titled stories by layer and pin their explicit ids" — no file moves in Phase 7. |
| I2 | Inconsistency | MEDIUM | research.md R-15/R-17; tasks.md Phases 3–6; execution-contract.json `writes` | R-15 names six files that go red when elements move (`gates/bin/mutation-compact-shadow.ts`, `gates/test/manifest.test.ts`, `gates/test/plant-repo.test.ts`, `gates/test/test-evidence.test.ts`, `gates/test/mutation-compact-cli.test.ts`, `storybook/test/integration/elements-stories.test.ts`) and R-17 requires the plant-copy exclusion in `gates/lib/plant-repo.ts`. Only the last has a task (T035). No task description or contract `writes` entry names the other five or `gates/lib/plant-repo.ts`; the obligations appear only as checkpoint-evidence prose ("same-wave R-15/R-17 gate-test re-pins and plant-tree exclusions recorded per the migration inventory"). The wave tasks' "gates green" requirement forces the work, but ownership is implicit. | Name the five re-pin files and the `plant-repo.ts` exclusion in the wave tasks (or T043's living-guidance scope) and add the paths to the corresponding contract `writes` entries. |
| I3 | Inconsistency | LOW | plan.md Project Structure tree; research.md heading order | plan.md describes research.md as "decisions R-1..R-12", but research.md now carries R-13..R-17 (probe/squad findings appended post-plan), and its headings run R-13, R-14, R-15, R-17, R-16, R-12 — out of numeric order. Content is complete and cross-referenced correctly. | Update the plan tree comment to "R-1..R-17" (or "R-1..R-12 + probe findings R-13..R-17") and reorder/annotate the research headings. |

No CRITICAL or HIGH findings: no constitution conflict, no duplicate/conflicting requirement, no
untestable acceptance criterion, no placeholder or unresolved marker in any artifact, and every
high-risk design assumption (RISK-001..005, RISK-009) carries a passed CI probe receipt under
`contracts/probe-evidence/`.

## Coverage Summary Table

Requirement keys: FR-001..FR-028 (spec.md) and SC-001..SC-008. Mapping from execution-contract.json
`covers` plus tasks.md task labels; all 36 keys have ≥1 task.

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T013, T018, T023, T028 | one directory per element per wave |
| FR-002 | Yes | T013, T018, T023, T028 | barrel `index.ts` public interface |
| FR-003 | Yes | T013, T018, T023, T028 | `<tag>.styles.ts` where owned (SPEC-1-01) |
| FR-004 | Yes | T014, T019, T024, T029 | co-located tests/scenarios/stories, env suffixes |
| FR-005 | Yes | T004, T016, T021, T026 | `src/shared/` placement per R-9 |
| FR-006 | Yes | T003, T014, T019, T024, T029 | shared locations kept; ownership map |
| FR-007 | Yes | T042 | tokens/styles untouched; quickstart §6 P10 diff |
| FR-008 | Yes | T002 | classification inventory (24+16+11+2=53) |
| FR-009 | Yes | T011, T015, T020, T025, T030 | downward edges; gate rule A3 |
| FR-010 | Yes | T011, T015, T020, T025, T030, T039 | same-layer justifications; rule A4 |
| FR-011 | Yes | T011 | dependency-analysis kinds + proof limits |
| FR-012 | Yes | T002, T015 | inventory + graph; escalation via R-6 |
| FR-013 | Yes | T033, T034 | layer titles, pinned ids, nav roles |
| FR-014 | Yes | T011, T038 | gate rules over A1–A8 |
| FR-015 | Yes | T011, T038, T040 | registry/plants shape; red-first; CI proof |
| FR-016 | Yes | T011, T039 | shared boundary; rule inputs |
| FR-017 | Yes | T042 | behavior/surface preservation |
| FR-018 | Yes | T031, T042 | root barrel + browser entry contracts |
| FR-019 | Yes | T007 | manifest dual-layout, byte-identical regen |
| FR-020 | Yes | T042 | CSP/offline/token-only/a11y preserved |
| FR-021 | Yes | T033, T036 | story ids/baselines vs T001 baseline |
| FR-022 | Yes | T010, T014, T019, T024, T029 | inventory-equivalence check per phase |
| FR-023 | Yes | T041, T042 | mutation after relocation, no exemptions |
| FR-024 | Yes | T008, T042 | tsconfig excludes; ship-surface preservation |
| FR-025 | Yes | T007, T008, T009, T043 | impact inventory (design-assurance) + doc updates |
| FR-026 | Yes | T044 | constitution amendment via `/speckit-constitution` |
| FR-027 | Yes | T043 | historical records immutable |
| FR-028 | Yes | T046 | workflow/gates/evidence obligations |
| SC-001 | Yes | T002 | 53 elements accounted for |
| SC-002 | Yes | T042 | zero public-surface delta |
| SC-003 | Yes | T040 | plants fire for intended reasons |
| SC-004 | Yes | T042 | all 19 gates green, no threshold changes |
| SC-005 | Yes | T036 | Storybook ids/counts/variants vs baseline |
| SC-006 | Yes | T002, T010, T017 | test-inventory baseline + per-phase check |
| SC-007 | Yes | T003, T016 | ownership decisions documented |
| SC-008 | Yes | T045 | compatibility statement; PR content |

Stories → phases: US1 cross-cutting (every phase's plants run; proven at T042) + T031; US2 → Phases
3–6 (T013/T014/T018/T019/T023/T024/T028/T029); US3 → Phases 3–6 (T015/T016/T020/T021/T025/T026/T030);
US4 → Phase 8 (T038–T041); US5 → Phase 7 (T033–T037) + Phase 9 (T043/T044/T045). All five stories map.

## Constitution Alignment Issues

None. plan.md's Constitution Check validates Principles I–VIII against the migration (framework-free
elements, token-only styling, accessibility, strict-CSP/offline, Storybook identity, consumer scope,
semver `none`, test-first non-vacuous) with no recorded violation; FR-026's amendment proposal follows
the prescribed process and does not weaken any MUST. Principle VIII is honored structurally: red-first
relayout unit test (T005), red gate plants before any element moves (T011), and the per-phase
inventory-equivalence check (T010).

## Unmapped Tasks

None. Every task T001–T046 maps to at least one FR/SC via the contract `covers` field or establishes a
fact consumed by a checkpoint, an assurance task (INV-001..015, IMP-001..027 — all 42 owners/verify
targets exist) or a phase gate. Contract task count (46), phases (1–9) and checkpoints (after T003,
T012, T017, T022, T027, T032, T037, T041, T046) match tasks.md exactly.

## Metrics

- Total Requirements: 36 (28 FR + 8 SC)
- Total Tasks: 46
- Coverage % (requirements with ≥1 task): 100
- Ambiguity Count: 0
- Duplication Count: 1 (A1)
- Critical Issues Count: 0

## Next Actions

No CRITICAL or HIGH findings — the design gate may proceed to the independent execution reviews
(`architectureReview: required`). Before or alongside those reviews, optionally fold the three MEDIUM
fixes (A1: drop/dedupe RISK-008; I1: reword T033; I2: name the R-15/R-17 files in wave tasks and
contract `writes`) and the LOW fix (I3: research.md reference/order) via the tasks-stage owner — the
analyst changes no artifact. No remediation is applied by this report.