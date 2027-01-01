---
name: speckit-story-review
description: Review one implemented phase against its spec, plan, tasks and the constitution; write a verdict, change no code
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: story:commands/speckit.story.review.md
---

# Review One Phase

Review the work of **one** phase as an independent reviewer and write the verdict. You did not write this code;
judge it on the evidence. **Do not change any source, test, story or task file.** The only file you write is the
review.

## User Input

```text
$ARGUMENTS
```

The input names the phase: `phase=<N>` or a bare number. If it names none, stop with an error.
If input also contains `mode=architecture`, act as `architect-andy` in this fresh session: read
`.claude/agents/architect-andy.md` and follow the phase receipt procedure in
`tooling/speckit/architecture-review.md`; commit only the architecture receipt and stop. Do not write Renata's verdict.

If input contains `mode=testing-phase`, act as `tester-timmy` in a fresh session before reading peer
review conclusions. Read `.claude/agents/tester-timmy.md` and follow the implementation phase procedure
in `tooling/speckit/testing-review.md`. Commit only the exact numbered phase testing receipt, or return
a validated existing receipt; do not write Renata's verdict.

Read `.claude/agents/reviewer-renata.md` and apply its **Review checklist — both modes** and approval standard
as Reviewer Renata, including when this command runs in a fresh generic agent session. The phase procedure
below governs the record and permitted writes. Andy's architecture route above is separate.

## Steps

1. Run `.specify/scripts/bash/check-prerequisites.sh --json --require-tasks --include-tasks` and read `FEATURE_DIR`.
   Read `spec.md`, `plan.md`, `tasks.md`, `.specify/memory/constitution.md` and the earlier review rounds and fix
   notes of this phase in `FEATURE_DIR/reviews/phase-<N>/`, if any.
   For an implementation-testing-marked mission, run `bash tooling/speckit/bin/architecture-check.sh testing-phase-status <N>`.
   Confirm all positive and deliberate negative controls against the actual approved contracts and candidate;
   read the committed receipt **after** your own independent pass. Record its exact digest as
   `phase_testing_digest` in frontmatter. Carry every Timmy blocker into the Findings table with an ordinary
   R-ID, original PHASE-TEST-ID, evidence and remedy; any design-decision route stops. Missing, stale, malformed
   or blocking Timmy evidence cannot yield approval, even with a green mutation sweep. Set contract_check
   to fail for unresolved mandatory controls. Do not waive failures or unknown controls.
   For an architecture-marked mission, run `bash tooling/speckit/bin/architecture-check.sh phase-status <N>`
   before writing a verdict. Read its committed receipt and all findings; missing, malformed, mismatched or
   stale evidence blocks the round. Record the returned `digest` as `architecture_digest` in the frontmatter.
   Include every Andy blocking finding in your Findings table with an ordinary R-ID and the original ARCH-ID,
   claim, evidence and remedy; any operator-route finding requires a stop for a design decision. Do not
   reinterpret an architecture blocker as a note or waive the independent receipt. Only a fresh clean Andy
   receipt can permit approval. Keep Renata's independent correctness and test-quality review unchanged.
2. The change under review is `git diff $(cat FEATURE_DIR/reviews/phase-<N>/base.sha)..HEAD` plus any uncommitted
   change. If `base.sha` is missing, stop with an error: the phase was not started through the story workflow.
