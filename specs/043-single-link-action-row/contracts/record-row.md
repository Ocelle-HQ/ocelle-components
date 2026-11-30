# Record action row contract

- Set `layout="record"` on the existing `ocelle-action-row` with a valid `href`. Normal row and card layouts keep their current behavior. A missing or invalid destination keeps the existing button fallback and does not apply the link-only presentation.
- Supply the title as default text, optional metadata in `description`, and optional plain end text in `trailing-text`. Content in these slots carries no independent interactive target.
- Use the existing `current="page"` or `current="true"` semantics. A nonblank `unread-label` independently supplies both unread presence and its localized text. Empty or whitespace-only labels omit the marker and its description.
- Available record rows expose one native anchor for pointer and keyboard. Preserve existing original-URL, modifier and cancelable activation behavior, unavailable focus and busy reporting.
- Retain the host's resolved `aria-labelledby`, `aria-label`, configured label and visible-title fallback in that order. Decorative leading and trailing slots contribute no accessible image or name.
- Keep host-supplied `aria-describedby` authoritative for content description. With no override, derive description from the row's supporting text. Preserve the unread status independently as localized accessible description. Focus remains on the original control.
- Preserve the existing `@ocelle/elements/ocelle-action-row.js` entry. Document the additional layout, input and slot in the native generated manifest and package README.
