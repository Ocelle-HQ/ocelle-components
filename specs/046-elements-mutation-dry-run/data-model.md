# Data model

## Standard shard

An ordered nonempty list of original selectors and a count of changed lines. Each selector refers to one changed file or an existing cut range. A shard carries at most 10 selectors and 250 changed lines, with at most one selector per path.

## Candidate shard

Either one unchanged standard shard or a deterministic pair of distinct element-only standard shards. A pair's selectors are the exact union of its parents, with no overlapping paths. Each standard shard belongs to exactly one candidate shard.

## Comparison

An evaluation identifies the checked-out tree, base, runtime and configuration, expected control and candidate selectors, and one receipt per arm. A receipt records complete selected entries, stable mutant keys and statuses, verdict and timing. A comparison is indeterminate when required evidence is absent or mismatched.

## Initial run

Each Stryker invocation reports a completed baseline with available test count and duration, a confirmed test failure, a confirmed deadline, or an indeterminate failure. The mutation report carries the authoritative gate verdict independently.