3. Read `FEATURE_DIR/reviews/phase-<N>/tdd-check.json`, written by the automatic red/green check just before this
   review (run `.specify/extensions/story/scripts/tdd-check.sh <N>` yourself if it is missing or older than HEAD).
   If it includes `replay_upstream` and `replay_base`, verify the pinned main SHA is integrated into this head.
   Use `git diff <replay_base> HEAD` for the integrated review and retain `base.sha` as the historical anchor.
   Rerun the check if the temporary replay snapshot is unavailable in your repository.
   - `fail`: each listed problem is a blocking finding.
   - `unavailable`: blocking unless this phase sets up the test runner or has no behaviour.
   - `exempt`: read `tdd-exempt.md`; if any test could have failed for this phase, the exemption is a blocking
     finding.
   - If `post_red_lineage` is present, require a fresh independent Tester Timmy review of the exact
     descriptor and candidate (`tdd-lineage-review.json`). Inspect historical red logs, mapping and
     added failures, every final test blob and any extra negative-control/mutation evidence. The review
     must establish that no original obligation was weakened or lost and changed/new assertions distinguish
     incorrect behavior. Verify the actual controls, not just receipt structure. Bind the SHA-256 of that
     review file as `tdd_lineage_digest` in the round frontmatter. Missing or blocking lineage is a blocker.
   - If `ci` is present, independently verify the live Story TDD run, exact candidate, attempt, successful
     job, artifact digest and all red/base/scaffold/fix/head lanes. No deferred tests are permitted in this
     hosted receipt. Read the downloaded logs and the CI environment manifest; do not treat a local font
     discrepancy or an unrelated green check as proof. Bind the SHA-256 of `tdd-ci-receipt.json` as
     `tdd_ci_digest` in the round frontmatter. Review-only commits can reuse the receipt; changed code or
     replay inputs require a new run. See tooling/speckit/README.md for the import command.
   - If the verdict lists `deferred_ci`, check every project/file in it. The diff must show maintenance of an
     existing aggregate assertion, such as an exact Storybook story or baseline count. Any new behavior
     assertion, weakened assertion, recorded red assertion or helper, build proof, or browser interaction proof
     in that list is a blocking finding. Check that the focused head selection still covers the phase proofs.
   - Before approving, confirm the candidate contains the changes under review, including `test-scope.txt`.
     Verify that the required `Unit tests` check passed on the exact candidate identified by the verdict's head.
     Locate each deferred project/file in that run's `unit-test-plan` and passing shard
     artifact. If the run used a synthetic PR merge, confirm that it contains the same PR head and that the
     artifact names the tested merge revision. Also verify the required Visual regression or Accessibility
     check for each corresponding deferred suite on that candidate. Record the run link, candidate and
     project/file evidence under `Checks run`. Missing, pending, failed, skipped or stale proof blocks approval.
4. **Test quality (Principle VIII).** Read every test added or changed since base, and the red logs:
   - each test failed in the red step for the right reason (missing behaviour, not a setup error);
   - no test was weakened, skipped, deleted or loosened after its red commit
     (`git diff <red sha>..HEAD -- <test files>`); a replacement must be stricter and give a reason;
   - every test asserts observable behaviour and can fail: no assertion-free tests, conditional assertions,
     `skip`/`only`, snapshot-only assertions, assertions on mocks instead of the unit, or swallowed errors;
   - each acceptance scenario of the story and each event and keyboard path has a test.
   - if `scaffold.sha` exists: the scaffold commit (`git show <scaffold sha>`) adds signatures only, with no behaviour
     and no test file, and `tdd-check.json` shows the final tests fail against it.
   - If `mutation_command` is set in `.specify/extensions/story/story-config.yml`, run it on the phase's changed
     source, passing the phase base: `<mutation_command> -- --base $(cat FEATURE_DIR/reviews/phase-<N>/base.sha)`
     (here `pnpm run gate:mutation -- --base <sha>`). A surviving mutant in new or changed code is blocking unless
     you record it as an equivalent mutant with the reason; the command lists the equivalent-mutant records it found in changed code. Review every added or changed suppression in its source context, including directives the tool did not list. Equivalence means no valid input can distinguish the mutation under the contract; unexercised branches, fixture-specific behaviour, absent assertions, unattributed coverage, and timeouts are not equivalence. Require a distinguishing red test where one is possible. Separate actual survivors from initial-run failure, skipped work, cancellation, timeout, and compilation failure. A representative shard alone does not establish a successful full required mutation sweep. Verify the whole required selection and exact candidate from CI when the local box cannot prove it.
