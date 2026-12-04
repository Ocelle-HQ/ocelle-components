# Tasks: Complete Chromium unit-shard execution

## Phase 1: User Story 1 — Get a complete result from a passing Chromium shard

- [X] T001 [US1] Compare the historical failing and passing receipts and run the bounded matched experiment. Establish the causal mechanism or record why it remains undetermined. Prerequisites: none. Path: `ops/040-browser-worker/reviews/phase-1/notes.md`.
- [ ] T002 [US1] Write and record the failing assertion for the verified mechanism. Use the appropriate exact test path from the plan and the normal phase red procedure. Prerequisite: T001 demonstrates a cause. Paths, conditional on that cause: `gates/test/integration/test-workflow-evidence.test.ts`, `gates/test/test-shards-cli.test.ts`, or `packages/elements/test/list-detail.test.ts`.
- [ ] T003 [US1] Repair only the implicated boundary and make the recorded regression green. Prerequisite: T002. Paths, conditional on the approved diagnostic evidence: `gates/bin/test-shards.ts`, `gates/lib/vitest-run.ts`, `vitest.config.ts`, `packages/elements/test/list-detail.test.ts`, or `packages/elements/test/scenarios/list-detail.ts`. T002 and T003 have the same owner if they share the list-detail test.
- [ ] T004 [US1] Verify the complete matched selection, existing failure behavior and relevant gates. Record commands, candidate revision, inventory and pass/fail results. Prerequisite: T003. Path: `ops/040-browser-worker/verification.md`.
