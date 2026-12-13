# Spec — Surface shared test Driver ownership before implementation

Concurrent work can propose the same shared Driver name with different behavior or assign two scenarios to the same path. The existing plan and task handoff should expose that overlap early enough for owners to agree how the additions fit together. [Approved triage](../../triage/065-test-driver-ownership.md)

## User Story 1 — Coordinate overlapping test harness changes

1. **Given** a mission or op proposes a shared Driver member, type, browser command registration or owned scenario path, **when** it hands its plan and tasks to an implementation owner, **then** the concrete declaration and companion harness files are visible to the active peers. The comparison records the base and available peer revisions.
2. **Given** two proposals use the same shared name with incompatible inputs, output or behavior, or assign independent scenarios to the same path, **when** owners compare their proposals, **then** they record the collision, affected owners and agreed disposition before dispatching the overlapping implementation.
3. **Given** two owners propose distinct declarations in the same file or one owner only reads an existing shared command, **when** they compare their plans, **then** the first is coordinated as a shared-file write and the second is recorded as a consumer in the relevant handoff without claiming that declaration.
4. **Given** a relevant peer plan is unavailable or its planned declarations change, **when** the affected work is ready to dispatch, **then** the recorded comparison reflects the available evidence and the owner refreshes the unresolved overlap before the shared write proceeds.

## Requirements

- **FR-001.** Flag likely shared harness changes in triage and record exact declarations, scenario paths, owners and affected harness files in the existing plan and task artifacts.
- **FR-002.** Compare with the checked-out base and latest available plans or handoffs for active parallel work. Record the compared revisions, resolution and integration owner, and refresh when an affected plan or phase changes.
- **FR-003.** Demonstrate the approach on the historical PR #54 declaration and same-path collision and on distinct-symbol and read-only controls. Preserve the shared runtime, both harnesses, current callers and existing required checks.
