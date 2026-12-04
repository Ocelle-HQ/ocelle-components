# Implementation Plan: Reduce repeated elements mutation dry runs

**Branch**: `codex/40-mutation-dry-run` | **Date** 2026-12-04 | [Specification](spec.md)

## Summary

Keep the full elements test selection for every invocation. Evaluate compaction of compatible standard element-only shards so a single initial test run can serve both sets of unchanged selectors, then compare the results with the two usual invocations. Report initial-run outcomes on the normal gate independently of the experiment.

## Technical Context

- Node 26.13.0, pnpm 12.16.1, TypeScript, Stryker 10.1.1, Vitest 5.0.5, and pinned Playwright Chromium.
- The mutation planner emits changed-line shards consumed by the GitHub Actions matrix. The required status is **Mutation testing**. Reports are JSON artifacts and process logs.
- The candidate keeps the existing 30 changed lines per entry, 10 entries and 250 total changed lines per job, one entry per file, existing split points, and the 75-minute element and 10-minute other job limits.

## Constitution Check

- Approved triage 046 is linked. The plan changes repository tooling with no public package, dependency, accessibility, or security behavior change.
- Each phase starts with a test-only red commit. Use existing gate fixtures and Plants to prove that exit 1 can still reach the blocking verdict, including a deliberate surviving test mutant in the comparison.
- Keep the existing required path until the exact hosted candidate passes parity, failure, and cost conditions. The candidate must use the existing selector and Stryker paths. The current gate's verdict, missing-report handling, findings, and exit semantics remain authoritative.
- Only a reviewed plan and a passing integrated candidate can change what CI selects. The design requires no exception to the constitution.

## Project Structure

- `gates/lib/mutation/shards.ts` owns shard shape and bounds. Generate the standard plan first and use its entries unchanged.
- `gates/bin/mutation.ts` owns invocation and reports. Reuse its explicit standard selection and full test configuration for control and candidate. Keep optional experiment flags out of the default invocation.
- `gates/lib/mutation/report.ts`, focused gate tests, and existing pinned Stryker fixtures cover report and process behavior.
- Use the existing PR opt-in and artifact pattern under `.github/workflows/` for the evaluation. The evaluation must be advisory until promotion has separately passed and is reviewed.
- Update `gates/README.md` and the mutation output documentation for any visible diagnostic or adopted planner change. Link exact hosted evidence from the mission verification record.

## Design

### Phase 1 — Prove or disprove compacted element shards

1. Produce the standard plan. In deterministic order, try pairing a standard element-only shard with the first later compatible element-only shard. Two whole shards can pair only if their path sets are disjoint, their combined original entries are at most 10, and their combined original changed-line count is at most 250. Consume each shard at most once. Leave all other jobs intact. Do not join ranges or change entry selectors.
2. Run the exact standard controls and a compacted candidate on the same verified source tree and base. Each arm uses the full pinned mutation configuration. Record the unchanged standard selector list for each control, the candidate's union, actual runtime identity, execution verdict, complete mutation observations, initial-test timing, job elapsed time and any setup overhead.
3. Before comparing, require exact arm identities, input equivalence, complete receipts, unchanged selection and expected verdict/exit pairing. Canonicalize stable mutant keys by file, absolute source position, mutator and replacement. Ignore run-local numeric IDs. Compare the union of control observations to the candidate by identity and status, including zero-mutant entries and the seeded survivor. Missing or contradictory results cannot establish parity.
4. For historical samples, select two multi-file cases with compatible pairs and verify case coverage before running. Add compact integration fixtures for static, indirect and browser-related test coverage and a failing survivor. Measure the button range from #55 or a traceable current range separately if it has no compatible pair. Include an uncompactable case and a mixed-source case.
5. The required planner continues to use the standard plan during measurement. After the integrated candidate has hosted parity and timing evidence, promotion requires the spec's conditions and a reviewed, test-first change to the required planner. Keep the standard choice on ineligible input. If conditions fail, retain advisory evidence and leave #40 open.

### Phase 2 — Expose initial-test timing and cause

Read Stryker's pinned initial-test log markers with a focused parser. Emit a bounded diagnostic for each configuration, with test count and elapsed time on success. A clearly identified deadline reports the configured limit and observed time if known. A clearly identified initial test failure reports that outcome. Missing or contradictory evidence remains indeterminate. Keep existing report classification and exit values independent of this diagnostic.

## Verification

- Focused shard, report, configuration, and integration tests verify exact selectors, existing cuts, bounds, no duplicate file in any shard, stable order, unchanged mixed/default jobs, ineligible input, and valid and invalid comparison receipts.
- Exercise existing Plants plus a seeded mutation case that produces the same survivor and blocks on both arms. Demonstrate diagnostics using fixture logs and unchanged verdicts.
- On hosted CI, use equal runner images and pinned versions for every paired comparison. Report both aggregate initial-test time and candidate versus concurrent-control critical path with job setup included. Test no fewer than two matched runs for the button headroom calculation. Report the slowest observed passing relevant job and its 1.5× timing margin against the existing cap.
- Verify the final PR's required checks from the exact integrated merge revision. A late change to test inputs or the selected candidate requires a fresh matched comparison where it affects the evidence.

## Complexity Tracking

No exceptions.
