---
analyzed_at: 2026-12-27T23:14:33Z
head: 191fe656d8f7586b3668924d07fc3d97d3b15253
input_digest: 8dd6c0ffce4deea3e9853806f02f681747741c86289bcc77991e4e60c918a454
critical: 0
high: 0
medium: 1
low: 1
coverage: 100
---

## Specification Analysis Report

Pass 2, replacing the pass-1 report (commit f2c5f14, head 9299090). Re-run after the operator-decision-8 remediation at 191fe65 (erratum E-1, re-pin ownership, protocol fix). Snapshot digest and head recorded in the frontmatter above; PD-1/2/3 remain binding and are not relitigated. The plan bundle (spec, plan, research, contracts) is byte-identical to 9299090 by design (decision 8) and was not re-analyzed for content drift.

### Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| F4 | Inconsistency | MEDIUM | tasks.md:38-41 (Errata E-1) and :214 (E-1 re-pin surface) vs tasks.md:65 (T004), :124 (lane d), :174 (shared-file protocol); reviews/execution/architecture-1.json (ARCH-002) + check-1.json (EXEC-002); packages/elements/test/node/manifest.test.ts:2297-2328 | The erratum cites the E-1 re-pin surface in `manifest.test.ts` with ranges that contradict both the verified execution receipts and the pinned file: it places the icon-exports literal at `:2309-2311` (actually 2307-2308; 2309-2311 is a closing brace, a blank line and the workflow-canvas `it(` opener) and calls the scenario-4 equality `:2297-2308` shape-agnostic (actually 2297-2304 — the cited no-re-pin range swallows the icon test at 2307-2308, which does need a re-pin). The task-facing texts (T004 row, lane d, protocol table) cite `:2307-2311`, which starts correctly and covers the icon test but stops before the workflow-canvas shared-module reference literal at 2326-2328 (`dist/workflow-canvas-types.js`, moved by T004). Receipts (563, 2297-2304, 2307-2308) match the file; the erratum and its :214 summary are the outliers. Impact: an implementer trusting the erratum ranges re-pins wrong lines and skips the icon literal, going red at T004's commit (caught by the green-at-commit rule); ownership (T004 + T009-T012, PD-1 id) and the contract writes are consistent, so no scope or coverage gap. | Correct the erratum and the :214 summary to the receipt-verified ranges (icon 2307-2308; scenario-4 2297-2304 shape-agnostic, no re-pin; workflow-canvas test 2311-2328 with the shared-module reference literal owned by T004 and the element-path literal by T011), and align the T004 row, lane d and protocol table to the same ranges. Tasks.md-only fold; the byte-identical plan bundle is untouched (decision 8). |
| F3 | Inconsistency | LOW | plan.md:29 (Scale/Scope) | Carried over from pass 1, unchanged: the test-file breakdown "561 test files repository-wide (261 under packages/elements — the subset that moves with components; 247 gates, 23 storybook)" sums to 531; the remaining 30 test files live under `packages/tokens/` (16) and `packages/styles/` (14) — 261 + 247 + 23 + 30 = 561. | No action: informational only, deliberately unchanged (approved plan.md; decision 8 keeps the bundle byte-identical). The migration-relevant 261 subset is correct, and FR-007 (tokens/styles untouched) is enforced by T019's diff-scope check, not by this count. Does not block implementation. |

### Requirement coverage (38/38)

