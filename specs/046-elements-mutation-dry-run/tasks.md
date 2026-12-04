# Tasks: Reduce repeated elements mutation dry runs

The repository is already initialized. Both phases use the pinned toolchain and the normal story evidence scripts. Each phase records its own baseline and test-first replay.

## Phase 1: User Story 1 — Get the required mutation verdict sooner

**Goal** Evaluate optional compaction that preserves the full control and supports a measured decision about adoption.

**Independent test** The original two shards and their compatible pair have the same exact entries, effective changed ranges, complete mutant inventory and verdict. Invalid evidence and deliberately seeded failures cannot pass.

- [X] T001 [P] [US1] Write planner red tests for the stable compatible pair, no possible pair, unchanged mixed/default jobs, duplicate paths, entry and changed-line limits, original cuts and exact ordered selectors. Prerequisites none. Writes `gates/test/mutation-shards.test.ts`.
- [X] T002 [P] [US1] Write evidence red tests for gaps and effective argument derivation, out-of-range raw mutants, stale and incomplete hosted metadata, duplicates, coverage witnesses missing despite matching statuses, isolated-pair timing, omitted parallel evidence work and exact-repeat-only savings. Add a bounded real Stryker case with an intentionally surviving mutant, and assert matching exit 1 and mutant identity from the standard and compacted processes. Prerequisites none. Writes `gates/test/mutation-compact-shadow.test.ts`, `gates/test/mutation-split.test.ts`, and `gates/test/integration/mutation.test.ts`.
- [X] T003 [US1] Implement bounded compaction of compatible standard element-only shards and expose it only to the advisory evaluation. Validate exact entries and resolve expected effective arguments separately, preserving all old default flags, limits and config choices. Prerequisites T001, T002. Writes `gates/lib/mutation/shards.ts` and `gates/bin/mutation.ts`.
- [X] T004 [US1] Implement the comparison and independently validated arm receipts. Check raw report containment before filtering, exact selectors/arguments, authoritative hosted attempt and job identity, witnessed test coverage, complete stable mutant identity/status and expected exit outcome, and report advisory versus promotion evidence separately. Prerequisites T002, T003. Writes `gates/bin/mutation-compact-shadow.ts`, `gates/lib/mutation/report.ts`, and `gates/bin/mutation.ts`.
- [X] T005 [US1] Wire an opt-in same-repository advisory workflow with pinned source and runtime, full controls, scoped credential-free sample execution, exact metadata for the comparison, and artifact inventories. Keep the required mutation plan unchanged. Derive and record the historical #55 range or its traceable current equivalent and pre-enumerate its complete expected arm and job identities for at least two independent matched hosted attempts. Reconcile all expected conclusions and elapsed times, including failed, cancelled and missing jobs, with GitHub job metadata. Prerequisite T004. Writes `.github/workflows/mutation-compact-shadow.yml`.
- [X] T006 [US1] Record sample selection, pinned runtime, seeded survivor and coverage-witness validation, focused checks, Plants, and the hosted comparison procedure. Record the #55 hosted attempt receipts and the 1.5× timing margin on the slowest complete passing required job when every expected job passed. Mark unavailable measurements pending. Account for the full first-use eligibility cost before required promotion, and leave #40 and #55 open unless their independently reviewed conditions are satisfied. Prerequisites T003–T005. Writes `gates/README.md`, `specs/046-elements-mutation-dry-run/verification.md`, and phase 1 evidence under `specs/046-elements-mutation-dry-run/reviews/phase-1/`.

## Phase 2: User Story 2 — Identify initial test failures from CI logs

**Goal** Distinguish reliable initial-run timing and failure causes while retaining current mutation exit behavior.

**Independent test** Use process fixtures for actual Stryker baseline failure and a short deadline. Assert distinct diagnostics and unchanged blocking outcomes.

- [ ] T007 [US2] Write red cases for per-configuration valid timings, confirmed failure and deadline, malformed and ambiguous records, misleading forwarded text, and unchanged blocking outcomes in both bounded real processes. Prerequisites phase 1 integration. Writes `gates/test/mutation-split.test.ts`, `gates/test/integration/mutation.test.ts`, and `gates/test/fixtures/stryker/dry-run-failed.output.txt` where a representative pinned log needs extending.
- [ ] T008 [US2] Implement the pinned normalized logger record attribution, measured initial timing and exact effective deadline reporting while keeping report classification authoritative. Prerequisite T007. Writes `gates/bin/mutation.ts` and `gates/lib/mutation/report.ts`.
- [ ] T009 [US2] Verify both real-process cases, full focused coverage, affected Plants and the finished run records. Document the diagnostic contract and the disposition of #38. Prerequisites T007, T008. Writes `gates/README.md`, `specs/007-mutation-gate-strictness/contracts/mutation-output.md`, `specs/046-elements-mutation-dry-run/verification.md`, and phase 2 evidence under `specs/046-elements-mutation-dry-run/reviews/phase-2/`.

## Dependencies and parallel work

The phase 1 planner and evidence test drafts can be written on separate worktrees, then combined into one red commit. Their implementation shares the gate entry point and is sequential. Phase 2 shares the entry point, report module and tests with phase 1, so it starts from the reviewed phase 1 revision.

## Delivery

Land advisory comparison tooling and diagnostic reporting after review and required CI. A separately reviewed, test-first promotion may change required selection only after exact first-use eligibility, parity and cost are independently demonstrated.