5. Check the rest, citing file and line for every finding:
   - **Tasks:** every task of `## Phase <N>:` is ticked and its work is actually present; nothing outside this
     phase was changed without a reason.
   - **Constitution:** each principle that applies (`ocelle-` names and events, no I/O in elements, tokens only
     and the brand rules, accessibility including the shadow-root ID rule and keyboard models, strict CSP and no
     network requests, stories and baselines per state).
   - **Plan and contract fidelity:** map every changed mechanism to the approved requirement, contract, and constitutional rule it claims to implement. Read the actual implementation, not just its passing tests. Look for rule exceptions, differences between documented and actual semantics, mismatched data generators and consumers, one-sided completeness checks, missing required records, identity changes, implicit dependencies, and outputs silently omitted. For each new or materially changed validator/gate, independently challenge its acceptance boundary with representative valid and invalid cases beyond the implementer's supplied examples in a disposable worktree (do not commit reviewer-authored source or test changes); inspect the full graph/data lifecycle where relevant. A green check that implements a weaker rule is a blocking finding. Do not invent new requirements; escalate genuine design conflicts rather than silently relaxing a contract. Record evidence or a reasoned not-applicable explanation for each relevant check under **Contract fidelity**.
   - **Checks:** run the project's checks that exist (typecheck, lint, unit, interaction, visual, axe, CSP).
     For a phase with `deferred_ci` entries, the verified same-candidate CI from step 3 supplies the full unit
     suite result and the corresponding `Visual regression` or `Accessibility` results. Run the other checks
     as usual. For any required hosted check, confirm the exact current candidate (or verified merge containing it), full planned scope and required aggregate's success. Never count an old run, skipped/cancelled shard, partial proof or attributed environment failure as passing. For new execution-contract missions, a CI-only check that cannot yet run is pending and blocks approval; request an authorized CI run, or stop and report the blocker. Include run URL, candidate SHA, gate, result and scope. Review static-analysis findings according to the agreed repository policy; do not lower thresholds.
   - **Plants:** if `plants_command` is set in `.specify/extensions/story/story-config.yml`, read
     `FEATURE_DIR/reviews/phase-<N>/plants.md` and check that its base equals `base.sha`. Then run
     `<plants_command> -- --affected <base.sha> --list`, which judges no plant, and compare its `note: affected:`
     lines with the record. Each of these is a blocking finding: a missing `plants.md`, another base, a different
     selection, or a recorded exit other than 0. Do not judge the plants again. In an execution-contract mission, if local execution is blocked, the reviewer may use an independently verified successful exact-candidate full CI Plants aggregate, with its plan/shard artifacts and the selected plant set. Preserve the local failure as a separate receipt; write the CI receipt with `- source: ci`, `- candidate: <tested full commit SHA>`, `- run: <GitHub Actions run URL>`, the original base and `- exit: 0` only after observing success. Never invent a local exit 0. A local receipt uses `- source: local` and the tested candidate SHA.
   - **Earlier rounds:** every blocking finding of the previous round is resolved as the fix note claims, and a
     behavioural fix came with a red test (`red-commits` has a `fix-<round>` entry).
6. Classify each finding as `blocking` (must change before the phase is accepted) or `note`. Do not invent
   findings to look thorough; an empty list is a valid result.
7. Write `FEATURE_DIR/reviews/phase-<N>/round-<k>.md`, where `<k>` is one more than the highest existing round
   (1 for the first review). Use exactly this frontmatter, then the body:

   ```markdown
   ---
   phase: <N>
   round: <k>
   reviewer: reviewer-renata
   contract_check: pass | fail
   mutation_check: pass | fail | not_applicable
   checks_check: pass | fail
   plants_check: pass | fail | not_applicable
   verdict: approved | changes_requested
   base: <base sha>
   head: <HEAD sha>
   tdd_check: pass | fail | exempt | unavailable
   ---

   # Phase <N> review, round <k>

   ## Findings

   | ID | Severity | Where | Finding | Required change |
   |----|----------|-------|---------|-----------------|
   | R<k>-01 | blocking | path:line | ... | ... |

   ## Contract fidelity
   (requirement/implementation mapping, independent negative checks, escalations)

   ## Test quality
   (red evidence, weakened tests, vacuous assertions, mutation result)

   ## Checks run

   ## Earlier findings
   (each blocking finding of round <k-1>: resolved or not, with evidence)
   ```

   When implementation testing is applicable, add `phase_testing_digest: <exact testing-phase-status digest>`
   to this frontmatter. Do not approve unless the receipt is ready.
   When architecture is applicable, add `architecture_digest: <exact phase-status digest>` to this frontmatter.
   `verdict` is `approved` only when there is no blocking finding, every check passes and `tdd_check` is `pass`
   (or a justified `exempt`); otherwise `changes_requested`. For execution-contract missions the four check fields are required; set `pass` only for verified evidence, `not_applicable` only with an explicit reason tied to the contract. An approval does not override the machine completion gate. Never backfill a review or TDD check from a completion claim.
8. Commit the review file together with the evidence it rests on, and nothing else: everything new or changed
   under `FEATURE_DIR/reviews/phase-<N>/` (`tdd-check.json`, the `check-*.log` and `red-*.log` files). Message:
   `docs(review): phase <N> round <k> — <verdict>`, signed off. Do not push.

## Report

The verdict, the number of blocking findings and notes, the TDD check status, and the review file path.
