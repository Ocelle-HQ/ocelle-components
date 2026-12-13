# Plants of phase 1

- base: `966eb6a61fe0436d4a49908fa5a553cb403c63c3`
- command: `pnpm --silent run gate:plants -- --affected 966eb6a61fe0436d4a49908fa5a553cb403c63c3 --list`
- exit: `0`

```text
note: affected: every plant, by gates/lib/storybook-build.ts (shared gate source)
plants: affected since 966eb6a61fe0436d4a49908fa5a553cb403c63c3: 326 of 326 plants selected, none judged (--list)
```

The shared gate edit selects the full inventory. Following the standing CI-first decision, the local execution used a scratch checkout containing the candidate. An untracked file inside the config-error Plant was its only affected path. [Standing CI-first decision](../../../022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf)

- command: `node <scratch>/gates/bin/plants.ts --root <scratch> --affected HEAD`
- exit: `0`

```text
note: affected: storybook-build/error-config-unreadable, by gates/plants/storybook-build/error-config-unreadable/probe.txt
note: plant time: storybook-build/error-config-unreadable: 1.4 s
plants: affected since HEAD: 1 of 326 plants judged, every plant as expected; not the Plants check
```

Replacing only the scratch gate library with its base version, then recording that version as the scratch baseline, repeated the same one-Plant selection. The command exited 1 because the old gate still exited 2 but its wrapper omitted `Expected identifier but found ";"`. The strengthened cause rejected it. The scratch changes were discarded.

## CLI and contract check

`pnpm --silent run gate:plants -- --plan` exited 0 and printed the JSON shard numbers 1 through 77. A bounded scratch root with the exact config-error Plant and live registry and workflow then exercised each mode.

| Mode | Exit | Actual outcome |
| --- | --- | --- |
| `--plan` | 0 | JSON `[1]` |
| Default | 1 | Ran the case and reported 55 expected structural findings for the deliberately sparse inventory. |
| `--shard 1` | 0 | Judged exactly the config-error Plant as expected. Its `storybook/.visual/plant-shards/1.json` reported one assigned case, with no skipped or unrun cases. |
| `--verdict <scratch>/storybook/.visual/plant-shards` | 1 | Read the complete report set. Stdout exactly matched the default run's structural findings and summary. |
| `--verdict <scratch>/no-reports` | 2 | Reported `shard 1 of 1 reported no result`. |

The two Content security contract entries were checked against the package-only build in the live workflow. `gates/bin/csp.ts` confirms that its scan is confined to `packages/*/dist/`.

## Storybook and local checks

The signed tests-only checkpoint `f35bd8fefbabf85bdb44851777450c33b457b176` recorded six intended failures and selected only the two Storybook test files. All 57 tests in those files passed on the correction, including the two real exit-2 configuration cases, the two real exit-1 story cases and the successful 445-story build. Typecheck and changed-file Code lint and Test lint passed. Full hosted Plants and Mutation remain required. [Recorded red](red-phase.log)

Canonical replay reproduced all six failures with the final tests applied to the base and passed on signed source `2d9c5fe54b5e4d9eed0a6ed515f6820952d650eb`. Sandbox paths and Sign-off passed. The native Mutation plan selected one shard for the 22 changed lines in `gates/lib/storybook-build.ts`, with no within-file cuts. [Canonical replay](tdd-check.json)

The first local Stryker run with the TypeScript checker was stopped under shared memory pressure after five minutes. It exited 143 before producing a report. The single-worker diagnostic with the pinned Stryker 10.1.1 runner and the 51 in-process Storybook tests finished on `2d9c5fe54b5e4d9eed0a6ed515f6820952d650eb`. It killed all 52 mutants in `gates/lib/storybook-build.ts:119-131` and `gates/lib/storybook-build.ts:135-143`, with zero survivors, timeouts, uncovered mutants or errors. The diagnostic ran without Stryker's TypeScript checker. The separate Typecheck and the required hosted Mutation check use their standard configurations.

## Review round 1 diagnostic correction

The original phase base still selects all 326 Plants through the shared Storybook gate library. The affected list exited 0 and judged zero. The standard plan still returned 77 shards. The targeted scratch run exited 0, with this actual output.

```text
note: affected: storybook-build/error-config-unreadable, by gates/plants/storybook-build/error-config-unreadable/probe.txt
note: plant time: storybook-build/error-config-unreadable: 2.3 s
plants: affected since HEAD: 1 of 326 plants judged, every plant as expected; not the Plants check
```

The same selection against the original phase gate again rejected its wrapper-only syntax diagnostic with exit 1. The bounded shard, default, complete-verdict and missing-report results reproduced the original CLI contract proof. All 77 tests across the two focused Storybook files passed, along with Typecheck and changed-file Code and Test lint. The strengthened continuation and whitespace inputs passed the 15 focused classifier cases. Full hosted Plants and typed Mutation remain required. The reduced phase Mutation result above applies to its recorded revision. [Round 1 fix](round-1-fixes.md)
