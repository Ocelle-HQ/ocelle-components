---
triage: 076
issues: [160]
decision: mission
target: "design-evidence-and-execution-review"
in_scope: [160]
out_of_scope: [1, 28, 32, 92, 96, 97, 111, 112]
semver: none
spec_prompt: "For #160 P0 under triage/076-design-evidence.md, require complete current design evidence, a versioned execution contract, reproducible research probes and independent post-task review through normal interactive and unattended mission entry and resume, preserving approved folds, operator authority, existing gates and pinned runs."
status: proposed
---

# Triage 076 — Require current design evidence before implementation

## Issues read

Issue #160 and draft PR #161 (including the Sonar comment). The comparison is from main
`b843a430f7bac08aca55b9797c2560acf5ab153e` to `51635722a45f6d34fcef93a856cc9f578ded580c`.
The draft is a candidate submitted before scope approval. It supplies neither a prior mandate nor an independent review.

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| #160 | issue | in scope | First delivery only. Leave subsequent work open. |
| #161 | draft | candidate for #160 | Changes shared scripts, permissions, skills, installed copies and both runners. No replacement for approved triage and test-first history. |
| #114, f13d1024b | merged PR | preserve | Stage archives, approved folds and Phase 1 base already exist. A new commit with identical content alone does not prove fold compatibility. |
| #96, #97, #92 | ops 032, 034, 037 | out of scope | Prior workflow hardening and pilots cover replay, diagnostics and CI. Preserve their guards. |
| #28, #32, #112 | ops 055, 039 | out of scope | CI inventory and Visual observer pins remain independent. |
| #111 | mission 050, op 071 | out of scope | Phase replay and reviewed fix-parent evidence remain with those owners. |
| #1 | component epic | out of scope | No library delivery or package change. |

## Decision

Propose a mission under the constitution's Development Workflow and Quality Gates. Evidence
producers, independent reviewers and both runners need coordinated behavior across multiple
stories. Designing freshness, ordering and resume semantics exceeds one bounded op. No matching
approved mission or superseding delivery was identified in the reviewed work. P0 defines a
scope the operator can assess now. Retain the plan-only adversarial squad and existing escalation
and role guards. A separate execution reviewer checks generated tasks before operator approval.

## Scope

- Reject absent, malformed, partial, inconsistent and stale spec, plan and analysis records.
  Bind inventories, dispositions and decisions to actual artifacts and source inputs through
  approved folds. Require explicit evidence for a clean result.
- Check versioned requirement and task IDs, coverage, dependencies, order, cycles, initial
  facts and pre/postconditions, including invalidations, parallel writes and phase checkpoints.
  Independent review must detect omitted semantics, intermediate incompatibility, integration
  and packaging gaps, cross-mission effects and stale research. Require revision and toolchain
  bound executable probes for consequential cheap assumptions. Distinguish observations,
  proposals and unavailable checks.
- Block critical and high findings through correction and independent recheck in both modes.
  Exercise the proposed three task-only correction passes and escalation. Route design changes
  back through affected reviews and recorded operator gates. Keep script-driven decisions,
  canonical and installed copies aligned, existing ops intact and all required checks.
- Apply prospectively. Existing missions finish on their original workflow pins. Do not convert
  history, change production components, add dependencies or touch ANDS or the isolated M01
  baseline. Use generic fixtures only. Defer adaptive lenses, context bundles, expanded receipts,
  direct low-level entry, policy redesign and Muster or blind benchmarking.

## Risks and open questions

The proposed `design-evidence.mjs` entry treats any phase base file as proof implementation
started. Demonstrate that normal resume distinguishes a genuine start from incomplete state
and that stale evidence cannot pass. Check the new command permissions and operator acceptance
commit independently. Preserve the existing decision record and operator control.

Local Node results show 14 passing tests including the temporary Git fixture. The fixture
calls the CLI directly. Before adoption require pinned Node 26.13.0, pnpm 12.16.1, native
Spec Kit and adapter evidence for both runners, including normal entry, interrupted resume,
actual folds, negative controls, escalation and a successful recheck. Require independent
review and all repository gates on the resulting candidate.

All eight draft commits lack Signed-off-by trailers. Sign-off failed in run 49265877997,
job 151571340718. The author must certify any retained contributions. This proposal cannot
sign for them. Resolve the Sonar security report including jssecurity:S8707 and verify the
actual candidate again. The PR comment cites another revision. Keep the draft unadopted and
start governed work only after operator approval under the current workflow.

## What would change this decision

Fold into an existing mission if an approved owner already covers this contract. Seek a prior
operator decision if adoption would require changing constitutional authority, weakening a gate
or migrating active runs. Recheck overlapping work and main before starting.
