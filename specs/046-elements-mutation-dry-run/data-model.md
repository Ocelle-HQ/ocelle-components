# Data model

## Standard shard

An ordered nonempty list of original selectors and a count of changed lines. Each selector refers to one changed file or an existing cut range. A shard carries at most 10 selectors and 250 changed lines, with at most one selector per path.

## Candidate shard

Either one unchanged standard shard or a deterministic pair of distinct element-only standard shards. A pair's selectors are the exact union of its parents, with no overlapping paths. Each standard shard belongs to exactly one candidate shard.

## Comparison

An evaluation pins the sample head, tree and base, runner and toolchain identity, mutation and test configuration, and an expected plan with one record per arm. An arm records planner selectors and effective mutation arguments separately. Its receipt records both observed forms, verdict and initial-run timing, and a complete mutant inventory checked at the raw report boundary. A stable mutant key contains file, start and end position, mutator and replacement. Record status separately and preserve multiset counts and explicit zero-mutant entries.

Each arm has a hosted identity with repository, workflow run and current attempt, PR candidate head and base, tested merge, expected arm and artifact identity, and an independently matched job identity, conclusion and complete job timing. Pair timing describes advisory jobs. A first-use comparison records the complete standard and candidate job inventories, evidence acquisition and verification jobs and dependencies, initial-test work, total runner work, the common workflow start boundary and required verdict completion. Any exact-repeat reuse measurement is independent of that comparison.

A witness records its category, expected arm assignment, selected range and stable mutant key. For static behavior it identifies an actual static classification. For indirect and browser coverage it ties a raw coverage record to a named test, test file and executed project, showing the shared-helper route where applicable. A comparison is indeterminate when required identity, timing, mutation or witness evidence is absent or mismatched. Button evidence also tracks each expected job across attempts, including missing jobs that cannot have a receipt.

An adoption record identifies the exact current execution inputs eligible for required promotion. It links the validated comparison and hosted timings, the tested merge and base, and the input identities needed to verify eligibility again when the required check runs.

## Initial run

Each Stryker invocation and configuration has its own stdout and stderr. Attributed start and outcome records establish a completed baseline with available test count and duration, a confirmed test failure, or a confirmed deadline with the effective configured limit. Missing or conflicting attribution yields an indeterminate outcome. The mutation report carries the authoritative gate verdict independently.
