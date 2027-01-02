---
name: ocelle-run
description: Run the ocelle-components development flow interactively - triage, then a mission (spec check, plan squad, tasks, analysis) or an op, then test-first implementation by user story with review rounds - delegating every role to its agent profile and taking every loop decision from the flow's scripts. Use when the operator asks to work on issues, start a mission or op, or continue one ("/ocelle-run #4", "/ocelle-run resume").
argument-hint: "<issue numbers> | resume"
user-invocable: true
---

# /ocelle-run

You are the **orchestrator** of the ocelle-components flow in this interactive session. It is the same flow as the
Spec Kit workflows `ocelle-triage`, `ocelle-sdd` and `ocelle-implement` (see `tooling/speckit/README.md`), with
the same commands, scripts and records, but each role runs as a subagent and the gates are questions to the
operator here.

## Input

```text
$ARGUMENTS
```

Issue numbers start new work at step 1. `resume` continues existing work (see "Resume").

## Rules you never break

1. **Delegate every role.** You run `/speckit-specify`, `/speckit-plan` and `/speckit-tasks` yourself (they may need
   the operator), the scripts, and the gates. Everything else goes to its agent profile with the Agent tool:

   | Role | Profile | Scope role for the check |
   |---|---|---|
   | triage | `triage-tara` | `triage` |
   | spec check, analysis after tasks | `analyst-anouk` | `spec-check`, `analyze` |
   | spec fix, squad fix, op setup | `planner-pim` | `planner` |
   | lens (except architecture and testability) | `lens-lotte` | `lens` |
   | testability plan lens | `tester-timmy` | `lens` |
   | independent testing execution | `tester-timmy` | `testing-execution` |
   | baseline reconciliation | `verifier-vera` | `baseline-reconciliation` |
   | architecture plan lens | `architect-andy` | `lens` |
   | architecture execution review | `architect-andy` | `architecture-execution` |
   | independent implementation testing | `tester-timmy` | `testing-phase` |
   | architecture phase review | `architect-andy` | `architecture-phase` |
   | refute | `refuter-rik` | `refute` |
   | verify | `verifier-vera` | `verify` |
   | assurance preparation | `planner-pim` | `assurance-prepare` |
   | independent design regression | `reviewer-renata` | `design-regression` |
   | execution preparation | `planner-pim` | `execution-prepare` |
   | blind execution review | `verifier-vera` | `execution-blind` |
   | independent execution review | `verifier-vera` | `execution-review` |
   | implement, fix after review | `implementer-ivan` | `implement` |
   | review | `reviewer-renata` | `review` |

   Give each subagent only what its procedure needs (the phase number, the lens name, operator answers). Never
   pass it your own opinion of the outcome: independence is the point.
2. **Before each delegation**, make sure `git status --porcelain` is empty (stop and ask the operator if not) and
   note `BASE=$(git rev-parse HEAD)`. **After it**, run
   `tooling/speckit/bin/scope-check.sh <scope role> "$BASE"` as a conditional so you can read its JSON on exit 1.
   Exit 2 means the check could not run. If `ok` is false, delegate the same step once more,
   telling the profile which files were outside its role and that it must undo them; if it is still false, stop
   and ask the operator.
3. **Loop decisions come from scripts**, never from your judgement: the JSON of `spec-status.sh`, `status.sh`
   (squad), `analysis-status.sh`, `units.sh`, `tdd-check.sh`, `verdict.sh` and the triage `status.sh`. If a script
   fails or its JSON is not what this skill expects, stop and tell the operator.
4. **Caps:** three spec checks; three squad rounds; three fix → verify passes per squad batch and three review
   rounds per story batch; five batches at most. Count them from the record files, not from memory.
5. **Gates are the operator's.** Ask with AskUserQuestion, with exactly the options named below, a summary that
   stands on its own, and the record path. Every question to the operator is multiple choice (AskUserQuestion
   always offers "Other" for a free answer): turn an open question from a profile into 2-4 concrete options. Never answer a gate yourself, never skip one, never treat silence as
   approval.
