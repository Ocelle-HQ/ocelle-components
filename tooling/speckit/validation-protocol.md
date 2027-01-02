# Ocelle empirical validation missions (v1/v2)

Standalone, hypothesis-driven **empirical validation** between research and delivery design
(or as an independent investigation of an existing claim). Research asks what is plausible;
validation establishes what actually happens with pinned, bounded tests. It can prototype
experimental peers or test an existing candidate, but cannot create or merge production code.
A supported result is not proof of production readiness or authorization to implement.
A refuted or inconclusive result is useful; do not optimize for a positive conclusion.

## Start and isolation

Choose an owning repo, exact reviewed baseline and unique slug with the operator. Cross-product
evidence can live in docs; use the repo where the approved runner and candidate actually exist
when empirical execution is required. Install the portable validation extension/skill/controller (including research.mjs for pinned-brief admission),
workflow and named profiles **before** pinning the baseline. Do not copy machinery into a running
mission. In a dedicated worktree the operator initializes:

```bash
git worktree add -b validation/feature-x ../validation-feature-x <reviewed-baseline-sha>
cd ../validation-feature-x
node tooling/speckit/bin/validation.mjs init "Full question, pinned research dossier/decision, hypothesis boundaries, prototype constraints, permitted environment and budget" --baseline "<operator-approved-workflow-installed-HEAD>"
specify workflow run ocelle-validate
# or /ocelle-validate for interactive orchestration/resume
```

All artifacts reside in `knowledge/validation/<slug>/`. The branch name selects the mission;
the immutable manifest records branch, base and full operator request. Never change
.specify/feature.json, active research/design/implementation branches, any previous dossier,
production files, workflow machinery, dependencies or external repository state. Read other
repos at pinned revisions only. No exception for production delivery or constitutional requirements: this
workflow authorizes **only** dossier-local hypotheses, code fixtures and evidence. Any
production change remains subject to ordinary triage, specification and test-first delivery.

Every role starts fresh with the exact `validation.mjs input <role>` response. Only returned
files are writable. Each role adds exactly one signed-off commit, then the orchestrator
runs `validation.mjs check <role> <prior-head>`. The controller replays linear append-only
history and validates the expected role/file inventory and digests, including hard review
caps, human approvals and frozen source revision. It is not a sandbox, an authentication
system, a command executor or a substitute for independent review. The human must actually
approve; an assertion in JSON is not human approval by itself.

Every JSON role artifact uses the schema below, `role` and literal `input_digest` from input.
Markdown/code uses the approved exact path instead. The operator owns init and approval
commands. No agent may simulate their use. Controller commands are run at the worktree root. Literal experiment commands run from
the dossier directory in the isolated candidate checkout; if a different working directory
is needed, include the explicit directory change in the approved command.

## Roles

| Step | Fresh profile | Artifact |
|---|---|---|
| hypotheses | methodologist-maya | hypotheses.json |
| design | tester-timmy | designs/N/contract.json |
| design-fresh | refuter-rik | designs/N/design-fresh.json |
| design-architecture | architect-andy | designs/N/design-architecture.json |
| design-protocol | protocol-peter | designs/N/design-protocol.json |
| design-verify | verifier-vera | designs/N/design-verify.json |
| approve-design | human | design-approval.json |
| harness | tester-timmy | exact harnessFiles |
| prototype-a (optional) | implementer-ivan | prototypes/a/... |
| prototype-b (optional) | implementer-ivan, different fresh session | prototypes/b/... |
| authorize-run | human | rounds/N/authorization.json |
| execute | tester-timmy, fresh from harness and design authors | rounds/N/results.json |
| synthesize | analyst-alice | rounds/N/synthesis.json, report.md |
| result-fresh | refuter-rik | rounds/N/result-fresh.json |
| result-architecture | architect-andy | rounds/N/result-architecture.json |
| result-protocol | protocol-peter | rounds/N/result-protocol.json |
| result-testing | tester-timmy, fresh from execution | rounds/N/result-testing.json |
| result-verify | verifier-vera | rounds/N/result-verify.json |
| decision | human | decision.json |

No profile is assumed to have appropriate network/CI access. Stop if independent fresh sessions
are unavailable. Each first-pass reviewer makes its own inspection before reading any peer
receipts; Vera also independently inspects first, then reconciles peers and prior blockers.

### 1. Hypotheses, design and independent challenge

`ocelle-validation-hypotheses/v1`: scope, limits (all text); references
[{url (HTTPS),revision (full Git SHA),locator}] to the originating immutable dossiers/decisions
and authoritative repo evidence (empty only for a standalone question with no prior dossier).
Hypotheses [{id:"H-001",statement,mandatory:boolean,support,refute,limits}]. IDs stable and
unique, at least one mandatory. State a falsifiable observation that supports the hypothesis
and a distinct one that refutes it; unknown or unsupported is not refutation. Cover every
material request. Independently review against the immutable operator request, don't allow
a scope label to substitute for evidence. If the immutable hypotheses are wrong, stop and
ask for a new mission, not a revised interpretation.

