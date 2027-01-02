---
name: ocelle-research-consolidate
description: Combine independently reviewed, human-accepted research dossiers into a traceable proposed empirical validation brief without new research, validation runs or implementation.
argument-hint: "[resume]"
user-invocable: true
---

# /ocelle-research-consolidate

Read `tooling/speckit/consolidation-protocol.md`. This skill is a bounded synthesis,
not a new research round, an empirical validation workflow, an ADR, or a delivery
mission. Work only in a dedicated operator-initialized `research/<slug>` worktree
in the docs repository. Pin the workflow package before initialization. All source
dossiers and reconciliation ledgers are immutable Git objects; never check them
out or modify their branches. Failed/unaccepted research is not an authoritative
input. Use a separate accepted reconciliation receipt where the controller permits.

- Run `node tooling/speckit/bin/research.mjs consolidate-status`.
  Follow its next role; stop on controller failure, do not weaken gates.
- For `consolidate-author`, use `consolidate-input consolidate-author`. Delegate
  to a fresh Analyst Alice. Provide only the worktree, digest, manifest,
  exact inventory, allowed files and protocol. Generate brief.md with
  `consolidate-render` from the structured draft. Require one signed-off commit;
  invoke `consolidate-check consolidate-author <prior-head>`.
- For `consolidate-verify`, use `consolidate-input consolidate-verify`. Delegate
  to fresh Verifier Vera (never Alice or the orchestrator), with the exact pins,
  draft, protocol and review inventory. Require one signed-off receipt commit;
  invoke `consolidate-check consolidate-verify <prior-head>`.
- For `consolidate-decision`, present the brief, exact reviewed digest, findings,
  original authority and open validation gaps. The operator personally runs
  `consolidate-decide <reviewed_digest> accept-brief|reject`. Accept is unavailable
  with blocking findings. Stop for a decision, not an automatic remediation loop.
  If rejected or blocked, a corrected brief needs a new explicitly authorized
  consolidation ledger referencing the previous one; never rewrite receipts.
- For `complete`, run `consolidate-require-complete` and report the decision,
  files, provenance and remaining uncertainties. Acceptance only permits treating
  the brief as a candidate input to a separately authorized ocelle-validate mission.

Run the two specialist sessions sequentially. If independent sessions are
unavailable, stop rather than impersonating them. No research searches, new
experiments, CI dispatches, ADRs, tracker changes, delivery, merge or publication.
Push only this new docs branch on explicit operator authorization.

For new v2 ledgers use exact operator baseline approval and `legacy-scenarios <slug> <SHA>`
before init, compare inventory to all historical reports; no incidental ID matches or silent
parser misses. Use the complete source-control coverage inventory and stage-suffixed digest
fields (the literal input_digest is still the role receipt binding). Require independent
review of each control and summary; missing controls and overclaims are blocking, not notes.