6. **Push the feature branch after each step**, so no work is lost: when a step's commits are in (a profile's,
   yours or a script's) and `git status --porcelain` is empty, run `git push -u origin <feature branch>`. Never push
   to `main`, never force-push without the operator's explicit approval, and never push with uncommitted or
   in-progress work from a running profile. Pull-request CI runs only on `pull_request`, so a branch push starts no
   CI. Profiles do not push; only you do. Beyond pushing, never touch GitHub except the explicitly authorized early draft PR and read-only CI monitoring
   described below. No comments, labels, other state changes or merging. Once a draft exists, an operator-approved
   checkpoint batching policy may coalesce design/review-only pushes to avoid repeated full CI (keep commits locally,
   publish approved stages, phase candidates and every requested CI proof; never lose evidence). Never edit a review, verdict or check file a profile wrote. The sanctioned landing redaction of
   `/ocelle-land` (step 2.9, op 023, operator decision 2026-11-20) is not such an edit: it only puts placeholders in
   place of sandbox paths, and `--verify` proves it. The only records you write yourself
   are the operator's decisions (named below), each committed alone.

Script locations: `S=.specify/extensions/story/scripts`, `Q=.specify/extensions/squad/scripts`,
`T=.specify/extensions/triage/scripts`.

## 1. Triage

1. Record the clean pre-mission full base SHA (before triage; on resume use the recorded start pin, not a guess). Delegate to `triage-tara` with the issue numbers. Ask it to flag likely writes to the shared test Driver,
   browser command registrations or owned scenarios in the triage record. Scope check `triage`.
2. Run `$T/status.sh`. A `decision` of `missing` or `invalid`: stop.
3. **Gate "triage"**: show decision, target, issues in and out of scope, semver and the record path. Options:
   `approve`, `reject`. Then run `$T/decide.sh approved` or `$T/decide.sh rejected` (it records your answer's
   source, the operator, in the record and commits it). Rejected: stop.
4. Route on `decision`: `mission` → fold the triage stage, then 2; `op` → 3; `fold` → tell the operator which feature's spec must grow (from
   the record) and stop; `none` or `decision-needed` → report and stop.

## 2. Mission

1. **Specify.** Run `/speckit-specify` with the record's `spec_prompt`. Then run `$T/link.sh`: it writes
   `<feature dir>/triage.ref` and commits it. Code commits are blocked by the repository's hook until this link
   points at an approved record. If `link.sh` fails, stop.
2. **Spec check**, up to three checks:
   - delegate "spec check" to `analyst-anouk`; scope `spec-check`; run `$Q/spec-status.sh`;
   - if the check has operator questions, ask them now (see rule 5), before the next spec fix, so the answers go
     into that fix and are covered by a check within the cap;
   - if `blocking > 0` or there were answers, and fewer than three checks exist: delegate "spec fix" to
     `planner-pim` with the answers; scope `planner`; check again.
   - **Gate "spec"**: show verdict, blocking count and any questions still open (ask those too). If the cap is
     reached with blocking findings left, the options are `approve after a final fix` (one more spec fix and fresh spec check; no stale approval), `approve as is`, `reject`; otherwise `approve`,
     `reject`. Reject: stop.
3. **Early draft and plan.** Run `$Q/spec-status.sh` on the current spec; missing or stale report stops. Fold
   the approved spec stage first, then publish the clean checkpoint. Ask the operator to authorize
   creating a draft PR to the approved target (stacked workflow branch for a stacked experiment, otherwise the
   approved base); verify head/base. Accept pre-authorized creation, an existing matching draft, or explicit
   local-only choice if required proofs are locally feasible; reject stops. Only the orchestrator creates the
   draft, uses CI read-only and obtains authorization for isolated probe refs/PRs. Follow
   `tooling/speckit/design-assurance.md`; use scoped checks and CI, not repeated heavy local gates. Run `/speckit-plan` with the spec prompt.
   Delegate `mode=assurance-prepare base=<recorded pre-mission full SHA>` to `planner-pim`; scope
   `assurance-prepare`. Require the plan artifact and run `design-evidence.mjs assurance` for the
   feature with --require-v3 (discovery-proof.md). Require exact discovery populations and mechanism records before round 1. Pending high-risk evidence cannot pass final plan approval. Arrange authorized remote probes
   rather than asking a review agent to push. If probes are pending, obtain real receipts and have Pim refresh
   the assurance in the same scope before starting the squad, or let remaining gaps enter its findings/fix loop.
