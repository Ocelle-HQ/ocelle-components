---
triage: 057
issues: [33]
decision: mission
target: "mutation-timeout-recheck"
in_scope: [33]
out_of_scope: [11, 23, 35, 38, 39, 40, 42, 55]
semver: none
spec_prompt: "Mission for #33 (triage/057-mutation-timeout-recheck.md): prove an exact bounded serial recheck of changed-line Stryker Timeout mutants before changing the required verdict, preserve complete original selection and all non-timeout rules, and require identity-matched fresh evidence for any passing retry."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T02:29:29Z
---

# Triage 057 — Verify per-mutant timeouts before counting them

## Issues read

- [#33](https://github.com/Ocelle-HQ/ocelle-components/issues/33) asks the gate to run timed-out mutants alone, with
  concurrency one and a longer per-mutant deadline, before counting a repeated timeout as detected. A surviving
  retry should be a finding. The log must name each retry and its result. The issue is open, assigned to MOES-Media
  and claimed for this session. No labels, milestone, parent or subissues were present at triage. Its timeline
  references merged PR #24. [Claim](https://github.com/Ocelle-HQ/ocelle-components/issues/33#issuecomment-7398882416)
- The raw log for attempt 1, job `131952825784`, records `--base 476602ef67c2ce6c514f8ad22c9938112d69b032`
  and `--files gates/lib/storybook-build.ts:61-90`. GitHub checked merge
  `aed3f4ca6720f694f8921b97a21c2fc901ea1210` from PR head `cc5a4c19`. The compare endpoint shows no tracked
  delta from the head to that merge. The 230-second shard logged the `:81` Vite location regex replacement
  **as Timeout** and summarized 35 mutants, no survivors, five timeouts and three compile errors. Both the shard
  and required Mutation testing verdict succeeded. [Shard log](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/43445129460/job/131952825784) · [Required verdict](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/43445129460/job/131955672994)
- Mission 006 landing L1-02 records the matching replacement as **Survived** in two local runs on the head with
  the same base and file range. The retained output lists the four other timeouts and exit 1. A two-digit Vite
  location test fixed the historical survivor during landing. Phase 2 review R3-01 separately records changing
  timeout outcomes for neighboring regex mutants under different load. This is an observed failure mode of the gate,
  not evidence that the historical source mutant survives today. [Local log](../specs/006-storybook-workbench/reviews/landing/round-1-mutation-shard-92.log) · [Landing fix](../specs/006-storybook-workbench/reviews/landing/round-2.md) · [Load note](../specs/006-storybook-workbench/reviews/phase-2/round-3.md)

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #23 / mission 007, foundation FR-011 and its dated amendment | Landed contract | Policy amended here | A changed-line Timeout is currently a nonfinding and counts as detected. Preserve mutations' normal findings, invalid mutants, equivalents, reports for zero-mutant entries and the 0/1/2 meanings. The proposal changes when a Timeout can pass. |
| `gates/bin/mutation.ts`, `gates/lib/mutation/report.ts`, `gates/lib/mutation/ranges.ts`, `gates/lib/mutation/shards.ts` | Current gate at `96a1afba` | Implementation seams | The wrapper runs the standard or element configuration for each selected group with fresh report paths. Changed-line selection uses exact ranges. The report formatter drops columns and end position, normalizes the replacement for display, and credits Timeout in the passing status set. The existing shadow inventory carries stable identity fields separately. |
| `specs/007-mutation-gate-strictness/contracts/mutation-output.md`, mutation Plants, story review, landing skill | Output and consumers | In scope for compatibility | Keep report lines separate from findings. Specify retry evidence without corrupting the plan JSON or old report consumers. Update readers and tests when the contract changes. |
| Stryker 10.1.1 CLI, schema and mutant planner | Pinned tooling | Feasibility seam | `--mutate` accepts source ranges including columns. Several substitutions can share a source span, as the two historical line-75 replacements illustrate. Range selection therefore does not prove an exact retry. Its per-mutant timeout depends on baseline test time, `timeoutFactor`, `timeoutMS` and measured overhead. The initial-run timeout is a separate setting. |
| #40 / #38 / #55, [mission 046](../specs/046-elements-mutation-dry-run/plan.md) at `48256041` | Active mission, shared files | Parallel, ordered integration | Approved triage 046 excludes #33. It owns advisory full-versus-compacted execution and exact parity, initial-test timing and deadline diagnostics, and the button shard's full-job margin. Its actual invocation, mutator inventory and diagnostic work can be reused after review. Keep its comparison semantics stable until a new exact integrated comparison proves otherwise. |
| #35, #39, #42 | Existing budget, records and shard-selection work | Out of scope | Preserve the current 10-minute ordinary and 75-minute element job ceilings, the 45-minute element dry-run limit, and the standard 30/10/250 shard bounds and cuts. #39 owns the separate limit and selector documentation drift. |
| #11 / [PR #121](https://github.com/Ocelle-HQ/ocelle-components/pull/121) | Active release work | Shared workflow, out of scope | The release workflow supplies a callable mutation base. Preserve both the pull-request and release invocation semantics when integrating. |

## Decision

**Mission, semver none.** The direct remedy changes the required verdict and needs two proofs. First, establish
that the retry executes the same timed-out mutants under an unchanged tested tree and test selection, with a bounded
serial retry. Then establish that this evidence is interpreted conservatively in the required check, ordinary
gate entry point and retained Plants. A simple repeat of the original shard would add setup cost and would leave
the identity of the decisive mutant unproved. The pinned reporting and selection seams make a bounded verification
design plausible. Exact isolation and hosted headroom remain to be demonstrated before any promotion. Keep this
separate from mission 046's initial-run diagnostics and compaction. Prepare independently and reconcile on the
integrated head before required behavior changes.

## Scope

1. Keep the first invocation's tested revision, base, changed-line selection, configuration, type checker,
   test projects, coverage rules and equivalent-record policy. Collect the complete original timeout inventory.
   Correlate retries by repository-relative path, full start and end positions, mutator and exact replacement
   against that same source and configuration. Resolve whether a narrow selection admits other mutants and
   require evidence that only the intended timeout identities execute in a serial retry. A run-local numeric
   ID, display line, aggregate count or location range alone supplies insufficient evidence.
2. Start with a pinned, bounded witness that includes two mutations at the same location with different
   replacements, static and ordinary coverage where applicable, and both the default and element
   configurations. Each original timeout is eligible for one retry at concurrency one, with a verified longer
   per-mutant deadline and a hard cumulative retry budget including setup and initial tests. Measure complete
   hosted shard wall times, including the path with no timeouts, within the existing ceilings. Retain time for
   reporting and account for process shutdown, including workers, at budget exhaustion.
3. Credit a timeout as detected only when that same mutant has a complete matching retry that again reports
   Timeout. A verified Survived or NoCoverage retry is a finding. Any other disagreement or missing, stale,
   duplicate, ambiguous, out-of-selection, malformed, cancelled or budget-exhausted retry evidence cannot
   pass and is an unable-to-judge condition. Keep confirmed findings visible and preserve the established
   exit distinction and other mutants' classifications. Log the expected retry identity, initial and retry
   results and timing or the reason evidence was unavailable. A completed runner failure or a dry-run deadline
   is not a per-mutant Timeout. Preserve the existing plan output and whole-diff and shard selector contracts.
4. Prove before promotion that a seeded survivor masked by a first timeout blocks the required verdict, a
   reproducible repeat timeout can be credited, and unsupported, partial and contradictory reports fail closed.
   Update the foundation policy and output contract for the approved behavior, with retained test-first cases
   and Mutation Plants. Any proposed shared gate change must preserve mission 046's blocker behavior and
   current release and pull-request inputs.

## Risks and open questions

- Prefer a supported mechanism for selecting exact identities. Check same-span replacements and missing or
  repeated identities before relying on a range or other selector. Separate initial and retry traces so a cached
  or old report cannot satisfy the retry.
- A serial retry may pay another full initial-test cost. Raising a per-mutant timeout without real elapsed-time
  accounting could consume the shard's remaining budget. Hosted verification must include dense timeout cases and
  representative element work. A retry that cannot fit is unverified.
- Preserve the existing required check until the exact-selection, budget and exit-policy witnesses pass independent
  review. Reconcile shared files with mission 046 and the release workflow before changing the required result.
  The historical log establishes classification, but it cannot establish today's retry cost.

## What would change this decision

If a small pinned test-first change demonstrates exact selection, complete retry reports and safe end-to-end
headroom for both configurations with no new design decisions, reconsider the work as an op. If exact isolation
or headroom cannot be established, retain the current required check while deciding on a measured alternative.
A change to the accepted timeout policy beyond this retry, or to the existing shard limits, needs a separate decision.
