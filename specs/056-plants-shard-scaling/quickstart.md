# Verify Plants shard scaling

## Prerequisites

Use the repository-pinned Node, pnpm, browser, Docker/Podman and Visual image. Install through `pnpm run setup:online` in hosted runners, or the prepared offline store for focused work. Start from a clean checkout and record the exact tested Git commit and tree. Keep phase-local `--affected` separate from qualification.

## Focused contract checks

```sh
pnpm exec vitest run --project gates \
  gates/test/plant-runner.test.ts gates/test/plant-repo.test.ts \
  gates/test/ci-workflow.test.ts
pnpm exec vitest run --project gates-integration \
  gates/test/integration/plants.test.ts gates/test/integration/plant-repo.test.ts
pnpm --silent run gate:plants -- --plan
```

Extend the focused selections with the plan, receipt, reducer and cleanup tests during implementation. Verify a stable legacy plan and ordered exact outcomes. Test seeded failures in different bands, ordinary and expected-error cases, forged-looking report data with the wrong producer identity, and each missing, extra, duplicate, malformed, stale, skipped or incomplete result. Include a plausible receipt from an actual failed or cancelled current shard and preserve expected exit `1` findings from completed execution. Test sufficient and recoverable low disk, timeouts with no leftover worker and an unrecoverable floor. Test the exact thresholds and require missing measurements to remain unverified. GitHub job and disk proof uses the exact-candidate CI receipts.

## Matched hosted evidence

1. Review the historical PR #120 baseline, attempt 1. Export its job and step times, count missing or zero-length step measurements explicitly, and keep 445 story IDs and 326 case IDs tied to the reviewed inputs. Report PR #43 and #50 as historical context. Use the stored metadata rather than inferring timing from the phase gate's logs. [Historical baseline](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47235399789)
2. Run the proposed same-repository advisory workflow using the documented opt-in `<!-- verify-plants-scaling -->`. Compare the old full control and new path against one exact tested merge, equivalent runner image/arch and resource conditions, same action/tool and container pins, lockfile, story/baseline/exception inventory and plant descriptors. Record cache hit/miss, prepared artifacts and peak disk plus foreground and post-work, and compare cache conditions separately if different. Use one full paired attempt and at least one independent representative repeat for the slowest paths and disk profiles. Any fresh full acceptance run must stand alone, without borrowed shards from either measurement.
3. In focused matched samples, compare the scoped `visual/fail-xhr` candidate, repository-dependent `visual/fail-token-changed`, whole-repository passes, a full-scope Axe exception case, a fixed early error, the font-file case and a non-browser shard. Compare the same tests with and without one unrelated story addition and one relevant story addition. Require exact preserved outcomes, stable local work for the unrelated addition, coverage of the added relevant story and its newly affected findings. Include a passing gate, one existing expected finding and deliberately omitted evidence. Do not accept mismatched base/tree, mixed attempts, missing jobs, absent engine evidence or a synthetic result with an unobserved expected key.
4. Collect every current job from preparation through aggregate conclusion. Record the official elapsed time, cleanup, Plants step, post-work, actual mount/sampled bytes and verified job-end lower bound, maximum time, minimum reserve and total runner time for each arm. Include every helper that performs or verifies the candidate work as well as the plan-to-verdict span. Require 100% planned stages/jobs and exact story-theme/engine/run and case coverage. Compare to the historical baseline separately where input size has grown. Keep insufficient or contradictory fields marked unverified. Verify independent required Visual and Accessibility for the exact candidate.
5. After the advisory evidence is independently verified, exercise the promoted required workflow on the actual integrated candidate. Qualify only if every expected shard remains at or below 570 seconds and at or above the 4 GiB floor on one complete current attempt, and the full aggregate, independent gates and integration evidence pass. Keep approval and disposition attached to the evidence. Required merge checks remain the normal landing path.

## Independent integration timings

Run each normal hosted selection below on matched before/after source inputs and runner conditions. Do not set an alternative timeout. Retain full expected result lines and test identities, exact tested revision and attempt, and per-case and component timings. Determine the largest affected case in each suite. A focused timing run does not replace the required `Unit tests` result on the same candidate.

```sh
pnpm exec vitest run --project gates-integration gates/test/integration/visual.test.ts
pnpm exec vitest run --project gates-integration gates/test/integration/axe.test.ts
pnpm exec vitest run --project gates-integration gates/test/integration/plants-robustness.test.ts
```

- Visual completes in at most 1,200 seconds, with two Docker captures of every indexed story/theme, exact baseline match and no unexpected retained outputs.
- Each Axe case completes in at most 600 seconds, with complete repository story-theme count and exception notes, both findings for the added unlabelled-button story, pre-build malformed-exceptions error and missing-browser cause.
- Each of the three synthetic variants completes in at most 600 seconds, with passing contrast, every existing contrast, brand-rule and registry verdict and exactly the omitted-gate reports. Record these times independently of the Storybook workload.
