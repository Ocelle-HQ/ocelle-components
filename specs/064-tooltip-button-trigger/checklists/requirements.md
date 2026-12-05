# Specification quality checklist — Tooltip button trigger

- [X] Each story has an independent observable browser test.
- [X] The requirements specify native-control accessibility, real input, ownership transitions, supported scope and the README deliverable.
- [X] The specification keeps implementation choices open and traces to approved triage 064.
- [X] The host ARIA scenario distinguishes nonempty replacement, raw removal of the consumed attribute and explicit empty-value clearing while the tooltip applies.
- [X] Ownership scenarios require observable relationship cleanup as well as exact accessibility text, including real detach and same-root reattachment of the original trigger.
- [X] Pointer departure, focus departure, Escape, initial disable and disable while shown have independent starting conditions and assertions in both modes and harnesses.
- [X] Success criteria distinguish accessibility membership, exact text, visible state and clean strict-CSP behavior.
- [ ] Independent spec check complete.
