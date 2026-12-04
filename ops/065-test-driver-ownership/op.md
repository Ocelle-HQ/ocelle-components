---
op: 065
triage: triage/065-test-driver-ownership.md
issues: [62]
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 065 — Surface shared test Driver ownership before implementation

## Intent

Use the existing plan and task handoff to expose overlapping Driver declarations and test file ownership while parallel missions and ops can still choose how to integrate. [Issue #62](https://github.com/Ocelle-HQ/ocelle-components/issues/62) · [Approved triage](../../triage/065-test-driver-ownership.md)

## Acceptance

- An affected plan identifies each planned shared method, type, command registration or scenario path, the owning work and phase, the expected signature or meaning and the exact touched harness files. The tasks identify the comparison baseline, active peer plans, disposition and owner before the affected implementation is dispatched.
- The documented procedure distinguishes conflicting shared declarations, incompatible scenario writes, distinct changes that share a file and read-only use. It shows how to coordinate an unresolved overlapping write using the existing handoff.
- Applying the procedure to PR #54's recorded `press` and `scenarios/link.ts` conflicts surfaces both before dispatch. A shared-file control with distinct declarations and a read-only control produce the corresponding coordination outcomes.
- The op ships procedural documentation, with the current Driver APIs, callers, harness behavior and required CI preserved. Consolidation of existing names and a mandatory reservation or CI service stay outside the approved scope.

## Constitution principles touched

- Principle VIII permits the documented no-behavior exemption for procedural documentation. The recorded historical cases exercise the handoff itself, and exact diff evidence verifies its boundary.
- Principle VII keeps the current package surface and semver classification intact.
