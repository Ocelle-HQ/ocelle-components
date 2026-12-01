# Feature Specification — Compact workflow node cards

**Feature branch** `044-workflow-node-presentation`
**Created** 2026-12-01
**Status** Draft
**Input** Issue #117, approved triage 044, and the Software delivery reference.

## User Scenarios & Testing

### User Story 1 — Identify and select a compact workflow step (Priority P1)

A workflow author can scan by type and choose a step from the whole face of a compact card. The host can keep the card selected while keyboard focus moves elsewhere. Reviewers retain the step details in accessible context and the host inspector.

**Independent test.** Mount detailed and compact nodes side by side. Use a pointer on the icon-side padding, then Enter and Space on the same node. Inspect the accessible name and description, the selected and focused styles, and the event detail before and after a rename.

1. **Given** a compact card with a host icon, type or provider label and title, **when** it renders, **then** the icon sits in a small tinted square, the label appears above the title, and one native button covers the whole face.
2. **Given** a keyboard user moves between compact cards, **when** the host retains selection on the previous card, **then** the selected outline and current keyboard focus are distinguishable. Waiting and validation cues remain readable.
3. **Given** a host renames a step while retaining its ID, **when** a person chooses it again, **then** the event carries the original ID, the button announces the new title, and the same host role and outcome metadata is available.
4. **Given** a host uses the detailed mode or omits presentation, **when** the node renders, **then** it shows the existing detailed presentation and behavior.
5. **Given** the compact card's optional inputs are varied independently, **when** it renders, **then** a blank label falls back to the supplied kind, an absent label and kind leave no type text, an absent or unsupported icon leaves no icon square, and an available icon with an absent or unsupported tint uses a neutral library tint.

### Edge Cases

- A missing or unsupported decorative icon leaves the full card selectable. Blank optional text leaves no empty label line, and a neutral icon tint keeps the optional icon discernible.
- Long titles and type labels wrap in a constrained card. The full title remains accessible and the effective target meets the repository minimum.
- Host-provided naming and description context, explicit tab order and dynamic state updates work in either presentation. Multiple simultaneous states remain understandable in forced colors.

## Requirements

### Functional Requirements

- **FR-001.** Offer an opt-in compact presentation. Preserve the existing detailed default and its current public behavior.
- **FR-002.** Present the supported leading icon in a softly tinted square, a smaller uppercase type or provider label above the prominent full step title. Use the host label when nonblank. Otherwise show the supplied nonblank kind in the same position, or omit the type line when both are blank or absent. Present type with text as well as color.
- **FR-003.** Accept host-supplied decorative artwork, type or provider text and an optional token-backed icon tint. Omit the icon square when the icon is absent or unsupported. Use a neutral library tint for a provided, supported icon when its tint is absent or unsupported. The five-card Storybook specimen uses a distinct icon and token-based tint for each of Trigger, Integration, Governance, Execution and State.
- **FR-004.** Use one native selection action across the compact face. Pointer, Enter and Space each produce one existing selection request with the stable step ID. Host focus, accepted selection and data updates keep their documented behavior.
- **FR-005.** Preserve the full title as the action name with existing host naming context. Keep kind, role, outcomes, status and relevant state text available in the accessible description and keep host-supplied data available to its inspector.
- **FR-006.** Show a full-card selected accent and a distinct visible keyboard focus indicator. Keep waiting and invalid information identifiable in light, dark and forced colors. Keep decorative content out of the action name and tab order.
- **FR-007.** Support long labels and narrow widths with a target meeting the library minimum. Keep the compact face and its focus indicator usable at supported widths.
- **FR-008.** Ship one standalone Storybook specimen with Feature request (Trigger), Plan feature (Integration), Ratify plan (Governance), Implement changes (Execution) and Complete (State). Each card displays its type text, title and its distinct icon and token-based tint. Add light and dark pinned visual evidence and exercise real pointer and keyboard selection, accessible context, target geometry and strict CSP.

### Key Entities

- **Workflow step** — Stable ID and host-owned title, kind, role, outcomes and state.
- **Compact presentation** — Optional visual mode, icon, tint and displayed type or provider label.

## Success Criteria

- **SC-001.** The five named reference cards visibly show their matching Trigger, Integration, Governance, Execution and State type text above the title. Each card has an icon and token-based tint distinct from those of the other four cards and exposes exactly one named action.
- **SC-002.** Real pointer activation across the card face and Enter or Space each produce one request for the same stable step ID before and after a rename.
- **SC-003.** Light, dark, and forced-colors checks distinguish selected and focused instances and report waiting and invalid states.
- **SC-004.** At narrow width, a long-title card meets the project minimum in both target dimensions and exposes its full title and supporting context.
- **SC-005.** The standalone Storybook specimen renders all five types and matches its pinned light and dark captures, including the visible type labels, icons and tints. Existing detailed coverage and applicable gates pass.

## Assumptions

- The library’s icon and semantic color conventions define the supported visual inputs. An inspector remains a host composition.
- Issue #118 owns the first combined Software delivery canvas. This mission delivers the prerequisite node and its independent example.
