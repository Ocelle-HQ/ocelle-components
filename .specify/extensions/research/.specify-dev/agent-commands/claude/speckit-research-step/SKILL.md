---
name: speckit-research-step
description: 'Perform one bounded Ocelle research role in a fresh session; add only its dossier artifacts'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: research:commands/speckit.research.step.md
---

# Research step

```text
$ARGUMENTS
```

Exactly one role, from scope, methodology, methodology-challenge, gather-a, gather-b, probe, synthesize, fresh, architecture,
testing, verify, freshness, handoff, handoff-verify, reconcile-verify. Refuse any other input. Read tooling/speckit/research-protocol.md;
use its role-to-profile table and read that profile. Act as that role in this fresh session.
Run `node tooling/speckit/bin/research.mjs input <role>` (the literal role), except reconcile-verify uses `research.mjs reconcile-input`. If it fails, stop.
Read the named artifacts and pinned baseline, perform the role with the specified independence
and evidence constraints. Never read a sibling stream or review before the independent pass.
Write only the exact returned files and commit once signed off, never push. Never call
init, approve-methodology, begin-round, decide or a delivery workflow. If tools unavailable,
record evidence limits per protocol, not invented results. Return receipt path, head, findings
and limitations. No GitHub writes or probes without separate operator authorization.

For mission/v4 use the V4 contract: methodology must copy the controller decision policy and
map every included scope item. The methodology-challenge must cover those items and policy.
Gatherers carry only their own prior stream forward with explicit lineage; synthesis records
option/scope lineage and appends the exact generated inventory before committing. All four
reviewers use the exact review_inventory and independently inspect continuity and scope.

For mission/v5 use the V5 contract in addition: exact reproducible source/search retrievals;
approved validation scope and individual scenario IDs, with planned/uncovered case rows; Vera
groups all blockers by root cause only after independent review and preserves every original ID.
For handoff-verify use fresh verifier-vera, inspect the full candidate plus decision and exact
draft, check every number, evidence/claim, dependency and scope/authorization statement; write only
the bound receipt. A blocked draft is repaired as a new numbered draft; never amend an old receipt.

For v6 follow the approved retrievalControls inventory. Record matching expected failures only
as negative-control with the planned controlId and exact recorded command/scope/exit/diagnostic;
unexpected failures are unavailable, never evidence of missing content. For reconcile-verify,
use a fresh Vera session in the new reconciliation worktree only, inspect both immutable pinned
dossiers and derived proof inventory, re-observe only the failed scoped retrievals and write
only reconciliation-review.json. Do not initialize, decide, update pinned missions or implement.

For v7 methodology-challenge, check policyAlignment and the admission-policy inventory; never treat a contradictory approved methodology as eligible. Use status-pinned for read-only provenance and reconcile-status deadline/choice mapping.
