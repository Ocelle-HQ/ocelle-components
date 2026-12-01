# Release v1.0.0 verification

Phase 6 (Polish, T067 to T069) of mission 030, on branch `claude/011-release-v1`. The local runs below are on commit
`011c4bba` (phase 6 base `bfda199c` plus the folded round 2 notes of phase 5, which change only `RELEASING.md` and
`tasks.md`), in this session's container: Node v22.23.5, pnpm 12.16.1, 4 CPUs, full history (not a shallow clone), no
container engine and no Playwright browser of the pinned version.

No pull request exists yet, and this session cannot read CI (`gh api` is denied). Every result that only CI can give
is listed under "Pending: needs the pull request's CI run", with what the operator reads and where. No CI duration is
recorded here: the only durations below are local and labelled so.

## T067: plants and fast gates on the whole branch (local)

### Fast gates

| Command | Exit | Output (last line) |
| --- | ---: | --- |
| `pnpm run gate:typecheck` | 0 | `typecheck: no type error in the files of tsconfig.json` |
| `pnpm run gate:lint` | 0 | `lint: 782 files checked, no finding` |
| `pnpm run gate:test-lint` | 0 | `test-lint: 588 files checked, no finding` |
| `pnpm run gate:pins` | 0 | `pins: 5 manifests checked, no finding` |
| `pnpm run gate:prefix` | 0 | `prefix: 876 files checked, no finding` |
| `pnpm run gate:sandbox-paths` | 0 | `sandbox-paths: 7254 tracked files checked, none holds a sandbox path (4 allowed files)` |
| `pnpm run gate:pack-contents` | 0 | `pack-contents: 3 packages at 1.0.0, each tarball exactly as declared` |
| `pnpm run gate:release-readiness` | 0 | `release-readiness: ready (17/17 rows, 0 secrets, version 1.0.0)` |
| `pnpm run gate:release-workflow` | 0 | `release-workflow: 8 files checked against 28 rules, no finding` |

The tests the phase's folded wording touches also pass: `gates/test/governance.test.ts` (18 tests) and the three
package readme tests (`packages/tokens/test/readme.test.ts`, `packages/styles/test/readme.test.ts`,
`packages/elements/test/node/readme.test.ts`, 1391 tests).

### Plants

`pnpm run gate:plants -- --affected 7af6180b2ac3027f565c296db3c03facfea86aaa` (the mission base, phase 0's
`base.sha`), run detached on commit `011c4bba`: **exit 2**, after 12393 s (local). Every plant was selected
(`note: affected: every plant, by .github/actions/release-prepare/action.yml (not mapped)`). Of the 408 plants, 362
were judged and none printed an unexpected verdict; the 46 visual plants were not run, the exit 2's only cause:

```text
plants: could not run: no container engine for 46 visual plants; start docker or podman, or run a partial job with --skip-container
[ELIFECYCLE] Command failed with exit code 2.
```

Accepted by the orchestrator for this run (no container engine here). The full output, verbatim and redacted, is in
`reviews/phase-6/plants.md`. The 46 visual plants, and every other plant again, are judged by CI's Plants check:
pending, below.

## T067: the two performance goals

The plan's goals (plan.md § Performance Goals) are measured on the branch's CI run. Local timings, from this
container, are given only as an indication; they are **local, not CI**, and they do not decide either goal.

| Measure | Local wall time (not CI) | Goal (CI) |
| --- | ---: | --- |
| `pnpm --filter "./packages/*" -r build` (the three packages, after an earlier build in the same checkout) | 4.7 s | the reference for pack-contents |
| `pnpm run gate:pack-contents` (builds the three packages itself, then packs and checks them) | 5.2 s | under the build time plus 30 s |
| `pnpm run gate:release-readiness` (full history, 149 non-merge commits on `HEAD`) | 4.6 s | under 60 s |
| `pnpm run gate:release-readiness -- --tag v1.0.0` | 4.5 s | (not a goal; quickstart § 2) |

Locally both goals hold with a wide margin. Whether they hold in CI is pending (below).

## Pending: needs the pull request's CI run

The orchestrator opens the pull request; these items are read on the CI run of its latest commit, on the pull
request's "Checks" tab (or `gh api repos/Ocelle-HQ/ocelle-components/commits/<latest commit>/check-runs`).

