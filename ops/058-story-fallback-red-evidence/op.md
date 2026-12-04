---
op: 058
triage: triage/058-story-fallback-red-evidence.md
issues: [68]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 058 — Reject shell runner errors as red evidence

## Intent

Make the optional shell story runner distinguish a failed assertion from setup, usage and tool errors. Preserve the configured focused runner and give reviewers an explicit local Docker-only Plants recipe.

## Acceptance

- Both script copies record a test-only commit with a genuine assertion failure. Raw test exit 2 and setup exit 1 leave the red record untouched and report invalid evidence.
- With a valid recorded red and a passing head, a usage exit on base or scaffold yields failing replay JSON and identifies that lane. A complete assertion-red replay through base and scaffold still passes.
- Existing focused runner tests still exercise the classified missing-module exception and require genuine scaffold red. Redaction, shell wrapper process status and the review JSON contract survive.
- Affected Plants guidance includes the complete Docker-only command and records the omitted Podman comparison. Required hosted Plants still exercises both engines.
- The existing no-range Sign-off diagnostic resolves the usage report. The one-off plant-repo hook timeout remains a diagnostic observation pending a reproducible cause. [Approved triage](../../triage/058-story-fallback-red-evidence.md)

## Constitution principles touched

- Principle VIII requires a failed behavioral assertion before granting red evidence, with test-first integration proof on both shell paths.
- Repository workflow governance keeps review evidence, redaction and the full required CI gates in force.
- Principle VII leaves public package APIs and versions outside this tooling op.
