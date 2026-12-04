# Phase 1 review round 1 fixes

| ID | Resolution | Red test | Where |
|---|---|---|---|
| R1-01 | fixed | `uses the same checkout for both causal arms when setup reads its working directory` and `rejects generated-input as causal red evidence` | [Causal replay](../../../../gates/bin/story-evidence.ts) and [isolated Vitest caches](../../../../gates/lib/vitest-run.ts) |
| R1-02 | fixed | `rejects generated-consumer as causal red evidence` and `rejects generated-helper as causal red evidence` | [Causal discovery and Git-bound sources](../../../../gates/bin/story-evidence.ts) |

The test-only commit `5d0c3e59` recorded four located assertion failures from false causal red records on the prior runner. [Canonical red replay](red-fix-1.log)

The two arms use fresh checkouts at the same physical path and the same worker inputs. Before executing cases, the runner compares their discovered files and a manifest of generated paths, permissions, content and allowed links. Causal workers have isolated caches. The pinned pnpm setup writes volatile timestamps into two dependency metadata files. The runner gives those fields the same values on disk within the isolated checkouts before comparing the files.

Every selected consumer must be a tracked regular file before either arm executes cases. The runner reads each selected assertion source and helper from its verified Git blob.

The five focused gate suites passed all 308 tests. All 11 selected real Git integration cases passed, including the original two positive causal recordings, the independent direct replay and the four regressions. A separate scratch worktree using the actual pinned `pnpm run setup:offline` recorded the fixture-only assertion in the candidate and observed the same case pass in the control. Repository typecheck, changed-file ESLint and the sandbox-path check passed.

The local affected Plants list selected all 326 plants and judged none. The standard local Mutation attempt from the implementation phase produced no report. Full hosted Mutation and Plants remain required. [Plants receipt](plants.md)
