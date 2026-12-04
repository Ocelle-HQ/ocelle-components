# Phase 2 review round 1 fixes

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R1-01 | fixed | Eight `mutation()` entry point assertions rejected a definite explanation from a wrong-PID, malformed, forwarded or generic initial-run message. They also checked priority for an ordinary tool error and a confirmed failed test. | [Gate witnesses](../../../../gates/test/mutation-split.test.ts) · [Report classifier](../../../../gates/lib/mutation/report.ts) |

The test-only commit `4825604133202d4369339b875ab8b040ab716fb9` recorded eight assertion failures at the final stderr equality. The wrong-PID and malformed-clock cases already returned exit 2 and empty stdout. They reported `Initial test run timed out!` instead of the actual `Stryker exited 1`. The separate confirmed-failure case reported a failed baseline but gave the unrelated timeout as its final cause. [Canonical red](red-fix-1.log)

The missing-report classifier now takes a definitive initial-run cause from the attributed outcome. When it lacks that outcome, the fallback ignores the pinned initial-run markers and summaries in raw output. It keeps the last ordinary process error or uses the actual Stryker exit value. The genuine failed-test cause, effective deadline, indeterminate diagnosis, empty stdout and exit 2 remain covered. The existing unread-entry, malformed-report and usable-report verdicts run in the focused suite.

All 232 focused gate tests and both bounded real Stryker 10.1.1 cases passed. The real cases still distinguish a failed test from the 600 ms configured deadline, with exit 2 and no report. Repository typecheck and scoped Code lint and Test lint also passed. The affected Plants selector found all 326 plants. The local listing judged zero. Full hosted Plants and Mutation remain required. [Affected Plants](plants.md)
