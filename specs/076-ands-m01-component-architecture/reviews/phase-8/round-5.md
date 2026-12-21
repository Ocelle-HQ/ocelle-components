---
phase: 8
round: 5
verdict: changes_requested
base: 0d4fdd18c1
head: 0d4fdd18c1
tdd_check: pending
reviewer: human:MOES-Media (operator round, recorded by the orchestrator)
---

# Phase 8, round 5: operator round, clear the SonarCloud quality gate in this PR

<!-- Not a reviewer-renata review. The SonarCloud quality gate (an org-level app check, not one of the 18 required
checks in the main-required-checks ruleset) failed on the migration heads: 8.6% duplication on new code
(<= 3% required), D reliability (7 x typescript:S2871, sort() without a compare function on string arrays) and
B security (1 x S4036, PATH built from a variable in packages/elements/scripts/inventory.ts:399), plus two
S8786 regex-backtracking warnings that are not gate conditions. The operator was put to the choice between
accepting the red as informational, fixing only the cheap items, and attempting to clear the whole gate; the
answer is quoted verbatim. jscpd@4 with --min-tokens 50 over the PR-touched trees measured 74 exact clones,
722 duplicated lines: 230 intra-file (repeated test setup) and 492 cross-file (pre-existing cross-component
design the migration moved: listbox/tabs/segmented-choice, event-timeline/evidence-chain, segment/tab). -->

## Operator decision

> full

Meaning, per the option offered: attempt to clear the whole Sonar quality gate in this PR, including the
duplication condition.

## Required change

Silence the S2871 sites with explicit lexicographic compare functions (behaviour-identical for strings), fix
the S4036 PATH hotspot with fixed directories, and reduce new-code duplication; where a duplicated block is
pre-existing cross-component design, the extraction that clears it is in scope for this round per the decision
above. Test-first where the change is behavioural; the compare functions and the dedup extractions are
behaviour-identical and covered by the existing tests.

## Findings

None. This round records the decision only; the fix round carries the findings.