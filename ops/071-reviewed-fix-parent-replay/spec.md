# Spec — Ordinary reviewed fix-parent replay

## User Story 1

As a reviewer of ordinary story evidence, I can independently reproduce one exact conflict resolution for a fix-parent replay so the original negative assertion still runs against the intended historical implementation and the committed candidate is checked separately.

### Acceptance scenarios

1. Given the pinned actual main, an ordinary signed historical red producer and a conflicted fix parent, when stock replay runs without a resolution declaration, it emits the same conflict refusal as today.
2. Given the same tested fixture and a committed declaration with exact independently reviewable resolution inputs, when stock replay runs, the original producer, the base and the projected fix parent reach their exact red assertions and the committed HEAD completes green. The receipt names the admitted pair and complete resolved snapshot. All replay lanes run cold.
3. Given a changed or uncommitted declaration, stale or unrelated pair, changed stage or replacement, unexpected conflict path, wrong resulting tree, or redundant entry, stock replay refuses the proof. A failed setup, lost test, unrelated assertion or failed HEAD remains blocking.

## Requirements

- Use the existing configured story CLI and unique exact-main merge base, with no external merge driver, history graft or replacement reference. Preserve existing behavior for phases without the declaration.
- Admit only the original full IDs of fix parents derived from verified test-only producer records against the validated current upstream. Reject a declaration for the phase base, scaffold, producer or committed HEAD. Reject a declaration when the pair merges cleanly or is already based on that main.
- Match the raw Git return class, complete conflict paths and all ordered modes and blob stages. Read only bounded regular committed replacement bytes for exact literal conflicted paths. Require the exact reconstructed tree and equality beyond those paths. Reject unsupported modes, paths and archive shapes. Apply each declared entry once and reject unused entries.
- Keep the original assertion and changed-line qualification rules, materialized historical implementation, genuine negative outcomes, full selected files and independent committed HEAD. The refreshed receipt binds its exact snapshot, resolution and current effective sources. A declared replay cannot reuse or publish cache evidence.
- The manifest is untrusted replay input. It cannot certify its author, approve its own contents, authorize a projection or override gate requirements. Independent review determines whether the exact replacement preserves the real pre-fix behavior and approved scope.

## Out of scope

Historical #111 manifests and causal replay changes, #61 legacy proof and cache reconciliation, helper composition changes, general conflict automation, package public API and CI workflow changes.
