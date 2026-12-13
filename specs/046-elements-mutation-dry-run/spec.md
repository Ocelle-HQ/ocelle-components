# Feature Specification: Reduce repeated elements mutation dry runs

**Feature Branch**: `codex/40-mutation-dry-run`  
**Created**: 2026-12-04  
**Status**: Draft  
**Input**: Triage 046 and issues #40, #38, and #55.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Evaluate a faster required mutation verdict (Priority: P1)

A contributor changes an element and gets an equally reliable required mutation verdict. A maintainer can use a comparison to decide whether a faster path meets the conditions for required CI.

**Why this priority** The full initial test run repeats for each affected element shard. Growth in the shared test suite can exhaust every shard's budget before any mutants are evaluated.

**Independent Test** Compare a candidate with the full required control on the same revision, changed ranges, runner class, and pinned runtime. Compare mutation identities, every outcome, and the gate verdict, including intentionally seeded survivors.

**Acceptance Scenarios**

1. Given representative changed ranges covering browser tests, shared and indirect coverage, and static mutants, when the candidate and the full control evaluate the same changes, then the comparison reports any differences in mutation identities, outcomes, and verdict. Required CI adopts the candidate only when the comparison meets the parity, failure-handling, and performance criteria below.
2. Given a promoted path and missing, incomplete, untrusted, or incompatible evidence needed to use it, when the required gate runs, then it uses the complete control or reports a blocking error.
3. Given a surviving mutant or an unsuccessful initial test run, when the gate evaluates the change, then its existing required check blocks the merge.
4. Given the historical button range in #55 or a current range traceable to it, when both paths run on matched hosted runners in at least two independent attempts, then the comparison reports each complete job's elapsed time and remaining time under its configured limit. Close #55 only when the required path meets the headroom criterion below.
5. Given a shard with both elements and other source, when the required gate runs, then any adopted optimization applies only to the elements entries and the other entries retain their full evaluation. Given a shard with only other source, its required evaluation uses the existing path.
6. Given a parity difference, a failure-handling gap, a missed performance criterion, or insufficient evidence, when the comparison is recorded, then the candidate remains advisory, the full control remains required, and #40 stays open. Diagnostics can land with the comparison and its adoption decision.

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

- **FR-001** Evaluate a candidate that reduces redundant initial test work for representative element changes. Retain the required Mutation testing check and the complete control.
- **FR-002** Preserve changed-source selection, shard entry bounds, configured limits, per-mutant verdict policy, and documented exit semantics.
- **FR-003** Adopt the faster path in required CI only when the matched comparison meets the parity and performance criteria in SC-001 and SC-002 and the failure cases meet SC-003. The comparison includes known failures and static, indirect, and browser coverage.
- **FR-004** Verify independently that evidence used to enable the faster path is complete and belongs to the exact current run inputs. Use the complete control or fail closed when that evidence cannot be established.
- **FR-005** Report the initial-run duration when a reliable measurement exists. Distinguish deadlines from failed tests only when supported by the evidence, and keep both outcomes blocking.
- **FR-006** Record the equivalent button range, its derivation if the current range differs from the historical one, each matched timing result, and remaining headroom. Resolve #55 only when the required path meets SC-005.
- **FR-007** If any adoption criterion is missed or lacks evidence, keep the faster path advisory and retain the full required control. Publish the evidence, the unmet criteria, and the decision to leave #40 open. Deliver the independently verified diagnostics for #38.

### Key Entities

- **Matched comparison** ties both runs to the same source, selected mutation ranges, test inputs, runtime, and runner class.
- **Mutation result** identifies one mutation and its outcome. Aggregate scores alone do not establish parity.
- **Initial-run report** records the selection, observable duration, and cause of failure when established.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** For required adoption, the matched comparison demonstrates that every required coverage case ran, records zero missing, extra, or changed mutation outcomes, and shows the same overall verdict for each representative range.
- **SC-002** For required adoption, the matched candidate spends less aggregate runner time on initial tests than the control across measured element shards on first use, including any initial tests needed to acquire eligibility evidence. A matched comparison of complete required paths shows that elapsed time from the same workflow start boundary to the required verdict is no longer after acquiring and verifying that evidence. Publish available timing, total runner work and the slowest shard's headroom. Report exact-repeat reuse separately.
- **SC-003** For required adoption, every tested missing, mismatched, or incomplete-evidence case exercises the full control or produces a blocking result.
- **SC-004** Each diagnostic scenario emits the expected cause and available timing. A failed or uncertain initial run remains blocking.
- **SC-005** Account for every expected button-range job. Publish each observed conclusion, available elapsed time, and headroom against the existing limit. Close #55 only if every expected job on the required path passes and 1.5 times the longest complete job fits within the existing limit. This uses op 015's approved margin for runner variation. Failed, cancelled, or missing required-path jobs leave #55 open.

## Assumptions

- Matched hosted CI runs provide the timing comparison. Local evidence can test diagnostics and failure handling.
- This mission covers required elements mutation CI and its diagnostics. Per-mutant timeouts, shard limits, package APIs, release configuration, and unrelated gates are outside scope.
