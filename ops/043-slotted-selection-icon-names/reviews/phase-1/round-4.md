---
phase: 1
round: 4
verdict: approved
base: 7347079bdbc0b63a00d5e12ef9ea475ac934251d
head: deaed4127a4bfb7ac7c7b45c43a0dcc87ab3f33e
tdd_check: pass
---

# Phase 1 review, round 4

## Findings

None.

## Test quality

The signed test-only commit `e2f3da1d16f0ba8f06481bea745b5b1859df9121` adds four lifecycle scenarios in both Chromium harnesses. The production tree matches the integrated operator-round candidate `c1d41cf39ffe43840148e420ad05cedda564949d`, including helper blob `2e76e20de1427ade1f6e577c70a2d2ca20dc144a`. The existing selection scenarios and Action Row controls retain their assertions. The new cases exercise native slot assignment and event delivery, exact raw attributes and writes, a rendered SVG, and exact names and artwork absence in the unignored AX subtree. The built harness permits the same-origin test module only in the four lifecycle cases and still checks the strict-CSP, request, console and clipboard receipts. [Shared cases](../../../../packages/elements/test/scenarios/selection-icon-names.ts#L185) · [Built harness](../../../../packages/elements/test/browser/selection-icon-names.test.ts#L23)

Both original hosted Mutation jobs returned exit 1. I matched their five `Survived` and two `NoCoverage` results to the scoped exact replacements below. Each recorded isolated mutation returned exit 1 at the corresponding new assertion. The unmodified candidate passes those assertions in both harnesses. [First hosted shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47251165119/job/144767188049) · [Second hosted shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47251165119/job/144767187980) · [Exact replacement receipts](round-3-mutant.log)

| Hosted mutation | Retained assertion |
| --- | --- |
| Line 11, replace condition with `true` | The already hidden authored SVG stays visually rendered and decorative, with zero component writes during ownership and restoration to authored `true` on release. |
| Line 11, replace the comparison literal with an empty string | The same no-write case catches the extra write. The empty authored attribute must become exactly `true` during ownership and return to an empty string on release. |
| Line 11, replace the assigned value with an empty string | The unowned SVG becomes exactly `true` on assignment and contributes neither an image nor its title. Release restores the original raw value, including absence. |
| Line 21, remove the SVG filter | The wrapper and the direct SVG are both assigned. Wrapper visibility stays `false` without a component write, the nested authored SVG retains `true`, and the direct SVG becomes decorative. |
| Line 24, release unconditionally | The same direct SVG stays assigned, hidden to AX and visually rendered through sibling addition and removal. The name stays `Spec` and the original `false` returns on departure. |
| Line 31, replace the existing-owner block with `{}` | The test observes both trusted native delivery orders in the real slots. Destination-first delivery preserves original ownership state, both exact names, the held attribute and the final authored `false`. An outside edit then removes the attribute. |
| Line 54, replace the queued attribute name with an empty string | The capture listener sees the SVG parked and no longer assigned and queues a set or a removal before the component releases it. Both resulting values persist through a later task while the option keeps its exact name. |

The fresh canonical receipt passes at `e2f3da1d16f0ba8f06481bea745b5b1859df9121`. The original signed red `53b5a0d7010f37956b31e47448d8676ce958128a` changes only the three test files. Its 24 exact project, file and test identities match both the pre-fix receipt and the final test overlay on replay base `ef46f8e71605231fc8fec4b807ff7f22db16eb58`. Those lanes return 1, the covered head returns 0 and both registered suites are included without deferral. The reviewed head adds generated replay and review evidence. [Canonical replay](tdd-check.json)

## Checks run

- I ran both exact selection suites on the reviewed head. All 40 cases passed, including the retained naming, AX, short-label Axe, tab-panel and keyboard checks. The fix record also reports typecheck, scoped test lint and the selected unchanged Action Row and selection-container controls. [Fix record](round-3-fixes.md)
- Both affected Plants listings reproduce the receipt. The historical phase base selects all 326 after the upstream lockfile update. The pinned integrated upstream selects the same 21 as the original scope. Both listings judge zero plants. The pinned upstream Mutation plan reproduces the two element shards over 39 and 30 source lines. The reviewed diff passes the whitespace check. [Plants receipt](plants.md)

## Earlier findings

R3-01, R3-02 and R3-03 are resolved by the seven exact coverage witnesses above. The earlier absence-on-release check remains in both suites. Full hosted Mutation on the final integrated PR candidate remains pending along with the applicable required checks. [Earlier cleanup receipt](round-1-mutant.log) · [PR #126](https://github.com/Ocelle-HQ/ocelle-components/pull/126)
