# Design assurance: change-impact analysis, architectural invariants and feasibility

Applies to new full missions on this workflow. Bounded ops and older work pinned to an earlier workflow
are not migrated. The planner owns the design; Andy independently challenges it; Renata independently
checks regression coverage; Timmy independently checks testability; Vera owns the execution-order verdict. None can approve an operator gate.

## Plan preparation (Pim, mode=assurance-prepare)

Before the first plan squad round, use the reusable `ocelle-change-impact` skill and commit
`FEATURE_DIR/design-assurance.json` plus any concise raw probe receipts under
`FEATURE_DIR/contracts/probe-evidence/` only. The orchestrator supplies the pinned mission base
(the clean workflow/production revision from which this mission started). Do not change product code,
tests, CI policy, triage or spec/plan here. If the underlying plan needs changing, report it as a finding
for the existing plan squad. Ordinary confirmed plan fixes may update this artifact and receipts together
with the plan; re-review them. Never use an earlier experiment's design as the source of truth.

#Read [discovery and empirical verification](discovery-proof.md) before writing assurance v3. Complete the pinned populations and mechanism records before the first review; pending empirical proof blocks final approval.

## Invariant matrix

Identify all affected architectural obligations (including preservation of existing boundaries).
For every rule, cite the controlling requirement, ADR or contract and inspect actual enforcement code.
Trace direct and indirect dependencies, all relevant edge kinds and cycles, shared modules, public/
private boundaries and exception scope. A special-case exception is not a blanket authorization.
Read the validator, gate registry, plant runner and fixture setup where affected. Derive required
positive, negative and error controls from their contracts. Check inventory completeness in both
directions, freshness and the lifecycle for legitimate future additions. Separate migration-only
frozen evidence from permanent authoring rules. If a concern is inapplicable to an invariant, document
why in that field rather than omit it. No proof by green output or a diagram alone.

### Change impact and baseline

Cover every category below, following actual consumers and recursive references from changed artifacts.
For each category report concrete search anchors and source citations even when not applicable.
Each affected consumer/invariant gets a stable ID, pre-change baseline or proof of its existing absence,
compatibility decision, and observable verification. An intentional change must reference an approved
decision or be explicitly pending operator approval; a pending decision is a blocking review finding.
Capture current public entry-point declarations as well as root exports, shipped paths and registration;
inspect discovery, path validations, fixture-copy rules, test/visual identity, differential selectors,
baseline and mutation policy. These are examples of cross-cutting consumers, not a prescribed solution
for any particular mission.

### Feasibility spikes

Inventory consequential empirical assumptions, including toolchain or migration behavior and cross-gate
integration. Record discovery and rationale even if there are none. Each high-risk assumption requires a
bounded executable proof **before plan approval**, using a disposable worktree/fixture at the same pin,
with expected observable assertion, actual result, exit and versions. A probe assertion exits zero only
when the expected result was observed (an expected rejection must assert its reason). A type definition,
documentation claim, planned future test or successful unrelated command is not a probe. Record missing
or failed results as pending/failed; do not lower risk simply to pass. Use focused local checks; for
expensive proofs ask the orchestrator to obtain authorized CI evidence on an isolated probe branch/PR
with the exact same baseline, never by committing product changes to the mission design branch.
Keep probe commits reachable for review; do not cherry-pick them into the mission. Record run/job URL,
actual tested SHA, base, expected/observed assertion and toolchain. A synthetic merge revision needs
the verified head/base association. No probe bypasses constitution/TDD or implements the mission.
If CI is unavailable or the assumption cannot be tested within scope, stop at the design gate and resolve
the risk or revise the design with the operator; never invent proof. Re-run a probe when a design,
relevant base, toolchain or assumption changes. Reviewers must inspect applicability and current proof
rather than trusting a JSON status. CI is not required for every small isolated mechanism probe; it is required for high-risk repository integration.

### Machine-readable artifact (illustrative, not a solution)

Use ordinary JSON (serialize with JSON.stringify). All eight impact categories are required:
`public-api`, `build-packaging`, `stories-visual-accessibility`, `mutation`, `manifest-registration`,
`governance-evidence`, `dependencies-ownership`, `docs-consumers`. One category can contain
several obligations; use unique INV/IMP/RISK IDs. These values illustrate shape only; replace every
claim with real evidence.

