# Plants of phase 1

- Base `110917f2e4ab12cfffe6e85923480518a1dd0548`
- Signed test-only red `a0ede4e6e6670ea0ff28005a7ac2fe4f6289a404`. The canonical red command recorded eight intended assertions across the pure selector and the real CLI. [Recorded red](red-phase.log)
- `node gates/bin/plants.ts --affected 110917f2e4ab12cfffe6e85923480518a1dd0548 --list` exited 0. It selected all 327 Plants because `gates/bin/plants.ts` is shared gate source. It judged zero. The required hosted Plants run still judges the full inventory with both engines. [Standing CI-first decision](../../../022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf)
- The full `--plan` printed shards 1–77. The partition test keeps 48 Visual, 25 Axe and 254 other Plants, one more than the base. The existing complete report and structural controls still exercise `--verdict`.

```text
note: affected: every plant, by gates/bin/plants.ts (shared gate source)
plants: affected since 110917f2e4ab12cfffe6e85923480518a1dd0548: 327 of 327 plants selected, none judged (--list)
```

A scratch checkout contained the candidate's fixture and code. The only change from its local Git base was an untracked file inside the new Plant. The real outer command was `node <scratch>/gates/bin/plants.ts --root <scratch> --affected HEAD`. It exited 0 and judged exactly the new Plant. This uses the normal Unit tests gate and the pinned Chromium preflight. The nested proof only lists and used no browser captures or container engines.

```text
note: affected: unit-tests/pass-affected-selector-consumers, by gates/plants/unit-tests/pass-affected-selector-consumers/probe.txt
note: plant time: unit-tests/pass-affected-selector-consumers: 5.7 s
plants: affected since HEAD: 1 of 327 plants judged, every plant as expected; not the Plants check
```

In the same isolated setup, first the old selector and then the candidate selector with Mutation removed from the root Vitest reader set each made the same outer Plant exit 1. Each reported the `gates/test/affected-selector.test.ts:8` assertion. The positive runs used the unchanged candidate selector. The scratch changes were discarded.

The real CLI also checked the five literal PR #82 export additions, staged and effective working files in a nested Git workspace, all four Vitest reader families, ignored files, missing and malformed inputs, symlink and executable-mode controls and the registry guard. The selector check with actual release PR #121 registry and manifest inputs at `b5729a13536532a3f8573ede8c8ee9e3b8fe5c28` included Pack contents for additive exports and Pack contents plus Release readiness for package changelogs. Root README still selected zero. Required hosted checks and the orchestrator's final canonical replay remain pending.

Five focused suites passed 244 tests. The final in-process rerun passed 96 runner tests, including three additional published-package reader controls. Typecheck and changed-file Code lint and Test lint passed.

The narrow local `pnpm run gate:mutation -- --base 110917f2 --files gates/lib/plant-runner.ts:412-418` invocation was stopped at four minutes under the CI-first policy. It ended with SIGTERM and exit 143 before producing a verdict. The complete hosted Mutation check remains required.

## Review round 1 fix

Against the original base, the corrected CLI again listed all 327 Plants and judged zero. The full plan again returned shards 1–77. All five declared test files passed 252 tests, including the full-plan partition, completed required-verdict controls and the release and checkout-observation regressions. Typecheck, changed-file Code lint and Test lint passed.

The candidate scratch checkout repeated the normal affected run with a single untracked probe in the placed selector Plant. It exited 0 and judged exactly `unit-tests/pass-affected-selector-consumers`, with a 9.2-second Plant time. The prior local scoped Mutation result remains exit 143 without a report. Full Plants and Mutation remain required through hosted CI. [Round 1 fix](round-1-fixes.md)

## Review round 2 fix

The affected listing against the phase base `110917f2e4ab12cfffe6e85923480518a1dd0548` exited 0 and selected all 327, with `gates/bin/plants.ts (shared gate source)` as the reason and none judged. The full plan still printed shards 1 through 77. The unchanged runnable inventory passed 252 native focused tests, including the complete-report verdict controls. The nine selected affected integration cases passed with descriptor-location proof unavailable.

The ordinary targeted outer Plant command exited 0 and judged only `unit-tests/pass-affected-selector-consumers` with native descriptor observations (5.2 s) and with unavailable descriptor observations (4.4 s). The Plant checks the nested list-only result against the exact four native families or the exact full fallback as appropriate. The three isolated negative selector controls all returned exit 1. [Round 2 fix and exact inputs](round-2-fixes.md)

The previous scoped Mutation run remains exit 143 without a report. Full hosted Mutation, Plants and the rest of required CI remain pending, along with the orchestrator's fresh canonical replay of the test-only candidate.

## Review round 3 sort correction

The exact folded phase-base listing exited 0. It selected all 327 Plants via the shared gate source and judged zero. The normal full `--plan` returned shards 1 through 77. Full hosted Plants and Mutation remain required. [Equivalence checks](round-3-fixes.md)

```text
$ node gates/bin/plants.ts -- --affected 110917f2e4ab12cfffe6e85923480518a1dd0548 --list
note: affected: every plant, by gates/bin/plants.ts (shared gate source)
plants: affected since 110917f2e4ab12cfffe6e85923480518a1dd0548: 327 of 327 plants selected, none judged (--list)
```
