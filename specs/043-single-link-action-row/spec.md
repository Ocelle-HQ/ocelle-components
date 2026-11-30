# Feature Specification: Single-link action row

**Feature branch** `043-single-link-action-row`

**Created** 2026-11-30

**Input** Issues #90 and #69, as scoped in [triage 043](../../triage/043-single-link-action-row.md).

## User Scenarios & Testing

### User Story 1 — Hear one accurate action name (P1)

A person using a screen reader can identify and activate a row whose decorative artwork includes its own title.

**Independent test** Slot a titled decorative icon into existing button and link rows. Examine the accessibility tree and activate each row using its native keyboard gesture.

1. A row titled “Open project” with an icon titled “Folder” exposes one control named “Open project” and no accessible image for the ornament.
2. A host-supplied accessible name continues to override the visible-title fallback. Host and row-supplied descriptions remain available separately and their references continue to resolve in the owning tree.
3. Changing or removing the icon, title, or host name preserves the current naming contract. Rows with no decorative artwork keep their existing behavior.

### User Story 2 — Scan and open a record (P1)

A person reviewing fictional file or equipment records can read each title, its supporting metadata, and current or unread state. The entire row opens the record through one native link.

**Independent test** Render a pair of rows with different amounts of text and state. Tab through them, activate through keyboard and pointer, and check the same rows at 320 CSS pixels and with 200% text.

1. Each row has one native link and one tab stop. Clicking the title, metadata, or trailing text activates the same destination once. Keyboard, modifier keys and native link behavior are preserved.
2. The title is visually primary. Supporting metadata is muted and text near the inline end aligns there when space permits. The row still works when either optional text is absent.
3. The current record has an ochre inline-start rule and bold title. Assistive technology can identify the current destination. An independent unread marker uses ochre and has a host-supplied text equivalent. A row can be both current and unread.
4. Stacked rows have token-based padding and a hairline separator. Long text wraps without concealing the title, trailing text or focus indicator, including at a 320 CSS pixel viewport and with text enlarged to 200%.
5. Hover, current state, unread status and keyboard focus are legible in light, dark and forced colors. Host changes to current and unread state are reflected without moving focus.

### Edge Cases

- Title, metadata and trailing text can wrap independently. Empty optional content takes no space and introduces no accessible description.
- Unread text may change or be removed while the row is focused. Existing descriptions stay available.
- Host naming and description overrides work with and without decorative artwork. Existing button, link, busy and unavailable behavior remain compatible.
- Each example uses a host-provided destination, state and text. The host owns list composition, filtering, grouping and product state.

## Requirements

### Functional Requirements

- **FR-001** Decorative artwork in the leading and trailing slots MUST stay out of the accessible name and accessibility tree in both existing row modes. The visible title supplies the fallback name.
- **FR-002** Existing host naming precedence, accessible descriptions and native activation MUST keep working as content and host attributes change. Existing row defaults and other layouts MUST remain compatible.
- **FR-003** An opt-in record presentation MUST expose exactly one native link and tab stop, with a pointer target spanning the row and native link activation preserved.
- **FR-004** The record presentation MUST offer primary title, muted optional metadata and optional end-aligned plain text, with predictable wrapping and no collisions or horizontal overflow at 320 CSS pixels or 200% text.
- **FR-005** The current record MUST have a bold title and an ochre inline-start rule and identify the current destination to assistive technology where applicable.
- **FR-006** The optional unread ornament MUST have an equivalent text description, be independent of current state and update without changing focus. The host supplies the state and description.
- **FR-007** Token-based padding, hairline separation, hover and visible focus MUST work in light, dark and forced colors.
- **FR-008** Isolated Storybook examples MUST use fictional records and exercise the real row. The same row MUST operate under the library's strict content security policy.

### Key Entities

- **Record row** — a link destination, title and optional supporting text supplied by the host.
- **Record state** — independently controlled current destination and unread status with localized text.
- **Decorative artwork** — optional ornament without naming or interaction semantics.

## Success Criteria

- **SC-001** Button and link accessibility checks report exactly one correctly named primary control each, preserving their descriptions, with zero accessible images contributed by decorative slots.
- **SC-002** For each record example, Tab reaches the row once, Enter activates the link once, and pointer input anywhere on the row activates the same destination.
- **SC-003** Current and unread can be present together and can change independently. Their programmatic meaning remains available in each supported color mode.
- **SC-004** At 320 CSS pixels and at 200% text, title, metadata and trailing content fit without overlap or horizontal overflow and the focused row has a visible outline.
- **SC-005** Built light and dark examples use fictional data and pass focused accessibility and strict policy checks.
