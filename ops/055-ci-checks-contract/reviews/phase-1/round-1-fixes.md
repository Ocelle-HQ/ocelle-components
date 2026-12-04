# Phase 1, round 1 fixes

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R1-01 | fixed | The real verdict with all 331 result records passed on the base when a continuation renamed Typecheck. It now emits only `ci-check-name` and exits 1. Folded block and multiline quoted names also produce that finding. Ordinary exact one-line plain and quoted names pass. The supported YAML subset is deliberately single-line. | `gates/lib/registry.ts`, `gates/test/plants-job.test.ts`, `gates/test/integration/plants.test.ts` |
| R1-02 | fixed | The real verdict with identical passing reports now rejects the commented inventory, indented tables and commented counts with the exact `invalid-ci-contract` reason. A visible inventory passes with HTML comments and fenced or indented examples. The tests cover literal comment markers in code spans, escaped markers and pipes, and CRLF. | `gates/lib/ci-checks-contract.ts`, `gates/test/plants-job.test.ts`, `gates/test/integration/plants.test.ts` |
| R1-03 | fixed | A real affected run accepts a fixture with an absent override and reports a directory or dangling symlink at that path as a fixture exit 2, naming `ci-checks.md`. The aggregate gives the failed pass fixture its usual exit 1. A required live contract at an unreadable path still gives the aggregate exit 2. | `gates/bin/plants.ts`, `gates/test/integration/plants.test.ts` |

The signed tests-only commit `3f0da4b062e9e0fd0e299422bcaecc9986b49044` recorded nine intended assertion failures in `red.sh 1 fix-1`, including all three original defects. The tests use complete reports and assert exact verdicts and empty execution diagnostics. [Recorded red run](red-fix-1.log)

All 300 tests in six focused suites passed, including the real Plants and robustness integration suites. Typecheck and changed-file Code lint and Test lint passed. The Unit tests planner accounted for 401 project/file pairs in six shards. The registry-only affected run judged all 13 real Plants as expected. [Plants evidence](plants.md)

The local Mutation invocation selected the changed name-scan lines. Stryker's initial test run failed before producing a report, so the gate returned exit 2. The full hosted Mutation check remains required.

The live comparison accepted 18 gate IDs, 19 required names and seven helpers. The comparison also accepted 21 gate IDs, 22 required names and seven helpers with the actual registry and workflow at PR #121 head `b5729a13536532a3f8573ede8c8ee9e3b8fe5c28`, using the release branch's own registry parser for its plant forms and the normalized inventory with the callable-base descriptions. This verifies the inventory comparison. The integrated release workflow and complete required checks still need hosted execution.
