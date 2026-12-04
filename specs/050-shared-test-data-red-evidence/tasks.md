# Tasks: Attribute red evidence from shared test data

Use the repository's existing Node, pnpm, Vitest and Git toolchain. Both implementation phases require test-only red evidence and standard review.

## Phase 1: User Story 1 — Prove a failing assertion belongs to shared test data

**Goal** Record qualifying causal assertions from an exact tests-only red commit.

**Independent test** The same selected unchanged assertion fails with updated fixture data and completes green in the matched control. Unrelated, incomplete, or tainted comparisons are rejected.

- [X] T001 [P] [US1] Add in-process assertion and selection red tests for exact declared consumers, fixture-only discovery, empty/missing/extra scope, factual changed hunks, unchanged assertion sources, mixed direct and causal failures, unrelated or still-failing cases, and exact control completion and identity. Prerequisites none. Writes `gates/test/story-selection.test.ts` and `gates/test/test-evidence.test.ts`.
- [X] T002 [P] [US1] Add red witnesses for the phase runner and replay adapters, and an isolated real Git integration with fixture-only and mixed red commits, exact unchanged consumer assertions, a missing consumer, a coincident failure, unknown/malformed declarations, rejected fixture manifest/config paths, and setup taint. Prove at the retained adapter boundary that an unchanged or nonregular audited blob, a wrong old or new blob ID, and omitted or extra restored tracked paths reject before a verdict. Assert the invalid data paths never start the runner and setup changes cannot establish proof. Prerequisites none. Writes `gates/test/story-phase.test.ts`, `gates/test/story-replay.test.ts`, and `gates/test/integration/test-workflow-evidence.test.ts`.
- [X] T003 [US1] Implement committed red-label declarations and exact consumer discovery. Restrict restoration to the two audited registry files and verified existing regular changed blobs. Keep ordinary selection and direct-change evidence independent. Prerequisites T001, T002. Writes `gates/bin/story-evidence.ts` and `gates/lib/story-selection.ts`.
- [X] T004 [US1] Construct isolated matched comparators with literal Git paths, verify effective tracked modes/content after setup, collect unchanged consumer assertion sources, and classify and record only independently observed causal failures. Bind the proof to exact trees, selected cases, fixture blob changes and both outcomes. Avoid old cache reuse for causal comparisons. Prerequisites T001–T003. Writes `gates/bin/story-evidence.ts` and `gates/lib/test-evidence.ts`.
- [X] T005 [US1] Verify retained in-process witnesses, the real release-like replay, selected mutation checks and affected Plants. Document initial causal recording and record the exact results. Prerequisites T003, T004. Writes `tooling/speckit/README.md`, `specs/050-shared-test-data-red-evidence/verification.md`, and phase 1 evidence under `specs/050-shared-test-data-red-evidence/reviews/phase-1/`.

## Phase 2: User Story 2 — Preserve the proof through review and folding

**Goal** Recompute causal proof during verification and after current fold remapping.

**Independent test** Verify a fixture-only phase on its red/base/head candidates, fold both the red and parent SHAs while retaining their trees, then rerun the review proof. Reject a stale SHA, changed historical scope, substituted data, missing comparator, or mismatched case.

- [ ] T006 [P] [US2] Add retained in-process red cases for rederiving historical selection from committed red scope, matching fixture and case identities, preserving final overlays and final head green completion, and rejecting stale, missing, or forged observations. Verify the ordinary direct record still replays. Prerequisites phase 1 approved. Writes `gates/test/story-phase.test.ts`, `gates/test/story-replay.test.ts`, and `gates/test/test-evidence.test.ts`.
- [ ] T007 [P] [US2] Add real integration red witnesses for base/scaffold/fix and head, post-red scope edits, actual attached history fold with tracked evidence and an unkept commit, mapped changed red/parent SHAs with identical trees, old-to-new history-map entries for both commits, remapped red-commits, fresh passing replay, and stale pre-fold reference rejection. Distinguish a current-scope edit that retains all historically proven consumers from mismatched historical proof, which must fail. Exercise A→B and B→C on one final PR head (later proof passes, earlier rejects changed B), then a fresh B→C proof from the separate landed-B branch. Prerequisites phase 1 approved. Writes `gates/test/integration/test-workflow-evidence.test.ts`.
- [ ] T008 [US2] Rederive and verify each historically pinned declaration, selected consumer and old/new blob set. Reconstruct matched controls on the appropriate replay snapshots and require the recorded changed fixture and completed original cases at final head. Reject missing/mismatched input across ordinary, merged-main, and remapped history. Prerequisites T006, T007. Writes `gates/bin/story-evidence.ts`, `gates/lib/story-selection.ts`, and `gates/lib/test-evidence.ts`.
- [ ] T009 [US2] Verify the real replay/fold and separate follow-up branch, retained direct evidence, standard required mutation/Plants and all selected checks. Document exact proof and limits. Prerequisite T008. Writes `tooling/speckit/README.md`, `specs/050-shared-test-data-red-evidence/verification.md`, and phase 2 evidence under `specs/050-shared-test-data-red-evidence/reviews/phase-2/`.

## Dependencies and parallel work

The listed red drafts in each phase have disjoint file paths and can be prepared on isolated worktrees from one phase pin. Combine them into one signed test-only red commit before implementation. The implementation tasks share the evidence entry point and run in order. Phase 2 starts from the reviewed phase 1 revision.
