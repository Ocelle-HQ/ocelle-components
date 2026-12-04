# Research: Shared test data red evidence

## Decision

Use an isolated matched comparison between the candidate and a control that restores only the declared test data. Extend the existing classification and replay only when such a declaration is present.

## Rationale

Vitest's located assertion establishes where the error was reported. Importing a fixture and being adjacent to an edit establishes neither why a particular case failed nor whether it already failed. A matched comparison can establish that the otherwise unsupported assertion fails with the changed data and passes with the original data while all other test inputs remain the same.

Release red commit `1a24aa0b` changed `gates/test/fixtures/registry/ci.yml` and `gates/test/fixtures/registry/gates.json` alongside runnable tests. The registry and plants tests read both as data. Limit the initial attribution path to these two exact files. A general directory or file extension rule would also admit setup inputs such as fixture package manifests and workspace configuration. Hard-coded expectations inside runnable tests stay on the existing direct path.

The red commit already provides a stable place to keep its scope and fixture identities. The history fold preserves the relevant trees, so review can independently rediscover the historical selection without trusting a mutable phase checkout. Check the effective tracked input after setup because a correct Git object alone cannot prove what the worker receives.

Landing replays every phase against the common final head. Replacing a proven fixture between phases would make the earlier proof unverifiable at that head. First land the original version with its proof, then prove the new fixture in a separate PR starting from the landed version.

## Alternatives considered

- Broadening selection alone still cannot establish cause.
- An operator note can document a decision but cannot replace reproducible red/base/head proof.
- Restoring the whole parent loses other test-only edits. It can hide an unrelated failure and does not provide the required matched control.
- Stack-based import inference cannot distinguish an incidental dependency from the cause of the assertion.
