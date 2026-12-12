# T009 archive reconciliation and stock proof status

The promoted Phase 1 candidate is `34d204992e35485a23c38d48b76d47eb3ed4d532` (tree `06bff68406f5a341da4d773dca07086ab1b259c9`, phase base `a71681895a15b788b7b8e1df75839f2b0fcc76d2`). It is a fast-forward from the original feature tip `13740560bf8f69a038666cafebb29b9a017a1027`. The two archive refs remain available.

Both archive tips have the same blobs for the button, tooltip and private bridge. The early archive `3fc8038f2250999df9710229912d335a5afebe6f` and the promoted tip differ in only two runnable files. In the source suite the later tip describes the exact delayed managed-node assertion and observes the stale owner's real refresh. The built suite adds the corresponding stale-owner post-refresh observation. Both retain the title-derived name and late cleanup cases. The later history preserves independent red pointers for phase `4c6fa239c74a1195828882c143d8340702f77538` and fix-1 `831750de93b668aa661335f5b9a3255e8edda4a2`. [Archived ownership and replay evidence](t009-ownership-observer-evidence.md)

## Stock Mutation and affected Plants

The local `pnpm --silent run gate:mutation -- --base <phase-base> --plan` at that exact candidate reproduced the six-selector hosted plan byte-for-byte, SHA-256 `1beb65dd74754a9ad4938ba881fd23a14194c5aaf608050952c7702a3e25cd82`. Stock selector 4 is `packages/elements/src/ocelle-tooltip.ts:431-460`.

The hosted plan job succeeded and the selector 4 job was cancelled in its stock Mutation step after roughly 75 minutes. The exact [shard artifact](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47335659181/artifacts/15848376259) has ZIP SHA-256 `8ba6aa1fb93e7a6125e745fe51a786e3b2c97a815e3c599df53b3b00c502b7b3`. Its `revisions.json`, `inputs.sha256` and `started-at` pin the candidate, tree, base, plan digest, invocation, tool versions and the previously absent mutation report. The artifact has no completed report or gate stdout, exit status, or final stage. This evidence does not tell whether the job reached the initial test run or an individual mutant before cancellation. The current stock verdict remains due. [Plan job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47335659181/job/145050222162) · [Shard job](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47335659181/job/145050602132)

The local `gate:plants -- --affected <phase-base> --list` selected the same 21 of 326 cases and judged none. The preceding [affected run](plants.md) judged 16 with five Visual cases skipped. T009 still needs the applicable container results, stock Mutation judgment and independent disposition. Ordinary required CI remains a landing condition.

## Focused ownership controls

The six selected tests passed against the archived executable and test files with Node 26.13.0, pnpm 12.16.1 and the configured local Chromium 156.0.8078.79 override. Both established native-title cases passed (log SHA-256 `998f495adeaacdbea0fa0366c69318890d167e31df3db1d23e744c8a6d303577`). The source and built late-owner cleanup controls and the built stale-root refresh passed (log SHA-256 `282962c0c7377eb45677160fb505d8b1a86774432fd9e9d4c8cbf23452164232`). The separately selected source stale-root refresh also passed (log SHA-256 `d18db63b83c940a711e5b694c5d713c8cc635b9418f1e0ef50cafb318af241c5`). The title-only invocation reported three Vite dependency optimization warnings and completed successfully. These targeted results cover the two archive branches' distinct ownership assertions.

## Fresh canonical replay

`tdd-check.sh 1` passed on the exact promoted archive head, using the configured local Chromium executable above. The original signed phase and fix producers reproduced all 34 and two assertions, respectively. Their final historical overlays recovered the same archived project, file, case, assertion source, occurrence and physical line identities. The committed-head lane passed all nine selected files, matching the prior complete scope. The structured [replay receipt](tdd-check.json) has SHA-256 `9bb6109acd3ff8c58ddc10bbfe9955998429945a4f6271337734ac66df502c1b`.

All ten hashes from the hosted shard artifact also matched the locally installed lockfile and checked-out gate, workflow, configuration and toolchain input files. The hosted job still has no terminal stock verdict.
