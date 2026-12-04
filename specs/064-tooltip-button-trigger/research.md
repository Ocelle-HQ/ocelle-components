# Research — Tooltip description and inner-button ownership

## Use the existing inner reference policy

`MovedAttributes` consumes updates and preserves a held value and mirror. A null `attributeChangedCallback` value for a consumed name leaves the held value alone. An explicit empty write clears the held name. `ocelle-button` resolves author ID references in its host tree and assigns actual elements to the native control's reflected ARIA array. It already differentiates button from link and preserves explicit naming before its fallback content policy. A contributor that writes author attributes would overwrite this source of truth or fail to remove a consumed value. Compose supplemental elements at the point the existing button applies resolved author inputs. [Moved attributes](../../packages/elements/src/control.ts) · [Button reflection](../../packages/elements/src/ocelle-button.ts)

## Keep native tooltip description behavior

The existing tooltip creates a hidden light-DOM description element with a collision-checked ID and watches native trigger attributes. It removes its own ID on unlink. Author text is applied as text. The painted top-layer bubble has a separate life and does not contribute accessible duplicate text. The button extension should use the existing tooltip-owned description element after establishing real tree identity and direct trigger ownership. The internal authority needs explicit source identity, as a stale slot update may occur after another owner establishes a replacement contribution. Prefer an internal capability shared by the two implementations over importing the other defining module, inspecting arbitrary shadow roots or widening the general custom trigger behavior. [Tooltip](../../packages/elements/src/ocelle-tooltip.ts) · [Original overlay semantics](../008-overlays/research.md)

## Measure enabled state and focus with the existing drivers

The tooltip currently uses native `:disabled`. A custom element host may not match that selector even if its inner native button is disabled. Check the approved button state through the private capability only for the supported direct trigger. Existing retargeted focus/key events and `deepActive` may already provide the right behavior. Use trusted pointer/Tab/Escape and exact inner focus observations before proposing an interaction change. Open state must precede a close assertion. Reuse the existing AX and strict-CSP fixture capture routes. [Shared scenarios](../../packages/elements/test/scenarios/tooltip.ts) · [Built harness](../../packages/elements/test/browser/tooltip.test.ts)
