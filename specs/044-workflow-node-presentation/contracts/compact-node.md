# Compact workflow node contract

## Presentation inputs

All four new properties accept `string | null` and default to `null` when omitted. `null` clears the input. Unsupported strings remain valid input and use the effective fallbacks below.

| Property | HTML attribute | Effective value | Reflection |
| --- | --- | --- | --- |
| `presentation` | `presentation` | Only `compact` opts in. `detailed`, absent, blank and other values render the detailed presentation. | Property writes reflect the supplied string. Clearing removes the attribute. An untouched node keeps the attribute absent. |
| `typeLabel` | `type-label` | Trim surrounding whitespace for display. If the result is blank or absent, use nonblank `kind`. Omit the line if neither supplies text. | Attributes supply the property. Property writes do not reflect. |
| `icon` | `icon` | Use an exact name in the existing icon registry. Omit the square for an absent, blank or unrecognized name. | Attributes supply the property. Property writes do not reflect. |
| `iconTint` | `icon-tint` | Accept `neutral`, `accent`, `info`, `success` and `warning`. Use `neutral` for a supported icon with an absent, blank or unrecognized tint. Tint has no painted effect when the square is absent. | Attributes supply the property. Property writes do not reflect. |

Use the same effective presentation from direct attributes and programmatic property assignment. The standalone `@ocelle/elements/ocelle-workflow-node.js` entry continues to register only the node. A valid icon uses the shared decorative SVG renderer and the registry’s direction treatment, including mirroring its designated shapes in RTL. The SVG has no separate action, tab stop or accessible name and introduces no custom element registration or resource request.

## Native action and accessible context

The compact native button paints the entire face, including its border and padding. It is the same native action throughout one mount in either presentation. Changing mode in either direction or changing the compact inputs preserves element identity, deep focus, programmatic focus and effective host-managed `selectionTabIndex`. It does not emit a selection request. A pointer selection or Enter or Space still emits one `ocelle-workflow-node-select` with `{ nodeId }`. Accepted selection and step data remain host-owned.

The full visible title starts the computed action name, followed by the existing host naming context. The compact computed description contains kind, any explicitly supplied distinct type or provider wording, role, outcomes in host order, the current Selected, Waiting and Invalid states, current eligible slotted status and existing host description references in that order. Omit blank status and content excluded by the host through `hidden`, CSS visibility or `aria-hidden`, including inaccessible nested content. The node’s own compact presentation hiding the detailed block does not make otherwise eligible status unavailable. Preserve the existing detailed description and slot behavior.

A selected boundary and separate inset keyboard focus indicator remain visible together. Waiting and Invalid are independent textual cues with corresponding descriptions. Long labels wrap and remain fully available to the action and host inspector.
