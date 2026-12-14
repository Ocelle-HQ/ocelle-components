---
phase: 1
round: 1
verdict: changes_requested
base: a71681895a15b788b7b8e1df75839f2b0fcc76d2
head: 846468892cd43731702e9d499b120ebfc579991a
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | packages/elements/src/ocelle-tooltip.ts:404,434–436 | After a stale refresh releases the old relationship, a real slot event can report that same trigger as first again. The early return leaves it permanently without its description or readiness watch until another unrelated edit. This breaks US2 reattachment and FR-002/003. | Add a tests-only failing checkpoint for the same trigger returning before slot delivery. Restore the applicable relationship and watch without resetting unrelated visibility or accepting obsolete ownership. Check actual native references and AX in both harnesses. |

I reproduced this with the Vite-built aggregate in Chromium, with ordinary slot delivery and no interception or private calls. Start with a connected tooltip whose text is `first`, `describes` enabled, and a single direct icon button named Help with one author reference containing Authored. In one task run

```js
tip.text = "second";
queueMicrotask(() => tip.append(btn));
document.body.append(btn);
```

The queued tooltip update sees no assignment and releases the supplement. At the real slot event the exact original button is first again. After settling, its native element still references only the author and the tooltip has no managed span. CDP reports name Help and description Authored. The expected description is Authored second. A transient prepended sibling removed in the queued microtask also reproduces this. The existing delayed-assignment test in packages/elements/test/tooltip.test.ts restores the text explicitly after returning the trigger, which restarts description handling and masks this case.

## Test quality

The phase and fix-1 tests-only checkpoints reproduce 34 and two assertion failures respectively, including both final overlays. The corrected title-only witness isolates the native title from the SVG name as recorded in t009-ownership-observer-evidence.md. The explicit-label cases retain the titled icon. I checked the added controls for delayed cleanup, same-node transfer, retained identity, separate module graphs, independent registry entries and obsolete readiness. The current proofs cover ordinary transfer and stale refusal separately. R1-01 concerns their ordering. Preserve the existing fix-1 record when assigning a new red label.

## Checks run

- The fresh head replay passed all nine scoped files. The cold replay on the test merge with only the replay-upstream pin changed also passed. No deferred files.
- I verified [CI 49184872154](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49184872154) and Sonar results. Merge `7a4fb0cf366be3abfdff18b9d6c6fb8562d68153` has parents `7d2285ad070a8eb1aed64b80191d077f3ec2ba3f` and the reviewed head. Its only difference from the head is the lockfile. Unit, Visual, Accessibility, CSP, lint, type and manifest checks passed.
- I ran verifyTestShards on the downloaded plan and six results against that merge. All 15,935 tests in 465 files passed. The nine scoped project and file assignments match integrated-verification.md.
- The five phase source files match across the historic and current main bases. The 11 phase ranges in the historic Mutation plan exactly match the selectors of the seven passing hosted jobs. The jobs reported 261 mutants, 77 compile errors, no survivors, timeouts or equivalent records.
- Running the affected Plants list against the recorded phase base selected all 335 cases with the same unmapped workflow note as plants.md. Hosted Plants passed.
- I ran the real Chromium reattachment probe above against the reviewed source. R1-01 persists despite the green checks.

## Earlier findings

First formal phase review. The previous fix-1 checkpoint covers the delayed old-owner cleanup cases.
