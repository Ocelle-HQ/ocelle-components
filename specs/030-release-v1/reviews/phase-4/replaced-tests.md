# Replaced tests of phase 4 (030 US4)

Constitution VIII: an existing test that this phase's change makes wrong is replaced by a stricter one, with the reason
recorded. Phase 4 replaced one test, in the green commit `fe66ed8c`. The reason is also in that commit's body, in the
comment above the test, and in `operator-tdd-decision.md`. This file lists it in the form of phases 1 to 3 (review
round 1, note R1-04).

## Provenance mismatch order (T050; FR-031, contracts/install-check.md § Output)

Reason: "the red version compared against `ocelle`, whose workflow path is also .github/workflows/release.yml, so only
three values differed. The input now differs in all four, and each line is asserted in full."

| File and line | Old assertion (red `164fc3e2`) | New assertion (green `fe66ed8c`) | Why stricter or equal |
|---|---|---|---|
| `gates/test/install-check.test.ts:271-273` (red), `:271-281` (green) | `provenanceFindings("semver", "7.7.2", semverAnswer, ocelle)` mapped to each line's rule, equal to the four mismatch rules. That could never pass: the recorded statement's workflow equals `ocelle.workflow`. | `provenanceFindings` with `{ ...ocelle, workflow: ".github/workflows/publish.yml" }`, equal to the four complete finding lines: package, rule, actual value and expected value. | The same order is pinned, and every line is asserted in full rather than its rule alone. |
