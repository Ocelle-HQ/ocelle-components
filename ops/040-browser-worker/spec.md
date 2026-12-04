# Specification: Complete Chromium unit-shard execution

## User Story 1 — Get a complete result from a passing Chromium shard

As an Ocelle contributor using the required Unit tests check, I need the browser run to finish all assigned test files so the exact-inventory verdict reflects their actual test results.

### Acceptance scenarios

1. **Given** a reproducible browser or runner condition that explains the historical shard signature, **when** the test is run against the previous behavior, **then** it fails on an assertion of the causal behavior. Its matched control establishes that the failure depends on that condition.
2. **Given** the same selected Chromium group and the verified correction, **when** the shard runs, **then** `list-detail.test.ts` and every later assigned file complete, every project/file identity is reported once, and the runner reports no errors.
3. **Given** a test failure, a pending or missing test file, or an unhandled runner error, **when** the existing unit verdict is evaluated, **then** the check remains red and identifies the observed failure.

### Requirements

- FR-001: Reproduce and distinguish the cause using the prior hosted evidence and an exact or behaviorally equivalent control before changing implementation.
- FR-002: Preserve browser-mode project identity, file isolation, serial execution, full suite selection and exact revision and inventory verification.
- FR-003: Preserve the existing required Unit check and its failure results. A rerun that passes does not establish a causal correction.
- FR-004: Document the conditions and receipts for both sides of the focused proof and the passing whole-group result. If the causal test cannot be prepared, record the limits of the diagnosis and leave the repair open.
