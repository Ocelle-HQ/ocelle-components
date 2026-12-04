# Plan — Decorative selection icons

## Scope and Constitution Check

This patch restores an existing contract for three controls in `@ocelle/elements`. Preserve the public role, event, name, slot and style contracts. Keep author-provided relationships in their current tree scope and use existing Lit and ElementInternals behavior. Keep the production bundle strict-CSP-compatible. No Storybook changes, baselines, manifest changes or public API additions are planned. The landed Action Row supplies a passing regression control and stays outside the source change. Triage 052 authorizes this bounded op.

## Approach

1. Start with the Chromium accessibility inventory from triage. Use the existing in-process and strict-CSP drivers, including a real accessible-role/name query and the full unignored control subtree. Assert exact role and name and absence of an image or artwork title. Require a rendered icon so accidentally removing the visual DOM cannot satisfy the proof.
2. Keep the naming mechanism on the three existing hosts. The Action Row and button precedents show why `aria-hidden` on a shadow slot wrapper alone needs a direct browser witness. Use the narrow decorative-slot treatment that passes both harnesses, preserving a valid host name before fallback to the visible label. Do not copy the Action Row's inner-control ARIA transfer onto these hosts or create an ID reference across shadow roots. If the three controls need shared private behavior, keep it in `packages/elements/src/selection-icon-name.ts` with only those callers.
3. Update decorative naming as the slot assignment changes, following the normal component lifecycle. Check visibility and exact accessibility output after insertion, title change, visible-label edit, reassignment and removal. If the implementation changes an authored attribute on a slotted node, exercise release and preservation of the author's updated value even across reassignment. Keep visible-label fallback current and avoid an unconditional naming relation that introduces an Axe incomplete for short labels.
4. Keep the tabs container and the existing tab-panel `aria-labelledby` association. Assert the exact panel name derived from its paired visible label with no overrides. Keep the control's authored name precedence test separate from the platform's existing behavior when a panel references a tab that itself has author naming attributes. Preserve the existing mode with no paired panel and the parent-managed focus and selection behavior.

## Test inventory

| Case | In-process project `elements` (Chromium source) | Built project `elements-browser` (Chromium with strict CSP) |
| --- | --- | --- |
| Option in listbox | `packages/elements/test/selection-icon-names.test.ts` | `packages/elements/test/browser/selection-icon-names.test.ts` on `packages/elements/test/browser/fixtures/listbox.html` |
| Tab and selected panel in tabs | Same source suite | Same built suite on `packages/elements/test/browser/fixtures/tabs.html` |
| Segment in ordinary segmented choice | Same source suite | Same built suite on `packages/elements/test/browser/fixtures/segmented-choice.html` |
| Segment in joined segmented choice | Same source suite | Same built suite on `packages/elements/test/browser/fixtures/segmented-choice.html` |

Use `packages/elements/test/scenarios/selection-icon-names.ts` as the single shared test body. For each of the four rows cover the initially slotted titled SVG, live author-name precedence with the icon assigned, and short-label lifecycle with insertion, title change, label update, reassignment and removal. Exercise selection or activation through the existing driver in the same fixtures. Compare the observable role, exact name, panel association where present, image list and existing selection state. At least one assertion in each new row must fail on the original code. Preserve existing rows, and run the original listbox, tabs and segmented-choice suites in both projects. The change uses the existing fixture pages and does not create a fixture route.

For the Action Row passing control use the existing titled SVG button and link rows in `packages/elements/test/action-row.test.ts` and `packages/elements/test/browser/action-row.test.ts`. Run the exact named checks and record them alongside the baseline. Do not move these existing rows or include them among the changed red tests.

## Test-first and verification

- Commit the shared scenarios and the two focused suites alone before changing production code. Run `.specify/extensions/story/scripts/red.sh 1 phase` with the pinned Node, pnpm and Chromium. The record must show the titled SVG affecting the name or image subtree in both projects, without a setup failure. The runner should select the two new suites with their registered projects.
- On the corrected tree, run the same focused suites and the unchanged container and Action Row controls. Check the pinned Axe naming reports for a one-character label with the icon before and after reassignment, including `label-content-name-mismatch` incompletes, and existing contrast and role checks. Under the fixture CSP require an empty violation, failed request, unexpected request, console error and clipboard report.
- Run the standard typecheck, code and test lint, manifest check and relevant component gates. Run scoped mutation against the phase base for each changed selection host and the private helper if added. Keep source witnesses in `elements`, which the element Stryker configuration retains. Record affected Plants and run the full required hosted CI on the final candidate.
