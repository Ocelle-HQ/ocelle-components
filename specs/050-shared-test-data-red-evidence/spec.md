# Feature Specification: Attribute red evidence from shared test data

**Feature Branch**: `codex/111-shared-red-evidence`  
**Created**: 2026-12-04  
**Status**: Draft  
**Input**: Triage 050 and issue #111.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Prove a failing assertion belongs to shared test data (Priority: P1)

A contributor changes a shared fixture or test expectation. The red checkpoint can recognize the resulting assertion failures in unchanged runnable tests when there is reviewable evidence that the changed data caused them.

**Why this priority** The existing classifier can reject genuine failures when their assertion lines are unchanged. During the release mission that left the phase without the red record needed for verification and folding.

**Independent Test** Replay a release-like mixed tests-only commit and a shared-data-only commit. For each, compare the candidate's failing cases with an independent control that retains the same source, other test edits, run inputs and selected runnable cases and differs only in the attributed shared-data change. Require the exact case of each candidate failure to run to completion and pass in the control. Verify that the intended implementation change turns the recorded assertions green.

**Acceptance Scenarios**

1. Given a tests-only commit that edits runnable tests as well as shared test data and causes an unchanged assertion to fail, when a matched control keeps the runnable test edits and the exact case completes and passes after removing only the attributed data change, then the red checkpoint records the commit, the assertion and the causal evidence.
2. Given the same intended red change and an unrelated, coincident failure, when the checkpoint classifies the exact test inventory, then it rejects the result and leaves the commit unrecorded.
3. Given setup, import, worker, selection, inventory, or provenance errors, when evidence is collected, then the checkpoint rejects the result and identifies the blocking condition.
4. Given the same test data on the intended implemented tree, when the qualifying tests run, then those assertions are green and the standard replay records the verdict.
5. Given an ordinary direct test assertion failure already supported by the red workflow, when its evidence is checked, then its existing result remains valid without a shared-fixture record.
6. Given a commit that changes only recognized shared test data and leaves all runnable test files untouched, when the exact selected case fails at an assertion in the candidate and completes and passes in the matched control, then the red checkpoint accepts and records the commit and the causal evidence, provided the other selected cases satisfy the normal evidence checks.
7. Given a mixed tests-only commit with a fixture-caused failure and a second failure at an unchanged assertion caused by a separate test edit, when a matched control removes only the attributed fixture change and keeps that edit, then the second case still fails. Reject the red result and leave the commit unrecorded. Reverting the unrelated edit in the control would hide the failure and makes that control ineligible.
8. Given a candidate case fails at an assertion but the same case is absent, skipped, interrupted, or still failing in the control, when the checkpoint evaluates the causal evidence, then it rejects the red result and leaves the commit unrecorded.
9. Given a declared fixture outside the audited shared-data set or a declared consumer that discovery cannot find, when the checkpoint validates input, then it rejects the declaration before either arm executes tests.
10. Given setup changes a tracked test, declared fixture, or other tracked input in an isolated arm, when the checkpoint verifies the effective inputs before the test run, then it rejects the changed input and leaves the commit unrecorded.

### User Story 2 - Preserve the proof through review and folding (Priority: P2)

A reviewer can independently verify the qualifying red failures from their recorded revisions, and the orchestrator can fold the phase while retaining the proof.

**Why this priority** The contributor's assertion alone cannot establish cause, and preserving commit references is necessary for later review and replay.

**Independent Test** Run the ordinary red checkpoint and independent review replay, fold a representative phase using the repository tool, and run the same replay against the remapped records.

**Acceptance Scenarios**

