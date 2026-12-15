# Feature specification — Closed-details focus wrapping at the WebKit floor

## User story

A person navigating an Ocelle dialog or drawer with Tab or Shift+Tab stays inside the modal and can reach the rendered content of its summary. When a disclosure is closed, its hidden panel never adds a focus stop.

## Acceptance scenarios

1. Given a modal whose last body item is a closed `details` containing a direct closed-shadow host with `display: contents`, starting at the summary and pressing Tab reaches the modal's close control. From the close control, Shift+Tab reaches the actual last visible stop. Further presses complete the same in-modal cycle.
2. Given the same details opened, the opaque host's inner buttons are reached in forward and backward order. An opaque host in the first summary of a closed details remains reachable. An opaque host outside any disclosure remains reachable when rendered.
3. Given a closed details with a plain link or a wrapped opaque host in its panel, those hidden descendants stay out of the cycle. With a visible footer control, the summary advances to that control in forward navigation. A closed outer disclosure still hides the panel of any nested disclosure.
4. Given the exact shipped baseline on WebKit 17.4, the retained report identifies the browser build, overlay, focus sequence in both directions and modal state. If a defect warrants a patch, the report shows the same scenarios on the corrected built tree.
5. Given an engine where the CSSOM does not report the `::details-content` visibility signal, a focused Chromium witness establishes the before and after behavior independently of the WebKit run.

## Requirements

- Verify the real dialog and drawer with trusted keyboard input on the exact floor and retain the existing Chromium controls.
- Preserve visible first-summary content, open and nested details, and rendered opaque hosts. Preserve the current handling of visibility, inert content, and hidden ancestors.
- Keep public overlay input, events and browser requirements stable. Scope any product correction to the shared focus walker.
- Record separately a verified passing baseline, a reproduced defect, or an unavailable floor result.
