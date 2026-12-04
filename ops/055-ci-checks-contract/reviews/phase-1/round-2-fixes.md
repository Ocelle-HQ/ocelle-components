# Phase 1, round 2 fix plan

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R2-01 | Planned | Two independent real `--verdict` cases reject a comment that splits the required heading marker and a comment in the required table delimiter. Each uses complete passing shard reports for the current inventory. | `gates/test/integration/plants.test.ts`, `gates/lib/ci-checks-contract.ts` |

## R2-01. Preserve Markdown block syntax

1. Extend the existing `contractVerdict()` integration cases. Keep each case's unchanged contract as a passing control. Change only the specified line in the live `ci-checks.md` and reuse the same complete reports. The current base has 331 case records. Derive the count from the fixture so the proof covers the actual candidate inventory.

   - Replace `## Required checks` with `#<!-- separator --># Required checks`. Expect exit 1, one `invalid-ci-contract` line at the live contract path with `## Required checks must appear exactly once`, the existing one-problem summary and empty stderr.
   - Replace the required table's first delimiter line `| --- | --- | --- | --- |` with `| --- | --- | <!-- separator --> --- | --- |`. Expect exit 1, one `invalid-ci-contract` line at the live contract path with `Required checks has a malformed table delimiter`, the existing one-problem summary and empty stderr.

   The independent `cmarkgfm` witness in the review rendered two tables and a required heading for the unchanged contract. It rendered both tables without the required heading for the split marker, and only the helper table for the comment in the delimiter. Both malformed inputs currently return exit 0 from Plants. [Round 2 review](round-2.md)

2. Commit the integration tests alone, signed off, before editing the parser. Run `.specify/extensions/story/scripts/red.sh 1 fix-2`. Require `recorded: true` with both located assertions, each failing because the complete verdict reports success. Keep the phase and `fix-1` test sources and evidence intact.

3. Make the correction in `gates/lib/ci-checks-contract.ts` after the red record. Recognize the active heading marker, table delimiter and row boundaries from the raw Markdown under the existing fence, HTML comment and indented-block rules. Preserve the literal heading marker and its whitespace before evaluating visible heading text. Validate the raw delimiter cells before inline comment processing. Apply visible-text handling to content within recognized structures, with the existing rules for IDs, labels, counts, alignment and escaped separators. An already-available parser is an option if its verified GFM block handling supplies the same observable behavior. Scope the change to the effective required and helper inventories and keep the existing rules for historical prose and descriptions.

4. Verify the original and round 1 cases alongside the two new assertions. Valid comments outside the block markers, inline count comments, literal markers in code spans, escaped markers and pipes, CRLF, fenced or indented examples, and valid exact static workflow names still pass. Whole commented inventories, indented or hidden tables and counts, and changed multiline workflow names still fail with their established findings. Keep the absent override, directory, dangling link and unreadable live contract outcomes, including the distinct fixture and aggregate exit behavior.

5. Run `.specify/extensions/story/scripts/tdd-check.sh 1` and confirm the two `fix-2` assertions and the existing phase and `fix-1` evidence. Run the focused gate and CLI suites, Typecheck, changed-file Code and Test lint, and scoped Mutation for the corrected source. Record the actual outcome and any missing report. Follow the existing CI-first Plants selection decision and retain full hosted Plants, Mutation and all other required landing checks. Keep the approved registry, workflow, release and ruleset scope. [Affected Plants evidence](plants.md)
