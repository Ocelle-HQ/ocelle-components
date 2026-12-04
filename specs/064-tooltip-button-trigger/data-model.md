# State model — Description ownership and tooltip activity

| State | Owner | Identity and invariant |
| --- | --- | --- |
| Authored value and resolved references | Button's existing moved-ARIA policy | The current host-derived ordered author references. Existing null-removal and explicit-clear semantics apply. |
| Supplemental contribution | Current tooltip | An exact owner, direct supported trigger, and connected nonempty description element in the verified host tree. Remove only the matching contribution. |
| Applied description | Button's current native control | Author references in their existing order followed by distinct active supplemental text. Recomputed across inner replacement and author updates. |
| Visible tooltip activity | Tooltip | Existing hover/focus and dismissal state, independent of the description. Closing a bubble does not release a valid active contribution. |

Attach validates the current source, trigger and tree. A mode/text change refreshes or releases for the same owner. Removal/replace detaches the old exact relation before being applied to a replacement. Author rewrites update the author list without claiming supplemental ownership. Reattachment verifies a fresh source instead of restoring stale data from an old host attribute.