1. Given matching source, test input, and run evidence for the recorded revisions, when an independent reviewer replays the phase, then the same red assertions and green verdict are verified.
2. Given missing, stale, forged, or mismatched evidence, when replay or folding verifies the records, then it does not report a passing proof.
3. Given a verified phase, when the evidence-preserving fold rewrites the red commit and its parent, then the respective trees are preserved and the remapped records still independently establish the red failure and green result.
4. Given a historical red checkpoint and a later scope edit, when review replays the checkpoint, then it reuses the declaration and runnable selection bound to the historical revision.
5. Given a later phase in the same PR records independent red evidence for a new fixture version while keeping the same assertion source and identity, when landing checks the earlier phase against the common final head, then the earlier phase rejects the fixture version mismatch.
6. Given the original fixture version and its proof have landed, when a separate PR starts from that version and independently proves a new expectation, then review can verify the new PR's red and green results from its own records.

### Edge Cases

- A commit changes either recognized shared test data alone or both that data and runnable tests. Both shapes require a tests-only diff and a matched causal comparison.
- An unrelated edit is removed from the control, or the candidate case does not complete and pass with only the attributed shared change removed.
- A broadly selected run contains one qualifying failure and another failure in a different test, project or file.
- A shared input changes the test inventory or cases cannot be matched between replays.
- The rerun cannot reproduce the claim because of timing, environment, missing evidence, or differences in the selected tree.
- An existing phase has red evidence created before this change and contains no shared fixture record.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** Allow qualifying assertion-level failures on unchanged lines to establish red evidence for tests-only commits that change recognized shared test data, including data-only commits and commits that also edit runnable tests. Record a data-only commit when its selected cases and causal evidence meet the same requirements as a mixed commit.
- **FR-002** Require independently reproducible, revision-bound proof for each shared-data failure. The candidate must fail at the named assertion. Compare only audited shared-data inputs and verify the effective tracked state in both arms after setup. The control must preserve the same source, other test edits, run inputs and selection while removing only the attributed shared change. The exact candidate case must execute to completion and pass in the control. Authorization alone cannot establish the proof.
- **FR-003** Preserve tests-only red commits, precise test inventory, rejection of unrelated failures, setup and load error rejection, and the current behavior of direct red evidence.
- **FR-004** Require every declared consumer to resolve and require the same selected runnable inventory and exact project, file and case identities in both runs. Reject attribution when the inventory cannot be matched or a case proposed for attribution lacks a completed passing control result.
- **FR-005** Record enough detail for a reviewer to reproduce the qualifying failures from the historical scope and verify green on the intended implemented state using the same proven data. The final PR head must retain the proven fixture data for every phase checked at landing. An intentional later fixture version requires independent red evidence in a separate PR based on the landed version.
- **FR-006** Preserve qualifying evidence across the normal history fold and subsequent independent verification. Recompute it from the remapped revisions and reject missing or mismatched red records.
- **FR-007** Keep existing direct-evidence records readable and replayable.

### Key Entities

- **Shared test input** contains a fixture or registry expectation changed by a tests-only red commit.
- **Qualifying failure** is an assertion tied to an exact runnable case, project and file, with evidence of a shared input change as the cause.
- **Phase evidence** records participating revisions, replay inputs, qualifying failures and verification outcomes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** A release-like mixed tests-only commit and a shared-data-only commit both record the intended unchanged assertions as red. In both cases each recorded case completes and passes in the control that varies only the attributed data. The post-fix replay turns those assertions green.
- **SC-002** Tests reject every deliberately introduced unrelated, setup, load, inventory and identity failure in the acceptance cases. This includes a mixed-commit failure that persists when unrelated edits are preserved, an ineligible fixture or undiscovered declared consumer, a tracked input changed during setup, and controls that lack a completed pass for the exact case.
- **SC-003** The representative phase passes independent red/green replay before and after the normal evidence-preserving fold actually remaps the recorded red and parent revisions. A later scope edit preserves the historical selection. The earlier phase rejects a new fixture version on the same PR even with a locally passing later phase. A separately based PR with fresh proof can validate the new version.
- **SC-004** Existing supported direct-red fixtures and their verdicts continue to pass the same checks.

## Assumptions

- The feature changes internal evidence tooling only. The package APIs, release publication, unrelated workflows, and authorization of exemptions are outside scope.
- A reliable qualifying comparison requires identical runnable case identities. Changes that cannot support that comparison remain ineligible.
