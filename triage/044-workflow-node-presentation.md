---
triage: 044
issues: [117]
decision: mission
target: "workflow-node-presentation"
in_scope: [117]
out_of_scope: [1, 7, 17, 72, 73, 76, 92, 95, 118]
semver: minor
spec_prompt: "From issue #117 and triage/044-workflow-node-presentation.md, add an opt-in compact presentation to ocelle-workflow-node with a host-supplied icon and type or provider label, token-based icon tints, a full-card native selection action, and a distinct selected outline and keyboard focus. Preserve the existing detailed presentation and node selection, metadata, accessibility and host ownership contracts. Prove Trigger, Integration, Governance, Execution and State in a standalone Storybook specimen using the five named Software delivery steps, with long-title, pointer, keyboard, stable identity, effective target, contrast, forced-colours, strict-CSP and pinned light and dark evidence. Keep canvas integration and combined Software delivery proof in #118."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-01T18:26:45Z
---

# Triage 044 — Compact typed workflow node cards (#117)

## Issues read

- The open issue #117 supplies visual acceptance from the Software delivery reference. It asks for a wide, compact selectable face with a tinted leading icon, an uppercase type or provider label above the step title, and separate selected and keyboard focus treatments. The issue has no comments, labels, milestone, sub-issues or linked implementation PR found in the repository search. [#117](https://github.com/Ocelle-HQ/ocelle-components/issues/117)
- #72 delivered the controlled node and its existing detailed presentation. #73 delivered the canvas. #118 explicitly consumes the new cards for its final combined proof and says its canvas work can start in parallel. #76 covers the fictional authoring, run inspection and catalog compositions. [#72](https://github.com/Ocelle-HQ/ocelle-components/issues/72) · [#73](https://github.com/Ocelle-HQ/ocelle-components/issues/73) · [#118](https://github.com/Ocelle-HQ/ocelle-components/issues/118) · [#76](https://github.com/Ocelle-HQ/ocelle-components/issues/76)
- #117 names #92 as its tracking epic. The epic defines a host-owned boundary for domain behavior and points to #76 for the earlier composition delivery order. The library epic sets the native, framework-free and strict-CSP conventions. [#92](https://github.com/Ocelle-HQ/ocelle-components/issues/92) · [#1](https://github.com/Ocelle-HQ/ocelle-components/issues/1)

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #117 | Node presentation follow-up | In scope | Supplies an opt-in card presentation and standalone component evidence. |
| #72 / Mission 027 / PR #81 | Landed selectable workflow node | Available prerequisite, out of scope | Owns the existing detailed default, stable identity, single native selection request, host-managed tab order, metadata and accessibility context. Those behaviors are compatibility requirements here. [Contract](../specs/027-workflow-node/contracts/workflow-node.md) |
| #73 / Mission 029 / PR #94 | Landed canvas | Available precedent, out of scope | Consumes the node's identity and native selection contract. Canvas graph data, layout, wiring, viewport and keyboard navigation retain their existing owner. |
| #118 | Canvas presentation follow-up | Out of scope, final integration depends on #117 | Its grid, directional routing, zoom controls and combined Software delivery example are independent work. Its final proof consumes this mission's compact node. |
| #76 | Studio composition stories | Out of scope | Owns the fictional editor-shaped journeys. The standalone node proof can be delivered independently. |
| #95 | Canvas clipping follow-up | Out of scope | Owns custom host clipping in the canvas. This mission measures the node in its standalone supported widths. |
| #7 and #17 | Landed action, status and icon conventions | Precedent, out of scope | Reuse the native control, status and decorative icon conventions and existing visual tokens. |
| #92 and #1 | Tracking epics | Out of scope | Their architecture and quality constraints apply. Other components, host products and release coordination retain their own scope. |

## Decision

**Mission, MINOR.** An opt-in presentation and host-supplied icon and type data extend the public contract of an existing element. The new whole-card control needs design and accessibility review while preserving the original focus, naming and selection behavior. The compact node is independently usable and testable, so it warrants its own mission and can precede #118's final combined verification. The landed detailed node does not satisfy this new presentation, and no active work was found that already owns it.

## Scope

- Add an opt-in compact layout to `ocelle-workflow-node`. Keep the detailed layout as the default. Use original Ocelle component styling and tokens to implement the reference's wide card, tinted square icon, smaller uppercase type or provider label and prominent step title.
- Support icon and label inputs from the host. Demonstrate Trigger, Integration, Governance, Execution and State with distinct host-supplied icons and token-based tints. The visible label identifies the type. All meaningful state remains distinguishable when themes or forced colours change.
- Make the whole compact card one native selection target. Prove equivalent pointer and keyboard activation through the current selection event, stable identity after rename, host-owned data and state, and preserved programmatic focus and tab-order behavior. Keep the title and relevant context accessible. Treat the icon as illustrative within the selection action and keep it free of extra tab stops.
- Keep role and outcomes available as host-owned inspector metadata, with their accessible context retained on the node. Deliver the standalone Storybook example with Feature request, Plan feature, Ratify plan, Implement changes and Complete. Measure effective target dimensions, visible focus, the selected outline and the handling of long titles. Cover light, dark and forced colours, including coexisting selected, focused, waiting and validation states.
- Follow the component, token, test-first, manifest, strict-CSP and required gate conventions. Include pinned light and dark baselines and update affected Storybook inventories against the measured result.

## Risks and open questions

- Specification should choose the smallest additive presentation and host icon and label API, including defaults and missing-data behavior. Review the existing `kind` and icon slot conventions before introducing another field or token. Preserve the existing detailed contract for consumers that do not opt in.
- Plan should specify effective whole-card hit bounds, visible focus under forced colours and accessible context when visible metadata moves out of the card face. Verify long titles in constrained widths and distinguish focus from selection and run or validation cues.
- There is no blocking product question or external dependency for this mission. Coordinate the agreed node mode and data contract with #118 before its combined fixture is verified.

## What would change this decision

A required joint release with the canvas, a breaking change to the landed selection or metadata contract, or a request to add editor behavior would require a new scope decision.
