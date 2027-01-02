---
name: ocelle-validate
description: Orchestrate an isolated empirical validation mission with falsifiable hypotheses, independent protocol and test assurance, authorized experiments, and operator decisions.
argument-hint: "[resume]"
user-invocable: true
---

# /ocelle-validate

Read `tooling/speckit/validation-protocol.md` and the constitution. Work only in an
operator-initialized `validation/<slug>` worktree. No active research/delivery worktree,
feature pointer or parent-branch changes. Show initialization instructions to the operator
if missing; do not initialize or switch branches as an agent.

Run `node tooling/speckit/bin/validation.mjs status`. Stop on any nonzero exit. Resume
only from the controller state; never rewrite a prior receipt or mutate the approved candidate.
For each status.next:

- hypotheses, design, design-fresh, design-architecture, design-protocol, design-verify,
  harness, prototype-a, prototype-b, execute, synthesize, result-fresh, result-architecture,
  result-protocol, result-testing, result-verify: get `validation.mjs input <role>`.
  Delegate only that role to its named profile in a fresh session, with exact worktree,
  head, input digest, allowed paths and procedure. No proposed findings or prior reviewer
  conclusions. If fresh independent sessions are unavailable, stop. Require exactly one
  signed-off commit and `validation.mjs check <role> <prior-head>`. Re-read status.
- approve-design: show the hypothesis/experiment contract, every review receipt, budget,
  negative controls, prototype boundaries and exact design digest. Ask the human operator
  personally to run `validation.mjs approve-design <design_digest>`. No experimental code
  before approval, no experiments authorized yet.
- authorize-run: show the exact frozen candidate revision, dossier code changes, commands,
  run budget, approved environment, CI repository if any, and digest. Ask the operator
  personally to run `validation.mjs authorize-run <run_digest>`. Each evidence round
  requires fresh authorization. Use CI for heavy checks via an existing authorized runner;
  separate explicit operator permission is required for pushes, workflow dispatch and
  external actions. If unavailable, record inconclusive. Never run on the production host
  or active mission. Pause until status advances.
- decision: require-ready; show evidence, controls, hypothesis statuses, receipts,
  uncertainty, recommendation, eligibility and exact candidate digest. The human personally
  invokes `validation.mjs decide <candidate_digest> proceed|revise|retest|abandon`. Proceed
  is not delivery approval; unknown/refuted mandatory hypotheses cannot proceed.
- design-blocked or results-blocked: stop and show blockers and remaining limits. The
  design review cap and authorized evidence-round budget are hard limits; no waivers,
  new code or unapproved retries. A revised hypothesis/contract/candidate needs a new
  validation mission referencing this one.
- complete: require-complete; report status, decision, report path, candidate revision,
  observed limits and evidence round count. No publication, implementation, issue or PR.

No workflow automatically enters research, SpecKit design, implementation or landing.

For v2 pinned brief use operator-run `init-brief` with exact accepted consolidation slug,
revision, reviewed digest and --baseline. Show all source cases, controls, review findings,
conflicts, deferrals and revalidation plan before design admission; no implementation or
empirical execution before separate gates. Show execution and control verdicts separately
from hypothesis verdicts at results review, even for refuted hypotheses. Proceed covers
only the authorized experiment scope and cannot waive deferred requirements.
