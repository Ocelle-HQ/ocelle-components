# Verification for the CI check inventory and Plants verdict

The ordinary Plants verdict checks the live required-check table against the gate registry and CI workflow. The accepted inventory supports escaped cells, inline comments, visible GitHub table syntax and optional outer pipes. Structural drift, duplicate or hidden rows, missing input and unreadable inputs retain their explicit findings or tool errors.

Independent phase and landing reviews approved the corrected parser and integration. The native focused tests covered 33 integration and 111 Unit cases. All 67 targeted parser mutants were killed. The final canonical replay preserves the recorded phase and follow-up assertion sets and passes with main at the selection names merge. The Git merge merged all source and tests normally. A process-scoped merge attribute preserved both generated run index entries in the one historical overlay with a catalog conflict. [Final phase review](reviews/phase-1/round-7.md) · [Landing review](reviews/landing/round-2.md) · [Final replay](reviews/phase-1/tdd-check.json)

The final hosted run must match the published PR head, current main and exact tested merge revision. [PR checks](https://github.com/Ocelle-HQ/ocelle-components/pull/131/checks)
