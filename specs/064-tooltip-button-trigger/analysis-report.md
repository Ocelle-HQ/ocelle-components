---
analyzed_at: 2026-12-04T06:07:05Z
head: 90dfd1bb170a0573b4ac547d2871c176360ed88f
critical: 0
high: 2
medium: 1
low: 0
coverage: 100
---

## Specification Analysis Report

| ID | Category | Severity | Locations | Summary | Recommendation |
| --- | --- | --- | --- | --- | --- |
| G1 | Coverage | HIGH | [Story 2 acceptance 7 and SC-002](spec.md#user-story-2--retain-authored-descriptions-through-tooltip-changes-priority-p2), [Entry contract](contracts/tooltip-button.md#entry-and-root-ownership), [T003–T006](tasks.md#L17) | T003 assigns obsolete pending readiness to the source entries. T005 explicitly assigns the built positives for both shared and independent module graphs, but it leaves pending replacement or transfer out of its built cases. T004–T005 cover stale ownership after a contribution and a live cross-root refresh, which are different from an obsolete notification before the original target defines or renders. SC-002 requires pending and obsolete readiness in both harnesses. | Add a built tooltip-first pending-replacement or transfer case to T005 before T006. Observe the original live assignment and pending author state, change the assignment before releasing the real definition or render, and verify the real notification leaves the obsolete target author-only and only the current owner attached. Keep the same-node independent positive and existing source negative. |
| G2 | Coverage | HIGH | [Authored-root edge case](spec.md#edge-cases), [Root ownership contract](contracts/tooltip-button.md#entry-and-root-ownership), [T004–T005](tasks.md#L18), [T012–T013](tasks.md#L39) | The contract supports the actual descriptor relationship in a closed authored root that contains the tooltip, trigger and managed description. The Phase 1 relationship positive names only the open root. The Phase 2 closed-root control requires leaf focus and Escape, which can pass even if the description route incorrectly rejects all closed authored roots. | Extend the real closed-root witness in both harnesses to check the exact author elements and managed reference on the inner button, exact before/after AX description and author state through attachment and unlink. Assign it before the Phase 1 description checkpoint, and retain the separate Phase 2 closed-root focus and Escape assertions. |
| G3 | Testability | MEDIUM | [Authored IDs while visible](spec.md#edge-cases), [T004–T005 lifecycle](tasks.md#L21) | The phase can check a painted bubble with fixed author relationships and then run every authored rewrite with the bubble hidden. Neither observation proves the specified update to authored IDs while help is visibly shown. | In both T004 and T005, perform at least the nonempty authored replacement with the real bubble independently painted. Keep the same trigger and live tooltip contribution through the write, then compare the ordered actual references and AX result before dismissal. |

## Coverage Summary Table

| Requirement Key | Has Task? | Task IDs | Notes |
| --- | --- | --- | --- |
| FR-001 | Yes | T001, T002, T004, T005, T007, T009 | Both actual inner AX nodes, exact name priority and visibly rendered titled SVG. |
| FR-002 | Yes | T002, T004, T005, T007, T008, T009 | Exact supplement and real painted bubbles with independently scoped AX subtree and exposed peer. |
| FR-003 | Yes | T003–T009 | Authored semantics, precedence, ownership and reached refresh are assigned. G1–G3 identify uncovered cases within that ownership. |
| FR-004 | Yes | T011–T015, T017 | Trusted pointer and keyboard, native disablement, positive timing, busy and genuine Escape ownership. |
| FR-005 | Yes | T003–T005, T007, T008, T012, T013, T015–T017 | Independent definitions, strict CSP and anchor preservation. G2 identifies the closed-root description control needed alongside protected leaf focus. |
| FR-006 | Yes | T005, T010, T013, T016, T017 | Built CSP, reciprocal entries, PATCH documentation and both generated member descriptions. |
| SC-001 | Yes | T002, T004, T005, T006, T009 | Exact native and enclosing AX results through actual visible intervals. |
| SC-002 | Yes | T002–T009 | Same-target and cross-root ordering and exact element identities. G1–G3 identify required cases that still need explicit tests. |
| SC-003 | Yes | T011–T015, T017 | Distinct closing inputs under both modes and harnesses, real anchor help and initial, pending and shown native-disabled controls. |
| SC-004 | Yes | T003, T005, T009, T010, T016, T017 | Exact isolated entries, phase-base manifest and affected Plants, both projects and integrated hosted requirements. |

## Previously verified witnesses

- Round 1's readiness and isolated-entry controls are owned by T003, T005, T007 and T008. T002, T004 and T005 own exact element identities, title precedence, retained author order with equal text and the painted bubble's enclosing AX read with an exposed peer. They distinguish ordinary transfer, late cleanup after the new relationship and open-root resolution against a document decoy. T011–T015 retain closed-root leaf focus, real Escape ownership with and without a shown owner, immediate-follow closure, zero-open timing controls and independence of busy state. T010 and T016 hold the generated manifest and all preflight overlays with the single #27 handoff. [Round 1 verification](reviews/plan/round-1/verify-1.md)
- Round 2's independent button-first lookup, same-host button/anchor/button replacement and reached cross-root old-owner refresh are owned by T004–T009. The cross-root case begins with a real attached relationship, moves the same target, records the live slot and actual old refresh and leaves destination authors intact. Without a reached base refusal, T009 requires a corrected-path sensitivity or Mutation witness. The test path keeps the real listener and defers only delivery of the old slot event if needed. [Round 2 verification](reviews/plan/round-2/verify-1.md)
- Round 3's separate-build tooltip-first readiness is assigned to T005 before T006. The exact pending host and original tooltip survive aggregate loading. T012 and T013 own enabled anchor hover and Tab from distinct starts with actual paint and ordinary dismissal, preserving author-only references, AX description and mirror. T015 separates visibility from description eligibility. These tasks retain the native controls and the exact return to the button supplement. [Round 3 verification](reviews/plan/round-3/verify-1.md)

## Constitution alignment

Both phases place signed assertion-level red checkpoints before runtime edits. The existing red pathspec includes shared test helpers and HTML fixtures under `test/`. T002 and T003 own disjoint paths, and T004 and T005 use the shared observation contract with separate harness files. T006 integrates after all four. Phase 2 reuses the single shared test owner, separates the source and built harness edits and places T016 after the implementation that shares the tooltip JSDoc file. T016 keeps public declaration shape and records a PATCH release note while #27 retains its separate scope. The outstanding witnesses need explicit test assignments before the relevant description work so existing assertions cannot pass vacuously. [Delivery order](tasks.md#dependencies-and-delivery) · [Principle VIII](../../.specify/memory/constitution.md#viii-test-first-proven-non-vacuous-non-negotiable)

## Unmapped tasks

None. T001 and T010 pin scope and prerequisites. T006 and T014 own the signed red checkpoints. T009 and T017 own the applicable exact phase replay and independent review.

## Metrics

- 10 requirements and measurable success criteria
- 17 tasks
- 100% of requirements have at least one task
- 0 critical, 2 high, 1 medium and 0 low findings
- 0 ambiguity findings and 0 duplication findings

## Next actions

Resolve G1 and G2 in the task list before implementation. Include G3 in the Phase 1 test drafts before the canonical red. Retain the existing owners, phase split and independent build controls.
