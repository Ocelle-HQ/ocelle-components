# Tasks — Scoped Visual workflow audit

## Phase 1: Narrow the audit while preserving the observer safeguards

- [X] T001 [US1] Write the offline red replay for an unrelated-job edit and the workflow-specific negative cases for Visual drift, inherited settings, new prerequisites, shared drift and ambiguity. Prove the red assertions against the current observer. Prerequisites: none. Writes: `gates/test/integration/evidence-reuse-observe.test.ts`.
- [X] T002 [US1] Validate and pin the Visual execution contract for the verified common base and exact tested merges, preserve the workflow blob receipt and retain the existing checks. Prerequisite: T001. Writes: `tooling/speckit/bin/evidence-reuse-observe.ts`.
- [X] T003 [US1] Describe the scoped Visual audit and its re-audit conditions. Prerequisite: T002. Writes: `tooling/speckit/README.md`.
- [X] T004 [US1] Verify the focused and unchanged observer controls, run the applicable checks and affected Plants, and complete the phase records. Prerequisites: T002, T003. Writes: `ops/039-visual-evidence-workflow-pin/tasks.md` and the standard phase records under `ops/039-visual-evidence-workflow-pin/reviews/phase-1/`.
