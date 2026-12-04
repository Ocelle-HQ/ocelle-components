---
phase: 1
round: 1
verdict: changes_requested
base: 7347079bdbc0b63a00d5e12ef9ea475ac934251d
head: 18436bed943cb3fcc94572613006da5cf88a6823
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|---|---|---|---|---|
| R1-01 | blocking | `packages/elements/test/scenarios/selection-icon-names.ts:124`, `:143`, `packages/elements/src/selection-icon-name.ts:56` | The acceptance 3 lifecycle checks restoration only after explicitly setting `aria-hidden` to `false`. It can miss leaving `aria-hidden="true"` behind on the ordinary SVG with no authored attribute when it leaves the decorative slot. The newly added removal branch has no assertion in either harness. | In both shared harnesses, assert absence of `aria-hidden` when a previously un-authored SVG is released. Keep the existing test of the author's updated `false` value and show that suppressing the absence restoration fails the added assertion. |

A pinned Chromium probe loaded the actual helper in memory. Both controls temporarily hid the un-authored SVG when it moved from one icon slot to another. On detachment the current helper restored absence. A variant suppressing only the removal branch left `aria-hidden="true"` on that SVG, and both variants restored `aria-hidden="false"` for the separately tested author-supplied value. The host code and fixtures were untouched during the probe.

## Test quality

The canonical replay at behavioral commit `1c93ba143a027b55d82fa2761f65cbac1ff7c481` passed on both selected suites. The phase red commit `88d484c9e62796c6af16aa4145f1548a279a8d47` records 24 intended assertion failures, split across the source and built Chromium projects. The follow-up test commit retains all assertions and the explicit reported fixture-build error guard. The reviewed head adds four generated replay records only.

The existing cases assert exact accessible role and names, empty decorative image inventory from the live browser accessibility subtree, visible SVG geometry, authored name precedence, live label and title changes, paired tab-panel naming, selection and change event behavior, short-label Axe checks and empty strict-CSP violation and side-effect receipts. The Action Row source and tests are unchanged.

## Checks run

- Independently passed all 30 selected cases across the two new suites and the unchanged Action Row button and link controls. The explicit local filter excluded 201 unrelated cases.
- Sign-off and diff whitespace checks passed. The implementer records typecheck, test lint, manifest, all three package builds, CSP and the broader six existing selection suites passing on the same behavioral tree.
- Affected Plants list reproduced all 21 entries. The earlier non-container affected run completed during review with all 16 judged plants as expected, including repository Axe. It intentionally omitted five container visual plants. The completed output is in `check-affected-plants-review.log`. Full hosted Plants, Visual and Axe remain required.
- The standard mutation planner reproduced two element-only shards over all four changed source files. The implementer's local full element baseline was interrupted and its exit 2 remains recorded. Full hosted Mutation testing remains required.

## Earlier findings

First round.