```json
{
  "schema":"ocelle-design-assurance/v3",
  "base":"<full pre-change SHA>",
  "scope":"Actual change and approved constraints",
  "baselineDependencies":{"mode":"independent","rationale":"Verified issue prerequisites","upstream":[]},
  "requirementChecks":[{"id":"FR-001","behavior":"Actual requirement behavior",
    "positive":"Observable valid control","negative":"Observable violation control",
    "scope":"Exact gate/project/environment/checkpoint","source":"Design and source citation"}],
  "discovery":"Search commands, input paths, inspected consumers and limits",
  "invariants":[{
    "id":"INV-001","rule":"Invariant","authority":"Contract and source path:line",
    "enforcement":"Gate / test and actual implementation",
    "transitive":"Effective graph, cycles and mechanisms, or justified N/A",
    "exceptions":"Exact approved exceptions, or none with evidence",
    "positive":"Valid control","negative":"Violation control","error":"Unusable-input control or justified N/A",
    "lifecycle":"Freshness and reviewed update policy"
  }],
  "impact":[{
    "id":"public-api","status":"impacted","evidence":"Source search and findings",
    "obligations":[{
      "id":"IMP-001","consumer":"Individual entry and its consumers",
      "baseline":"Observed pre-change declaration / value and pin",
      "source":"Exact path:line or retained receipt",
      "decision":"preserve","decisionEvidence":"Requirement or operator decision",
      "verification":"Observable compatibility comparison"
    }]
  },{
    "id":"build-packaging","status":"not-applicable","evidence":"Specific source search and reason","obligations":[]
  }],
  "assumptionScope":"Risk discovery and scope",
  "assumptions":[{
    "id":"RISK-001","risk":"high","claim":"Empirical assertion",
    "kind":"repository-integration",
    "claimKind":"positive",
    "source":"Evidence for the question","rationale":"Why failure is material",
    "probe":{
      "status":"passed","mode":"ci","base":"<same full SHA>","head":"<tested full SHA>",
      "command":"Actual bounded assertion command","expected":"Expected assertion","observed":"Actual result",
      "exit":0,"toolchain":"Actual pinned versions","evidence":"Log/artifact path and relevant assertion",
      "isolation":"Disposable probe ref, no production changes in mission",
      "subject":"changed-tree",
      "limits":"Bounded representative slice; not proof of entire migration",
      "assertion":"Specific actual assertion observation",
      "versions":{"node":"26.13.0","pnpm":"12.16.1"},
      "receipt":"contracts/probe-evidence/risk-001.md",
      "receiptDigest":"<sha256 of receipt bytes>",
      "run":"https://github.com/owner/repo/actions/runs/123",
      "ci":{"run":{"id":123,"head_sha":"<run head SHA>","status":"completed","conclusion":"success"},
        "requiredJobs":["Unit tests"],
        "jobs":[{"name":"Unit tests","head_sha":"<run head SHA>","status":"completed","conclusion":"success"}]}
    }
  }]
}
```

The example omits six categories and the v3 discoveryInventories/mechanisms fields described in discovery-proof.md for brevity; all are mandatory. New missions use v3; older
workflow pins remain unchanged. requirementChecks must enumerate every actual FR/SC exactly once with
observable positive and negative controls and precise scope. Explain a genuinely non-applicable
negative or error control; a bare claim that all gates pass is not proof. Test the actual gate's
coverage (e.g. forced colors must actually be exercised or verified by a falsifiable CSS equivalence
comparison). Follow [baseline reconciliation](baseline-reconciliation.md) for upstream dependencies.

Every assumption declares kind (isolated-mechanism or repository-integration) and claimKind
(positive or negative). High-risk repository integration requires CI using the pinned toolchain;
cheap isolated mechanism probes may run locally. Negative claims must bound claimScope, enumerate
plausible alternatives as alternatives [{approach,result,evidence}] (tested-rejected, source-excluded,
untried), and a high-risk passed negative may not contain untried alternatives. Search the real API
and test materially different mechanisms; a failed tags experiment says nothing about a meta-ID
override. Do not claim universal impossibility from a narrow experiment; leave unproved claims pending.
A deliberate probe tree change requires a real committed tested SHA distinct from the base; the
baseline subject is only for truly unchanged-tree observations. Include actual node and used tool
versions under versions, exact pins from the base package manifests (CI includes pnpm). If a tool
has no recognized pin, resolve and record the pin before approval; do not silently substitute versions.
Record raw command, expected and actual output/exit, limits, and retained Markdown receipt digest.
For CI capture the exact successful run metadata and required job names from authorized read-only
GitHub queries, include each actual job status/conclusion/head, and retain log assertions. For run
head different from tested merge commit add ci.merge {base,head}; Git parents must match exactly.
The gate verifies structure, receipt digest and git ancestry/merge parents, not remote authenticity.
Independent reviewers must read current hosted run/job results, check actual scope and provenance.
No fabricated success, local-only substitution for integration or planned check as completed proof. Low-risk assumptions include a
specific rationale and source instead of a probe; do not include a probe field. For a failed/pending
high-risk probe record `status`, `command`, `expected`, `reason`; it cannot pass a final gate.
Record no assumptions as an empty list only with evidence in assumptionScope. Validate before committing:
`node tooling/speckit/bin/design-evidence.mjs assurance "$FEATURE_DIR"`. The final form adds `--final`
and blocks pending/failed probes. It checks structure, base ancestry and required inventories, not semantic
truth, actual hosted conclusions or completeness of the discovered consumer graph.

