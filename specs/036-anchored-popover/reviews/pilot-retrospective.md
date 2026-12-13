# Anchored popover pilot retrospective

The pilot delivered a nonmodal popover, viewport placement and four executable stories. The main integration uses the same component, story hosts and eight PNGs as the [audited pilot](https://github.com/Ocelle-HQ/ocelle-components/tree/ee6c3ae4c2e7cf9d816ed2211d91a1cb75b641db/specs/036-anchored-popover/reviews). [Integration inputs](main-integration.md) document the tool changes. The main-targeted PR still needs its own full run.

## Pilot measurements

Both runs used PR #108 on `e7658048a82d24714f8e395d814a396d2db9e0d2`, attempt 1. Both passed without reruns. Durations below run from the earliest job start to the last completion. Runner minutes sum elapsed job time, excluding skipped jobs, without billing multipliers or rounding individual jobs.

| Full CI | Signed head | Tested merge | Wall minutes | Runner minutes |
| --- | --- | --- | ---: | ---: |
| [Control](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46472373608) | `828af9d81e2294ca19ea854c79b21f6e4545c549` | `ebf604fadc775ab83ea24b22faf3a8441e5eb88b` | 64.3 | 1,666.0 |
| [Final pilot](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46488577218) | `ee6c3ae4c2e7cf9d816ed2211d91a1cb75b641db` | `2f984dfa36a5c4bdef26313b6e9f05640685b30b` | 66.9 | 1,647.0 |

Visual reuse was unavailable. The [delta](https://github.com/Ocelle-HQ/ocelle-components/compare/828af9d81e2294ca19ea854c79b21f6e4545c549...ee6c3ae4c2e7cf9d816ed2211d91a1cb75b641db) includes the history map, task list, pins and replay results alongside the review. The observer requires a signed review-only change. There were zero qualifying pairs and no runner savings claimed. The [live capture record](https://github.com/Ocelle-HQ/ocelle-components/blob/ee6c3ae4c2e7cf9d816ed2211d91a1cb75b641db/specs/036-anchored-popover/reviews/phase-3/capture.md) binds both engines and the eight checksums.

The [advisory comparison](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46092128875) matched 33 mutant identities and outcomes. Related selection took 160.278 seconds versus 1,953.122 seconds for the full selection on that shard. The [mixed comparison](https://github.com/Ocelle-HQ/ocelle-components/blob/ee6c3ae4c2e7cf9d816ed2211d91a1cb75b641db/specs/036-anchored-popover/reviews/phase-3/pilot-controls.md) matched 26 default and 47 element mutants. Ordinary Mutation determined each verdict.

## Integrating main

The first local result in 114.6 seconds identified a stale manifest count. The next two diagnostics caught missing inert tag metadata and a source path in the packed manifest test. Fresh red runs took 113, 63 and 49 seconds respectively across the three phases. A clean Phase 1 head run and a Phase 3 story run each reported one non-assertion error. Both suites passed separately, then replay passed on the unchanged candidates.

| Phase verification on main | Wall minutes | Runner minutes |
| --- | ---: | ---: |
| [Interaction](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49109837668) | 72.7 | 1,719.5 |
| [Placement](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49117772525) | 40.8 | 1,402.5 |
| [Stories](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49122411013) | 32.1 | 1,244.4 |

Each hosted phase passed on the first attempt. On future stacked pilots, compare the prerequisite's squash tree against the pilot base before work begins, then check every historical base and scaffold for merge conflicts as soon as the prerequisite lands. This can surface replay failures before a full browser run.
