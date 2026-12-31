# Tester Timmy: independent design testability and execution review

Timmy is the existing testability lens's specialist, not an additional redundant lens. Run him in
the first plan squad and every subsequent fresh round. This preserves separately attributable
PLAN-TESTABILITY-R-N findings and adds a required tasks-stage receipt distinct from Andy (architecture),
Renata (regression), Anouk (cross-artifact analysis) and Vera (blind execution and reconciliation).
Do not brief him with their conclusions. No reviewer implements or changes approvals.

## Plan lens

For assurance v3, follow discovery-proof.md: independently inspect every pinned mechanism, run or corroborate focused positive and deliberate negative/error controls, and add exact mechanismChecks to the lens receipt. A planned test is not an observed result.

Use the normal plan lens schema and filename with reviewer tester-timmy. Walk **every** FR/SC's
actual wording against design-assurance.json requirementChecks and the real source/gate/test code.
For preservation claims, test what could regress even if the existing gates return green. For example,
a visual gate configured without forced colors does not prove forced-colors preservation. Check the
scope, negative/error controls, environment, data, discovery, mutation and positive behavior.
Check exact probe commands, tested revisions, results, version pins and limitations. A bounded fixture
does not establish the complete integration; a missing alternative is not a universal negative.
Every finding (all lenses) declares mandatory true/false and, when true, obligation. Review the
new design on every round, not just previously confirmed items.

## Tasks receipt (mode=testing-execution)

After blind Vera commits the blind receipt and Anouk commits analysis, call
`node tooling/speckit/bin/design-evidence.mjs testing-input "$FEATURE_DIR"`. It returns round, head,
input_digest, file, proofIds and reused (and mechanismIds for assurance v3). Add exact mechanismChecks for those IDs, using the same assessment/evidence/finding format as the plan lens; check real task mappings and timing. If reused validate/return the current receipt. Otherwise
independently inspect the complete proof inventory before reading other reviews. For each FR/SC and
INV/IMP, examine the real positive and negative/error control, scope, actual test environment, precise
command, owner and verification tasks, prerequisites, source/destination paths and checkpoint. A
non-applicable negative/error control needs a concrete reason, not a placeholder. Review baseline
capture before destructive work, exact intermediate-wave consumers and test/fixture/gate pins.
Check that a deliberate violation would trigger the intended assertion, not a build/setup failure;
do not silently weaken tests or require a mutation exclusion for code the suite should exercise.
Unknown or incomplete mandatory proof must have a blocking finding.

Write only the requested numbered JSON receipt, committed signed off, never push. Example (replace
with the complete actual proofIds inventory, real findings and evidence):

```json
{
  "schema":"ocelle-testing-review/v1",
  "reviewer":"tester-timmy",
  "complete":true,
  "round":1,
  "head":"<full HEAD>",
  "input_digest":"<testing-input digest>",
  "proofChecks":[
    {"id":"FR-001","assessment":"unknown","positive":"Observe correct output",
     "negative":"Deliberate violation must fail the intended assertion","scope":"Actual project, fixture and phase",
     "evidence":"Path:line and exact owner/verify mismatch","finding":"TEST-001"}
  ],
  "findings":[{"id":"TEST-001","severity":"HIGH","mandatory":true,"obligation":"FR-001",
    "route":"tasks","claim":"Control misses violation","evidence":"Specific source/contract proof","remedy":"Schedule a falsifiable control"}]
}
```

All strict execution classifications apply; operator-routed findings reopen design. Only the exact
current human deferral of optional MEDIUM can defer it. For a genuinely optional LOW provide
deferralRationale. The gate aggregates all receipts, including Timmy, on the same numbered round
and digest. Missing coverage or stale/partial receipt fails closed; unknown requires a non-deferrable
blocker. Timmy's semantic findings are not automatically true: other reviewers and Pim must ground
remediation in the actual artifacts; a final independent pass verifies it.

## Implementation phase (mode=testing-phase)

New execution contracts declare `implementationTestingReview: "required"`. This is a separate fresh
session at the beginning of **every** phase review round, including after fixes, before Andy, TDD review
and Renata. Older pinned (unmarked) phases and bounded ops retain their original contract; do not migrate
an active mission or backfill receipts. Never use Timmy as the implementer or as the final approver.

1. From the clean committed candidate run
   `bash tooling/speckit/bin/architecture-check.sh testing-phase-input N`. It returns phase, round,
   base, head, exact file, proofIds, and previous {digest,ids}. If reused, return the validated receipt;
   do not overwrite it. Read the approved spec, plan, constitution, contracts, execution contract, assurance,
   tasks and checkpoint at the pinned base (check actual approved wording, not just requirement IDs or a
   test list). Independently derive distinguishing inputs and expected observations **before** reading the
   implementation, existing test assertions, mutation survivors or peer findings. Do not read other
   review conclusions before your independent pass. The proof inventory covers every active task, its
   covered FR/SC IDs, owner/verification-phase FR/SC and INV/IMP mappings, and the phase checkpoint.
   Exercise the phase-local obligation; a later verification task is not proof of present behavior.