Task IDs are the execution contract's `covers` mapping (source of truth).

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T009, T010, T011, T012, T015 | Per-layer component directories; T015 reconciles inventory ↔ tree ↔ manifest |
| FR-002 | Yes | T006 | Barrels are the public interface (contracts/barrel-api.md) |
| FR-003 | Yes | T009, T010, T011, T012, T017 | Styles move verbatim; T017 css-template equivalence check |
| FR-004 | Yes | T009, T010, T011, T012 | Owned tests co-located with environment suffixes |
| FR-005 | Yes | T004 | `src/shared/` home for the 23 shared modules |
| FR-006 | Yes | T004 | Shared ownership per the inventory (R-05) |
| FR-007 | Yes | T019 | tokens/styles untouched, proven by diff scope |
| FR-008 | Yes | T001 | One layer per element (24/14/14/1) |
| FR-009 | Yes | T003 | ARCH-3 downward direction |
| FR-010 | Yes | T003 | ARCH-4 same-layer registry |
| FR-011 | Yes | T003 | ARCH-7 shared boundary |
| FR-012 | Yes | T001, T003, T021 | Edge typing; modeled limits stated in gate output/README |
| FR-013 | Yes | T001, T015 | Inventory + graph with rationales; reconciliation test |
| FR-014 | Yes | T007, T009, T010, T011, T012, T017 | Glob re-point; re-title + `__id` pinning (PD-2) |
| FR-015 | Yes | T003 | Gate rules ARCH-1..ARCH-8 |
| FR-016 | Yes | T013 | 13 plants + registry/CI join (red-first proof rides on T002/T003) |
| FR-017 | Yes | T020 | MINOR amendment; operator-approval hand-back |
| FR-018 | Yes | T005, T006, T014 | Pinned 70-name root surface; packed registration |
| FR-019 | Yes | T014 | Entry points resolve on the packed candidate (PD-1 values re-pinned) |
| FR-020 | Yes | T008, T015 | Recursive manifest discovery; paths resolve against the packed list |
| FR-021 | Yes | T017, T019 | axe/visual; CSP + full gate sweep |
| FR-022 | Yes | T009, T010, T011, T012, T017 | Story ids/baselines byte-identical under PD-2 |
| FR-023 | Yes | T016 | Test/scenario/story mapping pre ↔ post migration |
| FR-024 | Yes | T018, T019 | No threshold/run-policy/coverage change; mutation re-pins with evidence |
| FR-025 | Yes | T007, T014 | Tests/stories/helpers never ship (build excludes; tarball proof) |
| FR-026 | Yes | T019 | Historical records immutable; no bulk rewrite of historical paths |
| FR-027 | Yes | T007, T008, T018 | Every path-resolving integration point re-pointed |
| FR-028 | Yes | T022 | PR package materials |
| FR-029 | Yes | T022 | Explicit compatibility statement |
| SC-001 | Yes | T015 | 53/53 elements in components, reconciled |
| SC-002 | Yes | T013 | Zero forbidden edges in the post-migration graph |
| SC-003 | Yes | T013 | Plants fail for the planted reason |
| SC-004 | Yes | T014 | 100% of entry points resolve on the packed candidate |
| SC-005 | Yes | T015 | Manifest declares all 53 with unchanged public contracts |
| SC-006 | Yes | T016 | Test mapping accounts for everything; exactly one vitest project per file |
| SC-007 | Yes | T017 | Storybook identity + visuals unchanged |
| SC-008 | Yes | T019 | Every active gate passes on the candidate |
| SC-009 | Yes | T020, T021 | Amendment approval; documentation/CHANGELOG |

### Detection-pass notes

- Evidence snapshot: `design-evidence.mjs snapshot … tasks` at head 191fe65 → digest `8dd6c0ff…454` (frontmatter). Worktree clean before and after; no pnpm run performed.
- tasks.md ↔ execution-contract.json: 22/22 ids, phases (1-5) and `dependsOn` edges agree exactly (T004→T003 and T008→T006 verified against the raw contract after a first-pass misread); lane table and shared-file protocol mirror the contract `writes` (spot-verified T003, T004, T007, T009, T011 rows, including the E-1 re-pin test files added to T004/T009-T012 writes and the `pd1-*-repins` establishes).
- Erratum E-1 (tasks.md:33-46) exists and supersedes the three approved "pack.test.ts is the only test whose assertions change" sentences (contracts/compatibility.md:13, research.md:7, former T014) with the verified re-pin surface; re-pin ownership (T004 + T009-T012, each re-pin recorded with the PD-1 decision id) and T014's non-exclusive packed-tarball proof are consistent across erratum, T004 row, lane d, protocol table and contract.
- ARCH-003 protocol fix landed: the shared-file protocol attributes the repository-root `package.json` (`gate:architecture` script key only) to T003 (tasks.md:154), matching contract T003 writes.
- Coverage: the spec defines exactly 38 requirements (FR-001..FR-029, SC-001..SC-009); the contract's `covers` inverts to all 38 with no dangling or duplicate keys → 100%.
- Observation (not a finding): T002's `covers` is empty — the red gate-test task carries no FR directly (T003 carries FR-009..FR-012/FR-015); the coverage invariant is requirement → task and is unaffected.
- Cited re-pin surfaces verified against the pinned tree: pack.test.ts:49-53 ✓, build-output.test.ts:27 ✓ (exact), readme.test.ts:823-825 ✓ and :1088 ✓, manifest.test.ts:563 ✓ (exact, `dist/ocelle-anchored-popover.js` module-path literal); the manifest icon/scenario-4 ranges are F4.
- Constitution: no conflict — T020 proposes a MINOR amendment with an explicit operator-approval hand-back; no gate threshold or existing principle changes. No CRITICAL/HIGH findings.
- F3 carried over from pass 1 (informational, unchanged by design per decision 8).

## Next Actions

1. Orchestrator: fold the F4 citation correction into tasks.md (erratum E-1, :214 summary, T004 row, lane d, protocol table) before implementation starts — a tasks.md-only edit that does not touch the plan bundle.
2. F3: no action (informational, adjudicated in pass 1).
3. No spec, plan or constitution blockers: with F4 folded, the artifact set is ready for implementation under the existing PD-1/2/3 bindings.
