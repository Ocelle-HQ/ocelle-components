# Pipelined missions: baseline reconciliation gate

Design one mission ahead; do not start a dependent mission's code against an unlanded upstream.
An approved upstream design is a **provisional contract**, not an implementation. The operator must
authorize the upstream issue, exact approved design commit, actual target ref and upstream records
that may be inspected. This is not permission to inspect unrelated experiments, merge upstream,
force-push, or modify its branch. Separate clones/worktrees and fresh sessions; never rebase or
merge a running peer mission. Concurrent heavy checks use authorized isolated CI.

## Declare at assurance preparation

Every new v2 design-assurance.json declares baselineDependencies. Ordinary independent design:

```json
{"mode":"independent","rationale":"No unlanded implementation dependency; verified issue prerequisites","upstream":[]}
```

For provisional design, use the actual operator-authorized upstream design SHA and exact tracked
contract blob SHAs (git rev-parse DESIGN_SHA:path), with the precise expected interface and test:

```json
{
  "mode":"dependent",
  "rationale":"The graph consumer depends on upstream component layout",
  "upstream":[{
    "id":"UP-001","issue":151,"designSha":"<40-hex approved design commit>",
    "approval":"Operator-authored record / decision reference",
    "landingRef":"refs/remotes/origin/main",
    "contracts":[{"id":"C-001","designPath":"specs/NNN-upstream/contracts/layout.md",
      "blob":"<40-hex blob>","expectation":"Actual consumer-visible invariant",
      "verification":"Exact observable comparison against the delivered tree"}]
  }]
}
```

Record all consumers of each upstream contract; no false independent declaration to evade the gate.
Only the orchestrator fetches the explicitly authorized refs, keeps the design revision reachable and
verifies the approved record. Reviewers validate the pin and expectation. No requirement or probe
may pretend the upstream code already exists. Use committed isolated fixtures for bounded mechanisms;
do not claim a synthetic fixture is the full integration. If a necessary high-risk integration cannot
be probed, the plan gate remains blocked until evidence exists; provisional research is still valuable.
Design-ready is distinct from implementation-ready. Publish the design at its approved stage and
stop, even if execution-status reports ready. No code change, implementation, landing or automatic
merge is authorized by design approval.

## Resume after upstream landing

1. Operator identifies the landed upstream issue, exact landed commit and approved target; verify the
   actual landing/PR and fetch that target. A matching filename or draft commit is not landing evidence.
   If a workflow change or squash means the original pin is no longer an ancestor, make an explicitly
   authorized new worktree/stack on the actual landed baseline; retain the old design and evidence by ref.
   Carry forward only reviewed design artifacts as proposals; do not transplant stale verdicts.
2. Restack/rebase the dependent mission only with operator authorization and safe lease; the fetched
   target tip must be an ancestor of the candidate. Rerun assurance on the new base, source inventory,
   affected probes, and current spec/plan/tasks review gates as required by the normal snapshot digest.
   Reopen design with operator if any interface differs; use targeted remediation but get fresh receipts
   for every invalidated gate. The approved pinned upstream contract remains recorded. Do not silently
   relabel a dependent mission independent, update expectations to match failures, or fabricate an exit.
3. Once execution-status --final passes, delegate fresh Vera mode=baseline-reconciliation, scope
   baseline-reconciliation. Run `node tooling/speckit/bin/design-evidence.mjs baseline-input "$FEATURE_DIR"`.
   Inspect the actual upstream landing, compare every pinned contract to the delivered and current
   candidate, trace exact consumers and observe the declared verification. Any mismatch or missing
   evidence blocks; route it to operator and re-review. Write only the next numbered receipt returned
   by the input command, signed off. Example (all IDs/SHAs/paths evidence-derived):

```json
{"schema":"ocelle-baseline-reconciliation/v1","reviewer":"verifier-vera","complete":true,
 "input_digest":"<current execution snapshot digest>",
 "upstream":[{"id":"UP-001","designSha":"<approved design SHA>","landedSha":"<landed SHA>",
 "targetTip":"<fetched target SHA>","landingEvidence":"Merged PR and verified exact revision",
 "contracts":[{"id":"C-001","result":"match","evidence":"Actual comparison and result",
 "landed":[{"path":"packages/elements/src/index.ts","blob":"<landed blob SHA>"}]}]}]}
```

Receipt binds exact design pin, actual landed and current artifact blobs, fetched target tip and
current execution digest; compare all applicable files, not a token sample. The validator verifies
ancestry and content, not whether the human's landing decision or semantic compatibility is genuine.
If the target moves, rerun affected reviews/reconciliation. Never rewrite a prior receipt.

4. Ask the human to approve the exact receipt and candidate. Only the operator writes and commits the
   matching approval file returned by baseline-input (same N as receipt):

```json
{"schema":"ocelle-baseline-approval/v1","accepted_by":"human:operator",
 "input_digest":"<current execution snapshot digest>","receipt_digest":"<sha256 of exact receipt bytes>",
 "rationale":"Reviewed the landed handoff and evidence"}
```

5. Run `bash tooling/speckit/bin/architecture-check.sh baseline-status --final` and
   `.specify/extensions/squad/scripts/execution-status.sh --final`. Both must pass.
   The normal squad entry script independently checks both before implementation. Missing, stale,
   invalid, unlanded or incompatible evidence stops. Independent missions are not delayed by this gate.