4. **Plan squad**, rounds while script `fresh_eyes_required` is true, three at most:
   1. `$Q/round.sh` opens the round and lists its lenses.
   2. Delegate one `lens-lotte` call per ordinary lens, `architect-andy` for `lens=architecture` and `tester-timmy` for `lens=testability`
      **in a single message, in parallel** (`lens=<name>`). When all are back, scope `lens`.
   3. Delegate "refute" to `refuter-rik`; scope `refute`; run `$Q/status.sh`.
   4. **Gate "forks"** while `undecided > 0`: for each undecided fork in `refute.md`, show its options from the
      Reason column and ask the operator to choose. Write each chosen letter into that row's Decision column and
      commit `refute.md` alone (`docs(plan): operator fork decisions, squad round <R>`).
   5. If `confirmed > 0`, batches of up to three passes: run `bash tooling/speckit/bin/architecture-check.sh remediation-start plan` (controller only; immutable before pin). Delegate "squad fix" to `planner-pim` (scope `planner`), requiring the impact report, defect-class investigations and fix note. Run `bash tooling/speckit/bin/architecture-check.sh remediation-candidate plan`; stop on missing, stale or incomplete impact evidence. Then "verify" to `verifier-vera` (scope `verify`), requiring both the verification and independent impact receipt. Run `$Q/status.sh`; stop the passes when
      `unresolved == 0`. After a batch with `unresolved > 0`: **gate "squad batch"**, options `more-rounds`,
      `accept`, `reject`; accept runs `$Q/accept.sh` only if mandatory_unresolved is zero (it validates and commits its record); after five batches only `accept`,
      `reject`.
   6. Run `$Q/status.sh` after every round, including after all fixes resolve. If `fresh_eyes_required` is true, open the next round even when `unresolved == 0`. At three rounds, stop rather than approve a repaired design without a fresh-eyes pass unless the existing explicit operator acceptance applies.
5. Run `$Q/status.sh --final`; on failure stop, never infer approval from absent or stale evidence. **Gate "plan"**: show the squad rounds and their results. Options: `approve`, `reject`. After approval, fold the plan stage.
6. **Tasks.** Run `/speckit-tasks`. Up to three execution-check passes:
   - Run `bash tooling/speckit/bin/architecture-check.sh remediation-start execution` (controller only).
     Delegate `mode=execution-prepare` to `planner-pim`; scope `execution-prepare`. The first pass creates the
     structured contract; later passes may correct tasks and contract only, plus the numbered impact report.
     Approved spec/plan changes require reopening the relevant design gate, never silent edits.
     Run `bash tooling/speckit/bin/architecture-check.sh remediation-candidate execution` before blind review;
     require exact collateral coverage. Do not brief blind Vera with impact conclusions.
   - Run `bash tooling/speckit/bin/architecture-check.sh blind-input`. Delegate `mode=execution-blind` to
     `verifier-vera` in a fresh session; scope `execution-blind`. Brief only the role, pinned worktree,
     artifact paths, round and exact input digest; no other review findings, verdicts, counts or prior review
     summaries. Require and commit the blind receipt before delegating analysis or specialist reviews; if
     already current, reuse it rather than rewriting it. Verify with the same input command.
   - Delegate analysis to `analyst-anouk`; scope `analyze`; run `$Q/analysis-status.sh`.
   - Delegate `mode=architecture-execution` to `architect-andy` in a fresh session; scope `architecture-execution`.
     Require the next architecture receipt; delegate `mode=design-regression` to `reviewer-renata` in a
     fresh session, scope `design-regression`. Require its matching regression receipt. Delegate `mode=testing-execution` to `tester-timmy` in a fresh session, scope `testing-execution`; require the matching Timmy receipt. Then delegate `mode=execution` to `verifier-vera` in a fresh session; scope `execution-review`; run
     `$Q/execution-status.sh`. This is a separate reconciliation session, not a second blind review.
     All mandatory violations and MEDIUM+ findings block; never downgrade to obtain readiness. Continue on
     blocking findings only if no operator decision is required; run all reviewers fresh after task remediation.
   - Missing/stale/malformed evidence or operator-required decisions: stop and show the records. At the cap,
     only if the script says `can_defer: true`, ask the operator whether to personally record non-mandatory
     medium deferrals using `deferral_input` and `deferral_file` (see design-contract.md). Options:
     `recorded`, `reject`. The operator must write and commit the exact record; no agent may fabricate it.
     Otherwise stop; there is no approve-as-is escape. Rerun the final script.
7. Run `$Q/execution-status.sh --final`. **Gate "tasks"**: show the contract and independent review,
   including Andy, Renata, Timmy and Vera's remaining nonblocking findings, any explicit operator medium deferrals, assurance mappings and exact probe evidence. Options: `approve`, `reject`. Reject stops.
   After approval re-run the final check, fold the approved tasks stage, and run it again against the folded tree.
   No implementation until it passes. A dependent mission may publish this approved provisional design and stop.
