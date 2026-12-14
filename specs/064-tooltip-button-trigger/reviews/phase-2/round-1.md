---
phase: 2
round: 1
verdict: changes_requested
base: 58aab468707645e0250b15894a4b7176a72cf90f
head: 86a6f38e92c9644d1a67331a31b9e0fe9bb209fe
tdd_check: pass
---

# Phase 2 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | packages/elements/src/ocelle-tooltip.ts:343–348, 368–375, 310–316 | FR-004 and T015 require a refused opening to preserve the existing owner and a hidden bubble to leave Escape alone. The current owner is evicted before the browser accepts the opening. A cancelled opening leaves the candidate recorded as shown and consuming Escape. A bubble closed by a toggle listener also keeps consuming Escape. | Prove the candidate actually opened before displacing the owner. Release stale ownership when the bubble closes and ensure a hidden bubble cannot consume Escape even before the next frame. Add signed fix-1 red coverage in both harnesses for cancellation with and without an owner, immediate closure, trusted Escape delivery and fresh re-entry. |

## Test quality

The signed tests-only checkpoint and the final overlay on the phase base reach the same 22 failing assertions, 11 per harness. The ten-file focused replay passes on this head with no deferred files. The trusted input, actual leaf focus, painted bubble, disabled timing, anchor description and busy activation controls distinguish failures from absent interaction. The README checks retain the native guarantees. I found no weakened assertions. The existing synchronous-close test disables the trigger during opening, so it misses cancellation while the trigger stays eligible.

Phase-base Mutation job 151371139339 passed 4,356 initial tests and assessed 46 mutants including 21 compile errors, with no survivors, timeouts or equivalent records. The main-based Mutation retry is pending.

## Checks run

I reproduced R1-01 in Chromium against the built aggregate. Tab opened the first tooltip on its native trigger. On the second tooltip's bubble I cancelled only the opening beforetoggle event with preventDefault(). After trusted hover over the enabled icon button and 450 ms, neither bubble matched :popover-open. The document received zero Escape events. With no prior owner, Tab onto the icon button and the same cancellation also left a closed bubble that swallowed Escape. Independently, calling hidePopover() on the opening toggle produced open and closed events and the same lost Escape. Without cancellation or immediate closure, Escape dismissed the visible bubble normally.

I checked the US3 diff, replay records, documentation and manifest changes. The two preflight receipts match byte for byte. The affected Plants selection matches plants.md on the recorded base. I verified that CI merge 4228da1004f490142e8f383be9b1c0a5a6f4b703 contains the reviewed head and has its exact tree. The six Unit shard artifacts passed verification for 15,988 tests in 465 files, including 162 source and 148 built tooltip tests. Required CI run 49205012638 recorded an initial-test failure in tooltip lines 450–479, job 151371329652. T017 remains open for the correction, review and full verification.

## Earlier findings

First review of phase 2.
