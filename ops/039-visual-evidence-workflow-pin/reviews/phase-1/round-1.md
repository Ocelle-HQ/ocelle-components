---
phase: 1
round: 1
verdict: changes_requested
base: 0eabec85f9509aaf1a7004facd783ef85de0eb5e
head: ae643b4752c6a32fba3e6ec75d7e4a1e423b340a
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|---|---|---|---|---|
| R1-01 | blocking | `tooling/speckit/bin/evidence-reuse-observe.ts:258`, `:287` | The parser rejects ordinary block declarations outside the Visual audit scope. Adding only an inline comment to the existing unrelated `mutation-plan` header makes the observer reject the workflow before inventory and runtime checks. The comment changes no job or inherited setting. An unrelated job with a valid mixed-case job ID also fails. This leaves acceptance scenario 1 incomplete. | Add a red offline case for the unrelated header comment and a valid mixed-case sibling job ID. Accept these unambiguous block headers while preserving the rejection of duplicate keys, unsupported relevant declarations, and drift in the audited definition. |

The extracted parser produced the pinned digest for the current workflow and the existing lowercase unrelated-job fixture. Changing only the existing line `mutation-plan:` to `mutation-plan: # Plan the mutation shards` returned “the Visual workflow audit rejected an unsupported event or job declaration.” The sibling entry stores the comment as a scalar value. The mixed-case block failed the key regex before any contract comparison.

## Test quality

Test-only red commit `d03d3b2489a1e7ed85f5d359237d08c3ce81f716` has ten intended assertion failures. The two positive cases check that the exact workflow blobs reach the existing runtime safeguard. The eight negative cases assert rejection at the independent audit and absence of the audit receipt. The test file is unchanged after red. The exact-head replay at `ae643b47` passed with base exit 1 and head exit 0.

## Checks run

- Independent focused observer and policy suites passed all 167 tests with the committed timeouts.
- Typecheck, code lint (774 files), test lint (589 files), sign-off, and diff whitespace checks passed.
- The configured mutation gate exited 0 with no changed package or gate source selected.
- Affected Plants listed 0 of 326 as recorded in `plants.md`. The listing judged none. Full hosted Plants and the required hosted checks are pending.
- The workflow, setup, and recorder references still use verified Git objects. The receipt keeps the actual workflow blob for each tested merge. The original workflow and required gates were untouched.

## Earlier findings

First round.
