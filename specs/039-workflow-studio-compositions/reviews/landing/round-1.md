---
scope: landing
phase: landing
round: 1
verdict: changes_requested
base: f44991a3c626614aa9ff20adc5128c7112a4e699
head: 1aac629f5739bcbbb90315ea9f59223c598c2d24
tree: c23f5d65c54b51820550f1d2f301df04cd52ad42
tdd_check: pass
---

# Landing review, round 1 — PR #116, issue #76

**Changes requested.** Two composed focus paths miss the specified fallback after the host changes the layout during the public close event. Both paths block the published dismissal contract in FR-009.

## Blocking findings

### L1-01 — Authoring drawer loses focus when close changes the opener

At a 375 × 750 viewport with reduced motion, open the real reviewer drawer from the keyboard-focused finding. Register a listener on `ocelle-drawer-close` after the fixture's listener. Have it set the narrow list-detail's `detailOpen` to false. Dismiss with Escape and let the public close and pane update settle. The finding is still connected and hidden. Deep focus lands on the list pane wrapper, and the visible Step selector never receives focus. A second reproduction sets the finding's `disabled` property in the same close listener. Deep focus ends on the body after the control updates. Both paths require the visible Step selector while steps remain. The reproduction also confirmed the separate unrelated-focus case still preserves the control chosen by the close listener.

`storybook/stories/workflow-studio-authoring.ts` lines 399–409 and 445 read the current layout completion before later close listeners schedule their updates. If this callback sees the opener as operable, the subsequent layout or control update can take its focus away. Add behavioral assertions that deliver the public close request, observe the settled opener state and compare the actual deep focus to the Step selector. Handle focus that the pane itself took while preserving focus moved to an unrelated operable control.

### L1-02 — Run dismissal leaves focus on the pane wrapper during a same-event pane change

At the same viewport and motion setting, open the real planning interview from its keyboard-focused opener. Register a subsequent `ocelle-dialog-close` listener that sets `layout.detailOpen = false`. Escape closes the native dialog and the still-connected opener becomes hidden. Chromium settles with focus on the list pane wrapper and the visible Step selector remains unfocused. Published verification requires the visible Step selector to take this focus.

`storybook/stories/workflow-studio-run-inspection.ts` lines 208–216 observes `layout.updateComplete` before the listener can schedule its pane update. It treats the layout-owned wrapper as unrelated focus if the wrapper already took focus. Add a behavioral assertion that closes the native dialog by keyboard, checks the public close and hidden opener, and checks actual deep focus. The Catalog fixture demonstrates scheduling the focus decision after synchronous close listeners and recognizing layout-owned focus. The same browser reproduction on Catalog returned focus to the visible selected-instance action as specified.

## Scope and evidence

I reviewed the three fixture implementations and their source, built Storybook and strict package-runtime browser tests. The authoring store separates layout from workflow semantics and preserves unrelated edges on a rejected change or deletion. Run navigation uses the read-only canvas and retry exercises real native form submission. The two Catalog pins and bindings have independent state, with a single accepted upgrade scoped to the compared instance. The fixtures use static fictional data, local assets, external styles and text-based DOM updates. Main adds no colliding changes to these story hosts. PR #115 changes the existing Action Row used by Authoring and Catalog, so its integrated activation and the full Visual and Axe results remain part of the final review evidence.

The recorded post-fold phase receipts all report `pass`, `head_exit: 0` and no problems. Existing browser coverage checks hidden or disabled openers before dismissal and the Run case that changes inline visibility in a close listener. It does not exercise the asynchronous layout or control changes above at the time of close. I reproduced both findings with trusted Playwright keyboard input and the actual source-defined elements in Chromium. The hosted runs below apply to earlier exact phase candidates. [Phase 3 full CI](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46656534544) · [Affected checks](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46656539478) · [Post-fold replay](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46675526449)

The planned main merge overlaps in the generated inventory fixtures and run index. The final candidate needs the combined pinned PNGs and story counts, preservation of both branches' Visual Plant findings and gate diagnostics, and green CI on the exact tested head and base. The existing required check names and exit contracts are unchanged by this mission.
