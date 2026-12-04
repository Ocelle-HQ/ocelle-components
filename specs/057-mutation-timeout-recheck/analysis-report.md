---
analyzed_at: 2026-12-04T05:40:27Z
head: 2417bc75ab1656e318414864c90255f7b443ff65
critical: 0
high: 4
medium: 1
low: 0
coverage: 100
---

## Specification Analysis Report

| ID | Category | Severity | Locations | Summary | Recommendation |
| --- | --- | --- | --- | --- | --- |
| G1 | Coverage | HIGH | [FR-006 to FR-008](spec.md#functional-requirements), [Phase 2 design](plan.md#phase-2--review-promotion-and-compose-the-required-verdict), [T020 to T023](tasks.md#phase-2-user-story-2--use-verified-retries-to-decide-the-required-mutation-verdict-p2) | T021 keeps candidate wiring apart from live promotion, T022 calls for exercising the promoted route before the decision, and T023 assigns the policy edits and final checks. No task owns the live route change after approval or identifies how the pre-approval rehearsal stays isolated from it. | Make the T022 execution a disposable rehearsal through the real candidate gate and aggregate. Assign the single integration owner the live gate and workflow activation after the independent decision. Bind activation to the reviewed inputs and verify the final hosted checks and policy on that revision. Route material changes back through qualification and review. |
| G2 | Coverage | HIGH | [FR-002](spec.md#functional-requirements), [Phase 1 design](plan.md#phase-1--prove-exact-isolation-and-bounded-execution-in-shadow), [process witness](quickstart.md#check-isolation-and-completion), [T002 to T006 and T009](tasks.md#setup-and-test-first-foundation) | T009 asks for concurrent same-scope originals after the test-only checkpoint. T002 and T005 leave out the normal-entry process-barrier case with reversed completion. A serial receipt check can pass while the later-finishing sibling replaces or misattributes the earlier original's evidence. | Add the normal-entry test to T005 before T006. Overlap the two actual report writers with a process barrier, give them distinct valid outcomes and finish in reverse launch order. Assert each execution consumes its own complete evidence and both original blockers survive. |
| G3 | Coverage | HIGH | [FR-005 and FR-007](spec.md#functional-requirements), [protected outcome contract](contracts/mutation-recheck-evidence.md#original-and-retry-evidence), [T005, T006 and T010](tasks.md#setup-and-test-first-foundation) | T005 calls for a positive pending evaluation and a delayed reply with a known in-time `Survived`. Neither isolates loss or uncertainty of protected evaluator state at the deadline. A fallback that infers pending from the live worker or missing reply can pass the existing controls and give false repeat credit. | In the pinned Node and Chromium witnesses, preserve actual branch execution, the wall timer win and receipt disposition while withholding or making deadline ordering of the protected evaluator observation unresolved. At T006 prove unavailable evidence, no repeat credit and preservation of the ordinary result through the real gate. Retain those assertions in T010's feasibility judgment. |
| G4 | Coverage | HIGH | [SC-004](spec.md#measurable-outcomes), [caller contract](contracts/mutation-recheck-evidence.md#deadline-and-caller-evidence), [T018, T019 and T021](tasks.md#phase-2-user-story-2--use-verified-retries-to-decide-the-required-mutation-verdict-p2) | T018 tests wrong planner and shard checkouts and the existence of the release-base dependency. It does not require test-first independent tag resolution or rejection of a wrong authenticated tag event or release-base checkout while the caller inputs and selected ranges agree. T021 specifies that authority only after T019. | Extend T018 to exercise the production caller-evidence validation seam with a trusted pinned tag expectation, independently supplied event ref and SHA and a release-base checkout. Hold ranges and inputs fixed for a wrong-event case and a separate wrong-release-base checkout case. Keep T021's real no-publish rehearsal as the hosted proof. |
| G5 | Coverage | MEDIUM | [FR-004 and SC-002](spec.md#measurable-outcomes), [hosted clock and artifact contracts](contracts/mutation-recheck-evidence.md#deadline-and-caller-evidence), [T003, T004, T012 and T013](tasks.md#setup-and-test-first-foundation) | T003's one-tick boundary concerns admission. T004 covers missing terminal timing and oversized data, but leaves the hosted completion comparator and the distinction between transfer and decoded limits unproven at the declared boundaries. A locally in-budget sample can still run past the actual service ceiling. | Give T004 matching authenticated service intervals at and immediately beyond each 600- and 4,500-second ceiling at the witness clock's supported resolution, keeping the gate-local measurement in bounds. Assert a late completion supplies no qualification or headroom. Pair accepted bounded data with fixtures crossing the declared transfer and decoded limits independently, preserving prior findings. Keep real matched samples and measured reserve in T013. |

**Coverage Summary Table**

| Requirement Key | Has Task? | Task IDs | Notes |
| --- | --- | --- | --- |
| FR-001 | Yes | T001, T005, T007, T011, T015, T017 | Baselines, normal entry paths, stock ranges and scope cuts. |
| FR-002 | Yes | T002, T005, T007, T009, T011 | Exact identity, complete original, single retry and full inventories. The concurrent red needs G2. |
| FR-003 | Yes | T003, T005, T008, T009, T010, T011 | Held launch context, actual ordered execution and longer protected allowance before both target-bearing boundaries. |
| FR-004 | Yes | T003, T008, T010, T012, T013 | Unified budget, queued request settlement, late execution fence, closure and unchanged initial limits. See G5 for completed hosted boundary tests. |
| FR-005 | Yes | T002, T004, T005, T007, T010, T012, T013 | Actual execution, terminal zero coverage, receipt provenance, timing and diagnostics. See G3 and G5. |
| FR-006 | Yes | T011, T013, T015, T018, T021, T022, T023 | Keeps the existing route authoritative, holds mission 046 inputs and requires independent promotion. The authority and activation gaps are G1 and G4. |
| FR-007 | Yes | T016, T017, T018, T020, T021, T022, T023 | Strict result and aggregate matrix, with exit 2 taking precedence. See G1 and G3. |
| FR-008 | Yes | T001, T007, T011, T016, T020, T022, T023 | Report and diagnostic compatibility, historical consumers, retained Plants and dated policy updates. See G1 for activation order. |
| SC-001 | Yes | T002, T005, T007, T009, T010, T011, T014 | Real ordinary and element witnesses, exact replacement identity and observed same-membership reversal. See G2 and G3. |
| SC-002 | Yes | T003, T005, T008, T010, T013, T014 | Shared budget, exact pre-arm boundary, distinct late dispatch, real detached Chromium closure and independent hosted timing. See G5. |
| SC-003 | Yes | T016, T017, T018, T019, T020, T022 | Test-first native verdict, first-run diagnostic controls and hosted aggregate rejection. |
| SC-004 | Yes | T015, T018, T021, T022, T023 | Exact integrated parity, protected attribution, two real caller contexts and independent decision. See G1 and G4. |

**Constitution Alignment Issues**

The task list orders both signed native assertion-only checkpoints before their production changes. G2, G3 and G4 identify behavior whose distinguishing assertion still needs an explicit place in those checkpoints under [Principle VIII](../../.specify/memory/constitution.md#viii-test-first-proven-non-vacuous-non-negotiable). The parallel test files are disjoint inside T002–T005 and inside T016–T018. The shared integration test, runner, gate and workflow edits are serialized. T013 depends on the coordinator and hosted observer, and T015 depends on the independently reviewed Phase 1 fold, proved feasibility and integrated caller and mission 046 inputs. [Execution order](tasks.md#dependencies-and-execution-order)

The protected evaluator-state, verified receipt and closure capabilities remain feasibility questions about the pinned runtime. T010 makes an unavailable observation explicit and T014 and T015 preserve the advisory boundary pending resolution. T003 and T010 together distinguish pre-arm refusal, late send-to-child entry, late downstream entry, result delivery and independent browser closure. Keep those checks on the existing job ceilings and permissions. This static analysis does not verify that the runtime supplies the required observations. [Design constraints](plan.md#complexity-tracking)

**Unmapped Tasks**

None. T006 and T019 provide canonical test-first evidence for the behavior tasks. T014 and T023 provide the respective phase-wide replay, gate and affected Plants evidence.

**Metrics**

- Total requirements and success criteria 12
- Total tasks 23
- Coverage 100% with at least one task per requirement or success criterion
- Ambiguity findings 0
- Duplication findings 0
- Critical issues 0

**Next Actions**

Resolve G1–G4 in `tasks.md` before implementation and make the G5 controls explicit before T006. Then rerun the squad analysis on the corrected task revision. Preserve the existing checkpoint names, source ownership and advisory-only outcome for unproved feasibility.
