---
op: 039
triage: triage/049-visual-evidence-workflow-pin.md
issues: [112]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 039 — Scope the audited Visual workflow pin

## Intent

Let maintainers add or edit unrelated CI jobs without having to re-audit the Visual job. Keep the observer's independent audit of Visual execution on the common base and on each tested merge.

## Acceptance

- The offline observer replay reaches the existing runtime safeguard when a job outside the Visual execution contract changes. The workflow blob can differ between the tested merge and the common base.
- The observer rejects a changed Visual definition, an inherited setting that changes its execution or an unaudited prerequisite. A relevant change shared by the common base and both tested merges still fails against the independent reference.
- Missing, malformed or ambiguous relevant definitions produce an ineligible receipt with a workflow audit diagnostic. Existing setup, recorder, provenance, job inventory, fresh safeguards and required Visual checks retain their behavior.

## Constitution principles touched

- Principle VIII requires the offline replay to demonstrate assertion-level red and then pass with the scoped audit.
- Required CI checks and the Visual gate retain their current coverage and semantics.
- The op changes development tooling without affecting the package surface or release version.
