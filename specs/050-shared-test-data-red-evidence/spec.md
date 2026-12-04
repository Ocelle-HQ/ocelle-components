# Feature Specification: Attribute red evidence from shared test data

**Feature Branch**: `codex/111-shared-red-evidence`  
**Created**: 2026-12-04  
**Status**: Draft  
**Input**: Triage 050 and issue #111.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Prove a failing assertion belongs to shared test data (Priority: P1)

A contributor changes a shared fixture or test expectation. The red checkpoint can recognize the resulting assertion failures in unchanged runnable tests when there is reviewable evidence that the changed data caused them.

**Why this priority** The existing classifier can reject genuine failures when their assertion lines are unchanged. During the release mission that left the phase without the red record needed for verification and folding.

**Independent Test** Replay a representative tests-only red commit with a shared registry expectation change. Compare its genuinely failing assertions with a matched independent control in which the recorded data change is absent. Verify that making the intended implementation change turns those assertions green.

**Acceptance Scenarios**

1. Given a tests-only commit that changes shared data and causes a runnable test's unchanged assertion to fail, when a replay establishes the data change as the cause, then the red checkpoint records the specific assertion and the evidence tying it to the changed data.
2. Given the same intended red change and an unrelated, coincident failure, when the checkpoint classifies the exact test inventory, then it rejects that result instead of crediting the unrelated failure.
3. Given setup, import, worker, selection, inventory, or provenance errors, when evidence is collected, then the checkpoint rejects the result and identifies the blocking condition.
4. Given the same test data on the intended implemented tree, when the qualifying tests run, then those assertions are green and the standard replay records the verdict.
5. Given an ordinary direct test assertion failure already supported by the red workflow, when its evidence is checked, then its existing result remains valid without a shared-fixture record.

### User Story 2 - Preserve the proof through review and folding (Priority: P2)

A reviewer can independently verify the qualifying red failures from their recorded revisions, and the orchestrator can fold the phase while retaining the proof.

**Why this priority** The contributor's assertion alone cannot establish cause, and preserving commit references is necessary for later review and replay.

**Independent Test** Run the ordinary red checkpoint and independent review replay, fold a representative phase using the repository tool, and run the same replay against the remapped records.

**Acceptance Scenarios**

1. Given matching source, test input, and run evidence for the recorded revisions, when an independent reviewer replays the phase, then the same red assertions and green verdict are verified.
2. Given missing, stale, forged, or mismatched evidence, when replay or folding verifies the records, then it does not report a passing proof.
3. Given a verified phase, when the evidence-preserving fold rewrites commit IDs, then the remapped records still independently establish the red failure and green result.

### Edge Cases

- A commit changes both runnable tests and shared fixture data.
- The same assertion fails with or without the recorded shared change.
- A broadly selected run contains one qualifying failure and another failure in a different test, project or file.
- A shared input changes the test inventory or cases cannot be matched between replays.
- The rerun cannot reproduce the claim because of timing, environment, missing evidence, or differences in the selected tree.
- An existing phase has red evidence created before this change and contains no shared fixture record.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** Allow qualifying assertion-level failures caused by changed shared test data to establish red evidence even when the runnable assertion is on an unchanged line.
- **FR-002** Require independently reproducible, revision-bound proof of the relationship between the changed test data and each qualifying failure. Authorization alone cannot establish the proof.
- **FR-003** Preserve tests-only red commits, precise test inventory, rejection of unrelated failures, setup and load error rejection, and the current behavior of direct red evidence.
- **FR-004** Require compatible selected tests and test identities for evidence comparisons. Reject evidence when the changed data alters the inventory in a way that prevents matching.
- **FR-005** Record enough detail for a reviewer to reproduce the qualifying failures and verify green on the intended implemented state.
- **FR-006** Preserve qualifying evidence across the normal history fold and subsequent independent verification. Missing or mismatched red records cannot establish a passing phase.
- **FR-007** Keep existing direct-evidence records readable and replayable.

### Key Entities

- **Shared test input** contains a fixture or registry expectation changed by a tests-only red commit.
- **Qualifying failure** is an assertion tied to an exact runnable case, project and file, with evidence of a shared input change as the cause.
- **Phase evidence** records participating revisions, replay inputs, qualifying failures and verification outcomes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** A release-like tests-only fixture change establishes red evidence for the intended unchanged assertions, and the post-fix replay turns those assertions green.
- **SC-002** Tests reject every deliberately introduced unrelated, setup, load, inventory and identity failure in the acceptance cases.
- **SC-003** The representative phase passes independent red/green replay before and after the normal evidence-preserving fold.
- **SC-004** Existing supported direct-red fixtures and their verdicts continue to pass the same checks.

## Assumptions

- The feature changes internal evidence tooling only. The package APIs, release publication, unrelated workflows, and authorization of exemptions are outside scope.
- A reliable qualifying comparison requires identical runnable case identities. Changes that cannot support that comparison remain ineligible.
