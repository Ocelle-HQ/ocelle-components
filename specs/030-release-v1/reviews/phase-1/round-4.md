---
phase: 1
round: 4
verdict: approved
base: 44fd04282f99f0395a4580b3a101ac527fdd3f9c
head: 34d75632e29ff64778fbff772922b3ac92d6622e
tdd_check: fail
---

# Phase 1 review, round 4

Change under review: `git diff 44fd0428..34d75632`. Round 3 (`32c9d7f8`) reviewed everything up to `39168069`. The
only commit after round 3 is `34d75632`. `git diff 32c9d7f8..HEAD --stat` shows four added files and nothing else:
`reviews/phase-{1,2,3,4}/operator-env-head-decision.md`, 27 lines each. No source, test, config, story, task or
fixture file changed. There are no uncommitted changes under `reviews/phase-1/`. The uncommitted changes in the
worktree belong to phases 2 to 4 and are not part of this review.

This round decides one question: does `reviews/phase-1/operator-env-head-decision.md` resolve R3-01? It does. Round 3's
other findings and evidence carry forward by reference to `round-3.md`.

`tdd-check.json` is still `fail`, generated at `39168069`. Its three problems are now all covered by operator decisions:

1. `final tests on base: no failing assertion`: covered by `operator-red-decision.md` and `operator-fold-decision.md`,
   as round 3 explains.
2. `final tests on scaffold: expected assertion failures did not match replayed failures`: covered, same cause.
3. `final tests on HEAD: non-assertion error in gates/test/integration/axe.test.ts`: now covered by
   `operator-env-head-decision.md` (see Earlier findings).

Round 1 set the precedent: it approved with `tdd_check: fail` when every listed problem was covered by a recorded
operator decision.

**Why I did not re-run `tdd-check.sh`.** The result cannot differ, because only documentation changed after
`39168069`:

- The four new files are under `specs/030-release-v1/reviews/`. No test, gate or library reads them.
  `grep -rE "operator-|reviews/phase"` over `gates/`, `packages/*/test` and `storybook/test` finds only comments.
  The two real reads (`axe-rules.test.ts:104` and the storybook-build fixtures) point at other, unchanged files.
- The head replay's selection, from `check-head.log`, holds no file that a change under `specs/` could affect.
- The base and scaffold replays run at fixed commits (`44fd0428`, `cea2bea8`) and do not depend on HEAD.
- The head problem is the axe timeout under load in this 4-CPU container. A re-run here hits the same limit.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| N4-01 | note | `specs/030-release-v1/reviews/phase-1/tdd-check.json` `focused.head.evidence`; `check-head.log` | The head replay is classified `invalid`, and it names only the first non-assertion error, the axe timeout. So the local run cannot show whether any other selected file was also red at HEAD. The decision also names the `visual-capture.test.ts:53` failure from the missing container engine. The phase-1 record does not show that failure, because the classification stops at the first error. Round 3's own runs give partial cover: all 16 phase-1 unit files and the two phase-1 integration files pass alone, and so does the axe test. The decision makes CI's Unit tests, Accessibility and Visual regression checks on the pushed head the proof, and a red one reopens the phase. That proof does not exist yet. | None in this phase. The landing pass must read those three CI checks on the pushed head before hand-off, as the decision requires. |
| N3-01 | note | carried from round 3 | `plants.md` is still the run on green `9a9b05d2`. CI's Plants check on the pushed head is the judge. | Unchanged: CI's Plants check must pass before merge. |
| N3-02 | note | carried from round 3 | `denyPatterns()` call-site edit in the fix commit; the assertion is unchanged. | none |
| N3-03 | note | carried from round 3 | `plantKeys()` StringLiteral mutants end as Timeout (killed). | none |
| N3-04 | note | carried from round 3 | CI has not yet run on the round-2 fix commits: shard times, full mutation, Pack contents, Plants, Unit tests, Visual regression, Accessibility, SonarCloud. | Must be green on the pushed head before merge. |

No blocking finding.

## Test quality

Unchanged since round 3, because no test or source file changed (`git diff 32c9d7f8..HEAD --stat`). Round 3's
analysis carries forward:

- red `fix-2` (`7df14c99`) was red on missing behaviour, with exactly three assertions;
- no test was weakened after its red commit (N3-02);
- no assertion is vacuous;
- `gate:test-lint` is clean;
- mutation: four shards, none with a survivor or NoCoverage, and both equivalent records checked.

I did not re-run mutation (no code changed).

## Checks run

On HEAD `34d75632`, in this container:

| Command | Exit | Result |
|---|---|---|
| `git diff 32c9d7f8..HEAD --stat` | 0 | 4 files, 108 insertions, all `reviews/phase-*/operator-env-head-decision.md` |
| `pnpm run gate:typecheck` | 0 | no type error |
| `pnpm exec vitest run --project gates gates/test/pack-contents.test.ts gates/test/pins-rules.test.ts gates/test/plant-repo.test.ts gates/test/plant-judge.test.ts` | 0 | 4 files, 418 tests passed |
| grep for test reads of review files | - | only comments, plus two reads of other, unchanged files (see above) |

Round 3's full check table at `39168069` carries forward, because the code is identical. It covers lint, test-lint,
pins, CSP, sandbox-paths, config-copies, pack-contents, the 16 phase-1 unit files, the two integration files, the
axe test alone (550 s), the plants `--list` and the mutation shards.

The verdict has no `deferred_ci` list, so step 3's same-candidate CI proof is not required for approval. The operator
decision names CI on the pushed head as the HEAD proof (N4-01, N3-04).

- **Tasks, Constitution, Plan:** unchanged since round 3. The new commit adds documentation only. It holds no
  home-directory or root paths, emails or tokens (checked in the diff), and it carries `Signed-off-by`.

## Earlier findings

- **R3-01: resolved by operator decision.** `reviews/phase-1/operator-env-head-decision.md` (commit `34d75632`)
  covers it in four ways:
  - It records the operator's answer "Accept, CI is proof" to this exact case: the axe test's 600 s timeout in the
    full head run at `39168069`, which passes alone in 522–550 s.
  - It accepts that failure, and the missing-container-engine failure of `visual-capture.test.ts`, for phases 1 to 4
    of the PR #121 operator rounds.
  - It names the replacement proof: the required Unit tests, Accessibility and Visual regression checks on the pushed
    head, read by the landing pass before hand-off.
  - It keeps every other head problem for the operator. The head problem in phase 1's `tdd-check.json` is exactly the
    covered axe timeout.

  This is route (b) of R3-01's required change. No code change was asked and none was made.
