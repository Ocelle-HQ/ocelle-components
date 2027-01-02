# Remediation impact and independent closure (v1)

Fixing one finding can change a relationship elsewhere: a corrected inventory can invalidate
its reconciliation join; a changed path may bypass a particular compiler or test selector;
an amended contract may leave its negative control, owning task or upstream baseline stale.
The policy applies to new missions whose round 1 contains reviews/plan/remediation-policy.json.
Existing pinned missions finish with their original workflow and evidence. No historical receipt
is fabricated. Do not remove the marker or change workflows mid-mission.

## Controller sequence (plan and execution)

1. Before each plan repair and each execution preparation (including the first contract),
   controller alone runs `bash tooling/speckit/bin/architecture-check.sh remediation-start plan`
   or `remediation-start execution`. This commits the immutable before inventory, exact HEAD,
   source digest, confirmed finding IDs (including previous impact blockers) and inherited
   obligations. A repeated start reuses the same pin. Never overwrite or open a second pass
   before the first is reviewed. Initial execution preparation carries repaired plan obligations
   into task reconciliation; no existing task is assumed valid after a design change.
2. Pim reads the pin and relevant original findings and evidence, independently derives the root
   cause and scans the entire design graph (see below). Make actual corrections before the report.
   Run `bash tooling/speckit/bin/architecture-check.sh remediation-preview plan` (or execution)
   after editing and before committing. Preview supplies exact current artifact inventory, derived
   affected IDs, changed/unchanged paths, findings, topics and downstream disposition.
3. Pim writes the report at the returned report path and commits it with fixes and the normal
   fixes note (plan) or tasks/contract (execution). Every finding has root cause and resolution;
   no unrelated files, no earlier review edits, no production changes. An execution preparation
   can only edit tasks.md and execution-contract.json plus its impact receipt; if the fix needs
   approved plan/spec changes, stop and request the operator reopen that gate. Plan repair cannot
   silently update already generated tasks/contract: mark revalidate-tasks; next execution
   preparation must explicitly reconcile inherited obligations before any implementation.
4. Controller runs `remediation-candidate plan` / `remediation-candidate execution`. Reject
   missing/incomplete/stale records and out-of-scope history. The candidate must be clean.
   Run ordinary plan verify, or blind execution review + analysis + specialist reviews and final
   Vera reconciliation as before. The blind execution reviewer does NOT read the impact report
   or other review evidence; independent first pass stays blind.
5. Vera's plan verification or execution reconciliation independently validates the actual
   collateral, not Pim's summary. Write the exact impact-review-N.json in the same signed-off
   commit as verify-N.md or check-N.json. Bind both impact_digest and impact_review_digest
   (SHA-256 of exact impact-review JSON bytes) in the normal verify header or check JSON.
   Any blocked collateral check causes the pass to block. Existing fresh-eyes plan loops and
   all execution reviews continue; no waiver or optional deferral of an unclosed collateral gap.
   Previous impact blockers carry into the next pass. At cap stop, do not accept as-is.
   Operator still approves the plan and tasks gates; this is NOT an implementation authorization.

## Pim: impact analysis, not a checklist rubber stamp

For each finding determine the underlying defect class and search for siblings and counterexamples.
Trace all affected requirement/SC, invariant, impact, risk, actual consumers, configuration,
ownership, dependency edges and checkpoints. Include the same change's producers AND consumers,
all related contracts and referenced artifacts, verification positive AND negative/error controls,
exact tool, project, selector, environment, exclusions and candidate. Check both kinds of impact:
(a) what changed, and (b) what a previously valid adjacent claim now relies on. Inspect actual
repository source; verify consequential claims with cheap isolated probes, using CI only on a
separately operator-authorized branch for expensive evidence. A passing validator does not prove
semantic completeness. Record actual results or limitations, not invented confidence.
Re-open upstream design if the scope changes. Retained approved plan and task-local proofs must
remain mutually consistent.

The preview derives FR/SC/INV/IMP/RISK/T IDs from actual changed lines and finding text, includes
inherited plan obligations, and conservatively walks task dependency descendants, direct prerequisites
and proof mappings from both pre/post execution contracts. It enumerates all current design files
(including unchanged ones, contracts, checklists and probe receipts; excludes review receipts and
regenerated analysis). This is a conservative lower bound, not a semantic dependency graph.
Always inspect additional related consumers even if they have no identifier. Use the exact
requiredIds from preview for structured inventory; document additional relationships in evidence.

Report schema, using the exact preview data (illustrative values; not real evidence):

```json
{
  "schema":"ocelle-remediation-impact/v1",
  "stage":"plan","round":1,"pass":1,"before_digest":"<preview before_digest>",
  "after":[{"path":"plan.md","sha256":"<exact preview hash>"}],
  "requiredIds":["FR-001"],
  "files":[{"path":"plan.md","change":"modified","evidence":"Exact sections reconciled and consumers compared"}],
  "findings":[{"id":"PLAN-FRESH-1-001","status":"repaired","rootCause":"Why the original proof was invalid","resolution":"Corrected discovery contract and controls","evidence":"Source/config/probe citations","files":["plan.md"],"obligations":["FR-001"]}],
  "obligations":[{"id":"FR-001","evidence":"Owner, consumers, controls, wave and exact proof"}],
  "topics":[{"id":"requirements","evidence":"Actual scope and compatibility checked"}],
  "downstream":"none"
}
```

