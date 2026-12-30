# Discovery inventories and falsifiable verification (assurance v3)

Applies to new SDD missions on this workflow, not an existing research mission, bounded op or
earlier pinned workflow. No new review rounds or profiles: Pim prepares; Andy and Timmy inspect
independently in the existing plan lenses; Timmy rechecks in tasks; Vera verifies remediation.
The controller pins remediation-policy/v2 only when opening round 1. Do not upgrade a running mission.

## 1. Exhaustive discovery, before round 1

Use the operator's exact assurance base. Derive affected populations from the issue, actual
requirements, architecture, toolchains and producer/consumer relationships. Inspect the complete
candidate universe, not a few examples. A file population is a union of literal repository-root
paths and optional literal filename suffixes (case-sensitive, not regex/glob); an empty suffix
list matches all tracked files below that root. Include adjacent consumers/configuration, files
that stay, and ambiguous entries. A selector must be broad enough to include counterexamples;
do not narrow it to the files already chosen to move. Explain scope, omissions and exclusions.
A zero-match population needs evidence of absence; include at least one actual governing source.

For each population in the draft design-assurance.json run
`node tooling/speckit/bin/design-evidence.mjs discovery-preview "$FEATURE_DIR"`
to get the exact pinned Git tree path set without needing to complete the rows first. Complete
every member row once; exact membership is checked against the baseline. Record the actual
classification, owner (or explicitly justified shared/unknown owner), actual dependency and
consumer scan, source evidence, target/disposition, checkpoint and observable verification.
Unknown ownership affecting a MUST is a blocker, not a stay decision. Use actual parsing or
resolution when claims concern executable imports/callers; grep matches are leads, not proof.
Include dynamic, side-effect, re-export, non-code and generated consumers where relevant;
document unresolved static analysis or missing tooling. For identifiers/registry rows inside
files, cite the enumerated set and its source/command (retain a concise raw receipt if needed).
The path validator cannot prove semantic membership of symbols, effective graph or selector
completeness. Andy independently derives/compares the scope before inspecting Pim's conclusions.

Additional fields in **ocelle-design-assurance/v3** (all v2 fields still apply):

    "discoveryInventories": [{
      "id": "POP-001",
      "purpose": "Classify affected test sources and retained helpers",
      "selectors": [{"root":"packages/example/test","suffixes":[".ts"]}],
      "scopeRationale": "Why this is the whole candidate population; adjacent sources included separately",
      "method": "Actual tracked-path and resolved-import scan at base",
      "limits": "Dynamic references checked by ... or recorded unresolved",
      "members": [{
        "source":"packages/example/test/button.test.ts",
        "classification":"single owner test",
        "owner":"button",
        "consumers":"Actual importers, dependencies and applicable config paths/lines",
        "disposition":"move",
        "target":"packages/example/src/button/button.test.ts",
        "checkpoint":"Same migration wave as button",
        "verification":"Exact discovery identity and environment comparison",
        "evidence":"Source and actual scan result"
      }]
    }]

Populate every selected path. Use move, modify, remove, preserve, out-of-scope. Target equals
source unless move (literal new path) or remove (null). For an existing file edited to preserve
behavior use modify. Overlapping populations must agree on disposition and target. A move
target cannot collide with another move or a retained baseline file. At execution preparation,
each move maps to an exact declared task move; modify/remove has a literal owning task write.
Every move from the pinned baseline must also appear in this inventory. If remediation changes
the agreed move set or discovers a missing population in tasks, reopen the design with the
operator rather than editing approved artifacts. New/generated files not in the baseline are
covered through the normal literal task write inventory and independent review.

## 2. Verify verification, not just the intended behavior

Inventory each consequential claim about a real existing verification mechanism (compiler,
selector, test plan join, gate, probe, fixture, policy runner, etc.). Group obligations sharing
the same actual mechanism and scope; reuse a focused observed probe across obligations, not a
full-suite run per requirement. Cover every FR/SC and INV/IMP with at least one mechanism.
Use executed positive and deliberate negative/error controls for existing behavior on the
pinned toolchain. Assert the intended rejection reason; a setup failure is not a negative
control. Check exclusions, boundary cases and intermediate states. A green build alone proves
nothing about what the gate can reject. A broken asset import typechecking green, for example,
is evidence that the compiler is NOT the relevant detection mechanism.

Use kind existing for an assertion about a real gate's behavior, proposed for a future check not
yet implemented, manual for genuinely non-executable governance or inspection with an explicit
rationale. Do not categorize an existing mechanism as proposed to avoid the paired probe.
Proposed/manual require concrete future positive and negative observations; no recorded actual
outcome. Existing requires a linked high-risk assumption with the existing raw probe receipt
and all v2 probe integrity fields; both control observations must be in that receipt. Pending
probes block final approval. A proposed mechanism may itself depend on high-risk feasibility
assumptions: record and prove them with the ordinary high-risk probe rule. Do not implement
product code early to prove a future test; use isolated fixture/negative control or authorized
CI where needed. Timmy independently validates the actual command, scope and rejection reason.

    "mechanisms": [{
      "id":"MECH-001",
      "kind":"existing",
      "obligations":["FR-001","INV-001"],
      "claim":"Actual gate accepts valid case and detects the specified defect",
      "source":"Exact gate implementation and config",
      "scope":"Actual selector, fixture, wave, toolchain and exclusions",
      "checkpoint":"Wave gate",
      "rationale":"Why this mechanism proves these obligations",
      "probe":"RISK-001",
      "positive":{"command":"exact valid control","expected":"valid case accepted",
        "observed":"actual valid case result","outcome":"accepted","exit":0,"locator":"valid control section"},
      "negative":{"command":"exact deliberately broken control","expected":"defect rejected",
        "failureReason":"intended gate/assertion reason","observed":"actual rejected case",
        "observedReason":"actual intended assertion message","outcome":"rejected","exit":1,
        "locator":"negative control section"}
    }]

The probe wrapper still asserts both expected outcomes and exits 0 on success; a negative
control's process can exit 0 only if the underlying observed rejection/diagnostic was really
asserted (e.g. a test harness). Keep distinct observations and locators, exact control commands
and actual negative reason in the raw receipt. The validator checks exact receipt linkage,
not semantic truth or actual hosted authenticity. If pending/failed, keep commands and expected
results + reason only; do not claim observed controls. For proposed/manual omit probe and
all actual outcome fields, keep commands (or concrete inspection steps), expected and
failureReason; Timmy checks actual future owner, prerequisite and checkpoint before tasks approval.

## Independent review and closure

Round input pins reviewCoverage.discovery and reviewCoverage.mechanisms with the candidate.
Andy adds discoveryChecks, Timmy mechanismChecks to their existing plan lens JSON:
one {id, assessment:"checked"|"unknown", evidence, finding?} per supplied ID. Unknown requires
a mandatory finding. Make real checks, including independent scope discovery and counterexamples.
Timmy's testing-input supplies mechanismIds again in tasks mode: same exact mechanismChecks
inventory in testing-N.json, grounded in task write scope, owner, verification task and real
positive/negative controls. A check that will not exist until a later wave cannot prove an earlier wave.
Vera reviews this evidence and defect-class scans during impact closure; no separate review round.
When an assumption, population, actual candidate or tool/config changes, reconcile all related
members, consumers and proof coverage, refresh the affected probes, and run fresh lenses.

See remediation-impact.md for the v2 defect-class scan contract. Research continues to use its
own research-protocol.md and receipts. Neither workflow approves gates on the operator's behalf.
