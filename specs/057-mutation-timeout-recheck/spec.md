# Feature Specification — Mutation timeout recheck

**Feature branch** `codex/33-mutation-timeout-recheck`

**Created** 2026-12-04

**Status** Draft

**Input** [Issue #33](https://github.com/Ocelle-HQ/ocelle-components/issues/33) and [approved triage 057](../../triage/057-mutation-timeout-recheck.md).

## User Scenarios & Testing

### User Story 1 — Prove exact, bounded rechecks before changing required CI (Priority P1)

A maintainer can review whether a test really ran against the same timed-out mutant and whether the extra work fits the shard's budget. The current required result stays authoritative during this proof.

**Why this priority.** A wrong identity or an unmeasured retry could make a false pass harder to detect. The current policies already distinguish the initial test deadline from the deadline for a particular mutant.

**Independent test.** Use the pinned mutation runner with ordinary and element configurations. Compare the full original changed-line timeout inventory, the expected retry identities and the observed execution and result evidence. Exercise a known survivor masked by a first timeout, a reproducible repeat timeout, and a sample containing neighboring same-span replacements and both static and ordinary coverage. Measure complete hosted no-timeout, single-timeout and dense-timeout samples. Exercise exhaustion independently of normal runner variance.

1. **Given** a completed first invocation on the full approved selection, **when** retry eligibility is determined, **then** every in-scope timeout appears in the expected inventory and the only eligible work is one fresh retry per identity. A completed invocation with no in-scope timeouts starts no retry execution.
2. **Given** two mutations at the same source span with different replacements, **when** one is eligible for retry, **then** observed execution identifies only the intended mutation. If both are eligible, their executions and results are independently identifiable and serial. A shared source span, aggregate count or run-local identifier alone supplies no credit.
3. **Given** an eligible retry within the remaining budget, **when** it executes, **then** the evidence identifies the actual effective original and retry per-mutant deadlines and shows the latter is strictly greater. It accounts for preparation, initial tests, execution, process shutdown and evidence reporting. Runtime evidence shows at most one mutant executing in the retry at a time.
4. **Given** a retry cannot fit the remaining allowance or the cumulative limit is reached during it, **when** the shard ends its work, **then** the unverified identities and exhaustion reason remain visible. No additional retry starts after the limit is reached. Any in-flight work, including workers, ends within the budget reserved for shutdown and reporting.
5. **Given** an earlier report, a different test selection or an incomplete, extra, invalid or contradictory execution result, **when** it is assessed for promotion proof, **then** the candidate does not qualify. Available timing, findings and blockers remain reviewable while the current required check continues to run.

### User Story 2 — Use verified retries to decide the required Mutation verdict (Priority P2)

After an independent promotion review, a contributor sees a blocking finding when a timeout hides a survivor. A reviewer can trace a result that counts as detected to a completed retry of the exact mutant.

**Why this priority.** The historical required run counted a timed-out mutation as detected even though the same replacement survived in two corresponding local runs. Required credit needs positive evidence of the repeat timeout. [Historical job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/43445129460/job/131952825784) · [Local proof](../006-storybook-workbench/reviews/landing/round-1-mutation-shard-92.log)

**Independent test.** Submit controlled, identity-matched outcomes and incomplete evidence to both the normal gate and the required check at the promotion checkpoint. Assert the exact exit class, findings, recorded retry evidence and aggregate required result. Re-run existing non-timeout and selector controls on the same candidate.

1. **Given** fresh complete matching retry evidence for every original timeout and every retry again reports `Timeout`, **when** the remaining results have no findings, **then** the gate counts those timeouts as detected, records each separately and exits 0. The required aggregate succeeds only when every required part has an eligible result.
2. **Given** a verified retry reports `Survived` or `NoCoverage` and all required evidence is otherwise complete, **when** the result is judged, **then** the exact identity is a blocking finding with exit 1. Existing non-timeout findings continue to block under their current rules.
3. **Given** any required retry is stale, missing, duplicated, ambiguous, outside the selection, malformed, cancelled, exhausted or reports a different outcome outside the supported finding cases, **when** the result is judged, **then** the gate exits 2 and reports which identities it could not judge and why. If other results already establish a finding, it remains visible in the retained diagnostics even when an unable-to-judge condition takes precedence. The required aggregate blocks both outcomes.
4. **Given** the normal whole-diff path, a standard shard, a no-timeout run or an initial test deadline, **when** it is judged, **then** its selectors, full first-pass execution and non-timeout policies retain their existing contracts. An initial test deadline or a failed runner cannot supply a per-mutant `Timeout` result.

### Edge Cases

- Identical line ranges or the same numeric identifier can describe different mutants. Correlation needs full source positions and the exact replacement. Keep an absent replacement distinguishable from an empty one, and fail evidence that cannot establish the mutation definition.
- A report containing extra mutants or additional attempts cannot become eligible by dropping rows. A narrower range can still execute a neighbor at the same span. Any confirmed out-of-selection result makes the retry evidence ineligible.
- A failed initial test run, an interrupted child or a missing terminal result can accompany partial report output. They do not establish which mutant timed out. A verified first-run timeout with no eligible capacity left remains unresolved after promotion.
- Mixed original results can include an ordinary finding, a verified retry finding and an unverified retry. The exposed diagnostics retain the confirmed findings and the final exit class signals the missing evidence.

## Requirements

### Functional Requirements

- **FR-001.** Preserve the complete standard first invocation and eligibility for changed package and gate source. Preserve whole-diff and explicit shard selection, established cuts and the 30 changed-line entry, 10 entry and 250 changed-line shard limits. Preserve the plan JSON and existing selector validation, test projects, coverage rules, type checker and equivalent-record policy. Mutants outside the original changed-line selection do not become eligible for retry.
- **FR-002.** Derive the complete original changed-line timeout inventory from the initial execution for the exact tested revision, verified base and effective selection. Match a retry to its immutable origin and configuration by repository-relative path, full start and end line and column, mutator and exact replacement. Compare the expected inventory against the full observed retry execution and result inventories before granting credit. Each eligible identity has at most one fresh retry and one terminal result. Require evidence of actual execution and exact identity membership, including no extra or duplicate mutations or attempts.
- **FR-003.** Retain the first run's source, test inputs, runtime, coverage basis, type checking and applicable configuration for the recheck. The controlled differences are exact mutant isolation, serial execution and a verified longer effective per-mutant deadline. Preserve the existing initial-test limits and existing ordinary and element job ceilings. Do not initiate extra work for a no-timeout result.
- **FR-004.** Enforce one cumulative retry allowance per shard that includes required setup, initial tests, mutation execution, stopping child processes and producing evidence. Bound it within the applicable 10-minute ordinary or 75-minute element job ceiling and leave an explicitly measured shutdown and reporting reserve. Preserve the 45-minute element initial-run limit and the pinned default initial-run policy. Treat inability to start, finish or record a required retry within the allowance as unavailable evidence.
- **FR-005.** Produce attributable evidence per invocation and identity. Record the exact tested inputs, first and retry statuses, effective per-mutant deadlines, retry count, coverage of the expected inventory, observed timing for the retry and whole shard, and any reason evidence is unavailable. Distinguish scheduled, actually executed, completed and unverified work. The full hosted timing record accounts for setup, initial tests, mutation time, shutdown and reporting, using the job's actual start-to-completion interval. Missing identity, deadline, completeness or budget evidence cannot qualify a retry. Retain safe operator-readable diagnostics even if a retry cannot produce its ordinary report.
- **FR-006.** Keep the current required path authoritative until independent promotion review accepts evidence of exact execution and identity matching, complete hosted headroom on the representative samples, and the failure behavior in User Story 2. The reviewed candidate must demonstrate the seeded masked survivor and repeat-timeout results and reconcile the shared gate changes on the exact integrated inputs. If the proof is unsupported or incomplete, the candidate remains advisory.
- **FR-007.** After promotion, count an original `Timeout` as detected only when its verified matching retry also reports `Timeout`. A matching `Survived` or `NoCoverage` is a finding. Every other retry outcome, including a contradictory `Killed` or an unexpected error, is unable to judge that original timeout. Only a complete result with no findings may exit 0. A complete result with findings exits 1. Any unable-to-judge condition exits 2 and blocks required CI. Preserve known finding identities in retained diagnostics with the existing exit-2 stdout contract.
- **FR-008.** Retain the existing non-timeout verdicts, ordinary error behavior, report and finding ordering, and `record`, `compile-error` and `zero-mutants` consumers. Log every original timeout and retry outcome. Report first-run timeouts and verified repeat timeouts distinctly in the evidence, and count each original mutant once in the gate verdict. Update the dated foundation timeout policy and the mutation output contract with the promoted behavior. Verify the ordinary gate and required aggregate with test-first cases and retained Mutation Plants.

### Key Entities

- **Mutant identity** — Tested source and configuration, repository-relative path, full location, mutator and exact replacement.
- **First invocation** — The complete standard execution for the selected changed lines and its original outcomes, including the timeout inventory.
- **Retry evidence** — Fresh identity-bound execution, effective deadline, observed timing and terminal status, or a specific reason the result is unverified.
- **Shard timing record** — Hosted whole-job duration, cumulative retry allowance and measured costs including shutdown and reporting.

## Success Criteria

### Measurable Outcomes

- **SC-001.** In pinned real-runner proofs covering ordinary and element configurations, account for 100% of the in-scope timeout inventory, with zero omitted, extra or duplicate retry executions or claimed results. Include distinguishable same-span replacements and static and ordinary coverage witnesses. Inspect actual execution as well as reported status. A seeded first-timeout survivor and a reproducible repeat timeout each reach their specified outcome in the candidate.
- **SC-002.** Collect complete hosted job timings for matched ordinary and element samples with zero, one and multiple timeouts. Every qualifying job fits its existing 10-minute or 75-minute ceiling with measured shutdown and reporting reserve. A no-timeout control has zero retry invocations. Each eligible identity runs at most once, serially, under a verified strictly longer effective per-mutant deadline. Budget-exhaustion evidence includes unfinished identities and confirms work ended with the reserved time to report.
- **SC-003.** The test-first verdict matrix proves exit 0 for complete verified passing evidence, exit 1 for complete evidence with a `Survived` or `NoCoverage` finding, and exit 2 for each invalid or unavailable evidence class, including contradictory statuses and an unresolved retry alongside a confirmed finding. A controlled hosted negative proof shows that the required aggregate blocks both exit 1 and exit 2 and exposes the actionable result. The matrix also proves the distinction between an initial-test deadline, another runner failure and a per-mutant timeout.
- **SC-004.** At the independent promotion checkpoint, the exact integrated candidate has the full evidence above and passes the repository's required checks and existing Mutation Plants. Before promotion the current required path remains authoritative. The reviewed whole-diff, shard, no-timeout and non-timeout controls retain their results and applicable output contracts. Record and retain any failed or missing sample with an explicit promotion decision.

## Assumptions

- The pinned feasibility reference is Stryker 10.1.1. It permits location-aware selection, and several mutations can share the same location. Its effective per-mutant timeout depends on baseline and overhead terms as well as configured options. An isolated retry, a verified effective increase and end-to-end headroom are evidence obligations for this mission. [Feasibility record](../../triage/057-mutation-timeout-recheck.md)
- Mission 046 owns #40's advisory compaction comparison, #38's initial-test diagnostics and the #55 button-shard margin. Review shared-file integration against its established selectors, attribution, reports and role in the current required path. The release workflow owns the callable mutation base and retains both release and pull-request inputs. [Issue #40](https://github.com/Ocelle-HQ/ocelle-components/issues/40) · [Release PR #121](https://github.com/Ocelle-HQ/ocelle-components/pull/121)
- The historical #33 run establishes the failure mode and supplies no present-day performance baseline. Compare the same current inputs on equivalent hosted runner and setup conditions before drawing a headroom conclusion.
