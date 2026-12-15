# Feature Specification: Single-link action row

**Feature branch** `043-single-link-action-row`

**Created** 2026-11-30

**Input** Issues #90 and #69, as scoped in [triage 043](../../triage/043-single-link-action-row.md).

## User Scenarios & Testing

### User Story 1 — Hear one accurate action name (P1)

A person using a screen reader can identify and activate a row whose decorative artwork includes its own title.

**Independent test** Slot a titled decorative icon into existing button and link rows. Examine the accessibility tree and activate each row using its native keyboard gesture.

1. **Given** a button or link row titled “Open project”, **when** a decorative icon titled “Folder” is inserted, **then** the row exposes one control named “Open project” and no accessible image for the ornament.
2. **Given** a row with host name and description references, a host label, a row label and supporting text, **when** the host changes the overrides or explicitly clears them with blank values, **then** the effective name and description update in the order defined in FR-002. Omitting or removing a moved host attribute leaves the stored override in effect. References resolve in the host's own tree.
3. **Given** a row named from its visible title, **when** the title changes or the icon is replaced or removed, **then** the accessible name still matches the visible title and native keyboard activation still works.
4. **Given** a button or link row with the single-character visible title “S”, **when** a titled decorative icon is inserted and then removed, **then** the control remains named “S”, exposes no decorative image and passes the name-related accessibility checks.

### User Story 2 — Scan and open a record (P1)

A person reviewing fictional file or equipment records can read each title, its supporting metadata, and current or unread state. The entire row opens the record through one native link.

**Independent test** Render a pair of available records with valid destinations and different amounts of text and state. Tab through them, activate through keyboard and pointer, and check the same rows at 320 CSS pixels and with 200% text.

1. **Given** an available record with a valid host-supplied destination, **when** a person tabs to it and presses Enter, or clicks its title, metadata or trailing text, **then** the one native link activates the same destination once per gesture. The browser keeps its native modifier and middle-click behavior.
2. **Given** fictional file records with varying supporting text, **when** they are viewed with room on one line, **then** the title is visually primary, metadata is muted, and optional trailing text aligns to the inline end. Missing optional text leaves no gap.
3. **Given** a current and unread record with a host description override, **when** it is focused and the host changes or removes the unread text, **then** the effective description and current state persist, the announced unread status and visible mark update accordingly, and focus stays on the link.
4. **Given** a pair of available records with short or long titles, metadata and trailing text, **when** stacked at 320 CSS pixels or viewed with 200% text, **then** text wraps without collisions or horizontal overflow. Token-based padding, hairline separation and the focus outline stay visible, and the effective link target meets the minimum size in both axes.
5. **Given** an available current record with metadata and trailing text, **when** hovered or focused, **then** the inline-start current rule remains distinct and only the title receives bold current emphasis. Pointer hover uses the shared tint in light and dark and a distinguishable system-color cue in forced colors. Keyboard focus has its own visible indicator, and any unread marker remains distinguishable during hover and focus.
6. **Given** an opted-in row with a valid destination, **when** it becomes busy, unavailable or both, **then** busy alone preserves navigation, while unavailable preserves its focusable link role with disabled semantics and suppresses navigation and activation. A row without a valid destination retains the existing button presentation and behavior.
7. **Given** a focused record whose only description comes from its tooltip title, **when** the host enables, changes and clears unread, **then** the title description stays available alongside any unread text. The native tooltip, accessible name and focus are unchanged.

### Edge Cases

- Title, metadata and trailing text can wrap independently. Empty optional content takes no space and introduces no accessible description.
- Unread status may change or be removed while the row is focused. The description selected by the existing precedence rules stays available.
- Host overrides work with and without decorative artwork. Existing defaults, other presentations and native activation behavior remain compatible.
- Each example uses a host-provided destination, state and text. The host owns list composition, filtering, grouping and product state.

## Requirements

### Functional Requirements

- **FR-001** Decorative artwork in the leading and trailing slots MUST stay out of the accessible name and accessibility tree in both existing row modes. The visible title supplies the fallback name.
- **FR-002** As content and host attributes change, the control MUST choose its accessible name from resolved host naming references first, then the host accessible label, then the row label, and finally the visible title. Host description references take precedence over the slot-derived description. A blank or whitespace-only value explicitly clears a moved host name, description or title override and restores the applicable fallback. Omitting or removing a moved attribute leaves the stored value in effect. When references and slots yield no description, preserve the native tooltip-title fallback when it is eligible as a description. Native activation, row defaults and other layouts MUST remain compatible.
- **FR-003** With opt-in presentation and an available, valid host-supplied destination, the record MUST expose exactly one native link and tab stop, with a pointer target spanning the row. Preserve event cancellation, keyboard and native browser modifier behavior. Busy alone does not block activation. Unavailable links stay focusable with disabled semantics and suppress activation and navigation, including when busy. Missing or invalid destinations retain the existing button presentation and behavior.
- **FR-004** The record presentation MUST offer primary title, muted optional metadata and optional end-aligned plain text, with predictable wrapping and no collisions or horizontal overflow at 320 CSS pixels or 200% text.
- **FR-005** The current record MUST identify the current destination to assistive technology where applicable and display an ochre inline-start rule with bold emphasis on the title alone. Metadata and trailing text retain their distinct styles. The current rule remains visible on hover.
- **FR-006** The optional unread ornament MUST have an equivalent host-supplied text description, be independent of current state and update without changing focus. The unread text and the effective description selected by FR-002, including an eligible tooltip-title fallback, MUST both be available when supplied, without affecting the accessible name or native tooltip. Removing unread status removes its text and mark while preserving that description.
- **FR-007** Token-based padding, hairline separation, shared hover tint on available records and visible focus MUST work in light and dark. Hover, current, unread and focus remain distinguishable in forced colors. The effective primary link target MUST meet the library's minimum target-size token in both axes.
- **FR-008** Isolated Storybook examples MUST exercise the real row using fictional records and show default, current-only, unread-only and combined current-unread states, each with a committed pinned visual baseline in both themes. The same row MUST operate under the library's strict content security policy.

### Key Entities

- **Record row** — a link destination, title and optional supporting text supplied by the host.
- **Record state** — independently controlled current destination and unread status with localized text.
- **Decorative artwork** — optional ornament without naming or interaction semantics.

## Success Criteria

- **SC-001** Button and link accessibility checks report exactly one correctly named primary control each, preserving their descriptions, with zero accessible images contributed by decorative slots.
- **SC-002** For each available record example with a valid destination, Tab reaches the native link once, Enter activates it once and an ordinary pointer click anywhere on the row activates the same destination. An unavailable link receives focus and performs zero activations or navigations.
- **SC-003** Current and unread can be present together and can change independently. In each supported color mode, unread is perceivable alongside the effective description, including an explicit host description or eligible tooltip title. Changing or removing unread on a focused row preserves that description, the accessible name and focus.
- **SC-004** At 320 CSS pixels and at 200% text, title, metadata and trailing content fit without overlap or horizontal overflow, the focused row has a visible outline, and the effective link target meets the minimum size in both axes.
- **SC-005** Built default, current-only, unread-only and combined examples use fictional data, match their pinned light and dark visual baselines, and pass focused accessibility and strict policy checks.
