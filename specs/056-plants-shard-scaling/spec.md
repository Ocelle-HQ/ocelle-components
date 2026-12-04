# Feature Specification — Plants shard scaling

**Feature branch** `codex/48-plants-shard-scaling`

**Created** 2026-12-04

**Status** Draft

**Input** [Issue #48](https://github.com/Ocelle-HQ/ocelle-components/issues/48), [issue #34](https://github.com/Ocelle-HQ/ocelle-components/issues/34) and [approved triage 056](../../triage/056-plants-shard-scaling.md)

## User Scenarios & Testing

### User Story 1 — Get a complete Plants verdict as Storybook grows (Priority P1)

A contributor adding stories receives a timely required Plants result. A reviewer can tell that the run judged the entire registry and that each case still proves the behavior it was written to check.

**Why this priority.** A single Visual plant already occupies some of the slowest shards. At the current story count, the Plants step alone can exceed the whole-job budget.

**Independent test.** On the same registered cases and story inputs, compare the new verdict, coverage and reported findings with the established full execution. Exercise a larger story inventory and independently submit complete and incomplete execution evidence to the aggregate check.

1. **Given** a registry and execution inputs, **when** the hosted check completes, **then** the aggregate reconciles each expected shard's reports with its actual hosted job and conclusion for the exact tested revision, workflow run and attempt. It records one final judgment for each registered case and reports success only if every expected shard succeeds and every case produces its expected result. Identical inputs yield the same expected work inventory.
2. **Given** an added story that cannot affect a particular plant's behavior, **when** its workload is compared with the workload on the smaller story inventory, **then** that case can still demonstrate the same result and findings without repeating extra capture or audit work for the unrelated story. When a case depends on repository content, its evidence covers every input in the case's established scope and preserves any finding affected by the added story.
3. **Given** missing, duplicate, foreign, malformed, skipped or unexecuted required work, **when** the aggregate checks the evidence, **then** it refuses a successful verdict and identifies the affected work and the reason. This includes a complete report from another attempt with the identical work inventory and a valid-looking report from a current shard whose job failed or was cancelled. An unexpected outcome from a case whose execution is verified is reported as a case failure. A shard failure or cancellation that prevents verification is reported as an execution error.
4. **Given** the same full Storybook index, **when** required Visual and Accessibility run, **then** their published checks still cover every indexed story in light and dark, Visual judges both required engines, and Accessibility retains its published rules and exception behavior.

### User Story 2 — Finish each hosted Plants shard with disk headroom (Priority P2)

A maintainer can distinguish cleanup cost from plant execution and confirm the runner has enough disk for the assigned shard.

**Why this priority.** Cleanup can consume several minutes even on a runner that starts with ample free disk. A low-space runner still needs enough disk to complete its assigned work.

**Independent test.** Exercise the runner preparation behavior with sufficient, recoverable low and insufficient disk. On a complete hosted candidate, record each shard's cleanup time, Plants step time, job wall time and final free space.

1. **Given** a runner with enough free disk to perform the assigned work and retain the required reserve, **when** it prepares the shard, **then** preparation completes without removing unnecessary toolsets or spending time attempting to recover space it does not need.
2. **Given** a runner below the safe starting space for the assigned work, **when** it prepares the shard, **then** cleanup is bounded and the shard rechecks capacity. A runner that recovers adequate space proceeds. If it cannot reach adequate capacity within the cleanup allowance, the run reports the disk condition and cannot produce a successful shard result.
3. **Given** a complete hosted candidate at the current full inventory, **when** the reviewer checks the job and disk evidence, **then** every Plants shard finishes in 570 seconds or less and ends with at least 4,294,967,296 available bytes (4 GiB) on the filesystem used for its work. The reviewer can distinguish startup, cleanup, Plants execution and remaining job overhead, and verify that any disk use after the measurement is accounted for.

### User Story 3 — Keep integration proofs reliable as the repository grows (Priority P3)

A contributor can run the named Visual, Axe and Plants robustness integration cases with predictable time and still trust what their assertions prove.

**Why this priority.** Visual's integration budget previously had to increase with the story count. Axe and Plants robustness still have shorter budgets and exercise different workloads.

**Independent test.** Compare before-and-after measurements for each named suite on equivalent inputs and comparable runners. Use the same story inventory, baselines and exceptions where applicable, and the same synthetic variants for Plants robustness. Verify the assertions through the normal hosted test entry point on the exact candidate and report each suite's timing separately.

1. **Given** the full repository Storybook index and its baselines, **when** the Visual integration case runs under Docker, **then** it checks two captures of every indexed story in light and dark, verifies the exact story-theme count and baseline-match result, and confirms that no unexpected output remains. It completes within its existing 1,200-second case budget.
2. **Given** the full repository Storybook index, its exceptions and the Axe fixtures, **when** the Axe cases run, **then** they verify the full story-theme count, the exact exception notes and the absence of findings on the successful repository run. The added unlabelled-button story increases the checked count by two and produces the expected finding in each theme while preserving those notes. The malformed exceptions fail before the build and the missing browser produces the established error. Each case completes within its existing 600-second budget.
3. **Given** the three neighboring token and pair variants, **when** the Plants robustness cases run in their synthetic workspace, **then** each retains the successful contrast-gate result, the exact missing-gate findings for the omitted gates, and the execution evidence and expected outcomes for every contrast, brand-rule and Plants registry case in the fixture. Each completes within its existing 600-second case budget. Its workload and timing are reported independently of the repository story-count measurement.

### Edge Cases

- A plant can legitimately expect a passing, failing or infrastructure-error result. An infrastructure interruption that prevents a planned plant from delivering its defined result does not count as that case's expected error.
- Registry growth or a shared dependency change can extend required coverage without adding a plant. The aggregate uses the complete expected inventory for the tested inputs. Reports from a different planned inventory cannot satisfy it.
- A missing artifact, ambiguous report, canceled job, unavailable engine or incomplete run leaves coverage unverified. A low-space runner can fail preparation before it produces normal plant evidence.
- A job can report a green gate yet exceed its wall budget because of cleanup or other overhead. Missing or invalid timestamps and disk measurements leave the affected threshold unverified.

## Requirements

### Functional Requirements

- **FR-001.** The required Plants check must define the expected work for the tested inputs and reconcile observed work against it. In hosted CI, independently verify each expected shard's job identity and conclusion and bind its evidence to the assigned work, exact tested revision, workflow run and attempt. Where CI tests a merge, use that tested merge revision. Each registered case must receive exactly one final judgment, with the exact findings and verdict required by its existing contract. The work inventory must be reproducible for equivalent inputs.
- **FR-002.** Each optimized case must preserve the established passing, failing and expected error outcomes and the inputs needed to produce them. An unrelated story addition must leave the case-local capture or audit workload unchanged. An addition that can affect a repository-dependent case must receive the coverage that case requires.
- **FR-003.** The aggregate must reject missing, duplicate, unexpected, invalid, skipped or unexecuted planned work. A report alone cannot establish a successful shard. Evidence from a different tested revision, workflow run or attempt, or from a shard job whose conclusion does not substantiate successful execution, cannot count as successful work. The aggregate must distinguish a verified case outcome that differs from its expectation from failed execution or invalid evidence, preserving the success, finding and unable-to-judge meanings of exits 0, 1 and 2.
- **FR-004.** Required Visual and Accessibility must continue to judge the complete built story inventory in both themes every time those checks are required. Visual must keep both required engines and its baseline judgments. Accessibility must keep its rule set, render checks, findings and exception validation. Required Plants still judges all cases even when local work uses affected selection.
- **FR-005.** Shard preparation must have a declared, verifiable upper time bound for cleanup and act on actual disk need for its assigned workload. It must provide a clear disk diagnostic when available space is insufficient and cannot be recovered within the bound. Each shard in the qualifying run must show at least 4,294,967,296 available bytes on its work filesystem at job end. Record the sampling point and account for any later disk use. Rounded display values cannot establish the byte threshold.
- **FR-006.** A qualifying hosted run must record the exact tested revision, workflow run and attempt, registry and workload size, expected and observed coverage, and each shard's verified job identity and conclusion, wall time, cleanup time, Plants step time and available bytes at job end. Report the slowest shards and total shard runner time. Use hosted job start to completion for the 570-second threshold, including preparation and post-work overhead. Identify unavailable measurements explicitly.
- **FR-007.** Keep the Visual, Axe and Plants robustness coverage described in Story 3 through the normal integration test entry point. Keep their respective case budgets of 1,200, 600 and 600 seconds. Measure each named suite separately before and after any change for comparison on equivalent inputs.

### Key Entities

- **Plant case** — A registered gate scenario with a defined input scope, expected outcome and expected findings.
- **Required Plants run** — The exact tested revision, hosted workflow run and attempt, with a planned work inventory, verified shard jobs, observed case evidence and an aggregate judgment.
- **Plants shard** — A hosted job assigned part of a run's expected work, with timing and disk measurements.
- **Story inventory** — The set of indexed stories and their required theme and engine coverage where applicable.

## Success Criteria

### Measurable Outcomes

- **SC-001.** On equivalent full inputs, the new required run accounts for 100% of registered cases and produces the same expected result and findings for each. Exercise an unexpected case result and each incomplete-evidence class from Story 1. All are rejected with diagnostics that identify the affected work.
- **SC-002.** On two representative story inventories of different sizes, compare the affected cases and show that case-local work does not grow solely with unrelated story additions. Show that a repository-dependent case retains its required coverage and findings when a relevant story is added. Full Visual and Accessibility evidence matches the exact current indexed story and theme inventory, with both required Visual engines.
- **SC-003.** One complete hosted run on the exact candidate judges the full registry. Its verified workflow attempt contains every expected shard job, and each succeeds at or below 570 seconds with at least 4,294,967,296 available bytes at job end. Evidence checks accept equality at both limits, reject elapsed time above the limit or available space one byte below the floor, and leave missing measurements unverified. The comparison to the PR #120 baseline identifies story and case counts, cleanup, Plants step and whole-job times, and total runner time, with gaps marked explicitly. Independent sufficient-space, recoverable-low-space and insufficient-space cases demonstrate the cleanup bound and resulting admission decision.
- **SC-004.** The required hosted test run passes all three named integration suites with the complete Story 3 witnesses and each named case within its existing limit. Before-and-after measurements on equivalent inputs identify the longest affected case in each suite and report the synthetic robustness timings independently of the repository Visual and Axe workloads. Retained evidence identifies the exact candidate, measured inputs, elapsed times and preserved assertions.

## Assumptions

- The baseline is 445 Storybook stories, 326 plants and 77 hosted shards on the reviewed PR #120 inputs. Those counts describe the comparison point. Acceptance applies to the full current inventory of the exact candidate. [Baseline run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47235399789)
- The full required Plants, Visual and Accessibility results remain independent of local affected selection. Issue #66 owns the affected selection policy. Issue #112 and release PR #121 own their Visual observation and release job inventory changes. [Issue #66](https://github.com/Ocelle-HQ/ocelle-components/issues/66) · [Issue #112](https://github.com/Ocelle-HQ/ocelle-components/issues/112) · [Release PR #121](https://github.com/Ocelle-HQ/ocelle-components/pull/121)
- Hosted runner capacity and availability can vary. Timing acceptance uses a complete measured run, and the low-space admission behavior has independent evidence. The approved scope sets no package API or version changes.
