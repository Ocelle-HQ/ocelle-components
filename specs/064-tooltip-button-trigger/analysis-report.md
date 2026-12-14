---
analyzed_at: 2026-12-04T06:11:54Z
head: b27eb67f0be7572369f8b5a9756c62e4a50c21be
critical: 0
high: 0
medium: 0
low: 0
coverage: 100
---

## Specification Analysis Report

No open findings. The corrected tasks resolve G1–G3 before the Phase 1 test-only checkpoint.

| Prior ID | Status | Verified task coverage |
| --- | --- | --- |
| G1 | Resolved | T005 requires a real built tooltip-first replacement before the button definition loads. The original unresolved trigger is the live first assignment and remains connected with its own author nodes after replacement. After actual definition and render, the former target has its exact author-only references, AX description and mirror. Only the current target receives the tooltip contribution. T006 integrates the test. The source negative and separate-build same-node positives retain their scope. [T003–T006](tasks.md#L17) · [Readiness contract](contracts/tooltip-button.md#entry-and-root-ownership) |
| G2 | Resolved | T004 and T005 require a held closed authored shadow root in both real harnesses. The tooltip, the direct trigger, the author nodes and the managed element share that root. Before attachment, while attached and after unlink, the tests compare the actual native button, exact ordered elements, AX name and description and applicable author state. The Phase 2 closed-root leaf-focus and Escape controls remain separate. The open-root decoy and the reached cross-root refusal also remain separate. [Phase 1 ownership cases](tasks.md#L21) · [Root contract](contracts/tooltip-button.md#entry-and-root-ownership) |
| G3 | Resolved | T004 and T005 require an independently painted bubble before the nonempty authored rewrite. Before dismissal, the same assigned host, native button and managed descriptor stay connected. The test checks the replacement author objects in order followed by that same contribution, with the exact new AX description and mirror. [Phase 1 ownership cases](tasks.md#L21) · [Authored-state requirement](spec.md#edge-cases) |

## Coverage Summary Table

| Requirement Key | Has Task? | Task IDs | Notes |
| --- | --- | --- | --- |
| FR-001 | Yes | T001, T002, T004, T005, T007, T009 | Both actual inner AX nodes, exact name priority and visibly rendered titled SVG. |
| FR-002 | Yes | T002, T004, T005, T007, T008, T009 | Exact supplement and real painted bubbles with independently scoped AX subtree and exposed peer. |
| FR-003 | Yes | T003–T009 | Authored rewrites while painted, title precedence, obsolete readiness and exact ownership. |
| FR-004 | Yes | T011–T015, T017 | Trusted pointer and keyboard, native disablement, positive timing, busy and genuine Escape ownership. |
| FR-005 | Yes | T003–T005, T007, T008, T012, T013, T015–T017 | Independent definitions, closed-root references, strict CSP and enabled-anchor preservation. |
| FR-006 | Yes | T005, T010, T013, T016, T017 | Built CSP, reciprocal entries, PATCH documentation and both generated member descriptions. |
| SC-001 | Yes | T002, T004, T005, T006, T009 | Exact native and enclosing AX results through actual visible intervals. |
| SC-002 | Yes | T002–T009 | Exact element identities, reached same-target and cross-root ordering, stale readiness and visible authored rewrites. |
| SC-003 | Yes | T011–T015, T017 | Distinct closing inputs under both modes and harnesses, real anchor help and initial, pending and shown native-disabled controls. |
| SC-004 | Yes | T003, T005, T009, T010, T016, T017 | Exact isolated entries, phase-base manifest and affected Plants, both projects and integrated hosted requirements. |

## Previously verified witnesses

- Round 1's readiness and isolated-entry controls are owned by T003, T005, T007 and T008. T002, T004 and T005 own exact element identities, title precedence, retained author order with equal text and the painted bubble's enclosing AX read with an exposed peer. They distinguish ordinary transfer, late cleanup after the new relationship and open-root resolution against a document decoy. T011–T015 retain closed-root leaf focus, real Escape ownership with and without a shown owner, immediate-follow closure, zero-open timing controls and independence of busy state. T010 and T016 hold the generated manifest and all preflight overlays with the single #27 handoff. [Round 1 verification](reviews/plan/round-1/verify-1.md)
- Round 2's independent button-first lookup, same-host button/anchor/button replacement and reached cross-root old-owner refresh are owned by T004–T009. The cross-root case begins with a real attached relationship, moves the same target, records the live slot and actual old refresh and leaves destination authors intact. Without a reached base refusal, T009 requires a corrected-path sensitivity or Mutation witness. The test path keeps the real listener and defers only delivery of the old slot event if needed. [Round 2 verification](reviews/plan/round-2/verify-1.md)
- Round 3's separate-build tooltip-first readiness is assigned to T005 before T006. The exact pending host and original tooltip survive aggregate loading. T012 and T013 own enabled anchor hover and Tab from distinct starts with actual paint and ordinary dismissal, preserving author-only references, AX description and mirror. T015 separates visibility from description eligibility. These tasks retain the native controls and the exact return to the button supplement. [Round 3 verification](reviews/plan/round-3/verify-1.md)

## Constitution alignment

Both phases place signed assertion-level red checkpoints before runtime edits. The existing red pathspec includes shared test helpers and HTML fixtures under `test/`. T002 and T003 own disjoint paths, and T004 and T005 use the shared observation contract with separate harness files. T006 integrates after all four. Phase 2 reuses the single shared test owner, separates the source and built harness edits and places T016 after the implementation that shares the tooltip JSDoc file. T016 keeps public declaration shape and records a PATCH release note while #27 retains its separate scope. The corrected witnesses enter through the existing test owners before T006. Both phases require reached assertion evidence and retain already-working preservation controls. This analysis verifies task coverage and ordering. Browser observations and canonical evidence remain implementation work. [Delivery order](tasks.md#dependencies-and-delivery) · [Principle VIII](../../.specify/memory/constitution.md#viii-test-first-proven-non-vacuous-non-negotiable)

## Unmapped tasks

None. T001 and T010 pin scope and prerequisites. T006 and T014 own the signed red checkpoints. T009 and T017 own the applicable exact phase replay and independent review.

## Metrics

- 10 requirements and measurable success criteria
- 17 tasks
- 100% of requirements have at least one task
- 0 critical, high, medium or low findings
- 0 ambiguity findings and 0 duplication findings

## Next actions

Proceed to the Phase 1 baseline and tests-only drafts through the recorded owners. Keep both phases subject to exact canonical replay and independent review.
