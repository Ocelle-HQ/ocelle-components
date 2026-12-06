---
phase: 1
round: 2
verdict: changes_requested
base: d3e130edeb91e6e82e6d746600af36e35a05940d
head: 6e3871eeffaef103297b79514fb1c74648249557
tdd_check: pass
---

# Phase 1 review, round 2

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R2-01 | blocking | `gates/lib/ci-checks-contract.ts:70–75`, `:126–135` | Removing HTML comments before recognizing headings and table delimiters can turn malformed Markdown into a passing inventory. The live verdict passed with a comment in a required delimiter cell and, separately, with a comment splitting the two required heading markers. GitHub Flavored Markdown rendered no required table in the first case and no required heading in the second. This violates FR-004 and the plan's fixed inventory syntax. | Check the Markdown block syntax before removing inline comments. Add failing real verdict tests with complete matching shard reports for the malformed delimiter and split heading. Keep the existing valid comments, fenced examples and descriptive-cell controls. |

## Test quality

The signed test-only fix commit `3f0da4b0` records nine located assertion failures. The exact replay at implementation `30b2ace3` preserved all 41 original phase assertions and all nine fix assertions, with exits 1 on the original and fix bases and exit 0 on the final implementation. There are no deferred suites or replay problems. The reviewed head adds only those replay receipts. The fix strengthens a fenced-example control and adds exact assertions for unreadable fixture paths, including the shared fallback file. [Canonical replay](tdd-check.json) · [Fix red log](red-fix-1.log)

## Checks run

- Independently ran 62 focused cases in `gates/test/plants-job.test.ts` and `gates/test/integration/plants.test.ts`. All passed. These include the real aggregate verdict with complete passing reports and the real affected runner's filesystem controls.
- In a scratch copy of the exact registry, workflow, contract and case inventory, I generated complete matching reports for all 331 cases. The unchanged contract passed. Changing the required delimiter to `| --- | --- | <!-- separator --> --- | --- |` also exited 0. The independent `cmarkgfm` render contained one table instead of two and no `Typecheck` table cell. Changing just `## Required checks` to `#<!-- separator --># Required checks` also exited 0. The render contained both tables and no `Required checks` heading. Both Plants runs printed that all 331 cases were judged as expected and emitted no execution diagnostics. [GFM table syntax](https://github.github.com/gfm/#tables-extension-)
- Repeated the canonical affected list against `d3e130ed`. It matched the recorded 331 selections and judged none. The existing verification records 13 judged registry Plants and passing Typecheck and lint, plus the live and PR #121 inventory comparisons. The correction's local scoped Mutation command exited 2 during initial test execution and produced no report. Full hosted Mutation and Plants remain required. [Plants evidence](plants.md) · [Correction verification](round-1-fixes.md)
- Verified the signed test-only commit, the exact candidate's review scope and the phase diff's whitespace.

## Earlier findings

- R1-01 is resolved. The job scan rejects deeper continuations, including across blank lines, and rejects folded and multiline quoted values. Full-verdict tests preserve exact static plain and quoted names and reject changed multiline names with `ci-check-name`. [Job-name scan](../../../../gates/lib/registry.ts#L145)
- R1-02's original commented and indented inventories now fail. The focused suite also accepts the live inventory with valid fenced and indented examples and escaped or literal comment markers in descriptions. R2-01 covers the remaining block syntax defect introduced by comment stripping. [Markdown scan](../../../../gates/lib/ci-checks-contract.ts#L42)
- R1-03 is resolved. The real affected runner uses the shared contract for an absent override. A directory or dangling symlink adds the path-specific fixture exit 2 and the affected verdict retains exit 1. A required unreadable live contract still makes the aggregate CLI exit 2. [Fixture read](../../../../gates/bin/plants.ts#L655)
