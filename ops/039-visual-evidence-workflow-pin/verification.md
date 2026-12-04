# Verification — Scoped Visual workflow audit

- Canonical replay and the post-fold replay both report passing red/green evidence. The test-only fix for ordinary job header comments and mixed-case IDs failed before the correction.
- The focused observer and policy runs passed 169 tests at the configured timeout. Code lint, Test lint, typecheck and sign-off passed. Independent landing ran another 13 cases against the equivalent integrated preview.
- Affected Plants selected no entries for the scoped changes. The full required hosted Plants and Visual jobs remain part of the final candidate.
- The scoped checksum matches the Visual contract in main and release PR #121. On release integration, retain the scoped observer and the release PR's separately expanded required-job inventory and test fixtures.
- [PR #124 checks](https://github.com/Ocelle-HQ/ocelle-components/pull/124/checks) track the exact integrated candidate and required hosted checks.
