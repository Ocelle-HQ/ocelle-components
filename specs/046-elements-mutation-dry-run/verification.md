# Verification: Elements mutation dry-run compaction

## Phase 1 local evidence

- The test-only red commit `c8912f08` recorded 15 assertion failures. The expected new plan flags and receipts were absent, the comparator rejected the matching fixture, and the real Stryker fixture could not request the compacted selection. See [red evidence](reviews/phase-1/red-phase.log).
- All 292 focused planner, report, compact receipt and comparator unit tests and eight mutation integration cases passed. The real Stryker fixture recorded exits `1, 0, 1` for the two control arms and the compacted arm, with identical surviving-mutant identity and explicit zero-mutant entries. The source ran against the full fixture selection.
- The workflow matrix was generated on a detached local merge with a matching synthetic event. It resolved the eight expected arm identities below from the pinned Git objects and the standard shard plan. The comparison rejected missing job and artifact metadata with exit 2 and listed all eight expected jobs. YAML, workflow shell syntax, focused lint and repository typecheck passed.
- The full Plants registry was selected. The local [Plants record](reviews/phase-1/plants.md) is a listing. Full hosted Plants remains required.

## Hosted scope and outstanding evidence

Use the pull-request body marker `<!-- verify-mutation-compact-shadow -->` to start the exact advisory workflow on the phase candidate. The workflow pins Node 26.13.0, pnpm 12.16.1, Playwright 1.64.1, Stryker 10.1.1, and matches the Ubuntu 24.04 runner image and architecture across all arms. It records the sample job's full setup-inclusive duration from hosted metadata.

| Sample | Pinned head | Expected hosted job names |
| --- | --- | --- |
| Canvas from PR #94 | `6a6d74c246e3d64e3470f3d71e7c52c569db8f29` | `canvas-first`, `canvas-second`, `canvas-candidate` |
| Chrome from PR #110 | `f44991a3c626614aa9ff20adc5128c7112a4e699` | `chrome-first`, `chrome-second`, `chrome-candidate` |
| Button #55 | `89648311c0db43152ac59b97aeeaef3dd8c82c58` | `button-first`, `button-second` |

The canvas pair selects lines 511–540 of `ocelle-workflow-canvas.ts` and lines 391–420 of the shared `workflow-canvas-viewport.ts`. Its coverage witnesses are the ordinary Chromium curved-host clip test through the viewport helper and the named pan/zoom/Fit Chromium touch case. The chrome pair selects the original entries `icons.ts:24-134` and `ocelle-button.ts:224-253`; it requires a raw classified static mutant in the icons arm and in the compacted arm. The comparison checks requested selectors, effective diff ranges and positive raw coverage witnesses before accepting an otherwise matching inventory. No coverage witness has been confirmed on hosted CI yet.

The button baseline resolves the original `ocelle-button.ts:511-540` entry from the issue's recorded head and its original base `b594b7e98bb5480aad9cc8dcf0bd3f7f378f920f`. That entry remains unpaired in the compacted plan. The two independent jobs use the historical 45-minute cap and separately record their hosted conclusion and elapsed time. On an additional workflow attempt, the expected job list is the same and receipts carry its new attempt number. Record failed, cancelled or missing jobs before any headroom conclusion. Compare the slowest eligible passing job × 1.5 with the cap only after every expected button job is accounted for and passed.

The hosted comparison is pending. Advisory pair results establish neither full first-use cost nor required eligibility. Required promotion of #40 and evidence to close #55 are both pending. The required mutation planner and required checks retain their existing behavior.

## Phase 2 local evidence for #38

- The signed test-only red commit `ac4169d2` recorded 17 expected assertion failures in the focused replay. The changed tests cover actual integration outcomes, configuration-specific elapsed timing, authenticated logger records, and ambiguous output.
- The pinned Stryker 10.1.1 failed-baseline case uses the repository's `error-dry-run-fails` plant. The second process runs a fixture with a 600 ms Stryker dry-run limit. Both produce no mutation report and exit 2. The gate reports failed tests in the first case and the configured deadline in the second.
- The comparison and gate tests cover conflicting records, different process IDs or streams, forwarded marker text, invalid counts, malformed timing and an invalid clock value. Baseline diagnostics keep the original exact unread-entry error and the original stdout report order.
- Phase 2 affected Plants selected 326 of 326 plants and judged none locally. Full hosted Plants, full required CI and the independent phase review are outstanding. The diagnostics deliver #38 after verification. The advisory comparison and the decisions for #40 and #55 remain separate.
