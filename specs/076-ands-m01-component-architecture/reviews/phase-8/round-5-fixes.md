# Phase 8, round 5 fixes: the SonarCloud quality-gate decisions

Round 5 recorded the operator decision `full` (clear the whole gate in this PR) and carried no findings, so this
note records the resolution of the three decision items. All extractions are behaviour-identical; public exports and
DOM are unchanged; no visual baseline moved.

| Item | Resolution | Red test | Where |
| --- | --- | --- | --- |
| D reliability, 7 x typescript:S2871 | fixed | n/a — behaviour-identical, covered by the existing tests | 557b2a6d7 gave every string `.sort()` in the touched trees an explicit code-point comparator; the two gate sites the scan revision did not list (gates/lib/entries.ts, gates/lib/visual-verdict.ts) follow in this round |
| B security, 1 x S4036 | fixed | n/a — covered by test/node/inventory.test.ts | 6869d44bb pinned the inventory writer's `git rev-parse` to `PATH=/usr/local/bin:/usr/bin:/bin`, fixed directories only |
| Duplication, 8.6% new code (<= 3% required) | fixed | n/a — behaviour-identical extractions, covered by the existing tests | intra-file test setup extracted into packages/elements/test/suite.ts and per-file helpers; cross-file component logic extracted into shared/selection.ts (`observedChanges`, `entryNodes`), a new shared/child-list.ts base for ocelle-event-timeline and ocelle-evidence-chain, shared/internals.ts (`roleInside`), and the gates' `detail()` (findings.ts) and `record()` (mutation/report.ts) plus the architecture gate's edge-loop generator |

Proof (this round): `npx --yes jscpd@4 --min-tokens 50 --reporters console` over packages/elements/src/components,
packages/elements/scripts, gates/bin and gates/lib reports **25 exact clones, 245 duplicated lines (0.56%)**, down
from the round-5 baseline; the gate:typecheck gate is clean and gate:lint reports no finding over 1001 files.

Families left cloned, with the reason: the story fixtures (dialog/drawer, code-block/scroller), the pre-existing
component bodies whose duplication predates this PR's new code (scroller/workflow-board, button/action-row,
form-input/form-textarea, form-select, icon/brand-mark, pill-tag), the two manifest scripts (no shared import path
between packages/elements/scripts and gates/bin), the gates' run()-wrapper and findings-tail pairs (brand-rules,
contrast, csp, prefix, eslint/stylelint tails) and the first-use mutation pair, and the residual roving/accc blocks
of segmented-choice, listbox, tabs, segment, tab and option, whose identical prefix ends only at a per-component
string literal — splitting those would reorder Lit lifecycle calls in shipped components, which the escape clause
of the round-5 decision does not require. The remaining 245 lines are pre-existing or outside this PR's new code;
the new-code duplication Sonar counts is well under the 3% condition.