8. **Baseline reconciliation before implementation:** run `bash tooling/speckit/bin/architecture-check.sh baseline-status`. If dependent and not ready, stop at the design checkpoint (no production write); follow baseline-reconciliation.md after the upstream lands. Fetch only operator-approved refs, reconcile the actual new baseline, repeat affected design checks and obtain independent Vera baseline receipt and explicit operator approval. Run baseline-status --final and the full execution-status --final before dispatching Ivan. No mission is allowed to bypass this by starting a phase.

### Design stage commits

On a mission, publish one commit per approved stage in order: triage, spec, plan, tasks. Record the clean stage base before delegating its first step. The triage base is the parent of the first triage commit. Each later stage starts at the previous published stage commit. After recording each approval and before starting the next stage, run `tooling/speckit/bin/fold-history.sh <stage-base> <feature-dir> design-<stage>` if the range has more than one commit. Use the mission path from triage before the directory exists. Confirm the tool reports one commit. Take the folded tasks commit as the Phase 1 base.

Keep each pre-fold tip at `archive/<branch>-prefold-design-<stage>` before publishing the folded commit with a lease against the pre-fold tip. Get the operator's explicit approval for the archive and force-push, including advance approval covering these stages. The archives retain review-referenced commits. On resume, use the existing archive, stage commits and approval records to identify the next unfinished stage. If the fold cannot preserve a single author, report it and leave history intact.

## 3. Op

1. Delegate "op setup" to `planner-pim`. Scope `planner`. If it reports that the work is a mission, stop and tell
   the operator.
2. **Gate "op"**: show `ops/NNN-slug/op.md` and the tasks. Options: `approve`, `reject`.
3. Implement: step 4.

## 4. Implement, by user story

Run `$Q/entry.sh` before `$S/units.sh`. For a fresh mission this requires the current reviewed execution design; bounded ops and already-started phase replays retain their existing gate. For each unit, in order:

