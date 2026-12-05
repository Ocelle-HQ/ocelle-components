# Mixed-selector retry and next baseline

PR #135 head `523e7566bb899828056b1479cb8d2b9bc43f33ac` used actual base `172d233c8c2fdedb93b4b97921147bfe4fb68a0b` and GitHub merge `9497db77668e6ec699f28dbc06887aeff539b5b5`. The repaired local canonical replay passed there. Required CI attempt 1 was canceled before emitting a stock verdict. The single authorized exact retry reached the stock terminal summary but was also canceled, so the required aggregate failed both times. [Exact canonical replay](round-8-sparse-replay-pass.md) · [Attempt 1](round-8-mixed-selector-plan.md)

In attempt 2, the stock command launched at 21:26:02.434 UTC on December 4, 2026. Its initial stage passed 6,102 tests in 65.067 seconds. The summary at 21:35:46.123 UTC reported 56 changed-line mutants, none surviving, 18 mutant timeouts, 15 compile errors, zero zero-mutant entries and one equivalent record. Cancellation followed at 21:35:46.143 UTC, about 584 seconds into the gate command and about 20 milliseconds after summary emission. The aggregate verified that the plan succeeded and its required shard group was canceled, then exited 1. Treat the printed classification as observed and required CI as failed. [Exact retry](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47422788603/job/145375240731) · [Required aggregate](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47422788603/job/145380983749)

All 18 timed-out mutants in the retry were top-level manifest registration changes. The stock output records 17 empty-string replacements and one empty-array replacement. It provides line numbers, with no columns for separating repeated variants.

| Source line | Empty strings | Empty arrays |
| --- | ---: | ---: |
| 12 | 2 | 0 |
| 13 | 4 | 0 |
| 15 | 3 | 0 |
| 16 | 3 | 0 |
| 18 | 1 | 0 |
| 19 | 4 | 1 |

The retry lists no timeout in the Plants range or the object guard at line 28. The signed guard witness `d5d6a80b` distinguishes historical line-28 variants in focused physical controls, but it does not address these 18 registration timeouts. Its executable test change stays out of the unchanged comparison baseline. The printed classifications identify a useful source region but carry no per-mutant durations, test counts or effective discovery inventory. [Physical guard evidence](https://github.com/Ocelle-HQ/ocelle-components/commit/d5d6a80b6e39620ea16d724bebbf90a41584af6f)

Do not repeat the same required job a third time. Before a source trial, re-pin the ordinary planner and the mixed and neighboring cuts on actual main `aa99e4b8b1266857a267cdef6d0448330a6eb6c4`. Under the existing advisory observer, collect the unchanged mixed selector with effective stock configuration and the full test corpus, capturing the raw report and per-mutant source ranges, durations and completed test counts when emitted. Separate stock scored timeouts from external censoring. Use the complete raw inventory to map the repeated literals and the array replacement, then use a small checked physical corpus to verify path, name and accepted-field behavior and outcome ordering. If the measured cost supports it, prototype invocation-time field registration with the same five paths and outcomes, and compare the affected cuts on identical runtime and test inventories. The earlier threshold and review conditions continue to apply. Keep required workflows, limits and stock discovery unchanged. [Trial requirements](round-8-mixed-selector-plan.md)

The new private candidate has the landed prose-test main as its replay input. It preserves the same executable affected-Plants delta. Fresh exact canonical replay, hosted checks and independent review remain open.