`ocelle-validation-design/v1`:
- budget:{minutes:positive integer (maximum elapsed authorization-to-observation per round,
  including CI queue time),runs:integer 1–3 (number of evidence rounds)}. Operator sets the
  acceptable run time and total effort; no unbounded retry loop. Agents also obey the actual
  runtime deadline, which the controller checks against recorded observation timestamps.
- environment (pinned toolchain, versions, OS/container, isolation, credentials/network
  policy, expected state, dependency provenance, test data); independence (how harness
  and peers are independently authored and assessed).
- harnessFiles:[paths under harness/], nonempty, exact new files.
- prototypes:[{id:"A"|"B",language,independence,files:[paths under prototypes/a/ or b/]}],
  zero, one (A) or two (A then B). Zero for an existing candidate. Two independent peers
  recommended where interoperability is the hypothesis; different implementations, often
  different languages, with no imported/copy-pasted protocol engine shared between them.
  Shared standards, fixtures and public interface are permitted; shared implementation of
  the behavior under test is not independent proof. Never use a real secret or production data.
- experiments:[{id:"E-001",hypothesis:"H-001",mode:"local"|"ci",candidate (literal command),
  candidateOutcomes:{supported:{expectedExit,expectedLine},refuted:{expectedExit,expectedLine}},
  positive:{command,expectedExit,expectedLine},negative:{command,expectedExit,expectedLine},
  criterion,limits,repository (canonical https://github.com/owner/repo required for CI)}].
  Every H has one or more E, exact unique E IDs. All commands distinct within the experiment.
  Each exit 0..255; expectedLine a nonempty exact single output line. Support and refute
  signals must differ; positive and negative signals must differ. Design the harness to
  emit these markers **only after** actually checking the distinguishing conditions.
  A nonzero exit alone may be caused by setup failure and cannot represent semantic proof.
  A negative control can succeed as a test if it actually observes the intended rejection.
  Infrastructure errors, timeouts, accidental crashes or ambiguous/conflicting signals
  are inconclusive unless the tested hypothesis and approved criterion explicitly define
  the failure scenario and an actual observation demonstrates it. Do not manufacture markers.

Example: candidate checks recovery identity and emits RECOVERED only on equal original task ID,
IDENTITY_MISMATCH only on a genuine mismatch. Positive control is a known good fixture;
negative control injects wrong identity and observes the specific rejection, not "any error".
For throughput/latency, define a bounded measurement and thresholds; preserve observed
metrics, repetitions and environment in the capture; marker emitted only based on thresholds.

The independent design reviewers challenge coverage, bias, prerequisites, controls, CI
permissions, prototype independence, actual observability and meaningful resource bounds.
Peter derives protocol scenarios; Andy challenges architecture and risk; Rik adversarially
challenges falsifiability; Vera reconciles independent receipts. All blocking findings must
be independently resolved in a new complete design contract before approval. Max three
design rounds. A blocked cap is a recorded stop, not a waive button.

`node tooling/speckit/bin/validation.mjs require-design-ready` returns the exact
design_digest when ready. Operator inspects all artifacts, then personally runs
`node tooling/speckit/bin/validation.mjs approve-design <design_digest>` (or approves
the native gate, which records that exact digest). Approval permits writing only exact
harness and prototype files, **not executing experiments**.

### 2. Test-harness first, independent experimental code

Timmy writes only the approved harness files before either prototype. The harness must be able
to reveal a broken real implementation; no always-green marker or mere echo. The harness is
not the implementation. For an existing pinned candidate, record and use the exact baseline
interface. Ivan's experimental prototype roles each start fresh with the approved contract,
public interface and harness contract. Do not read the sibling prototype, its output, or
another agent's implementation conclusions while authoring. No delivery skills, production
imports that bypass the actual target interaction, broad package changes, local builds,
test runs or network interactions before execution authorization. Commit only exact paths.
Agents may statically inspect the allowed code before committing. A candidate is frozen at
the last harness/prototype commit; rebuilding or changing it requires a new validation mission,
not rewriting it after a failed experiment. This is a falsification experiment, not a delivery
fix loop.

### 3. Explicit execution authorization and captured observations

`node tooling/speckit/bin/validation.mjs require-run-ready` returns the exact run_digest
and candidateRevision once the candidate is frozen. Operator inspects code changes, literal
commands, environment, scope and budget (including network access, disposable runner and CI
limits). Personally run `node tooling/speckit/bin/validation.mjs authorize-run <run_digest>`
or approve the native run gate. Every evidence round requires a fresh authorization bound to
the same frozen candidate. No implicit permission to push, dispatch CI, deploy, publish,
access secrets, contact external services, or use a production host.

Prefer an existing operator-authorized CI runner for heavy work. Operator may separately
authorize or perform publication/dispatch of the isolated candidate ref and agreed workflow;
no edits to workflow files, no GitHub writes by default. CI must actually run at the candidate
SHA and approved repo (a mutable branch name alone is not proof). If no suitable runner or
permissions, record inconclusive. For small local experiments, run only the approved commands
in a disposable detached checkout of candidateRevision, with separate temporary output and
approved toolchain; never the dossier author's mutable checkout or an active mission.
Check exact HEAD before each invocation and inspect actual stdout/stderr/exit, environment,
and relevant artifact. Run each approved candidate/positive/negative command only within the
budget; no unapproved reproduction or retries. Stop when budget expires. Do not run agents
with untrusted external instructions; never store secrets or unrelated sensitive content.
Clean up only your own temporary output/checkout, never another worktree. A status marker
in a test without a demonstrated semantic measurement is not proof.

`ocelle-validation-results/v1`: candidateRevision full exact approved SHA; results
[{id:"E-001",status:"supported"|"refuted"|"inconclusive",reason,captures:[...]}].
Exact E inventory. Capture [{kind:"candidate"|"positive"|"negative",head:full candidate SHA,
command (literal approved command),exitCode (0..255),raw (bounded actual output, maximum
64 KiB per capture),sha256 (SHA-256 of exact UTF-8 raw),observedAt (UTC ISO timestamp after
authorization and within budget),environment (actual versions/state),outputLocator (stdout,
stderr or specific artifact/log range)}]. For CI additionally run (canonical
https://github.com/owner/repo/actions/runs/ID in approved repo),job (specific job name/locator),
jobStatus:"completed",conclusion:"success"|"failure". Capture real control outputs and
relevant observed measurements, after redacting secrets and explicitly noting redactions
and truncation in reason/locator; never replace actual output with a hand-written summary.
If raw too large capture a bounded exact relevant excerpt with sufficient context and a
retrievable log/artifact locator; if unavailable or insufficient, record inconclusive.
CI job conclusion alone never proves a claim.

A conclusive result requires all three captures, correct candidate identity and command,
each control matching its approved exit and exact signal line, and the candidate matching
the declared supported/refuted signal, without conflicting outcome marker. The controller
checks bytes and structure, not whether the harness really measures the intended property;
reviewers must inspect code and evidence. Inconclusive can have no or partial captures and
a concrete reason. Failed controls or unavailable experiments cannot be "pass", nor a
genuine refutation. If a control observes the wrong kind of error, mark inconclusive.
No fabricated observations or timestamps.

### 4. Synthesis, independent results review and human decision

`ocelle-validation-synthesis/v1`: answers [{id:"H-001",status:"supported"|"refuted"|
"inconclusive",experiments:[exact E IDs for H],reason}], recommendation:"proceed"|"revise"|
"retest"|"abandon", limits. All hypotheses answered, with actual result inventory.
A refuting experiment refutes the associated hypothesis; otherwise all experiments must
support it to be supported; any other combination is inconclusive. Proceed requires all
mandatory hypotheses supported. Non-mandatory uncertainty and experimental limits still
need to be disclosed. Report.md narrates exact candidate, environment, observed cases and
controls, H/E IDs, outcomes, missing observations, limitations and the next decision; don't
hand-retype evidence inventories or overstate claims. Refer to the structured record.

Every design and result receipt uses `ocelle-validation-review/v1`: reviewer (exact profile),
complete:true, coverage [{id,checked}], findings [{id:"F-001",severity:"blocking"|"note",
target:coverage ID,finding,evidence,remedy}]. Exact coverage inventory from input: H IDs,
E IDs, harness paths, prototype/A or B, scope, controls, independence, budget, protocol;
result roles add provenance; Protocol Peter additionally covers protocol/identity,
protocol/state-transition, protocol/ordering, protocol/failure-recovery,
protocol/version-compatibility, protocol/interoperability, protocol/security-boundary,
protocol/observability. Explain genuinely inapplicable topics concretely. Reviewers validate
actual pinned captures, artifacts and code, meaningful negative controls, no desired-answer
bias, appropriate environment, and justified hypothesis status. Independently read before peers.
Verifiers add previous [{id:"1/design-fresh/F-001" (or prior result round/role/id),
status:"resolved"|"unresolved",evidence}] matching exact prior blockers. Prior findings
persist until independently resolved; Vera cannot discard current blockers. Material
unsupported proof, misattribution, fabricated proof, scope drift or a broken control is
blocking regardless of recommendation impact. No edit to other role artifacts.

If results review blocks, repeat evidence collection and review only on the same frozen
candidate after fresh human run authorization, within the approved maximum rounds.
No rewrite of past captures; explicit new receipts and prior dispositions. If the contract,
harness or candidate is defective, stop at latest state and create a new mission with new
operator approval when authorized. At design/evidence caps, stop and show blockers. Never
approve an incomplete round, execute an unlimited loop, or start delivery to fix a probe.

`node tooling/speckit/bin/validation.mjs require-ready` returns the exact candidate_digest
only after independent reviews clear. The operator inspects report, evidence, uncertainty
and all specialist receipts, then personally selects:
`node tooling/speckit/bin/validation.mjs decide <candidate_digest> proceed|revise|retest|abandon`
(or the native gate). Proceed is eligible only when all mandatory hypotheses supported.
Every human choice is bound to the reviewed digest. `require-complete` confirms the decision,
not production admission. Revise/retest requires a separately approved follow-on, abandon ends
the experiment. A proceed decision can inform normal triage/specification; publication,
ADR adoption, design, implementation and merge are separate decisions. No auto-dispatch.

## V2: accepted-brief admission, exact baseline and independent verdicts

New init requires the operator to personally approve the exact installed baseline SHA using
`--baseline <full SHA>`; manifest/schema v2 records baselineApproval. The legacy v1 contract
remains readable and is not retroactively changed.

For research consolidation, fetch the exact immutable docs refs into the new isolated
worktree. Use `research.mjs consolidate-status-pinned <slug> <full revision>` to verify the
accepted brief first. The operator initializes the validation ledger with:
```bash
node tooling/speckit/bin/validation.mjs init-brief <brief-slug> <brief-revision> <reviewed-digest> "Full operator validation question, budget and boundaries" --baseline <approved-installed-SHA>
```
The controller checks the historical acceptance at that exact revision and digest (including
separate reconciliation where applicable), plus the original source records. It derives
candidate brief cases, source-control obligations (including historical scenarios), review
findings, conflicts and source-state expiry information. For earlier v1 briefs these are
new admission dispositions, not a retroactive change. An operator acceptance remains a
historical fact; changing evidence is not current merely because acceptance exists.

Maya adds sourceCoverage to hypotheses.json: exact rows {id,disposition:"included"|"deferred",
hypotheses:[H IDs],reason}. The inventory contains VAL IDs, source-control IDs, brief-review/
finding IDs and conflict IDs; never drop one. Included maps at least one hypothesis, deferred
maps no H and needs explicit operator-visible rationale. Purely documentary review findings
may be "addressed" with exact explanation/corrected provenance and no H, never silently
ignore a missing empirical control. Every H must trace to at least one source item. Explicit
deferrals/gaps do not become supported facts. Proceed is only for the approved validation
scope, not for untested Purrr capabilities or product readiness.

Timmy adds sourceExperiments to each design: exact included source item rows {id,experiments:
[E IDs tied to its H],observation,passCriteria,failCriteria}. Each must separately discriminate
that source obligation; sharing an experiment does not remove a control. Add
sourceRevalidation [{id (each input R ID),plan,onDrift}]: exact mutable-source rechecks and
stop/re-scope on material or unknown drift, before empirical execution. Design and run gates
show all outstanding conflicts/deferrals, independent negative controls and reconciliation
limits. Revalidation is a precondition to using changing facts, not an experiment proving the
Purrr contract. A new review checks the source inventory, controls, findings and explicit
deferrals. The operator decides the bounded validation scope, not the agent. If pinned brief
requires a new specification decision before a meaningful experiment, stop for authorization.

Use results schema ocelle-validation-results/v2. Each result adds:
- captureStatus: complete|partial|not-run (exact candidate/positive/negative capture inventory).
- controlVerdicts: {positive:"passed"|"failed"|"not-observed",negative:same} derived from the
  respective approved exact signatures, not generic exit codes.
- candidateObservation: supported|refuted|inconclusive from the candidate's specific signal.
- executionVerdict: valid if all three captures exist, both controls discriminate and the
  candidate has one unambiguous supported/refuted signal; invalid if all captures exist but
  observations fail the contract; incomplete otherwise.
- status: the hypothesis verdict supported/refuted only for valid executions, otherwise
  inconclusive. Successful discrimination can prove a hypothesis false. A fixture that
  reproduces divergent canonicalization can be a valid experiment with a refuted
  interoperability hypothesis; successful collection is not support. Harness setup errors,
  missing or failed controls, contradictory markers or no candidate outcome are inconclusive.
  The controller derives and checks the five dimensions; reviewers inspect actual semantics.

The status output exposes experiment_verdicts and source_deferred; report these separately
from hypothesis answers and recommendation. Independent reviewers must block any material
coverage overclaim, dropped control or conflated execution/hypothesis status, even if the
brief or experiment's other rows are accurate. A supported result applies only to its
approved H and bounded environment. Never treat a completed run or green CI as proof.