1. Before dispatching any phase, run `$S/units.sh --admit-phase N` and require exit zero. For proposed shared test harness writes, check its
   [shared test Driver handoff](../../../tooling/speckit/README.md#shared-test-driver-handoff) against the
   committed plan, current base and latest available peer revisions. Include the compared pins and ownership
   dispositions in the existing handoff. Refresh affected rows before dispatch and resolve pending overlapping
   writes with the peer owner. Continue unrelated assignments. Delegate "implement phase N" to
   `implementer-ivan`. Scope `implement`.
2. Batches of up to three rounds, five batches at most:
   - Run `bash tooling/speckit/bin/architecture-check.sh testing-phase-required`. If applicable, obtain
     `testing-phase-input N`; delegate `mode=testing-phase phase=N` to `tester-timmy` in a fresh session
     **before Andy and Renata**, scope `testing-phase`, with only worktree, phase, receipt path and input pin.
     Request independent contract-derived positive and deliberate negative/error controls, not prior reviewer
     conclusions. Run `bash tooling/speckit/bin/architecture-check.sh testing-phase-check N <prior-head>`
     (the exact head returned by input). This verifies one signed-off receipt-only commit or exact reuse.
     Missing/stale evidence or operator route stops; other blockers enter the review/fix loop below.
     Do not treat passing TDD/mutation/CI as a substitute or dispatch heavy probes locally by default.
   - Run `bash tooling/speckit/bin/architecture-check.sh required`. If `applicable` is true, delegate
     `mode=architecture phase=N` to `architect-andy` in a fresh session, scope `architecture-phase`, then
     run `bash tooling/speckit/bin/architecture-check.sh phase-status N`. Missing/stale evidence or an
     operator-route finding stops; other blockers enter Renata's review/fix loop below. Never skip Andy
     on a marked mission or ask Ivan to write the specialist receipt.
   - `$S/tdd-check.sh N` (it writes `tdd-check.json`; do not interpret it beyond reporting it);
   - delegate "review phase N" to `reviewer-renata`; scope `review`; run `$S/verdict.sh N`;
   - `changes_requested`: delegate "fix phase N" to `implementer-ivan` (scope `implement`) and start the next round;
     `approved`: require `$S/units.sh --require-phase N` to succeed, then fold the phase (step 3) and continue. If evidence is stale or missing, stop and request a fresh independent review; never synthesize an approval.
   - After a batch without approval: **gate "phase N"**, options `more-rounds`, `accept`, `reject`; accept runs
     `$S/accept.sh N`; require `$S/units.sh --require-phase N` to succeed before folding the phase (step 3); after five batches only `accept`, `reject`.
3. **Fold the phase** once it is approved or accepted (operator decision 2026-11-04: fold during development, not at
   landing), so the branch carries a few commits per phase rather than every step:
   1. Clean tree; no merge commits on the branch (never merge `main` during a run; `/ocelle-land` does that).
   2. `FB` = the latest fold's remap commit (`git log -1 --format=%H --grep='remap evidence SHAs after the history
      fold'`), or the phase's `reviews/phase-N/base.sha` when there is none. Note `OLD=$(git rev-parse HEAD)`.
   3. `tooling/speckit/bin/fold-history.sh $FB <feature-dir> phase-N`. It keeps the base, the scaffold and its
      parent, each red commit and its parent, folds every other commit forward, verifies every tree, remaps
      `base.sha`, `scaffold.sha`, `red-commits` and the `- base:` line of `plants.md`, appends to
      `reviews/history-map.txt` and commits `chore(phase-N)`. Not ok: report its problems and stop; HEAD is back
      on `OLD`.
      If the phase uses post-red lineage or a hosted TDD receipt, the tool preserves the
      entire prefix through the exact tested candidate and folds only the later suffix.
      A no-op with the same old/new head means keep history; no archive or force-push
      is needed. Never remap hosted provenance or historical red identities. Reuse
      the validated hosted receipt after the suffix fold; new candidate source or
      replay inputs require a new CI run.
   4. `$S/tdd-check.sh N` must report `pass` (or a reviewer-justified `exempt`) on the new SHAs; commit its outputs alone
      (`chore(phase-N): red/green check after the fold`).
   5. If the fold was a no-op, report the preserved prefix and keep history. Otherwise **gate "fold phase N"**: show the commit counts (before → after) and ask, multiple choice, for the force-push:
      `git push origin $OLD:refs/heads/archive/<branch>-prefold-phase-N`, then
      `git push --force-with-lease=<branch>:$OLD origin <branch>`; or keep the history unfolded (`git reset --hard
      $OLD`, recorded as the operator's decision). Never force-push without that answer. The archive branch keeps the
      SHAs the review files name; never delete it.
4. When every unit is done: run `$S/units.sh --require-all` and require exit zero before `$S/summary.sh --commit`. **Gate "feature"**: show the summary path and its totals.
   Options: `approve`, `reject`.

### Parallel tasks within one phase

1. Select open `[P]` tasks with completed prerequisites and disjoint write paths. Assign each shared file and
   generated result to one owner. The integration owner pins the clean feature HEAD, prepares any common
   scaffold, and starts one clean local worktree per worker from the same pin. Give each worker the phase,
   task ID, worktree, pin, exact paths, and test or implementation assignment. Workers return signed-off
   commits and focused results.
2. As each worker returns, run the return checker with the canonical worktree, base pin, worker worktree and
   assigned paths. Use `--worker` between assignments to verify the complete group's disjointness.

   ```sh
   tooling/speckit/bin/worktree-return-check.sh "$repo" "$pin" "$first" "$first_file" \
     --worker "$second" "$second_file"
   ```

   Require exit zero and `ok: true`. Keep the receipt and stage only its verified `head` from each worker.
   Run the normal role scope check as part of the delegation. A failed handoff leaves the proposal in its
   worktree and the integration owner continues from the last verified checkpoint.
3. Stage the verified commits in a separate local worktree. Combine the test drafts into one signed-off
   test-only red commit and run the normal phase red proof before dispatching implementation from the new pin.
   Run focused checks against the combined implementation before promotion. Preserve the combined phase
   replay, Plants, independent review, and fold decision. Promote by fast-forward when the feature branch is
   still clean at the group's pin.

## Resume

Work out where the flow stands from the records, in this order, and ask the operator to confirm before continuing:
the latest triage record and its status; `.specify/feature.json` and whether the feature is in `specs/` or `ops/`;
`triage.ref`; the spec checks (`$Q/spec-status.sh`); whether `plan.md` exists; the squad (`$Q/status.sh`, any
`operator-accepted.md`); whether `tasks.md`, `execution-contract.json`, `analysis-report.md` and `reviews/execution/check-*.json` exist;
`$Q/execution-status.sh --final` for a fresh mission and `$S/units.sh`. A missing artifact means the step is not
complete; stale or invalid evidence requires re-review, not approval. Confirm the operator task approval and baseline reconciliation before
starting implementation. Continue at the first step that is not complete.

## After a run

Tell the operator the outcome and where the records are. List what the run taught: what misbehaved (a profile
strayed, a script gave something unexpected, a gate was unclear) and what worked. These are notes for the
retrospective, which `/ocelle-land` runs before the hand-off (its step 4.2), once CI has had its say. When the
operator asks for the diary entries at once, write them as that step describes and the landing pass only adds what
landing found. Do not write run metrics by hand; `summary.sh` does that.
