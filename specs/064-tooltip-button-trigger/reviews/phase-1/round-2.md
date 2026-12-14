---
phase: 1
round: 2
verdict: approved
base: a71681895a15b788b7b8e1df75839f2b0fcc76d2
head: f772887d6a047901d087162374bc38901514b281
tdd_check: pass
---

# Phase 1 review, round 2

## Findings

No blocking findings or notes. Approval covers T001–T009 only.

## Test quality

The signed tests-only checkpoint `b2fa5f493fc05161efb1d7e9a79713282da60b26` adds a real coalesced slot change to both browser harnesses. The tests see a trusted, unblocked event and a painted bubble before checking the restored span, original native control and authored references. The source and built assertions failed on the missing relationship, both at fix-2 and in the final overlay. No tests changed after that checkpoint. The original 34 phase assertions and two fix-1 assertions still reproduce, and all nine current files pass. No deferred files.

The new link round trip demonstrates that readiness remains subscribed after the description returns. The additional source controls preserve the text node when only a later child changes assignment. The changed code checks for the same button without a live watch and reuses the ordinary description checks. It leaves intact the active watch, native trigger path, hover and focus state.

## Checks run

- Verified the head and cold integrated replay results. The latter changed only the upstream pin on the synthetic merge. [CI 49190884281](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49190884281) tested `57ac26269ec87a58441817e4b1d370c5ac09e148`, whose parents I verified as main `7d2285ad070a8eb1aed64b80191d077f3ec2ba3f` and the reviewed head. Only pnpm-lock.yaml differs from that head. All required checks and Sonar passed.
- Ran verifyTestShards against the plan, six artifacts and merge SHA. It accepted 15,939 tests in 465 files. The nine scoped files match integrated-verification.md, including the 139 source and 126 built tooltip tests in shards 5 and 2. Visual, Accessibility and strict CSP passed.
- The phase-base and integration Mutation plans agree on all 11 selectors for the five phase files. The seven hosted jobs passed with 276 mutants, 79 compile errors and no survivors, timeouts or equivalent records.
- The phase-base affected list selected all 335 Plants with the same unmapped workflow note as plants.md. Hosted Plants passed.
- Rebuilt the aggregate in memory and reran both original Chromium probes without intercepting slot delivery.

## Earlier findings

R1-01 resolved at packages/elements/src/ocelle-tooltip.ts:404–408. I separately moved the button out and back and inserted then removed a temporary first sibling, with the text update queued first. In both probes the original button returned as first, a new span carried second, and the original native control referenced Authored followed by second. CDP returned the name Help and description Authored second without another edit.
