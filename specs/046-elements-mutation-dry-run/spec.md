# Feature Specification: Reduce repeated elements mutation dry runs

**Feature Branch**: `codex/40-mutation-dry-run`  
**Created**: 2026-12-04  
**Status**: Draft  
**Input**: Triage 046 and issues #40, #38, and #55.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Get the required mutation verdict sooner (Priority: P1)

A contributor changes an element and gets the same required mutation verdict with less repeated initial test work across the element shards.

**Why this priority** The full initial test run repeats for each affected element shard. Growth in the shared test suite can exhaust every shard's budget before any mutants are evaluated.

**Independent Test** Compare a candidate with the full required control on the same revision, changed ranges, runner class, and pinned runtime. Compare mutation identities, every outcome, and the gate verdict, including intentionally seeded survivors.

**Acceptance Scenarios**

1. Given representative changed ranges covering browser tests, shared and indirect coverage, and static mutants, when the candidate and the full control evaluate the same changes, then their mutation identities, outcomes, and verdict agree.
2. Given missing, incomplete, untrusted, or incompatible evidence needed to use the faster path, when the required gate runs, then it uses the complete control or reports a blocking error. It cannot grant a pass with uncertain evidence.
3. Given a surviving mutant or an unsuccessful initial test run, when the gate evaluates the change, then its existing required check blocks the merge.
4. Given the historical button range in #55 or a current range traceable to it, when the two paths run with matched conditions, then the comparison reports elapsed time and remaining configured job headroom.

### User Story 2 - Identify initial test failures from CI logs (Priority: P2)

A maintainer can see what the initial test run did, how long it took, and whether it reached the deadline or failed tests when the available evidence distinguishes those outcomes.

**Why this priority** A dry-run deadline previously produced the same message as failed tests, delaying diagnosis across the matrix.

**Independent Test** Exercise the gate against evidence for success, a test failure, a reached deadline, and an ambiguous failure. Compare the diagnostics and exit outcome to the evidence.

**Acceptance Scenarios**

1. Given a successful initial run with a duration, when the mutation step completes, then its log reports the initial-run duration and identifies its selection.
2. Given authoritative evidence of failed initial tests or a reached initial-run deadline, when the gate reports the failure, then its log distinguishes the two and reports available elapsed time and the configured deadline when relevant.
3. Given an initial-run failure whose cause cannot be established, when the gate reports it, then the report identifies the uncertainty and the verdict remains blocking.

### Edge Cases

- A changed range selects a test only through a shared helper, browser setup, or a static import.
- A candidate omits, duplicates, or changes the outcome of one mutant while retaining the same total score.
- A shard mixes element and other source changes or a run selects no element source.
- Execution images, source, tests, configuration, or selection differ between runs.
- The initial run stops without a scoped log or without a reliable cause or duration.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** Reduce redundant initial test work in required CI for representative element changes while retaining the required Mutation testing check and the complete control.
- **FR-002** Preserve changed-source selection, shard entry bounds, configured limits, per-mutant verdict policy, and documented exit semantics.
- **FR-003** Before using an optimized result in required CI, demonstrate per-mutant and gate-verdict parity with the full control on matched inputs, including known failures and static, indirect, and browser coverage.
- **FR-004** Verify that evidence used to enable the faster path is complete and belongs to the exact run inputs. Use the complete control or fail closed when that evidence cannot be established.
- **FR-005** Report the initial-run duration when a reliable measurement exists. Distinguish deadlines from failed tests only when supported by the evidence, and keep both outcomes blocking.
- **FR-006** Record the equivalent button range, its derivation if the current range differs from the historical one, the matched timing results, and remaining headroom. Resolve #55 only when the results establish headroom for that range.
- **FR-007** Keep the faster path advisory if the required-gate parity and failure checks cannot be demonstrated.

### Key Entities

- **Matched comparison** ties both runs to the same source, selected mutation ranges, test inputs, runtime, and runner class.
- **Mutation result** identifies one mutation and its outcome. Aggregate scores alone do not establish parity.
- **Initial-run report** records the selection, observable duration, and cause of failure when established.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** The matched comparison has zero missing, extra, or changed mutation outcomes and the same overall verdict for each representative range.
- **SC-002** The matched candidate spends less aggregate runner time on the initial tests than the control across measured element shards, without a slower measured required-job critical path. Publish both measurements and the slowest shard's headroom.
- **SC-003** Every tested missing, mismatched, or incomplete-evidence case exercises the full control or produces a blocking result.
- **SC-004** Each diagnostic scenario emits the expected cause and available timing. A failed or uncertain initial run remains blocking.
- **SC-005** The button-range measurement publishes its elapsed time and headroom against the existing job limit and records whether #55 is resolved.

## Assumptions

- Matched hosted CI runs provide the timing comparison. Local evidence can test diagnostics and failure handling.
- This mission covers required elements mutation CI and its diagnostics. Per-mutant timeouts, shard limits, package APIs, release configuration, and unrelated gates are outside scope.
