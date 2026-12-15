---
check: 2
verdict: clean
---

# Spec check 2

| ID | Severity | Where | Finding | Fix |
| --- | --- | --- | --- | --- |

## Earlier findings

- **SPEC-1-01 resolved.** Story 2 and FR-003 distinguish a nonempty authored rewrite, raw removal of the already consumed attribute, and a separate explicit empty-value clear. They require the correct authored order, the tooltip's single contribution and the appropriate mirror behavior. That matches the control's existing rules for a null attribute observation and an empty value. The test cases can distinguish overwriting the authored descriptors from augmenting them. [Story 2](../../spec.md#user-story-2--retain-authored-descriptions-through-tooltip-changes-priority-p2) · [Moved attributes](../../../../packages/elements/src/control.ts#L90)
- **SPEC-1-02 resolved.** Story 2 and SC-002 require inspection of the actual inner button's obsolete relationship and stored tooltip ID as well as its exact live accessibility text. Reattachment uses the same button in its original authored tree. Replacement requires both the former and new controls to be observed, and same-tree transfer distinguishes the previous and new tooltip contributions. The existing button resolves authored IDs in its own document or shadow root and applies element references on the inner control. The specification preserves that shadow-boundary rule. [Story 2](../../spec.md#user-story-2--retain-authored-descriptions-through-tooltip-changes-priority-p2) · [ID resolution](../../../../packages/elements/src/control.ts#L176) · [Inner reflection](../../../../packages/elements/src/ocelle-button.ts#L643)
- **SPEC-1-03 resolved.** Story 3 and SC-003 give pointer departure, focus departure and Escape independent shown starting states. They specify when the other opening signal is absent, verify actual inner focus and require separate initially disabled and shown-to-disabled cases with normal re-entry after re-enabling. Those checks can expose the custom trigger defect while retaining the native tooltip contract. The two existing harnesses provide actual browser input and accessibility observations, and the built fixture asserts its strict-CSP record. [Story 3](../../spec.md#user-story-3--use-the-icon-only-trigger-with-pointer-and-keyboard-priority-p3) · [Native disable control](../../../../packages/elements/test/scenarios/tooltip.ts#L1064) · [Source harness](../../../../packages/elements/test/tooltip.test.ts#L26) · [Built harness](../../../../packages/elements/test/browser/tooltip.test.ts#L33)
- **SPEC-1-04 resolved.** The consumer need names existing Kitty Desktop and Kitty Dashboard requirements and describes the combination as work requested in #56. [Consumer need](../../spec.md#consumer-need)

Both modes, accessibility ownership and the README deliverable remain within approved triage 064. The spec preserves the public surface and supported browser floor, leaves the implementation mechanism open and requires observable acceptance in both harnesses. No operator decision is needed. [Triage](../../../../triage/064-tooltip-button-trigger.md#scope)
