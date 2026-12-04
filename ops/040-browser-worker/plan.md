# Implementation Plan: Complete Chromium unit-shard execution

## Evidence and diagnosis

- Use the plan and result receipts for PR #80 runs `45673036035` and `45625428767`, and the passing result for run `45654905576`. Both failed shards planned 68 identities and reported 61, with the same seven missing Chromium files, one pending list-detail file and one runner error. The passing receipt has all 68 and the 55 list-detail cases passed. The earlier Mission 012 worker-style failure occurred outside this shard grouping.
- Use the repository's pinned Node, pnpm, Vitest and Playwright for each checkout. Try the historical tested merge when available. If it is unavailable in this checkout, use the historical plan's project/file identities to select the corresponding current group and state the revision and selection differences. Preserve the runner's file order and per-file isolation. For current main, create a fresh plan with `node gates/bin/test-shards.ts plan <plan> 6` and run the shard containing the affected Chromium identity with `node gates/bin/test-shards.ts run <plan> <index> <result>`.
- Compare the affected group with the isolated file (`pnpm run gate:unit-tests -- --project 'elements (chromium)' packages/elements/test/list-detail.test.ts`). If the failure recurs only in the group, vary one factor supported by the observations, for example co-located nested runner activity. Capture actual process exit or browser diagnostics, runner errors, test states, and missing identities. Keep raw logs and any disposable instrumentation outside the repo. Use `ops/040-browser-worker/reviews/phase-1/notes.md` for the sanitized comparison and outcome.
- Move to test-first repair only when an observable mechanism distinguishes the failing condition from its control. A new retry, quarantine, changed Unit verdict, broad timeout increase or worker-policy change lies outside this op.

## Test and implementation paths

- For a verified shard adapter or launch configuration defect, the assertion belongs in `gates/test/integration/test-workflow-evidence.test.ts` for reproduction with the real runner, or in `gates/test/test-shards-cli.test.ts` for a deterministic adapter contract. Limit implementation to the proven boundary in `gates/bin/test-shards.ts`, `gates/lib/vitest-run.ts`, or `vitest.config.ts`.
- For a verified fixture lifecycle defect in the named browser file, write the regression in `packages/elements/test/list-detail.test.ts`; the narrow test-layer correction may also touch `packages/elements/test/scenarios/list-detail.ts`. If evidence points outside these ownership paths, finish the diagnosis record and return for a scoped decision before edits.
- Record the red assertion with the story procedure and prove it on the pre-fix code. Keep the final test assertions intact. Exercise the full matched shard selection and existing failed, pending and missing evidence checks in `gates/test/test-evidence-shards.test.ts` and `gates/test/test-shards-cli.test.ts`. Record the exact tested head, input identities, commands and outcomes in `ops/040-browser-worker/verification.md`. Run applicable quality and mutation gates and retain required hosted CI.

## Constitution Check

**Pass.** The op changes internal test execution only. The product surface, existing coverage, required checks and merge conditions carry through. The correction requires causal test-first proof and an independent phase review. No complexity exception is requested.
