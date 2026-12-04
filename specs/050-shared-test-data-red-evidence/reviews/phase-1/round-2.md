---
phase: 1
round: 2
verdict: changes_requested
base: b8afb1dd604c7ae3d5db9d18e76ff8d0187738de
head: a0df47c3aafe8cdd221be182b51c903c4a6ef929
tdd_check: pass
---

# Phase 1 review, round 2

## Findings

| ID | Severity | Where | Finding | Required change |
|---|---|---|---|---|
| R2-01 | blocking | `gates/bin/story-evidence.ts:505–526`, `:636–638`, `:653–671` | The setup comparison can accept a generated file whose bytes, type, path and permissions match while its modification time differs. I ran the real red command with a tracked test that reads a generated profile's `mtimeMs` and never reads the audited registry fixture. The candidate and control profiles had identical bytes and permissions, with modification times one second apart. The command recorded `red` and appended to `red-commits`. Giving both profiles the same modification time made the same case green and left `red-commits` absent, with the same compared Git trees and audited fixture difference. The current proof therefore cannot establish that the failure came from varying only the authorized input. | Add a red-first fixture for matching content and differing observable generated metadata. Ensure the runner compares or neutralizes that metadata before test execution, or returns invalid when it cannot establish a matched generated input. Preserve ordinary pinned pnpm installs and retain a genuine fixture-only red control. |

## Test quality

The canonical replay passed against `b6e9d27f`. The reviewed head adds only the replay records. The original test-only commit has 34 located red assertions and test-only fix commit `5d0c3e59` has four. The latter four also fail when the final tests are overlaid onto the fix base. No project was deferred by the replay. The integration assertions are unchanged after the fix red commit. The in-process restoration adapter now follows the actual Git restore call on the common path, preserving its existing rejection assertions.

## Checks run

- All 281 focused selector, classifier, phase and replay unit tests and six selected real Git integration cases passed. Scoped source and test ESLint, repository typecheck, signed-off commit inspection and whitespace checks passed.
- Affected Plants reproduced all 326 selections and judged none. The prior local Mutation run produced no report. Required hosted Plants and Mutation remain due before merge.
- The production runner's pinned pnpm metadata fields match the normalization patterns, and causal discovery and observation clear their separate Vitest/Vite cache path before startup. The committed fix evidence also records a successful real offline-install causal comparison. The fresh narrow timestamp probe exposed a generated-state difference outside those protections.

## Earlier findings

- **R1-01 remains open as R2-01.** The original physical-path and generated-content cases are covered. Candidate and control now occupy the same checkout path, and materialized file content differences reject. Matching bytes still permit the independently reproduced timestamp-only difference.
- **R1-02 resolved.** Discovery verifies regular tracked consumer entries before tests run. The runner obtains selected test and reported helper source from verified Git blobs. The fix replay rejects the generated consumer and helper while retaining the positive tracked fixture-only and mixed cases.
