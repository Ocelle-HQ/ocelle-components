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

The canvas pair selects lines 511–540 of `ocelle-workflow-canvas.ts` and lines 391–420 of the shared `workflow-canvas-viewport.ts`. Its coverage witnesses are the ordinary Chromium curved-host clip test through the viewport helper and the named pan/zoom/Fit Chromium touch case. The chrome pair selects the original entries `icons.ts:24-134` and `ocelle-button.ts:224-253`; it requires a raw classified static mutant in the icons arm and in the compacted arm. The comparison checks requested selectors, effective diff ranges and positive raw coverage witnesses before accepting an otherwise matching inventory. Both completed hosted comparisons confirmed the named canvas and static chrome witnesses.

The button baseline resolves the original `ocelle-button.ts:511-540` entry from the issue's recorded head and its original base `b594b7e98bb5480aad9cc8dcf0bd3f7f378f920f`. That entry remains unpaired in the compacted plan. The two independent jobs use the historical 45-minute cap and separately record their hosted conclusion and elapsed time. On an additional workflow attempt, the expected job list is the same and receipts carry its new attempt number. Record failed, cancelled or missing jobs before any headroom conclusion. Compare the slowest eligible passing job × 1.5 with the cap only after every expected button job is accounted for and passed.

Both advisory comparisons matched the canvas and chrome pairs. The second run also matched the two independent button controls. Each run reported `firstUseMeasured: false` and `promotionEligible: false`. The required mutation planner and checks continue to use the ordinary selection. [First comparison](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47269268385) · [Second comparison](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47274170666)

## Phase 2 local evidence for #38

- The signed test-only red commit `ac4169d2` recorded 17 expected assertion failures in the focused replay. The changed tests cover actual integration outcomes, configuration-specific elapsed timing, authenticated logger records, and ambiguous output.
- The pinned Stryker 10.1.1 failed-baseline case uses the repository's `error-dry-run-fails` plant. The second process runs a fixture with a 600 ms Stryker dry-run limit. Both produce no mutation report and exit 2. The gate reports failed tests in the first case and the configured deadline in the second.
- The comparison and gate tests cover conflicting records, different process IDs or streams, forwarded marker text, invalid counts, malformed timing and an invalid clock value. Baseline diagnostics keep the original exact unread-entry error and the original stdout report order.
- Phase 2 affected Plants selected 326 of 326 plants and judged none locally. The independent phase review approved the diagnostic, and full hosted Plants and required CI are pending. The diagnostics deliver #38 after verification. The advisory comparison and the decisions for #40 and #55 remain separate.

## Independent landing corrections

