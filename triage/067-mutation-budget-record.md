---
triage: 067
issues: [39]
decision: op
target: "mutation-budget-record"
in_scope: [39]
out_of_scope: [23, 30, 33, 35, 38, 40, 42, 55]
semver: none
spec_prompt: "From #39 and triage/067-mutation-budget-record.md, append a dated R-08 record of the historical 45-minute element-shard limit and the current 75-minute element or 10-minute other job limits, and name the gate's elementSource predicate in the existing CI comment while preserving the executable workflow and its tests."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T04:41:28Z
---

# Triage 067: Record the current Mutation shard limits

## Issues read

- #39 requests a dated addition to foundation research R-08 and a CI comment naming the element-source rule. It refers to the 45-minute value current when the issue opened on 2026-11-15. The issue is open, assigned to MOES-Media and claimed. No labels, milestone, parent, sub-issues or implementing PR were found. PR #37 records the two items as landing notes. [Issue #39](https://github.com/Ocelle-HQ/ocelle-components/issues/39) · [Claim](https://github.com/Ocelle-HQ/ocelle-components/issues/39#issuecomment-7401417034) · [Landing notes L1-01 and L1-03](../ops/015-mutation-shard-timeout/reviews/landing/round-1.md#findings)
- At `715cfec2a5b5ba1508dd53a670e12daa6984867e`, R-08 still records a uniform ten-minute shard job and its dated original measurements. Op 015 landed 45 minutes for element shards in `ce1d9c72`. Mission 010 raised that job ceiling to 75 in `33523659`. Main now uses 75 minutes for a shard containing an element-source entry and ten for other shards. A mixed shard receives one 75-minute job for both configurations. The separate element initial-test deadline is currently 45 minutes. The required aggregate stays dependent on the successful plan and completed successful shards, with the existing zero-shard exception. [Original research](../specs/001-repository-foundation/research.md#r-08-mutation-testing-fr-011-to-fr-013) · [FR-013 amendments](../specs/001-repository-foundation/spec.md#functional-requirements) · [Current CI contract](../specs/001-repository-foundation/contracts/ci-checks.md#helper-jobs) · [Current workflow](../.github/workflows/ci.yml#L157-L218)
- `elementSource(path)` in `gates/bin/mutation.ts` uses the case-sensitive `path.startsWith("packages/elements/src/")` to route each selected path. `formatPlan()` serializes the shard's entries into the comma-joined `files` value, and GitHub Actions uses case-insensitive `contains()` on that value for the timeout. Every gate match receives the longer limit. A future in-scope embedded or differently cased spelling could give the general configuration the longer limit. Applying the gate's real `inScope` predicate to the tracked inventory found 175 paths, 85 element-prefix matches and zero such overmatches on this tree. [Gate predicate](../gates/bin/mutation.ts#L76-L78) · [Plan format](../gates/lib/mutation/shards.ts#L133-L136) · [Workflow expression](../.github/workflows/ci.yml#L183)

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| #35, PR #37, and PR #49 | Landed decisions | Historical inputs | Op 015 introduced 45/10. Mission 010 operator rounds 6 and 8 establish 75/10. Preserve the original measures, original decisions and both amendments. [PR #37](https://github.com/Ocelle-HQ/ocelle-components/pull/37) · [PR #49](https://github.com/Ocelle-HQ/ocelle-components/pull/49) |
| #38, #40, #55 and PR #127 | Active mission 046 | Out of scope, shared workflow boundary | Mission 046 owns initial-test failure attribution, advisory dry-run compaction and button-shard headroom. Its plan keeps the current 75/10 job ceilings. An explanatory comment in the existing Mutation header can be reconciled against the integrated workflow without expanding that mission's policy or acceptance. [PR #127](https://github.com/Ocelle-HQ/ocelle-components/pull/127) |
| #33 | Active mission 057 | Out of scope | Recheck evidence and shared remaining budget use the established ceilings and keep the initial-run limit separate. The timing and promotion requirements belong to that mission. [Issue #33](https://github.com/Ocelle-HQ/ocelle-components/issues/33) |
| #23 and #42 | Closed mutation work | Out of scope | Mutant status classification, entry sizing and planning policy are separate from the historical record and comment. [Issue #23](https://github.com/Ocelle-HQ/ocelle-components/issues/23) · [Issue #42](https://github.com/Ocelle-HQ/ocelle-components/issues/42) |
| #30 and PR #121 | Parallel workflow work | Out of scope | #30 belongs to its own session and addresses run summaries and CI startup. PR #121 owns callable release routing and mutation base selection. [Issue #30](https://github.com/Ocelle-HQ/ocelle-components/issues/30) · [PR #121](https://github.com/Ocelle-HQ/ocelle-components/pull/121) |

## Decision

**One documentation op, semver none.** Both requested record changes are still absent. They fit one phase and can land independently of the two active Mutation missions. The historical source and effective CI already establish the answer. The work is to put that answer where R-08 and workflow readers look.

## Scope

1. Add a dated amendment beside R-08's existing sharded CI record. Cite the 2026-11-15 introduction of 45/10 and the 2026-11-18 change to 75/10, with FR-013, SC-005 and the checked-in CI contract as current references. Retain the original wording and measurements, and distinguish the job ceiling from the Stryker element initial-test deadline and the per-mutant timeout.
2. Extend the existing Mutation header comment above `mutation-plan` to name `elementSource(path)` in `gates/bin/mutation.ts`, describe the workflow's comma-joined substring check, and record the one-way tolerance. Preserve the workflow's parsed configuration, both ceilings, plan format, selector, required aggregate and all current status semantics.
3. Keep the existing workflow regression cases. They pin `mutation-plan`'s trailing lines and `mutation-shard`'s first ten lines, including the entire exact timeout expression. The existing header is outside both pinned regions. Verify semantic YAML equality and run the focused workflow tests on the candidate. Record the constitution VIII documentation exemption for a change consisting only of Markdown and a YAML comment. [Workflow tests](../gates/test/ci-workflow.test.ts#L24-L70) · [Constitution VIII](../.specify/memory/constitution.md#viii-test-first-proven-non-vacuous-non-negotiable)

## Risks and open questions

- The 45-minute value in the issue body was the historical job limit. It is also the current element dry-run deadline, a separate limit. Use explicit terms and dated citations.
- Check the shared workflow and exact regression assertions against the actual integration base if PR #127 or PR #121 lands first. Required CI is due on the op's exact candidate. A docs-only candidate may legitimately have zero mutation shards.

## What would change this decision

If another landed change supplies both the dated R-08 amendment and the workflow comment, close the op as already done and cite the exact revision. If the predicate or job ceilings change before implementation, reconcile the record with the newly approved effective behavior and keep any executable change with its separate owner.
