# Spec — Check the CI contract against the registry

The current inventory in the foundation CI contract must describe the same required checks and helpers as the registered gates and CI workflow. A contributor should see an actionable Plants finding when the documents and executable inputs diverge.

## User Story 1 — Detect CI contract drift in Plants

**Given** a contract that matches the registry, FR-020 and the CI workflow, **when** Plants checks it, **then** the registry check accepts the current inventory, including the Plants verdict and every declared helper.

**Given** a required row, required name, job ID, helper ID or current count that diverges, **when** Plants checks the inputs, **then** it identifies the mismatched entry or count and fails. Separate committed registry Plants demonstrate a missing row and a stale count, and matching data provides a passing control.

**Given** complete passing shard reports and a stale live contract, **when** the required Plants verdict aggregates those reports, **then** it fails on the live contract. If the contract cannot be read, it reports that it could not run.

## Requirements

- **FR-001** Retain the existing equality between registered gate IDs, FR-020, and the workflow's non-helper gate IDs. Compare the contract's required ID-to-display-name mapping with the registry's check names and the exact direct job names in the workflow. Include the required Plants verdict once.
- **FR-002** Compare documented helper IDs with the combined registry and Plants helper declarations. Require each declared helper ID to exist under the workflow's jobs. Include the three existing Unit test helpers in the current contract.
- **FR-003** Check the two current counts against their authoritative sets. The gate count excludes the Plants verdict and the required check count includes it. Historical notes, workflow command descriptions, checkout instructions and rule configuration are outside the checked inventory.
- **FR-004** Check exact column structure, uniqueness and count syntax. Report missing or extra rows and renamed checks with the offending ID or name. A malformed document is a failed check and a missing document is a broken input.
- **FR-005** Use the same comparison for the live verdict and real registry fixtures. Retain the existing registry and workflow security Plants and their expected results. Include this contract and its fixture inputs in affected Plants selection.
- **FR-006** Derive inventories from the inputs so that the release check rows from PR #121 fit the same format when present. Scope is the existing CI contract and Plants registry path. Workflow behavior, ruleset changes and release behavior are outside the op.
