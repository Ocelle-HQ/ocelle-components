# Verification: Manifest dist paths (#27)

The plan has no separate § Verification. This record lists what CI proves for PR #142, what was checked locally,
and what stays with the operator.

## Final candidate

- PR head: `4cbe4a6` on `claude/027-manifest-dist-paths`.
  - main `4b43c84` was merged as `d5ef6c5`, and current main `aa99e4b` as `8263585`. The second merge touches no
    file of this feature.
  - `4cbe4a6` pins both phases' replays to `aa99e4b` (`reviews/phase-{1,2}/replay-upstream.sha`).
  - Codex authored both commits, and they were pushed from the operator's side by mistake. The implement session
    reviewed them, and they were accepted and kept: the merge was needed before landing anyway.
- CI on the final head: [run 47461047938](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47461047938) succeeded. All 18 required checks of `gates/gates.json` at `4cbe4a6` passed, and so did Plants (all 77 shards). The one skipped job is the opt-in "Unit tests full suite comparison", which runs only with its PR-body marker.
- SonarCloud Code Analysis on the final head: success ([check run](https://github.com/Ocelle-HQ/ocelle-components/runs/145487061588)).
  The "D Reliability Rating on New Code" red on `d5ef6c5` and `acbe5e6` was cleared by operator round 6 (O6-01).

## What CI proves

- **Plants:** all 77 shards passed on `d5ef6c5`, including the 73 `axe` and `visual` plants that were not run
  locally under operator ruling (a) ([run 47378338706](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47378338706)).
  Only tests, review records and one comment-and-comparator change in `gates/bin/manifest.ts` came after it. All 77 shards
  passed again on the final head in [run 47461047938](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47461047938).
- **The merge resolution with #134:**
  - CI run [47394714494](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47394714494) on `acbe5e6`
    passed every required check.
  - On `d5ef6c5`, CI had two reds: the Mutation testing survivor at `scripts/manifest.ts:131` (O4-01) and
    unit shard 4, from the `src/` pins in `gates/test/integration/manifest.test.ts`. Both were fixed before
    `acbe5e6`.

## Local evidence

- **Red/green:**
  - Phase 1: red commit `8cd79a8` (folded SHAs, see `reviews/history-map.txt`).
  - Phase 2: red commit `501d52f`.
  - `tdd-check.sh` passed both phases at `df459c9`, before main was merged.
  - Operator round 4 kept that pre-merge evidence: the replay cannot pin main `4b43c84`, because merging it into
    the scaffold snapshot conflicts in `scripts/manifest.ts`.
- **Coverage folds without a red commit:**
  - O4-01 (T022) and O6-01 (T023) are behaviour-neutral.
  - Each shows hand-applied-mutant evidence that the phase 1 reviewer accepted in rounds 5 and 7.
- **Mutation, run against `origin/main`:**
  - `scripts/manifest.ts`: 164 mutants, none survived.
  - `gates/bin/manifest.ts`: 11 mutants, none survived, 1 equivalent record. The messages are unique by
    construction, and the record cites the lines.
- **Plants:** 256 of 256 non-visual, non-axe plants were run locally, as expected (`reviews/phase-1/plants.md`).
- **Vitest projects:**

  | Project | Passed |
  |---|---|
  | `elements-node` | 1438 |
  | `elements-build` | 59 |
  | `gates` | 3614 |
  | `tokens` | 174 |
  | `styles` | 114 |
  | `storybook` | 85 |
  | `storybook-integration` | 1097 |

  - `gates-integration`: 284 passed. The 7 failures are in the pixel and visual capture files, which need the pinned
    container; none reads the manifest.
  - The browser projects were left to CI.
- **FR-012:** `packages/elements/package.json` and `gates/lib/plant-repo.ts` have no diff against `origin/main`, so
  the release PR #121 keeps them.

## Reviews

- Phase 1: approved in round 3, after the fixes from rounds 1 and 2. Operator rounds 4 and 6 came from the
  landing pass and were approved in rounds 5 and 7.
- Phase 2: approved in round 1.
- Landing second opinion: approved in round 1 (`reviews/landing/round-1.md`), with notes L1-01 to L1-03:
  - L1-01, the SonarCloud red: folded as O6-01.
  - L1-02, a latent `.d.ts` mapping: no change required.
  - L1-03, `inheritedFrom` pointing at base modules the manifest does not list: from before this PR.

## Left to the operator

- **The merge:** agents never merge. The history fold was skipped, because the range holds the merge of main and
  folding would rewrite pushed history.
  - Squash-merge, if the repository's settings allow it.
  - Otherwise, keeping the merge commit is the operator's choice.
- **Rulesets, permissions and sign-off settings:** unchanged by this PR, so there is nothing to update.
