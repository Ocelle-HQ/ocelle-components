# Feature Specification — Trust fallback story evidence

**Input** [Issue #68](https://github.com/Ocelle-HQ/ocelle-components/issues/68) and [approved triage 058](../../triage/058-story-fallback-red-evidence.md).

## User Story 1 — Review a genuine failing test (Priority P1)

An implementer and reviewer can use the optional shell fallback and tell whether a test really failed before the implementation. On a Docker-only desktop, they can identify the exact local Plants coverage supporting the same review.

**Independent test** Run both shipped shell copies in disposable Git repositories without a focused runner. Pin recorded-red, final-base, scaffold and head outcomes independently. Check the actual commands reached, the red ledger, each lane's status, the replay JSON and the redacted logs.

1. **Given** a test-only commit and successful setup, **when** the test command returns 1 for a genuine assertion failure, **then** the shell fallback records the red with exit 1. A passing test command does not record a red.
2. **Given** setup fails with exit 1, or the test command reports usage or tool failure, **when** red recording runs, **then** no red is appended or replaced. Failed setup prevents the test command from running. The diagnostic and redacted output distinguish the failure from a failed assertion.
3. **Given** a genuine recorded red and a passing head, **when** replay sees exit 2 or another invalid outcome on its recorded-red, final-base or scaffold lane, **then** the review record has status `fail` and names the offending lane. With assertion exit 1 on each required red lane and exit 0 on head, the record passes, including an optional scaffold lane with assertion red.
4. **Given** the configured focused runner classifies a missing module in a final-base run, **when** an eligible scaffold provides assertion red, **then** existing structured review accepts the combination. A missing module alone and a raw shell usage or load error do not qualify.
5. **Given** Docker is the available local engine, **when** a phase records affected Plants, **then** its receipt records the exact invocation, base, exit and selection and expressly states there was no Podman comparison. The required hosted Plants check retains its complete two-engine evidence.

## Requirements

- **FR-001** The optional fallback expects test exits 0 for pass and 1 for a failed assertion, with other raw statuses treated as unusable evidence. It treats known setup failure as infrastructure failure even if setup exits 1. The command owns the distinction between its own assertion and tool failures.
- **FR-002** Preserve the shell status and review JSON shape, numeric lane fields, optional scaffold and existing redaction. Red recording requires a test-only commit and assertion exit 1. Check recorded red, final tests on base and final tests on scaffold with that same rule. Head requires exit 0.
- **FR-003** Keep the structured runner's exit and evidence contract, including verified missing-module classification on base with assertion red on scaffold. Preserve #111's ownership of structured replay provenance and attribution.
- **FR-004** Document the supported Docker-only local invocation and its evidence boundary. Leave affected selection and required hosted Plants coverage as specified by their current contracts.
- **FR-005** Treat the explicit Sign-off usage error and correct post-merge range as existing behavior. Record the one-off hook timeout and passing rerun as evidence for future diagnosis.

## Success Criteria

- **SC-001** A test-only commit produces focused real-process failures on both pre-fix script copies for invalid red evidence. Those tests and the positive and focused-runner controls pass on the implementation.
- **SC-002** Each review outcome distinguishes the wrapper process status from JSON verdict. Invalid base and scaffold reports fail despite a passing head and a genuine recorded red.
- **SC-003** The local Plants guide and phase receipt preserve the command, scope, engine and actual result, and the final integrated PR passes required hosted checks.

## Scope

Approved triage confines changes to the fallback and local evidence guidance. Sign-off code, plant-repo hook deadline, affected selection (#66), hosted shard resources (#34/#48), structured shared-data replay (#111), manifest (#27) and run summaries (#30) remain with their existing owners.