## Task mapping and independent design regression review

Task preparation consumes the approved artifact. Add `assuranceTasks` to execution-contract.json:
one row per INV/IMP obligation, `{"id":"IMP-001","owner":"T003","verify":["T005"]}`.
The owner and every verification task must exist; each verification must be the owner or explicitly depend
on it, directly or transitively. Baseline capture precedes destructive writes; assign fixture/gate path
updates in the same migration wave as the changes which invalidate them. Verify exact commands, true
prerequisites, exact write scopes and checkpoint proof. An invariant may be owned by a verification task
if preserved unchanged. The ordinary task/phase contract and full CI gates remain mandatory.

Renata, in a fresh `mode=design-regression` session, reads the approved design, actual repository, current
tasks and contract but no preceding reviewers' reasoning or reports before forming her own conclusions.
Run `node tooling/speckit/bin/design-evidence.mjs regression-input "$FEATURE_DIR"`. Write and sign off
only the returned `reviews/execution/regression-N.json` (reuse current receipt if returned; stale partial
round stops). Independently discover affected consumers before reading other review conclusions; compare the actual inventory and baselines,
read the gate/fixture/selection source, verify risk classification and exact probe evidence, and trace
each obligation to the real task, ordering and proof. Include missing obligations as findings; an ID
mapping is not proof of actual coverage. Use the existing caps; task-only remedies go to Pim, changes to
approved design require operator reopening. Do not prescribe unrelated changes. Record:

```json
{
  "schema":"ocelle-design-regression/v1","reviewer":"reviewer-renata",
  "complete":true,"round":1,"head":"<snapshot head>","input_digest":"<snapshot digest>",
  "topics":[
    {"id":"impact-completeness","assessment":"checked","evidence":"Actual repository evidence"},
    {"id":"baseline-compatibility","assessment":"checked","evidence":"Actual baseline evidence"},
    {"id":"gate-contracts","assessment":"checked","evidence":"Actual validator evidence"},
    {"id":"feasibility-proof","assessment":"checked","evidence":"Observed probe / justified scope"},
    {"id":"task-coverage","assessment":"unknown","evidence":"Missing proof","finding":"REG-001"}
  ],
  "findings":[{"id":"REG-001","severity":"HIGH","mandatory":true,"obligation":"Approved design assurance obligation","route":"tasks","claim":"Missing proof","evidence":"Exact citations","remedy":"Require an observable proof"}]
}
```

Assessment checked / not-applicable / unknown; unknown requires a blocking finding. Follow the shared strict execution classification in design-contract.md: every finding declares
`mandatory` (and cites `obligation` if true); any mandatory breach, CRITICAL/HIGH/MEDIUM or operator
route blocks; genuinely optional LOW needs `deferralRationale`. Only the human operator can defer
eligible non-mandatory MEDIUM findings. A clean report still checks every topic.
Vera commits the blind per-obligation review before this pass, then reconciles all specialist dispositions; the final gate aggregates
all four reports (including Timmy’s testing receipt) at the same input digest and numbered round. No missing or stale report is green.

## CI budget and early draft

At the first published, approved mission checkpoint, before expensive probes or implementation, the
orchestrator asks for (or uses explicit recorded authorization for) an early draft PR to the mission's
approved target branch. A stacked mission targets its pinned workflow branch, not main by default.
Only the orchestrator or operator writes GitHub. Native workflow exposes an operator step; no unattended
agent gets GitHub write permissions. Verify PR head/base, keep it draft, push clean checkpoints and use
existing PR CI for expensive work. Batch evidence requests where practical; do not rerun equivalent
heavy suites locally. Check full tested SHA (including merge association), job/shard scope, result and
run URL; CI on an earlier checkpoint is not final-candidate evidence. Missing, skipped, cancelled,
failed or partial results are not success. Do not modify CI thresholds, policies or required checks to
reduce load. An explicitly recorded local-only decision works only when required proof can actually be
obtained with the pinned toolchain. Run the existing full exact-candidate suite before landing.

The final assurance check also resolves each passed high-risk probe head as a real local Git commit
and checks that it descends from the exact declared base. The orchestrator must fetch the authorized
probe ref if necessary before invoking the gate; the validator itself never fetches. Reviewers must
still compare CI run metadata and scope to the recorded head: local commit existence alone is not proof
that a command or CI run executed.
