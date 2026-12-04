# Feature Specification: Scoped Visual workflow audit

**Feature Branch**: `codex/112-evidence-workflow-pin`
**Created**: 2026-12-04
**Status**: Draft
**Input**: Issue #112 and the approved [triage record](../../triage/049-visual-evidence-workflow-pin.md).

## User Scenarios & Testing

### User Story 1 - Observe Visual evidence after unrelated CI edits (Priority: P1)

A CI maintainer can change unrelated jobs without rebuilding the Visual workflow audit. The observer remains ineligible when the audited Visual execution cannot be established.

**Independent Test** Run the observer against the offline fixture with explicit Git commits and matched workflow and job metadata. Compare the receipt before and after each workflow edit.

**Acceptance Scenarios**

1. Given the same audited Visual execution across the common base and a tested merge, when a separate CI job is added or edited, then the observer accepts the workflow audit and reaches its existing runtime and job checks.
2. Given a change to the Visual job, an inherited execution setting or a prerequisite, when a tested merge is observed, then the workflow audit rejects it before Visual evidence can be used.
3. Given the same changed relevant definition in the verified common base and tested merges, when the observer verifies them, then the independent audit reference still rejects the change.
4. Given a missing, malformed or ambiguous definition on which Visual depends, when the observer reads the workflow, then the receipt is ineligible and identifies the workflow audit as the reason.

### Edge Cases

- A workflow-wide environment, defaults, permissions or concurrency setting can change Visual execution without moving any Visual job lines.
- A Visual job gains a dependency or moves into an unsupported declaration shape.
- A job outside the scoped workflow audit changes the actual hosted job inventory. The inventory and fresh safeguards still assess the reported jobs.
- Release PR #121 adds a callable workflow entry point while retaining the audited pull-request Visual job. Verify the integrated pull-request contract on the landing candidate.

## Requirements

- **FR-001** Calculate the audited execution contract from the exact workflow Git objects for the verified common base and each tested merge.
- **FR-002** Compare each scoped contract with an independently reviewed reference that is outside the evidence candidate and test fixture.
- **FR-003** Include the Visual job, the observed pull-request invocation settings, the effective workflow-wide settings that apply to Visual and its prerequisites. Reject any relevant configuration that cannot be interpreted with confidence.
- **FR-004** Accept unrelated job edits at the workflow-audit boundary and retain the actual workflow blob in the receipt for traceability.
- **FR-005** Preserve setup and recorder pins, trusted workflow and Git provenance, job inventory and fresh safeguards, runtime evidence requirements and the full required Visual run.

## Success Criteria

- **SC-001** The offline unrelated-job regression fails on the previous whole-workflow pin, and both audited attempts reach the fixture's existing runtime safeguard on the scoped implementation.
- **SC-002** The offline negative cases distinguish workflow audit failure for Visual definition, inherited configuration, shared drift and ambiguity.
- **SC-003** Existing observer integration tests and repository checks retain their expected results.
