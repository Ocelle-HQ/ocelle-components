# Research: Repeated elements mutation dry runs

## Decision

Compare compaction across files of compatible whole standard shards. Retain all original selectors, source cuts, configuration, and caps. Treat the comparison as advisory until hosted evidence establishes required-path eligibility.

## Rationale

The existing planner scans path-sorted entries and considers only its last shard. Multiple separate ranges in adjacent files can leave otherwise compatible jobs underfilled. Two independent 60-line changes can produce three jobs, then compact to two by pairing the first and last jobs across different files. The compaction removes one full initial test run and preserves the planner's one-range-per-file rule.

A projection over the #105 squash diff identified 9 compatible pairs among 37 element-only jobs. The #110 squash diff has one compatible pair among five element-only jobs. Several other recent diffs have no compatible pairs. These counts establish eligible cases, not reduced elapsed time or mutation parity. Combining work can lengthen the longest job, so report both aggregate seconds and critical path.

## Alternatives considered

- Stryker incremental mode still runs the instrumented initial test suite before planning which mutants to rerun. Its cached decisions do not replace the required run.
- Reusing coverage across independent jobs currently requires undocumented internals for mutant IDs, coverage and test timing tied to instrumented source.
- Selecting related tests can remove static-mutant coverage and may miss indirect scenarios. Existing related-file runs remain advisory.
- The older grouped shadow combines contiguous same-file selectors and can introduce mutants that span existing cuts. It does not answer exact per-mutant parity for the current gate.

## Diagnostic source

Stryker's pinned DryRunExecutor distinguishes a reached deadline from a failed initial test run in its own log markers. It can later print a generic failure summary for both. Use the specific markers only when independently attributable to that process and configuration. Keep existing report classification authoritative.
