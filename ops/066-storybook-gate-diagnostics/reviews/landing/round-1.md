---
scope: landing
phase: landing
round: 1
verdict: approved
base: cafbeae45a2a655f5f61c7e7648bd055b570b593
head: 4b0ae11e76e174150d24ed3450b8bf976b8bec17
tree: 3df1ca9ba232c59f2fd1bbecb6b8a57837797edd
tdd_check: pass
---

# Landing review of PR #138

## Findings

No blocking findings on the reviewed integration with main.

| ID | Severity | Where | Finding |
| --- | --- | --- | --- |
| L1-01 | Note | [Required checks table](../../../../specs/001-repository-foundation/contracts/ci-checks.md#required-checks) | The correct Content security command fits #131's approved four-column inventory. A read-only three-way comparison found a conflict in the table on both the approved pin `56f278cb` and #131's published head `26dc0687`. When the branches are integrated, retain #131's table, job IDs, counts and helper rows and replace only the Content security command cell. Run the normal live contract check when that parser is present. |

## Storybook gate and retained behavior

- The production change is confined to the configuration failure extractor. It keeps signal handling first and searches each stream separately. A recognized evaluation wrapper uses the first logical line of a direct original error, or the bounded next-line syntax detail after a generic transform summary. An incomplete block retains the cleaned wrapper. The existing emitter still sends the cause to stderr and the story findings and summary to stdout. [Classifier](../../../../gates/lib/storybook-build.ts#L122) · [Output contract](../../../../specs/006-storybook-workbench/contracts/gates.md#storybook-build-check-storybook-build)
- The stored ordinary CLI controls exercise `TERM=linux` and unset `TERM`. Both report exit 2, empty stdout and exactly `storybook-build: could not run: storybook/.storybook/main.ts cannot be evaluated (Expected identifier but found ";")` on stderr. The direct `Error` and `TypeError` cases cover LF, CRLF, bare CR, U+2028 and U+2029. The two ordinary story-syntax controls retain exit 1, empty stderr and the exact syntax finding and summary. The passing build remains in the selected suite. [Native controls](../../../../gates/test/integration/storybook-build.test.ts#L69) · [Direct error boundaries](../../../../gates/test/integration/storybook-build.test.ts#L126) · [Phase review](../phase-1/round-2.md)
- CSP, the workflow, gate registry, shared emitter and Plants runner and judge match main byte for byte. The CSP references match the live package-only build and `packages/*/dist/` scan. Plants documentation matches the default inventory, JSON plan, shard report and combined verdict. The stored native checks show a successful config-error Plant and rejection of the older wrapper-only cause, plus the exact complete-report result and missing-report exit 2. The single Plant change strengthens the expected cause while keeping the fixture and exit class. [CSP workflow](../../../../.github/workflows/ci.yml#L229) · [CSP scan](../../../../gates/bin/csp.ts#L43) · [Plants contract](../../../../specs/001-repository-foundation/contracts/gate-cli.md#gate-commands) · [Native Plants receipts](../phase-1/plants.md)
- #131 is open and its live contract checker is absent from reviewed main. I compared the four-column inventory on both #131 revisions and confirmed that applying only the command-cell correction preserves every other byte. The earlier independent phase review ran #131's actual comparator on that projected change and recorded zero findings across all 18 registered gates. This establishes command and parser compatibility when the conflict is reconciled. [Earlier parser check](../phase-1/round-1.md) · [PR #131](https://github.com/Ocelle-HQ/ocelle-components/pull/131)

## Replay and hosted handoff

- The canonical receipt pins `cafbeae45a2a655f5f61c7e7648bd055b570b593`, also the second parent of integration commit `a6106401`. I matched all six original and twelve fix-1 assertion identities by project, file, test, assertion text and occurrence across the historical red and final-test overlays. The history map links the archived reds to folded commits `c57f98ec` and `cb5a8d03`, and both folded trees equal their archived originals. The two exact files passed on replay head `0b1e49c940e40e882ed440d4fdc801533ef99c4b`. The reviewed head changes only four replay records from that revision. [Replay receipt](../phase-1/tdd-check.json) · [History map](../history-map.txt) · [Head replay](../phase-1/check-head.log)
- At review time GitHub returned no Actions run for exact head `4b0ae11e`. Run `47274613946`, attempt 1, was in progress on published head `2308f17e00af6f16203725c5e65ff64ed47fb653`. The earlier reduced Mutation result was scoped to its recorded revision and configuration. Full required CI, including typed Mutation and Plants, remains due on the final published candidate. This review used the stored real-process evidence and bounded static comparisons. [Published-head run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47274613946) · [Earlier Mutation evidence](../phase-1/plants.md#storybook-and-local-checks)
