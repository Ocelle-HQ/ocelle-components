# Settings dialog phase 2 verification

The initial baseline candidate `4baff2cbb8d989067c1621c9c5992ab2b153307a` builds on `adcf82cb820eba8717d45f6e3113420aadbf61b4`.

## Browser checks

- [Red](red-phase.log) at `4f2cf8f4875fc7940c3459b277d82c581322d3ac` reached the missing disclosure and missing story assertions after opening the working phase 1 dialog and loading the known pane action footer story.
- [Replay](tdd-check.json) matched all seven original failures on the phase base. The final head passed, including the repository baseline count test. The focused run of `pnpm exec vitest run settings-dialog.test.ts` passed all nine settings tests.
- The strict-CSP fixture exercised both dismissal paths, focus containment and return, keyboard and pointer navigation, the horizontal scroller and selection after collapse. The 320 px viewport at 100% and 200% and the 1000 px viewport at 200% all retained zero horizontal overflow in the dialog and inner scroller and reached all ten choices by Tab. The light, dark and forced-color runs retained visible focus and selection cues.
- The built Chromium example showed interpolated disclosure heights from 128 to 0 CSS pixels and back. The reduced-motion fixture had no active slide.
- Typecheck, test lint, focused ESLint and stylesheet lint passed. The Storybook build found 455 stories. The six [approved captures](baselines.md) include all three new stories in each theme.
- Initially axe could not determine the background of four off-screen detail nodes per theme. The scroll region now paints the sheet token itself. The stock `auditStoryTheme` helper then returned no violations or incomplete results on all six pairs at `e6f795cc58638b33d5a7520f54ed30cdfa86e84f`. The exception inventory is unchanged.

## Host preflight

```text
node tooling/speckit/bin/component-preflight.ts host --source storybook/stories/settings-dialog.ts --test storybook/test/unit/browser/settings-dialog.test.ts --project storybook-browser
{"source":"storybook/stories/settings-dialog.ts","test":"storybook/test/unit/browser/settings-dialog.test.ts","project":"storybook-browser","normalVitestConfig":"vitest.config.ts","strykerConfig":"stryker.config.json","mutationVitestConfig":"vitest.mutation.config.ts","normalProjects":["storybook-browser (chromium)"],"mutationProjects":["storybook-browser (chromium)"],"mutationEvidence":"required"}
```

## Scoped Mutation

Selected lines 6, 27–37, 85–93 and 97 in `storybook/stories/settings-dialog.ts` against the phase base. An early sandbox copy raced a local Storybook rebuild. A subsequent initial run failed without a named case. Running the mutation Vitest config and then Stryker's own dry run reproduced 7,067 passes. The initial baseline candidate command exited 0 with 20 killed, 4 compile errors and no survivors or timeouts.

```text
pnpm run gate:mutation -- --base adcf82cb820eba8717d45f6e3113420aadbf61b4 --files storybook/stories/settings-dialog.ts
$ node gates/bin/mutation.ts -- --base adcf82cb820eba8717d45f6e3113420aadbf61b4 --files storybook/stories/settings-dialog.ts
mutation: initial test run (stryker.config.json): passed; 7067 tests; 207118 ms
storybook/stories/settings-dialog.ts:27: mutation: compile-error: ConditionalExpression: replaced by true
storybook/stories/settings-dialog.ts:27: mutation: compile-error: ConditionalExpression: replaced by false
storybook/stories/settings-dialog.ts:30: mutation: compile-error: StringLiteral: replaced by ""
storybook/stories/settings-dialog.ts:85: mutation: compile-error: StringLiteral: replaced by ""
mutation: 24 mutants on the changed lines of 1 file, none survived; 0 timeouts, 4 compile errors, 0 zero-mutant entries; 0 equivalent records
```

## Hosted verification

[Run 49561622538](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49561622538) tested merge `45b20a403df0534c1954a16042a944c806745811` for head `4baff2cbb8d989067c1621c9c5992ab2b153307a`.

- [Storybook build](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49561622538/job/152602592494) reported `storybook-build: built 455 stories`.
- [Visual](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49561622538/job/152602591725) reported `visual: 910 captures match their baselines (docker+podman)`.
- [Axe](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49561622538/job/152602591973) reported `axe: 910 story-theme runs, 0 serious or critical; 132 notes (0 incomplete, 132 excepted)`.
- [Required Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49561622538/job/152618887256) passed.

Unit shard 0 separately caught a stale expected total in the repository Storybook build test. Commit `5e504e2e1fccd34231e656761e0a7e4a33317e45` changed only that expectation from 452 to the measured 455 stories. All eleven cases in `gates/test/integration/storybook-build.test.ts` passed locally after the change. The suite remains in local replay.

[Run 49569469323](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49569469323) tested `5e504e2e1fccd34231e656761e0a7e4a33317e45` at merge `c5aa9b39327edb7c06ba0b911c2c645a4ffbb7be`. All 19 required gates passed, including the [build](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49569469323/job/152630743578), [Visual](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49569469323/job/152630742626), [Accessibility](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49569469323/job/152630743869), [Mutation](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49569469323/job/152634883049), [Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49569469323/job/152651275905) and [16,304 tests](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49569469323/job/152654186551). Sonar also passed. Local replay passed on this head.
