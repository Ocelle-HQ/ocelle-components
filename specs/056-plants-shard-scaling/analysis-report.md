---
analyzed_at: 2026-12-04T04:02:03Z
head: e62843bd8f2de2d855d9525097884bdb797c70ec
critical: 0
high: 6
medium: 0
low: 0
coverage: 100
---

## Specification Analysis Report

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U1 | Underspecification | HIGH | `tasks.md:10–16` · `plan.md:39–43` · `gates/lib/plant-runner.ts:168–193` · `gates/bin/visual.ts:74–121` · `gates/bin/axe.ts:138–153` | T006 owns the Plants caller and verdict files, but the ordinary Visual and Axe processes retain successful per-key observations internally. The caller receives exit and text and then deletes the temporary root. Passing Visual captures are cleaned and Axe reduces the audit array before returning. The task can recover a case summary, while the approved matched control requires actual ordinary work keys, terminal outcomes and stages from the same invocation. | Assign the exact gate-side observation seam and its ordinary caller to T006. Make T002–T005 drive the real legacy invocation and require observed work and stage receipts for a clean gate as well as matching or error outcomes. Preserve normal output and report formats and keep each receipt tied to the actual invocation. |
| I1 | Inconsistency | HIGH | `tasks.md:9–14,36,45,50` · `plan.md:89` · op 055 `tasks.md:5–10` | The first explicit #32/#28 coordination is T022. T002 already depends on its live contract semantics, T006 writes both `gates/bin/plants.ts` and `gates/lib/plant-runner.ts`, and T018 writes `gates/test/integration/plants-robustness.test.ts`. Op 055 owns those files and the live checked contract. The analyzed pin predates that implementation. Learning the exact integration base in phase 4 would leave earlier reports and source ownership ambiguous. | Give T001 an exact reviewed #32/#28 integration baseline and responsible owner, with a documented precondition for exercising the live contract. Recheck it before T018 and T022, preserve the existing fixture expectations, and reconcile exact workflow, registry and contract files together when either branch changes the shared inputs. |
| E1 | Coverage gap | HIGH | `tasks.md:21–26` · `plan.md:67–69` · `contracts/hosted-plants.md:48–68` | T011 lists equality, one-byte shortfall, early sample and a real late write. The red work omits explicit controls for an out-of-budget moved preparation or material-reduction stage with every browser job green, a final sample attributed to the wrong work mount, and a later stage with no bounded write estimate. T010's mount checks concern admission, while the finished-job verifier must reject these independently. A verifier that certifies only passing browser jobs can otherwise satisfy the named threshold fixtures. | Extend T011's assembled-verifier red case table to cover each moved role, wrong final-sample mount and an unaccounted subsequent stage. Keep a fast gate with official whole-job duration above 570 seconds and retain independent passing jobs when qualification fails. |
| E2 | Coverage gap | HIGH | `tasks.md:33–37` · `plan.md:73–77` · `quickstart.md:34–46` · `gates/lib/vitest-run.ts:52–75` · `gates/bin/test-shards.ts:58–69` | T019 asks for per-case before/after measurements only after the receipt extension and possible test optimization. The baseline runner records a combined file duration and case states. Its existing artifacts cannot establish each case's effective timeout, stage timings or preserved workload. There is no assigned comparable baseline capture or provision for the same observation on the two measured implementations. | Give the phase-3 receipt owner a pinned equivalent-input control with the same observation boundary before any optional timing optimization. In T015 make the normal sharded report prove the named receipt fields through the real producer, then in T019 retain the comparable control and the separate exact-candidate normal Unit records, including each suite's longest capped case. |
| E3 | Coverage gap | HIGH | `tasks.md:27,37,41–46` · `spec.md:82` · `quickstart.md:24–30` | T014 explicitly operates calibration and T020 reviews the completed paired evidence, leaving execution and retention of the paired run implicit. No task assigns the independent representative repeat for the slowest workload and storage profiles or the comparison to the PR #120 historical baseline, including its unavailable data. Task completion could accept a single apparently complete comparison without either approved witness. | Assign actual full control and advisory execution on the same final pre-switch inputs, the independent representative repeat, separate paired costs and the PR #120 comparison in T020 or a prerequisite. Keep profiles, exact tested commit/tree, equivalent runners and cache conditions, proof inputs and any required repeat after a material change with the independently reviewed record. |
| I2 | Inconsistency | HIGH | `tasks.md:41–46` · `plan.md:81–85` · `quickstart.md:48–52` · PR #121 `release.yml:42–47`, `release-dry-run.yml:38–42` | T021 covers route and platform tests at red, T022 switches the required route, and T023 is the first explicit hosted run of the implemented graph. The quickstart requires green hosted rehearsal of direct staged routing and both complete contents-only reusable routes before the switch. At the analyzed pin the local `ci.yml` has only `pull_request`; the actual callable shape comes from PR #121. A local fixture or a job-level permission skip cannot establish the platform behavior. | Add an explicit pre-switch rehearsal of the implemented workflow graph on the pinned PR #121 caller shape, with publication disabled and independently verified failure propagation. Require both reusable calls to resolve to the one full verdict with their current inputs and permissions, and require the staged direct route to use its isolated verification boundary. Record the approval before activating the required route. Keep T023 as the fresh switched qualification. |

