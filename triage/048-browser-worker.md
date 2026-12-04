---
triage: 048
issues: [97]
decision: op
target: "ops/048-browser-worker"
in_scope: [97]
out_of_scope: [61, 96]
semver: none
spec_prompt: "From #97 and triage/048-browser-worker.md, isolate why the in-process elements Chromium session leaves list-detail.test.ts pending and drops later files. Compare the two failing shard receipts with a passing control and reproduce the old failure or an equivalent demonstrated mechanism. Fix the smallest verified cause test-first and show complete file inventory and passing tests with the original affected group. Preserve per-file browser isolation and timing-sensitive serialization, and keep the aggregate failing on missing or failed tests. Record and stop if a bounded diagnosis cannot distinguish the cause."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-04T00:43:07Z
---

# Triage 048 — Incomplete Chromium unit shard

## Issues read

- #97 remains open. It reports two failed PR #80 runs and asks for better inventory diagnostics and investigation of the interrupted browser session. The issue has no labels, milestone, parent or sub-issues. The timeline links PRs #80, #101 and #105. No open implementation PR for the browser failure was found. [#97](https://github.com/Ocelle-HQ/ocelle-components/issues/97)
- The two failing attempts both ran matrix shard 4. In each, the plan and result agree on the tested merge revision. The plan has 68 entries and the result has 61. The same seven Chromium test files are absent, there are no unexpected files, and `packages/elements/test/list-detail.test.ts` is pending with the same top-level error. Both result artifacts identify index 4. The older failure message's index 0 was misleading. [Run 45673036035](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45673036035) · [Run 45625428767](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45625428767)
- The passing shard-4 receipt from the same PR has 68 files, zero runner errors and all 55 tests passing in the named list-detail file. The failing job log and artifacts establish the interrupted test-file invocation and its impact. They do not distinguish a browser crash, disconnect, timeout, or load-related trigger. [Run 45654905576](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/45654905576) · [Landing decision](decisions/023-landing-shard4.md)

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| #97, browser interruption | CI reliability defect | In scope | Restore complete execution on the affected Chromium group after identifying the interruption mechanism. |
| PR #80, Op 023 | Original evidence | Input | Four local runs matched inventory and the op ruled out nested-runner reporting contamination and leftover files or processes. The same-shard load hypothesis remained unproven. |
| #96 and PR #101, Op 032 | Landed replay and diagnostics | Diagnostics already delivered, out of scope | Current `test-shards.ts` and `test-evidence.ts` give actual shard index, missing and unexpected identities, and reported errors. PR #101 explicitly leaves the worker failure open. [PR #101](https://github.com/Ocelle-HQ/ocelle-components/pull/101) |
| PR #50, Mission 012 | Earlier worker symptom | Comparison input | A pre-sharding local full run also exited with the same list-detail file-level error, before passing both the isolated file and a full rerun. The symptom predates Op 023's particular shard grouping. Similar wording alone cannot establish the same cause. [Review notes](../specs/012-button-action-row/reviews/phase-6/notes.md) |
| PR #78, Op 025 | Required Unit matrix | Existing contract | Keep the exact project/file inventory and the required aggregate fail-closed. [PR #78](https://github.com/Ocelle-HQ/ocelle-components/pull/78) |
| #15, Mission 009 | List-detail scenarios | Existing contract | The in-process Chromium browser-mode file is distinct from the separate fixture-browser suite. Keep the scenarios and test isolation. [Mission 009](../specs/009-workflow-layouts/spec.md) |
| #61 | Motion-assertion flake | Out of scope | The rapid-toggle cases can fail an assertion under load. This issue concerns file startup or execution interruption and missing inventory. [#61](https://github.com/Ocelle-HQ/ocelle-components/issues/61) |
| PR #105, Mission 018 | Later browser harness changes | Current-main comparison input | The landed Vitest changes add browser commands and do not claim to resolve the interruption. Compare current and historical candidate conditions before relying on newer passing runs. [PR #105](https://github.com/Ocelle-HQ/ocelle-components/pull/105) |

## Decision

**Op, no package semver change.** The expected behavior is complete execution of the selected Chromium group with the existing Unit gate and receipt contract. One diagnostic-and-repair phase can test the existing failure path and land a bounded correction if the cause is demonstrated. A general worker recovery policy or broad CI redesign would need new triage.

## Scope

- Start from the exact failed merge revisions and shard matching above. Compare a historical or equivalent affected selection with current main and isolate the smallest triggering condition. Treat a passing isolated test as a control.
- Preserve the existing browser-mode per-file isolation and serial file scheduling, including the timing-sensitive cases that motivated it. Keep every planned test once, with truthful diagnostics on failed, pending and missing results. Keep the current fail-closed Unit gate.
- For a verified cause, record a failing regression before changing code, then reconcile the complete selected inventory and compare repeated runs against the control. If no bounded experiment distinguishes a cause, record what was tested and what evidence is missing. Do not treat successful reruns alone as closure.

## Risks and open questions

The two failures have matching observable signatures. The receipts do not capture the underlying browser failure. One earlier full run had the same symptom without matrix co-location, so changing only the later shard grouping would need causal evidence. Historical artifact retrieval through the GitHub connector succeeded. The job output itself provides only the old generic error.

## What would change this decision

A reproducible current-main repair with evidence against the same failure mechanism would make the issue already done. If a repair needs changed gate semantics, a new exception or retry policy, broader runner redesign, or a public component change, stop and triage that design separately.
