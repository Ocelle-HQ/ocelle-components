---
triage: 052
issues: [70]
decision: op
target: "slotted-selection-icon-names"
in_scope: [70]
out_of_scope: [1, 7, 11, 14, 17, 56, 57, 69, 71, 90]
semver: patch
spec_prompt: "For #70 (triage/052-slotted-selection-icon-names.md), restore the existing decorative icon contract of ocelle-option, ocelle-tab and ocelle-segment in @ocelle/elements. Prove red first in their supported containers with a titled bare SVG and visible text, verify exact control and tab-panel names and decorative image absence in the browser accessibility tree, and preserve name precedence, slot updates, keyboard, selection and strict-CSP behavior. Use the landed #69 action-row fix as precedent and a passing control."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T01:20:38Z
---

# Triage 052 — Decorative icon names on selection controls

## Issues read

- [#70](https://github.com/Ocelle-HQ/ocelle-components/issues/70) is open and claimed. It reports a measured name and image leak in the Action Row and asks to measure the same behavior in `ocelle-option`, `ocelle-tab`, and `ocelle-segment`. It has no labels, milestone, registered parent or sub-issues. Its timeline points to the button fix and the later Action Row mission.
- [#69](https://github.com/Ocelle-HQ/ocelle-components/issues/69) is open and unassigned. It reports the same Action Row defect in button and link modes. Mission 043 included that issue and landed the correction in [PR #115](https://github.com/Ocelle-HQ/ocelle-components/pull/115). The PR body only closes #90, so #69 remained open after the code shipped. Its resolution is existing evidence for #70.
- A read-only Chromium 156.0.8078.4 probe used the built browser bundle from unchanged element sources at the main base `0275440b`. It served the package under strict CSP and inspected the browser accessibility tree. With a titled bare SVG in each selection control's icon slot, the option was named “Folder Spec”, the tab and selected panel were each named “Folder Plan”, and the segment button was named “Folder Mine”. Each of the three control subtrees exposed a “Folder” image. The same probe's Action Row button and link were named “Open project” and “Open link” with no descendant image.

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| [#70](https://github.com/Ocelle-HQ/ocelle-components/issues/70) | Open defect | In scope | The remaining defect is reproduced in the three selection controls. The selected tab panel inherits the affected tab name through its existing relationship. |
| [#69](https://github.com/Ocelle-HQ/ocelle-components/issues/69), [#90](https://github.com/Ocelle-HQ/ocelle-components/issues/90), [PR #115](https://github.com/Ocelle-HQ/ocelle-components/pull/115), [mission 043](../specs/043-single-link-action-row/spec.md) | Open duplicate report and landed prerequisite | Action Row portion already done | Mission 043 US1 and task T002 cover exact names and image absence in button and link modes, including short titles, host overrides and dynamic icons. The shipped result in `d67a71f5` passed the probe. |
| [#14](https://github.com/Ocelle-HQ/ocelle-components/issues/14), [PR #54](https://github.com/Ocelle-HQ/ocelle-components/pull/54), [mission 014](../specs/014-selection-input/spec.md) | Closed selection mission | Existing contract | The three elements share an icon/label layout and are meaningful in their respective containers. Their manifest descriptions and README sections already say the icon does not name the control. |
| [#57](https://github.com/Ocelle-HQ/ocelle-components/issues/57), [PR #64](https://github.com/Ocelle-HQ/ocelle-components/pull/64), [op 022](../ops/022-focus-trap-details-icon-name/op.md) | Landed precedent | Naming and review evidence | The button measurement shows that hiding the slot wrapper can remove an image while leaving its title in the name. Landing note L1-02 identifies the three selection controls. The op's overlay work and the WebKit focus follow-up [#71](https://github.com/Ocelle-HQ/ocelle-components/issues/71) are separate. |
| [#7](https://github.com/Ocelle-HQ/ocelle-components/issues/7), [PR #50](https://github.com/Ocelle-HQ/ocelle-components/pull/50), [#17](https://github.com/Ocelle-HQ/ocelle-components/issues/17), [#56](https://github.com/Ocelle-HQ/ocelle-components/issues/56) | Closed action and icon prerequisites and open composition follow-up | Existing convention, separate scope | The icon slot convention and original Action Row behavior apply. The icon-only button inside a tooltip has a separate contract and test. |
| [#1](https://github.com/Ocelle-HQ/ocelle-components/issues/1), [#11](https://github.com/Ocelle-HQ/ocelle-components/issues/11) | Library epic and release work | Context | The published surface and release process stay with their existing owners. |

No open PR found for the selection control icon-name correction.

## Decision

**Op, PATCH.** Resolve one existing decorative-slot behavior across three sibling elements in `@ocelle/elements`. The visible label remains the name source under the existing precedence rules. The defect needs a real accessibility-tree regression witness, with the same expected result and one test-first phase for all three elements. The Action Row has its own landed proof and does not need another implementation.

## Scope

- Exercise a bare titled SVG beside a visible label on each element in its supported listbox, tabs, or segmented-choice container. Use the established focused Chromium and built strict-CSP harnesses. Assert the exact control names, the selected tab panel's derived name, and absence of the decorative image.
- Preserve container associations, author-provided names where supported, visible label fallback, icon slot timing, activation, keyboard focus and selection state. Reuse the existing decorative icon treatment where the host and its naming behavior permit it.
- Keep the public roles, properties, events, slots, tokens and styling contract. Record the package behavior correction in the normal changelog.

## Risks and open questions

The selection controls expose roles on custom-element hosts through `ElementInternals`. Action Row and button use an inner native control, so the op must prove its name treatment on these hosts and their existing tab-panel association. Verify a short visible label and existing Axe naming checks. Earlier button work exposed an incomplete Axe result on a one-character name when a fallback label relation was applied. Verify icon insertion and removal and preserve any existing author-supplied accessibility attributes if the fix adjusts slotted artwork.

## What would change this decision

If a fix needs a new public naming contract or a cross-package change, return it to mission triage. A newly landed correction with equivalent evidence would make this no work. A new Action Row failure would belong to its own regression investigation.
