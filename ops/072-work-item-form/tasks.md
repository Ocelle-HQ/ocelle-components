# Tasks: Work item issue form

**Input**: `spec.md`, `plan.md` and `op.md` in `ops/072-work-item-form/`

One owner does all tasks in order; none can run in parallel.

## Phase 1: Work item issue form

- [ ] T001 [US1] Add the tests A1, A2 and A3 with their form and block readers, as in `plan.md` § Test approach. Commit them alone and run `.specify/extensions/story/scripts/red.sh 1 phase`; all three must fail on an assertion, not on a missing file or a syntax error. Prerequisite: none. Writes: modifies `gates/test/governance.test.ts`; `red.sh` adds `ops/072-work-item-form/reviews/phase-1/red-commits` and `ops/072-work-item-form/reviews/phase-1/red-phase.log`.
- [ ] T002 [US1] Add the form with the approved questions, answers and help texts, all required, without a draft comment or labels. A1 passes. Prerequisite: T001. Writes: adds `.github/ISSUE_TEMPLATE/work-item.yml`.
- [ ] T003 [US1] Add the section "Opening an issue" with the block of all eight headings, including "What and why", and the three sentences of `plan.md`. A2 and A3 pass. Prerequisite: T002. Writes: modifies `CONTRIBUTING.md`.
- [ ] T004 [US1] Check that A2 catches drift: change one answer in the form only, then one heading in the block only, see A2 fail each time, and undo both. Then run the fast checks and the plants of `plan.md` and record the results. Prerequisite: T003. Writes: adds `ops/072-work-item-form/reviews/phase-1/verification.md` and `ops/072-work-item-form/reviews/phase-1/plants.md`; modifies `ops/072-work-item-form/tasks.md`.
