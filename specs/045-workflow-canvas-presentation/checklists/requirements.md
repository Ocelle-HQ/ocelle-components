# Specification quality checklist

- [x] User scenarios express the visual and interaction outcomes.
- [x] Requirements and measurable criteria cover the approved issue.
- [x] The graph anchors the dot grid. Assertions observe rendered dot position and spacing, route alignment and legibility during accepted pan, zoom and Fit.
- [x] The named view identifies two branches by source, outcome and destination and keeps a clipped relationship available for reveal.
- [x] Accessibility, compatibility and boundary cases have observable outcomes.
- [x] The zoom group stays discoverable on empty and unpositioned canvases. Unavailable Fit emits no request and operable Fit uses the existing viewport payload.
- [x] The quieter marks and actual two-axis token-sized hit areas have separate checks, including trusted gesture delivery and keyboard focus where applicable.
- [x] The reduced-motion scenario checks for suppressed nonessential movement while preserving reachable controls, final geometry and focus.
- [x] Dependencies and application ownership are explicit.
- [x] Product scope and implementation choices remain distinguishable.
