---
name: ocelle-research
description: Orchestrate an isolated evidence-driven research mission with independent specialist sessions, bounded review rounds and human methodology and decision gates.
argument-hint: "[resume]"
user-invocable: true
---

# /ocelle-research

Standalone research, not a software delivery mission. Read tooling/speckit/research-protocol.md.
Run only in an operator-initialized research/<slug> worktree. Do not create/switch branches or touch
.specify/feature.json. To initialize, show the operator the protocol's worktree and init commands.
For an initialized reconciliation ledger (reconciliation.json, not mission.json), follow the
separate reconciliation procedure below. Otherwise run `node tooling/speckit/bin/research.mjs status`. Stop on any nonzero exit; no repair by weakening
the checker or rewriting receipts. For each status.next:

- scope, methodology, methodology-challenge, gather-a, gather-b, probe, synthesize, fresh, architecture, testing, verify,
  freshness, handoff, handoff-verify: get `research.mjs input <role>`. Delegate to the protocol's named profile in a fresh
  session with only the worktree, role, input digest, allowed files and procedure. No proposed
  conclusions or prior reviewer findings in the brief. If subagents unavailable stop; do not
  pretend independent review happened. Require one signed-off commit; run
  `research.mjs check <role> <prior-head>`; then read status again.
  For v5 handoff-verify, delegate to fresh Vera, never the draft author. When status.next=handoff
  after a blocked receipt, present findings and delegate a numbered replacement to Alice. On each
  positive multiple of three completed blocked handoff rounds ask the operator to authorize another
  batch or stop (including resume); no implicit publication, waiver or delivery.
  For methodology, when returning from a blocked challenge, show blockers and prior dispositions.
  When the last completed challenge round is a positive multiple of three, ask operator to approve
  another batch (including on resume) or stop. Maya adds a new version, never rewrites prior records.
  Challenge is a fresh Timmy session; no self-approval. If v3 scope fidelity reveals an omitted immutable
  operator requirement, stop for a new mission; never rewrite the brief or weaken the method.
- approve-methodology: display original question, brief, methodology, challenge receipts, digest, scope and budget.
  In v3 explicitly show every scope/discovery exclusion, neutral pass/fail conditions and comparison axis;
  do not ask for approval until the operator can see all restrictions. Ask operator to personally
  run approval command with exact digest; do not invoke it as an agent. Pause until status advances.
- begin-round: controller runs `research.mjs begin-round`. On each completed blocked round show
  findings and next steps; when the last completed round is a positive multiple of three, ask operator to approve another batch (including on resume)
  or stop. Never accept unresolved blockers. Prior rounds stay intact.
- freshness-blocked: stop; report material or unknown drift and ask operator whether to start a new
  mission from the updated baseline, or use narrow reconciliation if the independent proofs satisfy
  the v6 eligibility rules. Never overwrite pinned evidence or issue an original decision.
- decision: run `research.mjs require-ready`, show report, unknowns, alternatives, review receipts,
  freshness reconciliation, selected alternative, adoption eligibility and digest. Ask operator to personally run decide with exact digest and choice. No agent writes
  this decision. Pause until status advances. If freshness expired, stop; do not overwrite the receipt.
- complete: run `research.mjs require-complete`; provide dossier, decision, review rounds,
  evidence limits and latest independently reviewed draft handoff/receipt if present. No publication or implementation.

Use CI only on a distinct operator-authorized probe branch; agents never push, dispatch CI or
change issues/PRs without separate authorization. Research may proceed in parallel with delivery
on its own branch. Resume from status, never restart an existing round or switch agent profiles
mid-session. No automatic downstream mission or merge.

For mission/v4, show the executable decision_policy and per-item scope checks at the human
methodology gate. Require a clean challenge covering them. Carry previous evidence and options
with explicit lineage each round; enforce the generated inventory via the synthesis check.
Use the exact review_inventory in every independent review; never retrofit an existing mission.

For v5 show validation_scope and validation_scenarios at methodology approval and validation_uncovered at decision.
Require the generated scenario/case inventory; do not treat a research plan as executed evidence.
Use the final handoff_file and handoff_review paths; require-complete fails while any handoff blocker
stands. Historical manifests retain their original contract; never retrofit them.

For v6 present retrieval_controls to the operator at the methodology gate; require independent
challenge coverage of each exact expected negative result. Do not whitelist a failing exit or
infer missing content from inaccessible channels. Neither ordinary unavailable evidence nor a
changed/unexpected control may be treated as a successful search.

### Separate reconciliation (new worktree, operator-init only)
Run research.mjs reconcile-status. If next=reconcile-verify, get reconcile-input and delegate
to fresh verifier-vera, only the listed receipt and immutable inputs, then reconcile-check
<prior-head>. No other role, no extra research rounds, no delivery. When next=reconcile-decision
run reconcile-require-reviewed, show complete proof rows, findings, original and corroborating
digests, earliest freshness expiry, unchanged recommendation and reviewed_digest. Ask operator
to personally run reconcile-decide <reviewed_digest> accept|reject. Do not call it as an agent.
Only if status.next=complete run reconcile-require-complete and report the separate receipt.
If proof does not qualify or has expired, stop; use a new narrow research mission if authorized.
Do not pull new workflow machinery into an existing research branch or change any prior receipt.

For v7 new research use a human-approved exact workflow-installed baseline via --baseline.
Inspect the structured admission policy at the methodology gate; it can tighten, never
weaken defaults. Timmy must cover admission-policy and all policyAlignment rows. On
contradiction stop for revised numbered methodology; no prose exception. Use status-pinned
to obtain immutable candidate digests without switching or updating historical branches.
Reconcile-status now distinguishes admission deadline/remaining time, native decline (record
reject) vs reject (abort), and valid historical acceptance; expired source freshness requires
new validation rechecks, not retroactive erasure of accepted evidence.
