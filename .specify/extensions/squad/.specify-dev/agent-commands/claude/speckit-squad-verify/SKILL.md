---
name: speckit-squad-verify
description: Check, finding by finding, that the squad round's fixes resolved what was confirmed
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: squad:commands/speckit.squad.verify.md
---

# Squad Verify

Check every confirmed finding of the current squad round against the artifacts as they are now. You did not make
the fixes; judge the result, not the fix note. **Change no artifact.**

## User Input

```text
$ARGUMENTS
```

For `mode=testing-execution`, act as `tester-timmy` in a fresh session; read the profile and
`tooling/speckit/testing-review.md`. Commit only the next testing receipt, then stop.
For `mode=baseline-reconciliation`, act as `verifier-vera` in a fresh session; follow
`tooling/speckit/baseline-reconciliation.md`. Commit only the reconciliation receipt, then stop.
For `mode=design-regression`, act as `reviewer-renata` in a fresh session; read the profile and
`tooling/speckit/design-assurance.md`. Commit only the next regression receipt, then stop.
For `mode=architecture-execution`, act as `architect-andy` in this independent session: read
`.claude/agents/architect-andy.md` and follow the execution receipt procedure in
`tooling/speckit/architecture-review.md`, commit only `reviews/execution/architecture-N.json`, then stop.
For `mode=execution-blind`, act as `verifier-vera` in a fresh session and follow the blind procedure in `tooling/speckit/design-contract.md`. Commit only the next `reviews/execution/blind-N.json`; do not read other review conclusions.
No input is needed for plan verification. Read `tooling/speckit/remediation-impact.md` for the independent collateral closure receipt. Do not read it in blind execution mode. If the argument is `mode=execution`, follow the independent execution-review procedure in `tooling/speckit/design-contract.md` instead, then stop. Do not edit the design or the contract.

## Steps

1. Run `.specify/extensions/squad/scripts/status.sh` and read `round` and `dir`. Read `refute.md`, the lens files,
   the fix notes `fixes-*.md`, and the artifacts. Run `node tooling/speckit/bin/design-evidence.mjs verify-input "$FEATURE_DIR"` with the current feature directory; use its exact input_digest, refute_digest and impact. Independently validate the collateral inventory against source and every actual dependency/negative control. For policy v2 independently validate each class:<id> search, sibling disposition, population scope and affected mechanism pair (discovery-proof.md).
2. For each `confirmed` row of `refute.md` (forks included, judged against the chosen option): `resolved` when the
   artifacts now make the claim false and the change introduced no new contradiction (a documented proof limitation is not a fix for a mandatory obligation; reopen the approved requirement with the operator if incompatible); otherwise `unresolved`,
   saying what is still wrong.
3. Write `<dir>/verify-<k>.md`, `<k>` one more than the highest existing verify:

   ```markdown
   ---
   input_digest: <verify-input input_digest>
   refute_digest: <verify-input refute_digest>
   impact_digest: <verify-input impact.impact_digest>
   impact_review_digest: <SHA-256 of exact impact-review-K.json bytes>
   ---

   # Squad round <R>: verify <k>

   | ID | Status | Reason |
   |----|--------|--------|
   | PLAN-CORRECTNESS-1-001 | resolved | plan.md § Tokens now ... |
   ```

   One row per confirmed finding. Keep the table header and separator when empty; escape literal pipes in cells.
4. Write the independent impact-review-K.json per remediation-impact.md, then commit only it and the verify file: `docs(plan): squad round <R> verify <k> — <unresolved> unresolved`, signed off.