**Coverage Summary Table**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T001–T003, T006–T008, T011, T013, T020–T023 | Exact tested source, deterministic expected inventory, actual job/attempt and whole-case verdict. U1 and I1 identify missing execution ownership. |
| FR-002 | Yes | T002–T003, T006–T009, T020, T023 | Original result parity, unchanged owned work and the four new omitted observations, plus complete repository-dependent coverage. |
| FR-003 | Yes | T002–T004, T008, T011, T013, T021–T023 | Completeness and exact producer binding, exits 0/1/2 and preservation of independent findings. |
| FR-004 | Yes | T003, T007, T009, T017, T019–T023 | Independent full Visual and Accessibility, both Visual engine roles, untouched local affected policy and full required registry. |
| FR-005 | Yes | T010–T014, T020, T023 | The 45-second cleanup allowance and inclusive 4,294,967,296-byte final floor are assigned. E1 identifies missing assembled-verifier negatives. |
| FR-006 | Yes | T010–T014, T020, T023 | Authoritative completed-job duration, inclusive 570-second threshold, exact source/attempt, original measurements and independent certifier completion. |
| FR-007 | Yes | T015–T019, T020, T023 | Normal per-case receipts for Visual, Axe and robustness, with unchanged budgets. E2 identifies the baseline capture gap. |
| SC-001 | Yes | T002–T009, T020–T023 | Whole-registry reconciliation and rejection of unexpected or incomplete results through the promoted path. |
| SC-002 | Yes | T003, T007, T009, T017, T019–T020, T023 | Different story inventories, narrow and full scope evidence, and independent full engine/theme verdicts. |
| SC-003 | Yes | T010–T014, T020, T023 | Exact hosted qualification and cleanup controls. E1 and E3 cover unassigned falsification and comparison work. |
| SC-004 | Yes | T015–T019, T020, T023 | Separate named suite and per-case timing evidence, with the matched control gap in E2. |

**Constitution Alignment Issues**

None identified as explicit contradictions. The tasks require signed pins and tests-only assertion red at T005, T011, T015 and T021 before the phase implementation. T021 assigns the process-level placed defect and T022 must expose its result through normal CI. The targeted red witnesses and the green rehearsal identified above need named ownership for the reviewed scope.

The existing direct CI input uses `contents: read`, pinned actions and nonpersistent checkout credentials. The PR #121 reusable workflow adds `base` and `release` and keeps `contents: read`. Its tag caller supplies both, while the PR dry run uses `release: false` and default `base`. Qualification requires the direct-only `actions: read` verifier, ordinary workload permissions, the 570-second official job cap, the 4,294,967,296-byte final work-filesystem floor, and the 45-second safe cleanup allowance. The normal integration cases retain 1,200 seconds for the Visual case covering two Docker captures and 600 seconds per Axe or robustness case. The reviewed plan keeps independent full Visual, full Accessibility and the legacy required Plants route in place before promotion. This report examines these obligations and assigns no hosted pass.

**Unmapped Tasks**

None. Setup, red checkpoints and hosted review tasks map to the requirements they enable. The flow's `units.sh` recognizes all 23 tasks under the four numbered phases, including the four phase-4 tasks.

**Metrics**

- Total Requirements: 11, comprising 7 functional requirements and 4 buildable success criteria
- Total Tasks: 23
- Coverage: 100% with at least one mapped task per requirement
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0
- High Issues Count: 6

**Next Actions**

Resolve the six findings in `tasks.md` at the tasks gate, using the approved plan and contracts to narrow the task changes. Re-run `/speckit-squad-analyze` to verify the revised ownership, red checkpoints and pre-switch barriers. Begin phase 1 after the revised task review. The hosted calibration, comparison, rehearsals and qualification remain implementation outcomes.
