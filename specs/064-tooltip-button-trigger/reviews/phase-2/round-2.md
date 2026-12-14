---
phase: 2
round: 2
verdict: changes_requested
base: 58aab468707645e0250b15894a4b7176a72cf90f
head: 8c3e4fa2bc6170bbb833d1725bae10ce3559e6d9
tdd_check: pass
---

# Phase 2 review, round 2

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | packages/elements/src/ocelle-tooltip.ts:339–346 | The ConditionalExpression suppression now excludes an observable change. With the already-shown guard forced false, showPopover on the open bubble does nothing, then the owner hides itself and stays closed. The old equivalence argument assumes the opposite order. | Remove the suppression and prove Mutation kills both outcomes. If needed, cover trusted hover on an already keyboard-open button, continued visibility and subsequent Escape dismissal. |

## Test quality

The signed fix-1 checkpoint a04541f57 reproduces eight behavioral failures in the two harnesses. The final overlays reproduce the original 22 and the eight fix failures on their respective bases. All ten focused files pass at the reviewed head with no deferrals. The only subsequent test edit strengthens the detached-trigger check by observing uncaught errors. The new controls check trusted arrivals, visible owner, Escape delivery and successful re-entry. The built harness retains CSP, resource and error assertions.

[Phase-base Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49219094392/job/151416318850) passed 4,360 initial tests and reported 59 mutants including 23 compile errors, no survivors or timeouts and one equivalent record. I tested that record independently with a Vite in-memory transform changing only the guard at line 340 to false. In Chromium, Tab opened the enabled icon button's tooltip in both builds. After hovering that same button for 450 ms, the reviewed version remained open and the mutant was closed. The mutant still consumed Escape. This invalidates the suppression even though the current runtime behaved correctly.

## Checks run

[CI 49219088602](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49219088602) and Sonar passed for this head. Merge a921cf815c0b159a2777f42caac337e7a9edf57c contains the reviewed head and has the same tree. I verified the Unit artifacts for 15,996 tests in 465 files, including 166 source and 152 built tooltip tests. The affected Plants list matched the 24 cases in plants.md on the phase base. Hosted Plants passed. I checked the phase diff, tasks, replay logs and fix note against US3.

## Earlier findings

R1-01 resolved. I repeated the Chromium cancellation and immediate-close probes against the aggregate. An enabled button's cancelled opening preserved the focused owner's visible bubble and Escape authority. With no owner, both cancellation and immediate closure delivered one Escape to the document. Both harnesses also cover closure during the same Escape capture and fresh re-entry.
