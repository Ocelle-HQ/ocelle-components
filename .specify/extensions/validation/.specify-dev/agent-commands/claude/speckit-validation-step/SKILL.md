---
name: speckit-validation-step
description: 'Perform one bounded Ocelle validation role in a fresh session; add only its approved artifacts'
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Ocelle-HQ
  source: validation:commands/speckit.validation.step.md
---

# Validation step

```text
$ARGUMENTS
```

Exactly one role, from hypotheses, design, design-fresh, design-architecture, design-protocol,
design-verify, harness, prototype-a, prototype-b, execute, synthesize, result-fresh,
result-architecture, result-protocol, result-testing, result-verify.

Run `node tooling/speckit/bin/validation.mjs input <role>` with the literal argument.
Stop on any nonzero exit. Read tooling/speckit/validation-protocol.md, the constitution, and
the profile named in input. The validation-mode procedure applies, not delivery skills.
Act in this fresh session only. Inspect the immutable operator request and exact approved
artifacts and honor the role's independent read boundary. Never read a sibling prototype
while authoring, nor peer reviews before an independent pass. No execution before the run
authorization, no production or delivery changes. Read and execute only commands within
the approved experiment and permissions. If access, environment or authorization is missing,
record inconclusive with limits; never simulate an observation. No agent may call init,
approve-design, authorize-run or decide; never push, dispatch CI or write GitHub without separate
operator authorization. The controller does not dispatch CI for you. CI is preferred for heavy
checks: ask the operator to authorize/dispatch exact pinned candidate CI using an existing
approved runner. No changes to CI or other repos. Write only the returned files, add one
signed-off commit and report path, HEAD, findings and limits. No merge or implementation.

For v2 accepted-brief missions, honor source_inventory, control and finding dispositions, exact revalidation plan, and distinguish executionVerdict/controlVerdicts/candidateObservation from hypothesis status.
