---
phase: 2
round: 8
verdict: approved
base: 0a5f512035572e51ea41f25b8160fe6c4a40ae61
head: 3e2acb6784782abbcc380a10d961ec12e9150043
tdd_check: pass
---

# Phase 2 review, round 8

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R8-01 | note | [Stock proof](round-8-stock-proof.md) | The bounded local stock run ended before a gate report. The narrower published stock job was cancelled at its ten-minute limit. The paired recognizer and hook results establish local behavior and instrumentation reachability. | Keep T033 and hosted completion open until fresh required Mutation, including every planned shard and the aggregate, and the other required checks complete on the exact integrated candidate. |

## Test quality

T031's signed tests-only `4565174c46e8a31872ad9abf308c58f46093a24b` retains all 983 existing test lines and adds 20 ordinary controls. The new assertions observe the public report parser's values for canonical timestamps and PIDs, exact start and outcome records, coverage modes, finite durations, exponents and safe counts. Each positive can distinguish nearby outcomes, including a genuine failed completion for the start recognizer. I compared the same 158 case names passing before and after T032. All 16 published substitutions reached their expected assertions independently in the original instrumented sites (eight logger, three start and five success). Those are direct coverage witnesses for existing recognizer behavior. The placement change adds no new product behavior requiring a red ledger entry. [Test file](../../../../gates/test/mutation-report.test.ts) · [Matched proof](round-8-stock-proof.md)

T032's `4821dbe52f7ae639ba9619190da341cdf8ad4c8b` changes only the placement of three byte-identical, flag-free regex literals in `report.ts`. The logger is built once per `dryRunRecords` call before iteration. The start and success literals sit at their existing short-circuit and INFO-completion branches. Their captures, owner and clock checks, ordered pairing, finite-number validation and fallback-array notes retain their existing semantics. The authenticated pinned 10.1.1 instrumenter receipt matches the source hashes and exact multisets for all 44 affected Regex variants (13, 5 and 26 by site). All 44 target hooks fired once at import before the change and zero fired at import afterward. The 11 controlled invocations preserve their parser values and diagnostic text, with applicable target hooks observed at call time. The census retains all previously selected non-target variants. `gates/bin/mutation.ts` stays blob `16ade84da958cd6ed59ab18631577307bde34aee` under the #33 owner. [Scoped plan](round-8-stock-plan.md) · [Report source](../../../../gates/lib/mutation/report.ts) · [Matched proof](round-8-stock-proof.md)

## Checks run

I checked the raw focused test and lint/typecheck receipts, the 16 one-variant outcomes and the instrumenter census. The ordinary report results, scoped Code lint and Test lint and repository Typecheck passed on their recorded source pin. The canonical reports match the raw output byte for byte. Both target executable head `160c05f0460710eed0f7be11cc8e3710d7ce86bc` and exact replay upstream `7913a21c3ac49da8c07e4d90bf52d9529ae5ff97`; the reviewed descendant adds only receipts. The fresh head checks exited 0 on both eight-file selections without deferrals. Producer and final-overlay comparisons preserve all 59 identities by project, file, test name, assertion text and occurrence, with Phase 1 counts 15, 4 and 13 and Phase 2 counts 17, 8 and 2. Phase 1 retains its expected pre-scaffold missing-module result. The folded-base Plants records match their phase bases and document 326 selected and zero judged. This review compared the existing records and ran no native gates. [Phase 1 replay](../phase-1/tdd-check.json) · [Phase 2 replay](tdd-check.json) · [Phase 1 Plants](../phase-1/plants.md) · [Phase 2 Plants](plants.md)

The normal plan still has 26 shards. The logger moved to L57 inside the original stock group, and the start and success literals moved to L76 and L83 inside the next report group. The representative local selector covered both source files and all three relocated sites. It selected 63 changed lines compared with the older hosted group's 41, with 69 additional report variants in the instrumenter census. A local memory watchdog stopped the run after 141 seconds with exit 143 and no report or gate verdict. The memory record shows no additional kernel OOM event. Neither that interval nor the import-hook observations establishes a hosted timing improvement. [Stock proof](round-8-stock-proof.md) · [Prior cancelled stock job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47317877456/job/144989692022)

## Earlier findings

The prior scoped round remains supported by its signed witnesses and the replay evidence above. This verdict approves T031, T032 and the reviewed local part of T033. Closing T030 and T033 requires the fresh exact required stock matrix and successful aggregate, full Plants and the remaining required checks, including fresh clean SonarCloud. The #40 promotion and #55 headroom conditions remain open. [Round 7 review](round-7.md) · [Round 8 operator scope](operator-round-8-stock.md) · [Tasks](../../tasks.md)
