---
triage: 043
issues: [90]
decision: mission
target: "043-single-link-action-row"
in_scope: [90, 69]
out_of_scope: [1, 7, 11, 17, 56, 57, 70, 72, 76, 86, 87, 88, 89, 91, 93]
semver: minor
spec_prompt: "Build the Ocelle console's optional compact single-link row for fictional file or equipment records (#90, triage/043-single-link-action-row.md), extending or composing ocelle-action-row while preserving the defaults and link contract from mission 012. Keep one native link and one tab stop across the full row. Present title, muted metadata, optional end-aligned plain text, shared hover, a bold current title with an inline-start rule and applicable aria-current, and an optional unread mark with a text equivalent. Verify tokenized, theme-safe spacing and stacked separation, wrapping at 320 px and enlarged text, visible focus and forced colours. Close #69 within the same mission by proving decorative slotted artwork contributes no name or image in either existing row mode, with explicit host names and descriptions preserved. Keep all list and product state with the host and use test-first browser, strict-CSP and pinned Storybook evidence."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-11-30T18:55:20Z
---

# Triage 043 — Metadata and state in a single-link action row

## Issues read

[#90](https://github.com/Ocelle-HQ/ocelle-components/issues/90) asks for a reusable Ocelle console row with a single native link, primary title, muted metadata, optional end-aligned text, current and unread states, and a narrow layout. It is open under #93, with no labels, milestone, comments or explicit GitHub blockers. Its body references #7, #69 and #70.

[#69](https://github.com/Ocelle-HQ/ocelle-components/issues/69) records that a decorative slotted SVG title leaks into the row's accessible name and exposes an image in both button and link mode. [#70](https://github.com/Ocelle-HQ/ocelle-components/issues/70) records the same measured action-row defect and a related hypothesis for three other controls. Both issues are open.

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| [#7](https://github.com/Ocelle-HQ/ocelle-components/issues/7), [PR #50](https://github.com/Ocelle-HQ/ocelle-components/pull/50), [mission 012](../specs/012-button-action-row/spec.md) | Closed prerequisite and merged mission | Existing input | Mission 012 shipped the native link and button modes, cancellation and modifier semantics, title and description precedence, current and unavailable states, and the focus and slot conventions. PR #105 closed the remaining status portion of #7. |
| [#69](https://github.com/Ocelle-HQ/ocelle-components/issues/69), [op 022 action-row measurement](../ops/022-focus-trap-details-icon-name/reviews/phase-1/notes.md#action-row-measurement-t004-opmd-acceptance-5-q2-a) | Known defect | In scope | Decorative icon naming is an explicit #90 acceptance criterion. Both existing row modes share the icon markup and naming path, so the fix and regression belong together. |
| [#70](https://github.com/Ocelle-HQ/ocelle-components/issues/70) | Multi-element follow-up | Out of scope beyond the #69 overlap | The action-row observation is covered through #69. Verify `ocelle-option`, `ocelle-tab` and `ocelle-segment` in a separate accessibility follow-up and keep #70 open for that work. |
| [#57](https://github.com/Ocelle-HQ/ocelle-components/issues/57), [PR #64](https://github.com/Ocelle-HQ/ocelle-components/pull/64), [op 022](../ops/022-focus-trap-details-icon-name/op.md) | Merged accessibility op | Existing precedent | The button fix and its review show why an `aria-hidden` wrapper alone did not remove the slotted title from the computed name. The row needs its own tests in both modes. Overlay focus changes stay outside this mission. |
| [#17](https://github.com/Ocelle-HQ/ocelle-components/issues/17), [#56](https://github.com/Ocelle-HQ/ocelle-components/issues/56), [#72](https://github.com/Ocelle-HQ/ocelle-components/issues/72) | Icon convention and related controls | Out of scope | Use the established decorative icon conventions. Button and tooltip composition and workflow node selection are separate behaviors. |
| [#93](https://github.com/Ocelle-HQ/ocelle-components/issues/93), [#1](https://github.com/Ocelle-HQ/ocelle-components/issues/1), [#11](https://github.com/Ocelle-HQ/ocelle-components/issues/11) | Console epic, library epic and release | Parent and context | The library owns the row and its isolated examples. The console owns lists, grouping, filters, counts, shortcuts and product decisions. Publishing and release changes stay outside the mission. |
| [#76](https://github.com/Ocelle-HQ/ocelle-components/issues/76), [triage 034](034-workflow-pilots.md) | Parallel Studio work | Independent | #76 can use the existing row or listbox. Both missions can start from the landed row. Reconcile shared generated Storybook inventory against the eventual landing revision. |
| [#86](https://github.com/Ocelle-HQ/ocelle-components/issues/86), [#87](https://github.com/Ocelle-HQ/ocelle-components/issues/87), [#88](https://github.com/Ocelle-HQ/ocelle-components/issues/88), [#89](https://github.com/Ocelle-HQ/ocelle-components/issues/89), [#91](https://github.com/Ocelle-HQ/ocelle-components/issues/91) | Console siblings | Out of scope | Popover, pane footer, settings dialog, grouped identifiers and chrome glyphs have separate acceptance criteria. The action row does not depend on them. |

Repository search found no open pull request implementing this row. The main revision `f44991a3` still renders the leading icon inside the control without the decorative-name treatment and documents the existing trailing slot as an icon. The current styling and grouping are already specified for existing presentations in mission 012. [Current implementation](https://github.com/Ocelle-HQ/ocelle-components/blob/f44991a3c626614aa9ff20adc5128c7112a4e699/packages/elements/src/ocelle-action-row.ts)

## Decision

**Mission, MINOR.** Add a reusable opt-in presentation for the console without changing the existing row defaults. The current row's trailing icon and selected presentation are established contracts. The new presentation needs design for plain end text, independently expressed current and unread state, and their accessible meaning. The work exceeds a defect-only op, and the related missions have already shipped or own other composition. A new element is unnecessary unless the spec and plan establish that the existing row cannot support the behavior compatibly.

## Scope

- Define a compatible contract for an isolated row built on the existing action row. The full row acts as one native link and has one visible keyboard focus target. Preserve existing button and link activation, cancellation and modifier behavior, and avoid nested actions.
- Provide title, muted metadata and optional trailing text with token-backed layout. Verify long content, a 320 px viewport and enlarged text. Show stacked separation and distinguish current and unread in light, dark and forced colours. Keep current on the native link where applicable and unread perceivable without relying on colour.
- Fix #69 with a real-browser red for titled decorative slotted SVG in button and link modes. Verify the computed name, image absence and existing explicit name and description precedence. Cover slot insertion and removal if the solution reacts to slot assignment.
- Use one or two isolated fictional examples. Verify focused interaction and native navigation, strict CSP, package and manifest contracts for any public change, plus applicable pinned visual and Axe checks. Host list composition and product state stay with the host.

## Risks and open questions

The spec and plan own the API and visual contract. Existing `trailing` icon consumers and current styles need compatibility coverage. Check the real accessibility tree because an `aria-hidden` wrapper alone did not keep the SVG title out of the name in op 022. Distinguish styled decorative marks from programmatically exposed text and preserve the existing focus ring.

## What would change this decision

If the checked specification proves that a documented composition with the existing public contract meets #90, record the smaller surface and reassess the semver impact before implementation. Split the work if a needed change reaches controls outside the action row or needs a separate consumer decision.