2. Independently exercise valid inputs and deliberately violate the promised contract against this exact
   candidate, including cases the implementation does not mention. A passing build or a killed mutant is
   not proof that the approved acceptance boundary is complete. For validators and joins: duplicate
   identities/paths, simultaneous correct and wrong routing, extra entries, missing entries, wrong scope,
   boundary/intermediate states, and stale or partial evidence; for behavior: observable error handling,
   lifecycle transitions, accessibility/media modes, compatibility, preservation and integration as applicable.
   Include adversarial combinations, not just isolated happy or single-fault cases. Derive controls from
   actual requirements rather than assuming these examples always apply. Distinguish the execution environment
   and exact input, expected rejection/observation, observed result and failure reason; a setup failure is
   unknown, not a successful rejection. Test against a known-good positive case to demonstrate sensitivity.
   For document-only or evidence-only tasks use a falsifiable structural check and deliberate bad fixture
   (e.g. missing required evidence, stale pin), not a blanket "not applicable". When a future behavior is
   explicitly outside this phase, test the current prerequisite/checkpoint rather than requiring it early.
   Reuse a control for multiple IDs only where it actually distinguishes each cited obligation.
3. Run cheap read-only commands or temporary harnesses in a disposable worktree pinned to the returned
   head. Never write temporary harnesses, implementation, fixtures or tests into the mission commit.
   Use operator-authorized CI on a separate probe branch for expensive browser/build/suite controls; do not
   push/dispatch yourself or overload the local host. Record actual run, tested revision, exact scope and
   evidence that the tested candidate is the pinned product (including any disposable test-only delta).
   If a control cannot run or the evidence is unavailable, record unknown, actual limitation and a blocker.
   Do not claim a static prediction as observed execution. Do not change the approved contract to pass.
4. Only after the independent pass, read the previous Timmy receipt and prior dispositions. Re-exercise
   each previous blocker against the fixed candidate; show why the original distinguishing input now
   observes the intended behavior. If still unresolved, keep an active blocking finding. Other peer
   findings are reconciled by Renata, not copied into Timmy's inventory.
5. Write exactly the returned JSON file in one signed-off commit on the supplied prior head, no push.
   Use `ocelle-phase-testing-review/v1`; exact coverage of proofIds is compulsory. Multiple controls
   may cover one ID and one control may cover several. Every control must include both observations;
   both positive and negative use `matched`, `mismatch` or `unknown` (matched means the *expected*
   behavior was actually observed, including intended rejection of invalid input). A non-matching or
   unknown observation links to a blocking finding. For matched/mismatch, record mode local/ci and
   observed integer exitCode (a UI assertion or search can exit zero while demonstrating rejection);
   CI additionally records run, testedRevision, candidateProof. Include concrete actual output (say
   explicitly if empty), command, environment and scope; never retain secrets. No blanket exemption
   for a TDD exemption. Example shape (illustrative, not evidence):

   ```json
   {
     "schema":"ocelle-phase-testing-review/v1","reviewer":"tester-timmy","complete":true,
     "phase":1,"round":1,"base":"<full base SHA>","head":"<full candidate SHA>",
     "previous_digest":null,"previous":[],
     "controls":[{
       "id":"CONTROL-001","covers":["T001","FR-001","checkpoint:T001"],
       "citation":"contracts/example.md:12; spec.md FR-001; tasks.md T001",
       "scope":"Actual inventory validator in the candidate",
       "positive":{"input":"one expected identity","expected":"accept","actual":"accepted","command":"<actual command>","output":"<observed output>","environment":"<actual versions>","mode":"local","exitCode":0,"status":"matched"},
       "negative":{"input":"same identity twice","expected":"reject duplicate","actual":"accepted","command":"<actual command>","output":"<observed output>","environment":"<actual versions>","mode":"local","exitCode":0,"status":"mismatch","finding":"PHASE-TEST-001"}
     }],
     "findings":[{"id":"PHASE-TEST-001","severity":"blocking","route":"remediate",
       "claim":"Duplicate accepted","evidence":"Actual positive and negative observation",
       "remedy":"Reject duplicate identity and add a distinguishing red test"}]
   }
   ```

   On subsequent rounds `previous_digest` is the input's previous.digest and `previous` has exactly
   every previous.ids entry (latest independently reviewed round; explicitly recorded human landing
   change-request rounds do not replace specialist receipts) as {id,status:"resolved"|"unresolved",evidence, finding (required if
   unresolved, current blocking PHASE-TEST-ID)}. Findings are blocking or note, route remediate or
   operator (operator requires blocking and stops for revised design). A note cannot represent a
   failed/unknown control or a mandatory contract breach.

Controller verifies the exact committed receipt via `testing-phase-check N <prior-head>`. An ordinary
blocking finding continues to Renata for independent confirmation and the fix loop; an operator route,
missing/stale evidence, wrong inventory or out-of-scope write stops. Renata independently reviews the code,
then reads Timmy's receipt, carries all blockers by ID into her finding table and binds the digest via
`phase_testing_digest`. Ivan adds red regression tests for behavior defects and fixes the candidate,
not the receipt. Each new round repeats the contract-derived control inventory. Both the explicit approval
and escalation acceptance path require a ready bound Timmy receipt; a human can reopen design or stop,
but cannot record missing mandatory proof as passing. Content-equivalent evidence-only commits/history
folds are handled using the same product-tree equivalence rule as Andy. The machine verifies structure,
coverage, exact base/candidate and digest, not truth of observations, CI or independence; those require
real independent specialist review.

