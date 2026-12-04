# Spec — Record the current Mutation shard limits

A contributor following foundation research R-08 and the workflow should be able to identify the actual job ceilings and see how the workflow's timeout selector relates to the Mutation gate's source routing. [Approved triage](../../triage/067-mutation-budget-record.md)

## User Story 1 — Read the current rule alongside its history

1. **Given** the original R-08 ten-minute record and the later approved decisions, **when** a contributor reads the dated amendment, **then** they can trace element-containing shards from 45 to 75 minutes, see that other shards retain ten minutes, and distinguish those ceilings from the element initial-test deadline and per-mutant timeout.
2. **Given** a shard containing an element source entry, **when** a contributor compares the workflow comment with the gate, **then** they can identify its exact eligibility predicate, the comma-joined workflow check and the direction of any overmatch.
3. **Given** the phase base and candidate, **when** the reviewer compares the complete changed regions in `.github/workflows/ci.yml`, **then** each changed line belongs to the existing ordinary Mutation header comment and the existing workflow regression checks pass.

## Requirements

- **FR-001.** Add a dated amendment in R-08 and preserve the original wording, decisions and measurements. Cite the two dated decisions and the current FR-013, SC-005 and CI contract.
- **FR-002.** Identify `elementSource(path)` and its case-sensitive `packages/elements/src/` prefix rule in the existing workflow comment. Explain the case-insensitive substring check over comma-separated `path` or `path:start-end` entries and its longer-only tolerance. A mixed shard uses the same 75-minute job ceiling for both gate configurations.
- **FR-003.** Preserve the workflow's triggers, job expressions, commands, gate and test code, required verdict and executable behavior. Keep the amendment and comment scoped to #39.
