# Spec Kit tooling: test-first by user story, with review rounds

Spec Kit's `/speckit-implement` runs every task in one go, with no review. This directory adds a
test-first implement → check → review → fix loop: `tasks.md` is worked one `## Phase N` section at a
time (Spec Kit's tasks template already gives each user story its own phase). Each phase is written red
first, an automatic red/green check proves the tests can fail, an independent review follows, and fix
rounds run until the review approves (constitution Principle VIII).

Sources live here; `specify` installs copies into `.specify/` and `.claude/skills/`, which are
committed so a fresh clone works without a reinstall. After editing a source, reinstall it:

```bash
specify extension remove story && specify extension add --dev tooling/speckit/extensions/story
specify workflow remove ocelle-story && specify workflow add --dev tooling/speckit/workflows/ocelle-story
# likewise ocelle-implement and ocelle-sdd
```

## Two ways to run the same flow

| | Interactive: `/ocelle-run` | Unattended: Spec Kit workflows |
|---|---|---|
| Start | `/ocelle-run #4` or `/ocelle-run resume` in Claude Code | `specify workflow run ocelle-triage -i issues="#4"` |
| Roles | subagents (agent profiles in `.claude/agents/`) | one `claude -p` process per command step |
| Gates | questions in the chat | terminal prompts or `specify workflow resume` |
| Loops and caps | the skill, deciding only from the scripts' JSON | the Spec Kit engine |
| Permissions | the session's, answered live | the `.claude/settings.json` allowlist only |

Both use the same commands, scripts and record files, so run summaries and the diary compare across them.

**Issue intake:** `/ocelle-issue-writing <request>` ([skill](../../.claude/skills/ocelle-issue-writing/SKILL.md))
turns an idea or tracker request into a grounded, self-contained issue with explicit scope, dependencies,
acceptance criteria and verification. It drafts by default; it only creates or edits GitHub issues when
the operator explicitly requests that action. Issue authorship does not replace triage or authorize execution.

**Research:** `ocelle-research` ([protocol](research-protocol.md), [flow](../../knowledge/speckit-flows/flows/ocelle-research.md)) is a standalone discovery mission, not plan-stage research. In a separate operator-initialized `research/<slug>` worktree, use `specify workflow run ocelle-research` or `/ocelle-research`. V2 adds an independent Timmy methodology challenge before operator approval, preserved source/search/probe captures, evidence-bound alternative and lifecycle matrices, and a final independent Vera reconciliation against current sources and searches. Material or unknown drift stops decisions; adoption requires passing mandatory criteria, supported feasibility and resolved lifecycle obligations for the selected alternative. The human still approves methodology and decides adopt/pilot/defer/decline; mandatory blockers cannot be waived at the review cap. Accepted research can draft an ADR/issue handoff, not publish or enter delivery. Cross-product research belongs in the docs repo once the portable package is installed. V3 adds explicit operator scope/exclusions, required baseline/contrary/prior-art discovery,
two-sided outcome controls and same-level comparable alternatives with composition review.
V4 binds individual scope items, executable admission policy before approval, stable previous-round evidence and alternatives, and the generated citation inventory into the research gate; historical v1–v4 dossiers retain their contracts.
V5 adds exact source/search retrieval provenance, lossless root-cause remediation groups, approved scenario-to-validation-case traceability, and a separate independent digest-bound handoff review before completion. No draft author can approve their own handoff; revisions are append-only and defer/decline still ends with decision only. V6 distinguishes approved observed negative retrieval controls from unavailable content searches; a separate `ocelle-reconcile` workflow records an independently verified, human-approved reconciliation of pinned redundant-channel evidence without changing either historical gate. Existing v1–v5 dossiers remain pinned.

Install/update the standalone research package (source and installed copies are committed):

```bash
specify extension add --dev tooling/speckit/extensions/research
specify workflow add --dev tooling/speckit/workflows/ocelle-research
specify workflow add --dev tooling/speckit/workflows/ocelle-reconcile
node --test tooling/speckit/test/research.test.mjs
```

**Research consolidation:** `/ocelle-research-consolidate` ([protocol](consolidation-protocol.md)) combines completed research decisions or separately accepted reconciled evidence into a pinned, structured proposed empirical validation brief. Alice authors; fresh Vera independently checks exact question/scenario coverage, conflicts, uncertainty and discriminating controls once; the human accepts or rejects the reviewed digest. No new research, experiments, ADRs, tracker changes or delivery. Historical research gates remain unchanged.

**Empirical validation:** `ocelle-validate` ([protocol](validation-protocol.md), [flow](../../knowledge/speckit-flows/flows/ocelle-validate.md)) is the standalone bridge between research and delivery design. In an operator-initialized `validation/<slug>` worktree it derives falsifiable hypotheses and experiment contracts, requires independent design and Protocol Peter reviews, records a human design approval, writes an independent harness before optional isolated prototype peers, freezes the exact candidate, requires a fresh human authorization for each bounded evidence round, and independently reviews captured positive/negative controls and actual results. Refuted and inconclusive outcomes are valid; proceeding requires supported mandatory hypotheses. Nothing grants production implementation or publication. Use existing separately authorized CI for heavy execution. The operator chooses proceed/revise/retest/abandon; follow-on delivery retains normal triage and SDD gates.

Install the portable validation package before starting a new mission (controller, protocol, named profiles, source/installed extension and workflow, agent skills):

```bash
specify extension add --dev tooling/speckit/extensions/validation
specify workflow add --dev tooling/speckit/workflows/ocelle-validate
node --test tooling/speckit/test/validation.test.mjs
```

**Landing:** `/ocelle-land <PR>` (`.claude/skills/ocelle-land/`) is the maintainer pass after a mission or op PR
is ready, or on a contributor PR: viability triage, bring the branch up to date by merging `main` (never a rebase,
which would break the red/green evidence SHAs), classify every red check, a fresh `reviewer-renata` landing review
(scope role `landing`), test-first folds through operator rounds, an evidence-preserving history fold of what came after the last phase fold (`bin/fold-history.sh`: keeps
every base, scaffold and red commit and its parent, folds the rest, remaps the evidence SHAs and verifies the trees; signs every commit it rebuilds when `commit.gpgsign` is on and refuses an unsigned result or a range that holds main's commits;
`/ocelle-run` runs it after each approved phase, with the label `phase-N`, and pushes the pre-fold head as
`archive/<branch>-prefold-phase-N`),
after the history fold and the last merge of `main` the sanctioned redaction of the merged tree (step 2.9, op 023,
operator decision 2026-11-20: `bin/redact-sandbox-paths.sh --in-place` on the files `pnpm run gate:sandbox-paths`
finds, one `chore(landing)` commit of those files alone, proved by `bin/redact-sandbox-paths.sh --verify HEAD` and the
gate's exit 0; it is skipped when the merged tree has no redaction script or the gate already passes),
deliverable hygiene, then hand-off. The operator merges.

**Agent profiles:** `triage-tara`, `analyst-anouk` (spec check, analysis), `planner-pim` (spec and squad fixes, op
setup; never code), `lens-lotte`, `architect-andy`, `tester-timmy`, `refuter-rik`, `verifier-vera`, `implementer-ivan`, `reviewer-renata`. Each
follows the matching command file, so both runners share one procedure. Read-only roles have no Edit tool.

**Enforced outside the model:**
- After merging `main`, run `.specify/extensions/story/scripts/base.sh N --with-main <merged-main-sha>`
  for each phase being replayed. Commit `replay-upstream.sha` with the review evidence. The replay compares the
  final head to the phase base with that exact main revision integrated, and replays the original red commits on
  their historical revisions. The synthesized base, scaffold and fix-parent snapshots live locally. A conflicting
  snapshot stops replay by default.
- For an ordinary fix whose parent conflicts with the pinned main, a reviewer can check an explicit resolution
  in the phase directory. Commit `replay-resolutions.json` and the proposed bytes in `replay-resolution-files/`.
  The [decoder](../../gates/lib/story-replay-resolution.ts) defines the exact fields. Use compact UTF-8 JSON with
  one final newline. Pin the upstream commit, signed producer, original parent, raw and resolved trees, conflict
  stages and replacement hashes. See the [native fixture](../../gates/test/integration/story-fix-parent-resolution.test.ts)
  for an example. The runner checks each declared conflict against Git, disables the replay cache for the phase,
  reproduces the original failing assertions and tests the committed head separately. Review the replacement
  bytes for changes to pre-fix behavior before approving. A passing replay alone cannot establish that intent.
- `bin/scope-check.sh <role> <base>`: after each delegated step, the files changed since `<base>` must be ones the
  role may touch (for example a review only under `reviews/phase-N/`); `/ocelle-run` redoes a step that strays.
  Exit 0 allows the step, exit 1 reports out-of-scope paths in JSON, and exit 2 means the check could not run.
- `bin/guard-commit.sh`, a PreToolUse hook in `.claude/settings.json`: blocks `git commit --no-verify`, and blocks
  a commit that changes code unless the current feature links to an approved triage record (`triage.ref` for a
  mission, written by `link.sh`; the `triage:` field of `op.md` for an op).

## What runs

| Workflow | Does |
|---|---|
| `ocelle-triage` | `triage-tara` decides mission / op / fold / none / decision-needed for the given issues → operator gate (recorded) → a mission runs `ocelle-sdd`; an op is set up under `ops/` and runs `ocelle-implement` |
| `ocelle-sdd` | specify → `ocelle-spec-check` → plan → `ocelle-plan-squad` → gate → tasks → v2 execution contract → blind Vera review → analyze → independent Andy/Renata/Timmy → Vera reconciliation (up to three passes) → fail-closed ready check → gate → baseline reconciliation → `ocelle-implement` |
| `ocelle-spec-check` | spec-only check after specify; fixes blocking findings (up to three checks); operator gate |
| `ocelle-plan-squad` | adversarial squad on spec and plan: lenses → refute → forks → fix → verify; fresh-eyes rounds until a round confirms nothing (three rounds at most; no implicit approval at cap) |
| `ocelle-implement` | for every phase that still needs work, in order: `ocelle-story`; then a final gate |
| `ocelle-story` | one phase: red → green, then batches of up to three rounds of independent Timmy contract controls → Andy → check → Renata review → fix; after a batch without approval the operator picks more rounds, accept or stop |

```bash
specify workflow run ocelle-triage -i issues="#4"                  # start here: triage, then mission or op
specify workflow run ocelle-sdd -i spec="Design tokens package"   # the whole cycle
specify workflow run ocelle-implement                              # tasks.md exists already
specify workflow run ocelle-story -i phase=3                       # one phase
specify workflow status                                            # runs and paused gates
specify workflow resume <run-id>                                   # answer a gate (needs a terminal)
```

Each agent step (`claude -p`) is a fresh session, so the reviewer has seen only the code, the
spec, the plan and the constitution, never the implementer's reasoning. The commands can also be
run by hand in Claude Code: `/speckit-story-implement 3`, `/speckit-story-review 3`,
`/speckit-story-fix 3`.

## Remediation impact closure

New missions pin a remediation policy at their first plan round. See [the remediation protocol](remediation-impact.md).
Every fix pass captures a before inventory, derives affected IDs and connected task/proof owners, checks
changed and unchanged design artifacts, and requires independent Vera closure of collateral effects before
convergence. Execution preparation revalidates inherited plan obligations, retains blind review and is
restricted to task-local changes; unresolved collateral is blocking, not optional deferral. Native and
interactive workflows use the same checks. Pinned older missions continue on their original workflow.

## Design evidence and execution-plan review (draft workflow increment)

New missions pin implementationTestingReview required. Each phase review round begins with independent contract-derived positive and deliberate negative/error controls from Timmy, before Andy and Renata. His exact candidate-bound receipt and digest are mandatory even at escalation acceptance; existing unmarked missions retain their pinned format. See [Tester Timmy](testing-review.md), [strict evidence collection](design-assurance.md) and [pipelined baseline reconciliation](baseline-reconciliation.md). The design gate can be provisionally approved independently of the implementation admission gate; mandatory evidence never becomes optional.

See [Design contract and review protocol](design-contract.md). A new mission cannot enter implementation via the
interactive or unattended full SDD flow with missing, malformed, incomplete or stale evidence. The deterministic
check covers declared task prerequisites, conditions, phase checkpoints and ownership; the fresh reviewer checks
the semantics and verifies consequential research claims. Technical fixes belong to the agent; changes to an
approved design require reopening the appropriate operator gate. The source and installed workflow/skill copies
must stay in step. Existing in-flight missions should finish on their pinned workflow; do not switch formats
under a live run. Old YAML lens receipts are historical evidence, not valid new-format review inputs.

Local controls: `node --test tooling/speckit/test/design-evidence*.test.mjs`.
The native Spec Kit runner, Claude-compatible adapter, full repo gates and direct low-level phase entry need
integration verification before adoption; this candidate does not change required hosted quality gates.

## The loop for one phase

1. `base.sh N` records the commit the phase starts from (`reviews/phase-N/base.sha`).
2. `/speckit-story-implement N`:
   - **red**: writes the phase's tests, commits them alone, and runs `red.sh N phase`, which runs the
     tests at that commit and records it in `red-commits` only if it changed nothing but tests **and**
     the tests fail. A vacuous red is not recorded; the agent must strengthen and amend.
   - **green**: implements, ticks the tasks, runs the checks, commits.
   - A phase without behaviour writes `tdd-exempt.md` instead; the review judges the reason.
3. Batches of up to three rounds:
   - `tdd-check.sh N` (no agent, clean worktrees) checks every recorded red commit is tests-only and
     red, that **the final tests fail against the code from before the phase**, and that they pass at
     HEAD. Writes `tdd-check.json`; any problem is a blocking finding.
   - `/speckit-story-review N` writes `reviews/phase-N/round-K.md` with `verdict` and `tdd_check` and
     a findings table (blocking or note), including a test-quality section (weakened tests, vacuous
     assertions, mutation results). It changes no code.
   - On `changes_requested`, `/speckit-story-fix N` fixes test-first: a behaviour defect gets a red
     test first (`red.sh N fix-K`); a weak test is strengthened and proven by the next check. It writes
     `round-K-fixes.md` and commits. The next round re-checks and re-reviews.
4. After a batch without approval the gate offers **more-rounds** (another batch of three),
   **accept** (records `operator-accepted.md`, continues) or **reject** (stops). After five batches
   (15 rounds) only accept or reject remain.

## Triage and ops (before anything else)

The `triage-tara` agent profile (`.claude/agents/triage-tara.md`) reads the issues, searches related issues,
pull requests, `specs/`, `ops/` and earlier triage records, and writes `triage/NNN-slug.md`: the decision, the
issues in and out of scope, the semver impact and a one-line spec prompt. It never touches GitHub. The operator
approves or rejects at the gate; `decide.sh` writes `status`, `decided_by` (git user.name) and `decided_at`
into the record and commits it.

| Decision | Then |
|---|---|
| mission | `ocelle-sdd` with the record's spec prompt |
| op | `/speckit-triage-op-setup` writes `ops/NNN-slug/` (`op.md` record, short spec, plan, one-phase tasks) and makes it the current feature; after the op gate, `ocelle-implement` runs it test-first with review rounds |
| fold | a note naming the feature whose spec must grow |
| none, decision-needed | nothing starts |

## Spec check (after specify)

`/speckit-analyze` needs `tasks.md`, so the spec gets its own check (`squad` extension):
`/speckit-squad-spec-check` writes `reviews/spec/check-K.md` (blocking / operator / note findings, a
`clean` or `issues` verdict); `/speckit-squad-spec-fix` fixes the blocking ones. The loop stops when no
blocking finding is left (three checks at most); operator questions go to the gate, where the operator
answers them in `spec.md` or with `/speckit-clarify`.

## Adversarial plan squad (after plan)

Per round, under `reviews/plan/round-R/`:

1. **Lenses** (`/speckit-squad-lens`, five fresh sessions in parallel, including Andy and Timmy, no commits):
   `correctness`, `a11y-security`, `testability` (Timmy), `fresh`, `architecture` (Andy). Each writes `lens-<name>.yaml` with
   evidence-backed findings and one remedy (a fix) or several (a fork).
2. **Refute** (`/speckit-squad-refute`): tries to knock every finding down against the artifacts and the
   repository; writes `refute.md` with confirmed / refuted / duplicate and fix / fork; commits the round.
3. **Forks**: the operator writes the chosen letter in the Decision column; the gate asks again until
   every fork is decided.
4. **Fix → verify** (`/speckit-squad-fix`, then `/speckit-squad-verify` in a fresh session), up to three
   passes per batch; after a batch with unresolved findings: more-rounds, accept (recorded) or reject.
5. Round 1 runs every lens; rounds 2 and 3 run `fresh`, `architecture` and `testability`, attacking the fixes. A round that confirms
   nothing ends the squad.

## Shared test Driver handoff

Flag likely shared harness writes in triage so the planner can check them before assigning implementation work.
In the existing `plan.md`, record each proposed shared Driver member or type, browser command registration or
re-export, and owned scenario. Name the work, phase and owner, the exact repository-relative declaration path
and symbol or command, its signature and behavior, and the exact companion files the task will write. For a
scenario, name its path and owner. Include the input action and result or readback when they determine whether
two uses match.

Check `packages/elements/test/scenarios/driver.ts`, `packages/elements/test/commands.ts`,
`packages/elements/test/in-process.ts`, `packages/elements/test/browser/driver.ts`, `vitest.config.ts` and
the relevant scenario and harness tests as applicable. Reuse a shared member when its shape and behavior match.
Keep a scenario helper in its owning file when it only serves that scenario.

A historical plan row for PR #54's 014 Driver work would read as follows.

| Work and owner | Declaration and contract | Companion write paths |
|---|---|---|
| 014 Phase 1 T006, Driver implementer | `packages/elements/test/scenarios/driver.ts`, `press(key: string, modifiers?: readonly Modifier[]): Promise<void>`. Press the requested chord with the supplied modifiers, then settle. | `packages/elements/test/in-process.ts` and `packages/elements/test/browser/driver.ts`. T002 owns its proof in `packages/elements/test/driver-commands.test.ts`. |

In the existing task handoff, cite the committed plan, checked-out base revision and latest available revisions
of relevant peer plans or handoffs. Make the rows visible to those peers through the existing branch references
or orchestration handoff. Compare declarations and registration names by contract and compare writes by exact
path. Record the affected owners, agreed disposition and integration owner where one is needed. Resolve an
incompatible contract or path by agreeing on a compatible shared contract, a distinct name or feature-owned
path, or an integration sequence.

| What the comparison finds | What the handoff records |
|---|---|
| Same name, incompatible contract | PR #54's 014 `press(key, modifiers?)` accepted a modifier list, while 008's `press(key, { shift? })` used a Shift option. Retain 008's declaration and give 014's operation a distinct name, `pressKeys`. Coordinate the interface, both adapters and affected callers. |
| Independent scenarios assigned the same path | For the same PR, 012 retains `packages/elements/test/scenarios/link.ts` for button link mode. Assign 014's link element scenarios `packages/elements/test/scenarios/ocelle-link.ts` and give 014 ownership of its importer changes. |
| Distinct names written in a shared file | Keep both declaration owners and coordinate edits or assign one integration owner for the shared file. |
| Read-only use of an existing command | Record the dependency and the consumer's own write paths. The command keeps its existing owner. |

The integration history records both PR #54 resolutions. [Merge notes](../../specs/014-selection-input/reviews/landing/merge-notes.md)

When relevant peer evidence is unavailable, record the available revisions and mark the specific overlap pending.
Consult the peer owner and resolve the overlap before dispatching that write. Continue unrelated assignments.
Refresh the comparison when a relevant proposal changes and before dispatching the next overlapping phase.
Use the existing worker-return check for the assigned files after workers return.

## Guards against vacuous tests

| Guard | Catches |
|---|---|
| `red.sh` records only tests-only, failing commits | tests that pass before the code exists |
| `tdd-check.sh`: final tests vs the old code | tests rewritten after red so they pass regardless |
| `tdd-check.sh`: red commit is in HEAD's history | a red commit that was rebased away |
| Review: `git diff <red>..HEAD -- tests` | tests weakened, skipped or deleted after red |
| Review: assertion rules (Principle VIII) | assertion-free, conditional, snapshot-only, mock-only tests |
| Mutation testing (`mutation_command`) | tests that run the code but would not notice it changing |
| Gate plants in CI | a gate that passes everything |

## Focused phase verification and complete CI

Install Git at `/usr/bin/git` before running a checkpoint. The focused runner calls that executable directly.

The repository's story runner uses Vitest's configured project/file inventory. It runs the phase's changed test files
at each red commit and the phase head. For the final proof, it runs the related cases with the final test files overlaid
on the phase base, any scaffold, or the parent of a red review-fix commit. Red evidence records the changed assertion site
and its diagnostic. A shared assertion can provide red evidence when the stack maps it to a changed caller in the selected
test. The caller and helper assertion must both match on replay. A missing implementation module is accepted on a pre-scaffold base only when the scaffold supplies that
module and the assertions fail on the scaffold. Setup, collection, non-assertion, unrelated and incomplete failures
block review.

When a phase changes shared test helpers or fixtures, list every additional runnable consumer, one repository-relative
path per line, in `reviews/phase-N/test-scope.txt`. The reviewer checks the list against the shared changes. A shared
change without a list triggers the full suite for that sub-check. Completed, matching sub-checks can resume from the
local `reports/story-evidence/` directory. The check logs say which project and files ran, which inputs were tested, and
whether evidence was reused. Remove that local directory for a fresh execution.

An approved legacy scenario replay can attach a committed `replay-legacy-inputs.json` to the ordinary phase. The
version 1 declaration lists exactly two scenario support paths with their producer and final Git blob IDs. The runner
reads the two historical witness paths from the recorded producer's committed `test-scope.txt`. It runs that producer
fresh, then uses the unchanged final witness files and both verified historical support blobs for the base proof. The
independent head run takes all six entries from the candidate's committed scope and uses its current support files.
A historical failure blocks the phase even when the independent head passes. The base cache and check receipt bind
the committed scope, selected projects and files, assertion identities and effective blobs. The runner repeats the
base check when the cached receipt fails validation. Same-file helpers, shared test inputs and fix-parent resolutions
cannot be combined with this replay.

To record a red failure caused by shared registry data, commit the scope file with the red checkpoint. Add
`shared-test-input phase gates/test/fixtures/registry/gates.json`, or use the current `fix-N` label for a review fix.
The other audited input is `gates/test/fixtures/registry/ci.yml`. List each runnable consumer on a separate line when it
would not be selected from the changed tests. Data-only red checkpoints need that exact consumer list.

Give each case a unique name within its file and project. A truncated `it.each` title can name two rows alike,
even when both pass. The comparison rejects an ambiguous inventory. Include a stable row identifier or the
Vitest row index (`%#`) in the title before recording the checkpoint.

The red command verifies the candidate and a separate control after setup. It restores only the declared fixture data
in the control and checks that each attributed assertion fails in the candidate while the exact case completes and
passes in the control. Both runs keep the same executable tests. The comparison records the fixture blobs, selected
cases and outcomes and does not reuse the direct replay cache. The ordinary red flow continues to handle direct
test changes.

For review, run `.specify/extensions/story/scripts/tdd-check.sh 1` for phase 1, replacing `1` with the phase
under review. Check the report's `status` and `problems`. Replay reads the historical declaration and consumer
paths from the red commit and restores the old data from its parent for the control. A later scope edit can add
coverage. It cannot replace a historical consumer. The final tests must reproduce the failures on the appropriate
base, scaffold or fix parent, and the proven cases must pass on the current head.

After a fold, use the remapped `red-commits` and run the check again. Keep each proven fixture version on the
common PR head. For example, if the first phase proved a change from A to B, replacing B with C in a later phase
invalidates that earlier proof even when the assertion text stays the same. Land B first, then prove B to C in
a separate PR based on that revision.

If a final test file has corrected a same-file helper that its historical assertions depend on, commit
`reviews/phase-N/replay-test-helpers.json` with `version` set to `1` and an `entries` array. Each entry has a
`label` (`phase` or the matching `fix-N`), a repository-relative `path` to the changed `.test.ts` or `.spec.ts` file,
a `helpers` array of distinct top-level function names, and the full Git blob IDs `producerBlob`, `finalBlob` and
`effectiveBlob`. The committed red ledger identifies the producer. Its committed `test-scope.txt` must match the
candidate's scope, including when both omit the file. The ordinary producer proof must reach the assertions for
that test file.

The historical base or matching fix replay restores the committed final file, then copies only the verified helper
bodies from the producer. The declaration headers and recorded assertion sites are protected. The runner verifies
the effective blob before accepting the historical proof and records the overlay identities in the check receipt
and cache key. An invalid declaration or incomplete historical proof blocks approval. The full committed-head test
selection runs independently and must pass.
A single replay label must use at most one of the shared causal input and historical helper declarations.

When a Storybook story implements the requested behavior, add a reviewed `implementation-story <path>`
line to the same file. For example, `implementation-story storybook/stories/change-list-plan.stories.ts`
keeps that file at its base, scaffold, review-fix parent, or head revision during replay. The phase's
separate test must supply the named red assertion, including when `tdd-exempt.md` exists. Use an exact
repository-relative `.stories.ts` path under `storybook/stories/`. The runner rejects conflicting local or
CI-only declarations and red commits that change a declared implementation story. Ordinary story fixtures
retain the usual test-overlay behavior.

Use `ci-only <repository-relative path>` in the same file to run a changed collateral integration test in required
CI. The eligible suites in the `gates-integration` project are:

- `gates/test/integration/visual.test.ts`
- `gates/test/integration/visual-findings.test.ts`
- `gates/test/integration/visual-cli.test.ts`
- `gates/test/integration/visual-capture.test.ts`
- `gates/test/integration/axe.test.ts`

Use this for maintenance of existing assertions such as exact story or baseline
counts. A suite with a recorded red assertion or helper, a build or browser behavior proof, or a suite also listed
as a local consumer must stay local. At least one changed runnable test must remain in the focused head run.
The phase report lists the deferred project/file identities in `tdd-check.json` under `deferred_ci`. The reviewer verifies each against
the successful required `Unit tests` inventory and shard results for the same candidate and checks the corresponding
required visual or accessibility job before approval.

Start the review handoff when the tested merge revision and Unit inventory artifact are available. Include the
revision, project, file and shard for each deferred suite. Reviewers can inspect the implementation and completed
receipt artifacts as the matching shards finish. Record approval after the exact required Unit and dedicated gate
results pass. Collect evidence changes before the final fold, then run all required checks on the final revision.

For an approved parallel task group, run
`tooling/speckit/bin/worktree-return-check.sh REPO BASE WORKTREE PATH... [--worker WORKTREE PATH...]`
as each worker returns and again for the group before staging. Use the exact returned head from a successful JSON
receipt. The check verifies the common repository, pin, clean return, signed commits, historical paths and disjoint
ownership. Record worker return and staging times with the combined red or green receipt.

The required GitHub `Unit tests` check verifies the complete discovered inventory across isolated runners, with timing-sensitive
projects retaining their Vitest settings. The local `pnpm test` command still runs the complete suite. To compare both paths
on a same-repository PR, include `<!-- verify-unit-test-parity -->` in its description before opening or pushing to the PR.
That run requires the normal full gate to pass too and compares project, file, test identity and outcome with the shards.

## Verification pilots

For a component change, run the preflight as soon as the canonical manifest and the focused Storybook tests are ready.

- Run `node tooling/speckit/bin/component-preflight.ts manifest --base <full-phase-base-sha>` to list full custom-elements manifest Plant overlays and check each overlay's exact expected findings. The base inventory also identifies any tracked snapshot lost from the candidate. Assign the listed paths before capture and preserve the intended seeded findings when updating the generated declarations.
- For a changed shared Storybook host, run `node tooling/speckit/bin/component-preflight.ts host --source <host> --test <file> --project <project>` for each assigned focused file. Check the listed owners in normal and default mutation discovery, then record the actual scoped mutation result for the host on the same source candidate. Keep the built browser, accessibility, visual and CSP proofs in the plan.

On a same-repository PR, `<!-- verify-mutation-config-shadow -->` starts the pinned #87 comparison. The mixed arm and the separate element and default arms run the original selectors. Read the comparison artifact for the exact mutant inventory, verdict, setup and baseline times, slowest job, current attempt and total sample runner minutes, and retries. Record the common setup and comparison jobs separately.

For early element mutation feedback, choose an element-only selection from `node gates/bin/mutation.ts --base <sha> --plan`. Run the two arms serially on the same clean checkout and pinned toolchain, capturing standard output, standard error and the exit code of each.

```sh
node gates/bin/mutation.ts --base "$base" --files "$selection" --shadow-grouped
node gates/bin/mutation.ts --base "$base" --files "$selection" --shadow-grouped --shadow-related-elements
```

Compare the `mutation shadow receipt` records for identical configuration and ranges, one `full` and one `related` test selection, and equal counts and identities for each mutant outcome. A mutant identity consists of its path, start and end location, mutator and replacement. Count every status, including `NoCoverage`, and require the same gate exit code. An absent receipt, duplicate mutant, changed status, or exit 2 makes the comparison unusable. Record baseline test counts, elapsed times, head, base and runtime from both runs. The regular Mutation check uses the full test selection.

For new or changed baselines, use `pnpm run visual:update -- --engine both --stories <id>[,<id>...]`. Use exact IDs from the built Storybook index. Capture both themes and verify the two pinned engines agree. On a same-repository pull request, add `<!-- capture-storybook: ID[,ID...] -->` to request the separate hosted artifact for the selected stories. Keep the full Visual regression check on the finished candidate.

For the Visual evidence reuse trial, first collect successful control CI on a source candidate and its evidence-only successor. Once the successor's exact run has completed, add `<!-- verify-evidence-reuse: RUN_ID/ATTEMPT -->` to the same-repository PR body using the earlier run and attempt. Read `visual-evidence-reuse-shadow` for eligibility on the current head, verified inputs, and the reason for any mismatch. Both candidates have their own required CI and the current candidate needs fresh Sign-off and Sandbox paths results. Count possible savings separately from executed runner time.

The observer checks the Visual job, the pull-request entry point and workflow-wide execution settings in each exact tested merge and the verified common base. Re-audit that contract when any of those definitions or the Visual job's prerequisites change. The supported workflow uses explicit block mappings. Ambiguous or unsupported definitions leave the observation ineligible. Unrelated jobs and separate workflow invocations can change without repinning the Visual audit. The receipt still records each workflow blob, and the observer still checks the exact run's job inventory, the shared setup and the runtime recorder.

After each pilot ticket, attach the control and pilot links to its retrospective. Record elapsed time from issue pickup, time to the first actionable failure and to verified green, runner minutes, failures and retries, verdict and coverage parity, and preflight misses or rework. Apply and verify any workflow adjustment on its own evidence before selecting the next eligible ticket. When no adjustment is warranted, record the observed results that support continuing.

## Verify one advisory Mutation job

To check a completed job from the compact Mutation comparison, use the repository's pinned Node version
and an existing `GH_TOKEN` with read access to repository contents and Actions. Keep the token out of
the manifest. Supply independently reviewed values for all [producer fields](../../gates/lib/mutation/first-use-provenance.ts)
as one UTF-8 JSON object on standard input. The reader allows 64 KiB and five seconds.

```sh
node tooling/speckit/bin/mutation-first-use-acquire.ts --stdin < producer-manifest.json
```

The [command](bin/mutation-first-use-acquire.ts) checks the Git revisions, workflow, run attempt,
job log and uploaded artifact. If the direct job log is unavailable, it can verify the corresponding
member of the original attempt archive. Exit 0 prints a JSON receipt with the verified IDs and digests.
Exit 2 reports the failure on standard error. A receipt authenticates one job. It does not establish
first-use savings or change required CI selection.

## Configuration

`.specify/extensions/story/story-config.yml` (source copy in `extensions/story/`): `test_command`,
`focused_runner`, `setup_command`, `test_pathspec`, `mutation_command`. Until `test_command` is set the check reports
`unavailable`, which the review treats as blocking for any phase with behaviour, so the first feature
must set up the test runner and fill these in.

Without `focused_runner`, the shell fallback uses the configured test command's exit status. Return 0 when tests pass, 1 when an assertion fails, and 2 or another non-assertion status for usage, missing modules and other tooling errors. A failed setup command is itself unusable evidence. The fallback requires exit 1 at the recorded red, final base, and scaffold when present. `tdd-check.sh` writes and prints its JSON verdict on normal completion and returns process exit 0, so read the JSON `status` for the review result. The configured structured runner can also recognize a missing module on the final base when the final tests fail an assertion on the scaffold.

## Running the agent steps headless

Each agent step is `claude -p`, which cannot answer permission prompts. `.claude/settings.json` allows
what the commands need (file edits, local git without push, the Spec Kit and story scripts, the pnpm
scripts) and denies push, publish, `reset --hard`, `clean` and reading `.env` files. When a new script
or command joins the flows, add it to the allowlist. Spec Kit also passes extra flags through
`SPECKIT_INTEGRATION_CLAUDE_EXTRA_ARGS` (for example a permission mode) for a one-off run.

Reviews live in the feature directory (`specs/NNN-name/reviews/`), so they are part of the
project record. A rerun of `ocelle-implement` skips phases that are done and approved (or accepted).

## Limits (Spec Kit 1.2.5)

- Gates are answered on a terminal; a run without one pauses and is resumed with
  `specify workflow resume`.
- Phases run one after another (`max_concurrency: 1`): later phases build on earlier ones.
- Rounds per batch (3) and the batch cap (5) are literals in `ocelle-story`; change them there.
- The scripts are bash only.

### Mission design stage commits

For a mission, `/ocelle-run` folds each approved design stage into its own signed-off commit: triage, spec, plan and tasks. Each fold preserves the exact tree, and the corresponding archived pre-fold tip retains the intermediate commits referenced by review records. Phase 1 starts from the folded tasks commit.


## Implementation evidence hardening (issue #160, draft)

The new completion gate applies to missions admitted with an `execution-contract.json`; already-started
legacy missions and bounded ops retain their pinned review format. It must not be used to retrofit approvals
to a mission that ran without the workflow.

- `units.sh --admit-phase N` refuses to begin a later phase while earlier phases lack completion evidence.
- `units.sh --require-phase N` checks the recorded phase outcome before folding or advancing.
- `units.sh --require-all` refuses the feature completeness/landing handoff unless all phases pass.
  The interactive and unattended runners invoke these checks, as does landing viability.
- The checker reads committed task inventory, original design, phase base, review and TDD records,
  and local or CI plants receipts. It compares the reviewed candidate with the next phase base (or
  current HEAD), excluding feature review records and the generated run summary, so evidence-only
  commits and content-preserving folds do not invalidate a review. Preserve archive commits per the
  existing folding policy. A source change after its applicable review requires renewed independent
  review. A changed approved design needs a new operator-approved design cycle; the checker does
  not rewrite historic bases to admit the change.
- A review must substantiate contract fidelity, mutation integrity and required checks separately.
  The reviewer's status fields are attestations, not a sandbox or independently authenticated
  signature. The deterministic gate validates their presence and consistency, not their substantive
  truth. Review source, tests, every new mutation suppression and exact-candidate CI artifacts.
  Do not declare missed coverage equivalent; do not treat cancelled or failed work as green.
- For local execution, commit the tested source and tasks before running Plants and use a separate
  evidence commit. Plants metadata includes source, phase base, exact candidate and exit; a verified
  successful full CI aggregate may supply the receipt if local execution is blocked. CI evidence
  requires independent verification; the local checker is offline and does not attest GitHub run
  conclusions itself. Preserve unsuccessful local receipts.
- Operator acceptance remains explicit, bound to the reviewed candidate; it cannot substitute for
  missing/failed mandatory proof. No source or tests are changed by the checker.

Focused native regression tests: `node --test tooling/speckit/test/phase-evidence.test.mjs`.
The Git-backed fixture exercises committed review evidence, stale code changes and design drift.
Full Spec Kit native orchestration, the hosted CI suite and folding integration must be tested before
ratifying the draft. No current mission is changed or pre-answered by these controls.

## Independent review — Reviewer Renata

Both direct profile delegation and the generated story-review command apply the same
[review checklist](../../.claude/agents/reviewer-renata.md): contract fidelity, independent negative controls,
architecture and inventory completeness, test strength, mutation equivalence and exact-candidate gate evidence.
The landing brief has a full integrated review followed by a narrow final delta confirmation after integration,
folds and hygiene; later source or policy changes invalidate the earlier verdict. Required red, missing, skipped
or stale checks block handoff. Keep heavy gates on verified GitHub CI when possible; focused local probes are
for diagnosis, not a substitute for complete required checks.

## Specialist architecture review (draft workflow increment)

[Architect Andy](../../.claude/agents/architect-andy.md) is activated for new full missions through the
approved triage route; bounded ops and previously pinned missions retain their existing flow. See the
[review procedure and evidence contract](architecture-review.md). Both runners open an architecture lens
in the plan squad, gather a separate execution receipt after Vera's blind pass and before reconciliation, and gather an independent
receipt before every Renata phase review. Architecture blockers participate in existing remediation loops;
missing/stale records and unresolved architectural decisions cannot be passed by phase acceptance. The
landing skill asks Andy to review the actual integrated candidate before operator handoff. No new hosted
CI requirement or production dependency is introduced. Receipts validate structure and content binding,
not the actual truth or authentication of an agent's claims.

Focused tests: `node --test tooling/speckit/test/{design-evidence,design-evidence-integration,phase-evidence,architecture-evidence,reviewer-contract}.test.mjs`.

## Design assurance and independent regression review (draft workflow increment)

For new full missions, both the interactive and native SDD paths require
[design assurance](design-assurance.md) before plan approval. Planner Pim uses
[ocelle-change-impact](../../.claude/skills/ocelle-change-impact/SKILL.md) to inventory eight consumer
categories, architectural invariants and feasibility assumptions at a pinned base. High-risk empirical
claims require executable proof; non-passing probes block the final plan check. The approved artifact
maps every invariant and impact obligation to a real owner task and ordered verification task. Andy
independently challenges architecture and actual gate contracts, Renata supplies a separate same-round
regression review, and Vera records a blind semantic proof inventory before either specialist, then reconciles. All receipts are needed for final approval; the existing
caps and operator decisions still apply. The plan assurance/probe evidence remains pinned during phases.
An early authorized draft PR enables remote evidence collection; prefer coherent checkpoints and local
focused checks, without weakening required exact-candidate CI. Existing missions stay on their original
workflow commit. No production code, gate threshold or hosted status-check policy changes here.

Focused controls:
`node --test tooling/speckit/test/{design-assurance,design-evidence,design-evidence-integration,phase-evidence,architecture-evidence,reviewer-contract}.test.mjs`.
These check structure, provenance binding, ordering and non-waivable blockers; they cannot authenticate
agent claims or hosted CI receipts. Native Spec Kit and adapter integration plus repository CI remain
adoption criteria.

### Strict design completion (SDD 1.7)

New missions use v2 execution contracts with exact source and destination move writes, requirement-proof
owners and falsifiable evidence. A plan with confirmed/fixed findings must receive a fresh-eyes round;
the cap is not approval. The tasks gate requires Vera's immutable blind receipt, then independent specialist
receipts and reconciliation. All mandatory violations and MEDIUM+ findings block, including analysis;
optional LOW requires rationale. Only the operator can record a digest-bound deferral of eligible
non-mandatory medium findings after the remediation cap. See design-contract.md. These structural
controls cannot prove reviewer honesty or semantic correctness; an independent source review remains essential.

New SDD missions require [discovery inventories and empirical controls](discovery-proof.md) (assurance v3) and [defect-class closure](remediation-impact.md) (policy v2). Existing pinned missions and standalone research keep their prior contracts.


### Strengthened test lineage and hosted story TDD

Keep the original tests-only red commits and their ledger. A later *green* test
strengthening (including mutation-kill tests) is not a new historical red. If the
final assertion identity differs, do not falsify a fix-red, reset the original red,
delete tests, or use an exemption. The ordinary runner remains strict. For the
structured modern replay path only, commit `reviews/phase-N/post-red-lineage.json`:

```json
{
  "schema": "ocelle-tdd-lineage/v1",
  "phase": 2,
  "base": "<original phase base SHA>",
  "redCommits": [{"label": "phase", "sha": "<original red SHA>"}],
  "testFiles": [{"path": "path/to/test.test.ts", "blob": "<candidate Git blob SHA>"}],
  "mappings": [{"label": "phase", "from": "<exact assertionKey from historical red>",
    "to": {"project": "project-name", "file": "path/to/test.test.ts", "test": "case name",
      "source": {"text": "expect(value).toStrictEqual(expected)", "occurrence": 1, "line": 12}},
    "reason": "explain why this preserves or strengthens the original obligation"}],
  "additional": []
}
```

The runner reports `lineage_inputs` (phase, base, original red ledger and sorted
selected changed/deleted/collateral test blobs; deleted file blob is null) in hosted
runs, even when the ordinary replay fails. Use historical `red_commits[].evidence.assertions`
and current test sources plus replay logs to derive the mappings. The key is the
JSON-encoded array `[project,file,test,source.text,source.occurrence,helper.file,helper.text,helper.occurrence]`;
missing elements are null. Each mapping refers to one historical assertion; unmapped
assertions remain required. Add newly failing assertions under `additional` as
`{lane, assertion, reason}`, with lane `base`, `scaffold` (if present), or an
actual `fix-N` label. Each lane still requires exactly its expected assertion
failures, not arbitrary failure. All original red commits are checked independently;
HEAD must pass the final tests. Review must establish stronger/equivalent semantics,
including why assertions no longer observed in a historical lane are still protected.
This path is **not** a substitute for test-first behavior fixes: real behavior defects
must still have genuine fix-reds. Historical-helper, causal-fixture and special
fix-parent-resolution replay cannot be combined with this descriptor; stop if needed.

Timmy independently reviews every mapping, added failure and test blob using
contract-derived controls (including mutation or isolated negative probes for extra
assertions not proved by replay); see his profile for the exact
`tdd-lineage-review.json` schema. Renata checks this evidence, reviews all earlier
findings and binds the SHA-256 of the exact receipt as `tdd_lineage_digest`.
The phase gate refuses missing, stale or incomplete lineage evidence.

For environment-sensitive tests, or to avoid heavy local work, use the same-repository
PR opt-in marker (one marker, replace with the **actual** feature directory and phase):

```html
<!-- ocelle-story-tdd: specs/076-example 2 -->
```

The separate **Story TDD** workflow runs on the same hosted Ubuntu image and setup
as CI. It checks out the exact PR head with full history, executes the focused
runner for every lane (including all HEAD cases, no CI-only deferral), captures
the environment/font inventory and logs, and uploads an attempt-specific artifact
even when replay fails. A failed run is diagnostic only. The original source,
checks, thresholds and approved test expectations are unchanged. No local font
guessing or CI-only skip is needed.

After a successful run, in a clean checkout of its exact candidate:

```bash
node tooling/speckit/bin/story-ci-evidence.mjs import specs/076-example 2 <run-id>
```

Import queries GitHub's live workflow run, attempt-specific job and artifact;
verifies exact candidate, successful results, ZIP SHA-256 and report; then writes
`tdd-ci-receipt.json` and `tdd-check.json`. Inspect the original artifact (logs,
manifest and font inventory). Commit the generated evidence, not a manually
edited result. The ordinary tdd-check script validates/reuses a hosted receipt
rather than rerunning locally. Renata independently verifies the live run and
artifact and binds the SHA-256 of the imported receipt as `tdd_ci_digest`. The
phase gate requires these bindings and refuses changed candidate source or phase
replay inputs. Rerun on a changed candidate; never remap a hosted run's SHA after
history folding. The folding tool preserves the whole prefix through the latest
protected TDD candidate, and may fold only the subsequent suffix. This deliberately
trades some history compression for immutable evidence. Keep prior receipts and local diagnostics as historical evidence,
not as current approval. Remove the PR marker once the phase is complete to avoid
extra runs on subsequent pushes. Full CI gates and phase approvals still apply.

Research v7 requires explicitly approved exact baseline and structured, independently challenged
admission policy (may tighten the default pilot conditions). Read-only status-pinned discovers
candidate digests; reconcile v2 reports deadline and choices without invalidating accepted historical
evidence. Consolidation v2 derives legacy scenario lineage and explicit individual
source-control mappings and separates author/verify/decision digests. Validation v2 can consume
an accepted brief at an exact pin via init-brief; every source case/control/finding/conflict is
dispositioned, freshness rechecks planned, and candidate hypothesis verdict distinguished
from execution validity and control observations. Historical dossiers retain original schemas.
