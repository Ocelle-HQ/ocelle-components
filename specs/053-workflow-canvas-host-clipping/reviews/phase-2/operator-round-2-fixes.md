# Retained Reveal geometry verification

The signed plan at `57f084715f69b5e5595b16688ad318041944777d` corrects the retained built fixture's fixed viewport expectation. The expected proposal now comes from the independently measured intersection of the SVG map, the paint pane's client box and the browser viewport. The fixture holds the actual hidden Publish button, projects the center-to-center screen displacement through the SVG inverse transform and compares the resulting viewport to the request. The retained test name, named assertion, exact request sequence, host state and focus assertions remain in order. It now also checks that the same original native action is centered after acceptance, the whole outline fits and the keyboard outline paints on all four sampled sides. [Signed plan](operator-round-2-fix-plan.md) · [Retained built case](../../../../packages/elements/test/browser/workflow-canvas.test.ts#L777)

An independent Chromium `156.0.8078.4` probe served the normal browser artifact built from `ee4ba9d2b011b2af388302d6d362d93741f3b870` in two strict-CSP fixture contexts. The old layout control restored only the historical block padding in its fixture page. Positions are CSS pixels.

| Navigator block padding | Usable map center | Original Publish center | Measured and emitted `(x, y, scale)` |
| --- | --- | --- | --- |
| 8 px at both ends | `(358, 149)` | `(426, 348)` | `(-68, -199, 1)` |
| 9 px at both ends | `(358, 150)` | `(426, 350)` | `(-68, -200, 1)` |

In both contexts the trusted Reveal kept focus at the initiating control before host acceptance. Acceptance focused the identical Publish action, centered it, kept both scroll axes at zero and emitted no follow-up request. The contained outline measured 3 px wide with a 2 px offset. A screenshot sample at each of its four sides matched the computed RGB `(143, 94, 15)`. The next trusted Enter produced one selection request. Both fixture recorders found zero CSP violations, outside or failed requests and console errors.

The corrected test passed as the sole selected case in the normal `elements-browser` project. Scoped Test lint exited 0. Scoped Code lint exited 1 on both the exact pre-change file and the candidate, with the same 39 existing diagnostics outside the retained case. The 40 signed phase-1 red assertion anchors remain intact. The correction changes only the retained test and these notes. Both complete canonical phase replays remain scheduled separately.
