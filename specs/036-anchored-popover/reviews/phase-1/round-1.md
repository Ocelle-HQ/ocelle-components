---
phase: 1
round: 1
verdict: approved
base: 3322719fb5823b161695f1d048e12526d78acafa
head: d2ea5aaabfebd1feb05ab4e1d972acb5392b692d
tdd_check: pass
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|

No blocking findings or notes. T001–T009 are complete. The integrated interaction source and dedicated popover test files match the approved first phase of the pilot at `18b33aecb`. The current package ships a separate entry, an additive root export and a documented MINOR addition. The button and surface share a shadow root. Native actions retain their own semantics, and the style and focus rules use the existing tokens and forced-color palette.

## Test quality

The inert scaffold supplies the tag metadata required by the current generator. It has no interaction implementation or tests. The original base identified the missing module. The scaffold reproduced 35 failing assertions, including the new shipped-module count. The two fix parents independently reproduced private declarations and retained tracking on a same-task retry. The upstream 45-minute Mutation budget and its assertion remain unchanged. The historical fix-2 proof is preserved in the [pilot archive](https://github.com/Ocelle-HQ/ocelle-components/tree/ee6c3ae4c2e7cf9d816ed2211d91a1cb75b641db/specs/036-anchored-popover/reviews/phase-1).

The final 15 selected files passed, including a separate clean checkout after the manifest suite passed all 36 tests in isolation. No tests were deferred. The touch test retains its native focus comparison and trusted activation assertions. Keyboard activation, both Tab directions, foreground and editable search precedence, outside gestures, cancellation, focus return and host close retain observable outcomes. The packed entry assertion follows the shipped `dist/` contract. Removing the popover module from the generated manifest and each of ten overlay snapshots reproduces the corresponding original JSON, preserving the seeded faults and reordered control.

## Checks run

- [Phase verification](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49109837668) pinned `d06b26443f860247499158fdf26af39a5da99cfd`. The following commit added only the Phase 1 verification records. The workflow at `cb8c21086` pins the same phase base for Mutation and Sign-off. All ordinary checks passed, including typecheck, lint, CSP, Visual and Accessibility. The optional Unit full-suite comparison was skipped.
- I verified the six Unit shard receipts against the exact plan and candidate using the repository verifier. They cover 459 files and 15,846 tests. The strict fixture passed in Chromium 135.0.7049.114 and WebKit 17.4.
- I reproduced the phase-base Mutation plan byte for byte and checked the twelve shard reports. Each ran 4,272 baseline tests. The 287 mutants had zero survivors and no equivalent records. The reports also list one timeout, 136 compile errors and four zero-mutant entries.
- The affected Plants selector matched all 141 recorded lines on the pinned base. The full hosted Plants aggregate passed. The [pilot comparison](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46092128875) stays historical and supplies no required verdict here.

## Earlier findings

This is the first integrated Phase 1 round. The original pilot approval remains in its archive. Full main-targeted PR verification and landing review remain separate.
