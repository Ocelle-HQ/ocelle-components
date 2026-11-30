# Data model

A record row uses the existing link destination, title, optional description, availability, busy state and current state. Record presentation additionally accepts independent optional trailing text and an optional localized unread label.

| Input | Meaning |
| --- | --- |
| Valid link destination | Selects the existing native link mode. A valid but unavailable destination retains the existing disabled, focusable link semantics. |
| Title | Primary visible text and the usual accessible fallback. |
| Metadata and trailing text | Optional supporting plain content. Empty values omit their layout and accessible description contribution. |
| Current | Existing destination state. Applies the distinct record styling and exposes the current value on the control. |
| Unread label | Nonblank localized alternate text for the marker. It can coexist with current and updates independently. |

The host owns all records and state. The element retains only the existing derived slot and control state needed for rendering.
