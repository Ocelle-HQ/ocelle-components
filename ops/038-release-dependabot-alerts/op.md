---
op: 038
triage: triage/047-release-dependabot-alerts.md
issues: [113]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 038 — Disposition the pre-release Dependabot alerts

## Intent

Give the release maintainer an evidence-backed disposition for Dependabot alerts #1, #4 and #5. Update development dependency resolutions where the patched versions preserve the existing lint and mutation behavior.

## Acceptance

- The resolved workspace graph selects `qs@6.16.1` or a newer compatible fixed version on the affected development path. A regression test fails on the previous `qs@6.15.1` resolution.
- Each affected `minimatch` path resolves to a compatible fixed version or has a documented development-only acceptance supported by the selected version, its callers, the compatibility evidence and the condition for revisiting the decision.
- The production graph and the three package archives exclude both dependencies. A frozen install and the Pins, lint and representative mutation checks preserve their normal outcomes.
- The disposition lists the alert IDs, tested revision, resolved versions and dependency paths. It identifies the graph and pack checks to repeat on the final release candidate.

## Constitution principles touched

- Principle VIII requires test-first proof for dependency resolution and preservation of the lint and mutation outcomes.
- Supply-chain policy retains exact pins, the frozen lockfile, release age and existing lifecycle-script permissions.
- Principle VII leaves package versions, APIs and changelogs outside this tooling op.
