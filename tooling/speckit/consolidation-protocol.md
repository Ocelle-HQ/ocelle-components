# Research consolidation — evidence-bound validation brief

## Purpose and admission

A consolidation is a short knowledge operation between research and empirical validation. It
joins accepted research decisions at their exact Git revisions, preserves uncertainty and
identifies the smallest discriminating validation experiments. It never researches new
questions, executes experiments, ratifies architectural decisions or authorizes delivery.
Use the normal `ocelle-validate` admission/design gates after the human accepts a brief.

Create a new docs worktree on `research/<slug>` from an operator-approved baseline; install
the pinned current workflow files before initialization. Ensure every input Git object is
locally available (fetch refs without checking them out). Initialize with an operator
approved question, pins and legacy scenario inventory:

```sh
node tooling/speckit/bin/research.mjs consolidate-init "$(cat /path/to/operator-approved.json)"
```

The operator JSON is external to the worktree and has this shape (illustrative IDs):

```json
{
  "question": "Consolidate accepted decisions into a proposed validation brief",
  "inputs": [
    {"id":"R01","slug":"product-research-one","revision":"<40-hex commit>","candidateDigest":"<64-hex digest>"},
    {"id":"R02","slug":"product-research-two","revision":"<40-hex commit>","candidateDigest":"<64-hex digest>",
      "reconciliation":{"slug":"product-research-two-acceptance","revision":"<40-hex commit>","reviewedDigest":"<64-hex digest>"}}
  ],
  "requiredScenarios": [{"input":"R01","scenario":"T1","locator":"round 2 report, section 5"}]
}
```

Use at least two distinct dossiers. Normal inputs require completed human adopt/pilot decisions
including handoff under their historical schema. A blocked historical dossier requires the
exact accepted independent reconciliation ledger, not a chat assertion or fabricated original
decision. The controller reads the pins and verifies the original candidate and acceptance,
not the mutable branch tips. It does not silently promote defer/decline or unknown answers.
Expired historical freshness is displayed; changing claims must be revalidated in a separate
mission. For v5+ cases, the scenario inventory comes directly from structured evidence.
For earlier dossiers the operator enumerates every relevant proposed validation scenario from
the final report, including stable IDs and exact section locators. Compare **earlier reviewed rounds** for
renumbered, replaced or omitted scenarios; do not assume the final report's list preserves their
meaning. Declare changed/omitted historical rows explicitly with `"round": 4` (or actual round)
and exact report locator; the controller assigns e.g. R02/R4-T5 instead of conflating it with
R02/T5. A historical proposal is not an accepted decision; cover it with a justified current
case, or explicitly mark uncovered and explain disposition. Do not silently drop it.
Alice and Vera independently check completeness against the source, not just the operator list.

## Author — Analyst Alice

Obtain `consolidate-input consolidate-author`. Read each pinned final report, evidence, decision
or reconciliation and handoff, plus contrary findings and limits. Compare source scope before
combining. Trace each fact and qualifier; if evidence disagrees, retain both sides and do not
invent a resolution. Distinguish research recommendation, human acceptance and proposed test.

Write only `consolidated-evidence.json` with these top-level fields:

- `schema: "ocelle-research-consolidation-draft/v1"`, `role: "consolidate-author"`,
  exact `input_digest` from the controller.
- `summary`, `scope`, `nonGoals`, `conflictAssessment`, `remainingUncertainty`:
  nonempty text. Cite source IDs for every consequential statement and preserve all qualifiers.
- `questionCoverage`: one row for every controller question, `id`, exact `sourceStatus`,
  `disposition` (carry/conditional/unresolved/not-used), specific `reason`, and `cases`
  (case IDs linking back to this question). Unknown is never carried as a fact; omitted items
  need explicit rationale.
- `scenarioCoverage`: one row per supplied or derived scenario: `id`, `status`
  (planned/uncovered), `reason`, `cases`. No silent omissions or merging incompatible controls.
- `conflicts`: one row per discovered cross-dossier conflict: `id` (CONFLICT-001 etc.),
  `claims` (qualified claim IDs from at least two dossiers), `description`, `reason`,
  `status` (open/reconciled-by-evidence/deferred), `cases`. An empty list requires an explicit
  independent comparison in conflictAssessment.
- `cases`: distinct proposed tests or explicit gaps. `id` (VAL-001 etc.), `scenario`,
  `reason`, `status` (planned/uncovered), `questions`, `claims`, `scenarios` (qualified
  IDs from controller inventory). Planned cases require the following nonempty fields:
  `hypothesis`, `expected`, `positiveControl`, `negativeControl`, `passCriteria`,
  `failCriteria`, `environment`, `evidenceRequired`, `dependencies`, `revalidation`,
  `uncertainty`. Controls and success/failure observations must actually discriminate
  the proposed guarantee. Include necessary independent implementations, injected failures,
  behavior boundaries, exact observations, dependencies, and what cannot be inferred. No
  claim of executed evidence or predetermined success.

Use IDs like R01/Q-001 and R02/C-003 (the inventory defines exact IDs). A case can combine
questions only when its controls discriminate all of the linked scenarios. Prefer one
small case per distinct failure mode rather than a matrix of duplicate tests.

Render the exact human-readable brief, then commit both allowed files together, signed off:

```sh
node tooling/speckit/bin/research.mjs consolidate-render > knowledge/research/<slug>/brief.md
git add -- knowledge/research/<slug>/consolidated-evidence.json knowledge/research/<slug>/brief.md
git commit -s -m "docs(research): draft proposed validation brief"
```

The generated brief must remain exact. The orchestrator checks the commit against the input HEAD.

## Independent review — Verifier Vera

Obtain `consolidate-input consolidate-verify`. Independently read the pinned sources and
draft before accepting Alice's interpretation. Compare all question/scenario rows, claimed
decisions, authority, uncertainty, source qualifiers, conflict completeness, dependencies,
legacy scenario inventory and historical drift (including renumbering and dropped controls), control discrimination and non-authorization. Check that the
brief is faithful and sufficient as a **proposed** validation input, not that delivery is ready.
Do not start gathering evidence, change the draft or create experiments; report missing proof.

Write only `consolidation-review.json`:

- `schema: "ocelle-research-consolidation-review/v1"`, `role: "consolidate-verify"`,
  exact `input_digest`, `reviewer: "verifier-vera"`, `complete: true`.
- `coverage`: exactly one row for every controller review_inventory ID, `id` and
  `checked` naming actual independently inspected evidence.
- `findings`: stable CONSOL-001 etc. `id`, `target` (review_inventory ID),
  `severity` (blocking/note), `finding`, `evidence`, `remedy`.
  Missing or misstated input/required scenario, hidden conflict or uncertainty,
  invalid controls and implied authorization are blockers. Style-only issues are notes.
  Report findings, never patch or approve the draft.

Commit the receipt signed off. A blocking result stops consolidation: the human can reject or
commission a corrected new ledger, not accept a broken brief. There is deliberately one review
pass per consolidation. Human acceptance is digest-bound and never sets validation/delivery
authorization. Any validation work is a separate mission, with its own scope, admission and
operator gates. Publish only by separate authorization.