- The repeatable comparison now checks each arm's reported exit against its exact mutant inventory. Button headroom requires verified passing gate and job outcomes for every expected attempt, with the receipt and archived bytes bound to that attempt.
- Test-first replay recorded 13 additional assertion failures. The corrected source passed 255 focused tests, three pinned Stryker cases and exact-head SonarCloud with zero annotations. [Phase review](reviews/phase-1/round-4.md) · [SonarCloud](https://github.com/Ocelle-HQ/ocelle-components/runs/144782000797)
- The integrated landing review approved all three corrections against current main. [Landing review](reviews/landing/round-2.md) · [PR #127 checks](https://github.com/Ocelle-HQ/ocelle-components/pull/127/checks)

## Final lint and replay correction

The hosted lint pass on the earlier candidate found five unsafe test matcher return types. The correction changes only TypeScript assertions on those matcher expressions. Independent TypeScript 6.0.3 emission produced identical JavaScript for both files. All 23 comparator cases and the integrated 790-file Code lint passed. The two canonical phase replays retained every historical assertion and passed against current main. The Phase 2 Plants receipt now records its exact folded base, and each phase listed all 326 cases with none judged. Both phase and landing reviews approved the corrected candidate. [Phase review](reviews/phase-2/round-5.md) · [Landing review](reviews/landing/round-3.md)

## Second advisory comparison

Run `47274170666` attempt 1 completed all eight sample jobs on hosted merge `1f9a0b52631632d554165e59059c0fd9d9516380`. The recorded PR head was `5832e8b7` and the run was based on `8f9f306d`. Combined canvas controls took 3,569,878 ms and the candidate took 1,795,901 ms. Combined chrome controls took 3,972,672 ms and the candidate took 1,985,112 ms. The slower passing button control took 2,697,000 ms. Applying the 1.5× headroom rule to the 2,700,000 ms cap gives a margin of −1,345,500 ms. #40 promotion and #55 remain open, and #38 requires green required CI on the final candidate. [Advisory comparison](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47274170666) · [Required checks](https://github.com/Ocelle-HQ/ocelle-components/pull/127/checks)

## Latest landing verification

The counted advisory comparison preserves exact string identity and duplicate counts at both private equality sites. All 222 paired focused cases passed. Seven CLI captures, including status and saved receipts, matched byte for byte. Four exact mutated alternatives failed the intended 10, 1, 1 and 11 checks. Scoped TypeScript and Code lint passed. [T024 verification](reviews/phase-2/round-6-hosted-proof.md) · [Independent landing recheck](reviews/landing/round-5.md)

The ordinary replays ran on `6894be8dc0d8dad31bb596ff56fe9112d5c2ddf2` with actual main `7913a21c3ac49da8c07e4d90bf52d9529ae5ff97`. Phase 1 preserved its 15, 4 and 13 assertion groups and the expected pre-scaffold missing-module result. Phase 2 preserved its 17, 8 and 2 assertion groups. Each replay passed all seven selected head files. Fresh required hosted CI and SonarCloud remain pending at this recorded milestone. [Phase 1 replay](reviews/phase-1/tdd-check.json) · [Phase 2 replay](reviews/phase-2/tdd-check.json)

The third advisory comparison matched all eight jobs and still reported `firstUseMeasured: false` and `promotionEligible: false`. The slowest passing button control took 2,606 seconds against a 2,700-second cap. Applying the 1.5× requirement leaves a margin of −1,209 seconds. The required Mutation selection stays in place, and #40 and #55 remain open. [Third advisory comparison](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47287558938)

## Round seven current-main checks

Both stock replays passed all eight selected head files at `819180c27d6c4a28441b6855d609183aaf5a169f` with main `7913a21c3ac49da8c07e4d90bf52d9529ae5ff97`. All 59 historical assertion identities match the prior signed receipts. Phase 1 also retained the expected pre-scaffold missing-module result. The additional selected file exercises the ordinary advisory CLI entry in a child process. The signed reviews approve the scoped changes. The earlier stock shard cancelled after reporting a receipt finding. Fresh exact required Mutation, Plants and SonarCloud results remain due for #38. [Phase 1 replay](reviews/phase-1/tdd-check.json) · [Phase 2 replay](reviews/phase-2/tdd-check.json) · [Landing review](reviews/landing/round-6.md)

## Round eight current-main checks

Both replays on `160c05f0460710eed0f7be11cc8e3710d7ce86bc` preserved all 59 historical assertion identities and passed all eight files in each head. All 158 ordinary report cases passed before and after the recognizer relocation. Scoped Code lint, Test lint and repository Typecheck passed. The bounded local stock run ended at the workspace memory watchdog without a verdict. The signed reviews approve the scoped change for fresh required CI. [Stock proof](reviews/phase-2/round-8-stock-proof.md) · [Phase review](reviews/phase-2/round-8.md) · [Landing review](reviews/landing/round-7.md)

## Round nine recognizer tests

The former capped stock job and its next report shard completed in 229 and 217 seconds on the R8 merge. They reported five surviving variants in total and zero mutant timeouts. The R9 tests passed all 163 ordinary report cases and each of the five reported replacements reached its matching failing assertion. Scoped Code lint, Test lint and repository Typecheck passed. Both current-main replays retained all 59 historical assertions and passed the eight selected head files. The independent scope reviews approve a fresh required run. [R9 proof](reviews/phase-2/round-9-stock-proof.md) · [Phase review](reviews/phase-2/round-9.md) · [Landing review](reviews/landing/round-8.md)

## Advisory producer verification in phase 4

[PR #148](https://github.com/Ocelle-HQ/ocelle-components/pull/148) continues the test-first verifier separately from first-use eligibility. The command and its trust boundary are described in the [tooling guide](../../tooling/speckit/README.md#verify-one-advisory-mutation-job). The earlier live qualification applies only to its historical bytes.

The [phase evidence](reviews/phase-4/round-1-fixes.md) records the exact [required run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49095603421) and the [uncut phase check](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49095629037). [Phase round 2](reviews/phase-4/round-2.md) and [landing round 9](reviews/landing/round-9.md) approved. The phase fold preserved the integrated tree and its replay matched the original 140 assertions. The final PR records its own merge candidate and hosted checks.

The three earlier deliveries on main retain their original passing phase receipts. The generated summary displays nested historical red results for those phases. All four top-level replay statuses are pass. No change to the required workflow or promotion decision follows. First-use measurement remains open under #40.