1. **The three new required checks are green.** pending: needs the pull request's CI run. The operator reads the
   check runs named "Pack contents", "Release readiness" and "Release workflow" of the CI workflow (`ci.yml`) on the
   latest commit: each must be "success".
2. **The full plant job is green.** pending: needs the pull request's CI run. The operator reads the check run
   "Plants" (the verdict over the "Plants plan" and "Plants shard" jobs of `ci.yml`) on the latest commit: it must be
   "success", which means every plant, the 46 visual plants included, was judged as expected.
3. **"Release dry run" is green on the pull request's latest commit.** pending: needs the pull request's CI run. The
   operator reads the check run "Release dry run" (the `verdict` job of `release-dry-run.yml`) on the latest commit:
   "success", with its `release-base`, `gates` and `prepare` jobs all succeeded (not skipped).
4. **The "Pack contents" gate-step duration.** pending: needs the pull request's CI run. In that run's "Pack
   contents" job, the duration of the step `Run pnpm run gate:pack-contents`; and, as the build time it is compared
   with, the duration of the "Build" step (`pnpm --filter "./packages/*" -r build`) of the "Release prepare" action
   in the `prepare` job of the same commit's "Release dry run" run. Goal: the gate step under the build step plus
   30 s.
5. **The "Release readiness" gate-step duration.** pending: needs the pull request's CI run. In that run's "Release
   readiness" job (checkout with `fetch-depth: 0`, so the full history), the duration of the step `Run pnpm run
   gate:release-readiness`. Goal: under 60 s.

A missed goal is reported to the operator, not dropped (plan.md § Performance Goals).

## T068: quickstart.md § 1 to § 4

| Section | Command | Result |
| --- | --- | --- |
| § 1 Tarballs | `pnpm run gate:pack-contents` | exit 0; `@ocelle/tokens@1.0.0: 22 files, 4 entry points`, `@ocelle/styles@1.0.0: 9 files, 2 entry points`, `@ocelle/elements@1.0.0: 264 files, 56 entry points`, `3 packages at 1.0.0, each tarball exactly as declared`. Plants: see T067. The "Pack contents" CI duration is pending (item 4 above). |
| § 2 Readiness | `pnpm run gate:release-readiness` | exit 0; `ready (17/17 rows, 0 secrets, version 1.0.0)`. |
| § 2 Readiness | `pnpm run gate:release-readiness -- --tag v1.0.0` | exit 0; `ready (17/17 rows, 0 secrets, version 1.0.0)`. The "Release readiness" CI duration is pending (item 5 above). |
| § 3 Workflow | `pnpm run gate:release-workflow` | exit 0; `8 files checked against 28 rules, no finding`. The "Release dry run" check on the pull request is pending (item 3 above). |
| § 4 Install check | `node gates/bin/install-check.ts --from-tarballs <dir>` | exit 0, on the three tarballs `pnpm pack` wrote from the build above into an empty directory (`pnpm run gate:pack-contents -- --tarballs <dir>` passes on them too): `the tarballs of @ocelle/tokens, @ocelle/styles and @ocelle/elements 1.0.0: no finding (no provenance step; the peer step checks the declared peer only)`. |
| § 4 Install check | `node gates/bin/install-check.ts --rehearse` | exit 0; six cases, each expected equal to actual: pass case `semver@7.7.2` pass; wrong repository, commit, workflow and ref of `semver@7.7.2` give `repository-mismatch`, `commit-mismatch`, `workflow-mismatch`, `ref-mismatch`; `lodash@4.17.21` gives `attestation-missing`; `rehearse: 6 of 6 cases behave`. |

§ 2's note that readiness is "not ready" on today's `main` describes `main` before this mission; on this branch it is
ready.

### § 5 The release

pending: the operator's release, after this mission merges (`RELEASING.md`, O1 to O8). No agent performs any of it.

## T069: sandbox paths and credential-shaped values

- `pnpm run gate:sandbox-paths`: exit 0, `7254 tracked files checked, none holds a sandbox path (4 allowed files)`.
- `pnpm run gate:release-readiness`: exit 0, `0 secrets`: its history scan of every commit of `HEAD` found no
  credential-shaped value.

No repository-wide problem was found.
