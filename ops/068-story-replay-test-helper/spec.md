# Spec — Preserve historical test helpers in replay

A whole-file candidate overlay brings the helper correction and its assertions onto a historical checkout together. The configured runner needs a bounded way to keep the final witnesses and recover the helper behavior witnessed by the recorded tests-only red. The full candidate still proves its own result from committed files. [Approved triage](../../triage/068-story-replay-test-helper.md)

## User Story 1 — Verify a same-file helper correction

1. **Given** a recorded tests-only red and a base or pre-fix lane with final witnesses and the corrected helper in the same runnable TypeScript test file, **when** the configured runner processes an exact reviewed declaration, **then** only the named helper bodies come from the verified red blob and the historical lane reaches the same project, file, case and assertion identities.
2. **Given** the same candidate, **when** the runner checks the head, **then** it runs the complete ordinary selection on the committed candidate, including passing controls outside the red case list. An independently failing head case keeps the overall result blocking.
3. **Given** a declared overlay with incomplete, stale or ambiguous inputs, **when** the runner would apply it, **then** the proof is invalid and cannot be substituted by an ordinary overlay or a prior result. A setup, transform or worker error cannot count as assertion red.
4. **Given** a phase with no helper declaration, **when** the runner executes red, base, scaffold, fix and head checks, **then** it keeps its existing overlay, test selection and verdict behavior.

## Requirements

- **FR-001.** Use a committed, phase-local declaration of exact, named same-file top-level function bodies. Bind it to a recorded tests-only red label, its actual tracked test blob and fresh or validly cached stock red witness, and the committed candidate and resulting overlay blobs.
- **FR-002.** Limit composition to an eligible final runnable test path from the same red proof. Preserve the declaration headers, assertion sites, order and every byte outside the identified bodies. Reject an invalid path, stale object, unresolved label, competing scope, malformed or ambiguous declaration, or substitute that would cover an assertion site.
- **FR-003.** Apply composition only to the named base or fix lane. Keep stock red, scaffold, ordinary overlay and actual committed-head behavior. Include the effective overlay and its verification inputs in the historical cache identity and receipt. No new skip, waiver or workflow condition is introduced.
- **FR-004.** Reproduce the seven intended #29 identities with the exact independently reviewed historical overlay, and verify the complete known candidate independently. Preserve the original canonical failure receipts and #111's causal comparator, authored witness and held-input guarantees. Keep #61's Dialog failure outside this op.
