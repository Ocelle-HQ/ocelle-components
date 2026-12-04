---
check: 2
verdict: clean
---

# Spec check 2

| ID | Severity | Where | Finding | Fix |
| --- | --- | --- | --- | --- |

## Prior findings verified

- **SPEC-1-01.** User Story 1 scenarios 3–4, FR-003–FR-004 and SC-002 define one absolute cutoff for the entire serial invocation, including a mixed shard. Hosted timing starts at the job boundary and local timing starts at normal gate entry for either whole-diff or explicit shard evaluation, with 10 minutes for ordinary scope and 75 minutes when element source is selected. Time already spent reduces the remaining allowance. Shutdown and reporting have a measured reserve. An overlong original local run still follows its ordinary behavior, and the no-timeout and exhausted controls require no retry start. The pinned initial-test limits stay in force.
- **SPEC-1-02.** User Story 1 scenarios 1 and 5, FR-002, FR-007 and SC-003 require fresh positive completion and whole-selection accounting from every applicable original configuration before an empty or nonempty timeout inventory can qualify. A fresh parseable output with missing work is separate from a positively proved empty inventory. A completed nonzero quality-threshold output can preserve its survivor findings. After promotion the interrupted and failed-original controls block even when their new report looks empty or omits a timeout.
- **SPEC-1-03.** FR-002–FR-005, User Story 2 scenario 2 and SC-001/003 separate isolation, scheduling, test execution and terminal evidence. A repeat `Timeout` or `Survived` needs actual mutant test execution and a verified longer effective retry deadline. A fresh isolated terminal `NoCoverage` proves exit 1 from the same coverage basis without running mutant tests. An attempt that never reaches a verified terminal state proves no outcome and blocks with exit 2. The evidence and diagnostics preserve any independently known finding.
- **SPEC-1-04.** User Story 2 scenarios 5–6, FR-006 and SC-004 require compatibility proof on the exact integrated candidate. Mission 046's complete first-run identity and status comparison excludes retry results and rejects stale, partial or changed evidence. Retry diagnostics cannot supply or overwrite the original initial-test diagnosis or blocker. The held release workflow sends `inputs.base` through both planner and worker, while the PR path uses the event base. The revised spec requires a distinct-range witness for each caller and propagates the valid empty, complete, finding and unable-to-judge outcomes without publishing a release. [Callable workflow reference](https://github.com/Ocelle-HQ/ocelle-components/blob/b5729a13536532a3f8573ede8c8ee9e3b8fe5c28/.github/workflows/ci.yml) · [Mission 046 plan](https://github.com/Ocelle-HQ/ocelle-components/blob/48256041/specs/046-elements-mutation-dry-run/plan.md)

The spec remains within approved triage 057 and covers the serial, identity-matched recheck in #33. Existing required behavior remains authoritative while isolation, inventory, deadlines, headroom and caller compatibility are unverified. Both stories have observable pass and fail scenarios under Constitution VIII. No operator decision is needed before planning.