Files: one row per union of before/after paths, change exactly added/removed/modified/unchanged;
explain concrete cross-checks for unchanged files as well. Findings: every before finding ID
(including qualified specialist findings and prior impact blockers), status repaired, no-change
(explain why no correction is needed, does not waive another review), unresolved or reopen
(both block). Each refers to affected file(s), and the applicable derived obligations. Obligations:
every required ID once, including unchanged/inherited ones. Topics (all required):
requirements; contracts-and-consumers; ownership-and-sequencing; verification-and-negative-controls;
research-and-probes; downstream-and-baseline. If genuinely inapplicable explain why. For reopened
plan with existing downstream artifacts and actual changes, downstream is revalidate-tasks; otherwise
none. Do not manufacture a resolution or defer a mandatory proof by declaring it out of scope.

### Defect-class investigation (policy v2)

For new policy v2, the before/report schema suffix is v2; preview supplies populationIds
from the actual current assurance v3. Preserve the existing fields; also set populationIds to the
exact preview inventory and classSearches to one investigation per distinct defect class (group
equivalent findings; every before finding ID must appear exactly once). First preparation with
zero findings uses an empty classSearches list. Search actual related populations, including
the pre-fix population IDs pinned in before; do not restrict the scan to the original instance.
For a cross-artifact-only inconsistency use design-only with explicit justification; no repository
behavior is presumed. Record actual search method, scope, result, counterexample/negative control,
limits and all discovered sibling instances including their disposition. Inspect both old and new
mechanisms, configurations, consumers, and intermediate waves; repair the whole class or reopen.
Do not enumerate merely examples of an allegedly exhaustive set. Report unknown as unresolved,
not an empty success. See discovery-proof.md.

    "populationIds":["POP-001"],
    "classSearches":[{
      "id":"CLASS-001","findingIds":["PLAN-FRESH-1-001"],"defect":"Underlying class",
      "scope":"repository","scopeRationale":"Why scope covers equivalent variants",
      "artifacts":["plan.md","contracts/check.md"],
      "populations":[{"id":"POP-001","method":"actual full-path scan","result":"observed results","evidence":"command and output locator"}],
      "method":"Search across plan, source, adjacent surfaces and consumers",
      "counterexample":"Specific disconfirming/control observation",
      "result":"What the scan found, including justified zero additional siblings",
      "limits":"Boundaries or unresolved uncertainty",
      "siblings":[{"location":"path:line","status":"repaired","evidence":"Actual inspected result","resolution":"Concrete repair"}],
      "status":"closed"
    }]

Status closed/unresolved/reopen; siblings repaired/no-change/unresolved/reopen. For zero siblings,
explain the actual scan result and scope. No class can close with unresolved siblings. Previewed
population IDs and exact finding coverage are mechanically checked; semantic exhaustiveness
depends on independent judgement. Vera must independently check each new class:<id> key;
an unresolved class must be blocking. Repeat affected discovery and mechanism checks using
the real source/controls, not Pim's summary. Existing historical v1 missions retain their format.

## Vera: independent closure

After performing your independent pass against source, inspect before/after, impact report, actual
diff(s), cross-artifact obligations and the current candidate. Run
`bash tooling/speckit/bin/architecture-check.sh remediation-candidate plan` or execution
(the latter after blind and specialist results, not in blind mode). The output contains
`impact_digest`, `review`, and exact `keys`. Review each key (file, ID, finding, topic) using
actual artifact/source evidence; check what a negative control would really catch, including
configuration inclusion/exclusion, wrong versions, missed consumers and intermediate waves.
A new issue may be found outside the original finding; locate it using the most relevant
file, id or topic key. Mark it blocking and give concrete remedy. Preserve all blockers.
No review may be green based on unsupported universal negatives or scope limitations.

```json
{
  "schema":"ocelle-remediation-review/v1","reviewer":"verifier-vera","complete":true,
  "stage":"plan","round":1,"pass":1,"impact_digest":"<candidate digest>",
  "checks":[
    {"id":"file:plan.md","status":"checked","evidence":"Actual plan and source lines plus negative control"},
    {"id":"topic:verification-and-negative-controls","status":"blocking","evidence":"Specific counterexample","remedy":"Correct affected scope and assertion"}
  ]
}
```

Exact keys inventory, one check per key, status checked or blocking. An unresolved/reopen finding
in Pim's report must have a blocking finding:<id> check. Verify original confirmed findings in
ordinary verify-N as well. Add impact_digest and impact_review_digest to its frontmatter or the
execution reconciliation JSON; hash the actual written review bytes with sha256sum. The planner
does not write or amend a review. All records remain historic after design folding; current stage
content and hashes must still match. The gate checks structure and content binding, not authenticated
reviewer identity, semantic truth or actual hosted CI results. Fresh review is still mandatory.

## Resume

Inspect status and the numbered records. A before pin can be reused. If fixes are committed and
candidate passes, proceed to fresh verification without redoing the fixes; if an impact report
is absent, finish that same pass rather than opening another. Stop on out-of-scope edits or stale
pins. Do not reset another agent's work or overwrite old records. Use the normal workflow's
operator escalation if a scope change or additional review budget is needed.
