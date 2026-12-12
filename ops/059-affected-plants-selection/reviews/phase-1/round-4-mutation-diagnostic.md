# Bounded Mutation diagnostic for affected Git inputs

The pinned run at `24eabd154c30c477383b0938b085df342a807af2` selected `gates/bin/plants.ts:634-724`. The runner used Node 26.13.0, Stryker, its Vitest runner and its TypeScript checker at 10.1.1, Vitest 5.0.5, and TypeScript 6.0.3. It retained per-test coverage, the gate coverage preload, one checker and one test runner. The three selected suites were `gates/test/plants-affected-inputs.test.ts`, `gates/test/plants-job.test.ts`, and `gates/test/plants.test.ts`.

Stryker instrumented 232 variants across one source file, and all 139 baseline tests passed. The outer 600-second envelope used a 590-second TERM deadline and a 10-second kill allowance. It returned 124 and produced no final JSON report. The highest recorded cgroup sample was 17,179,840,512 bytes. The 232 count describes instrumented variants. Every individual Mutation outcome is unresolved. The checkout-local effective inputs and timeout receipt are in `op059-git-stryker.R1O644/effective-input.json` and `op059-git-stryker.R1O644/bounded-result.json` under the operator's scratch area. [Coverage plan](round-4-git-coverage-plan.md)

## Replacement measurements

The integrated source retains blob `dd099687a164e94cbd87008575f9bc814908d51e` from the first run. Start with these disjoint inclusive ranges on that blob. Each is within the ordinary 30 changed-line limit for a file in a Mutation shard, even if every line in the section changed. [Shard policy](../../../../gates/lib/mutation/shards.ts#L1)

| Selector | Lines | Primary controls |
| --- | ---: | --- |
| `gates/bin/plants.ts:634-656` | 23 | Checkout resolution, descriptor identity helper, exact Git tree and index observations |
| `gates/bin/plants.ts:657-680` | 24 | Held parent and file descriptors, regular-file and location checks |
| `gates/bin/plants.ts:681-697` | 17 | File identity and mode, proof-only return, content read, decoding and closure |
| `gates/bin/plants.ts:698-724` | 27 | Pinned base, Git path discovery, order, manifest results and root Vitest result |

When a runner slot is available, measure each range serially in a fresh scratch directory at the exact checkout under review. Before launching, capture the selected source and test hashes, effective selector and configuration, tool versions, and current resource headroom. Keep the same three suites, coverage preload, `perTest`, TypeScript checker, single-worker profile, and required thresholds. Keep each completed raw JSON report and the outer termination record beside it. A setup error, missing report or timed-out process leaves that section unresolved. Stop on a setup error or an unexpected broader selection and resolve it before starting another section.

Record outcomes by file, full source span, mutator and exact replacement because runner-local IDs restart with each invocation. The shard policy describes variants spanning a cut as outside both entries. Where a concrete variant needs a bridge across a boundary, add a separately recorded inclusive range of at most 30 lines that contains the complete span. Treat repeated identities as one variant and retain any conflicting outcomes as unresolved. A variant wider than the limit cannot be assigned by these sections. The original instrumentation count can spot an inventory discrepancy, but the interrupted run left no complete identity list for exact reconciliation. The diagnostic supports focused witness decisions and the full hosted Mutation gate remains required.

## New-main replay preflight

Main `c105fc846ff00d4d4ca9b106d3e378fc0f16bbfb` integrated at signed merge `c5ba92cb919f5e515d04da66620a6e03fcf7d895`. The only shared entry was the generated run catalog, which kept the exact #66 and #71 rows. The canonical pin is `32fa757a34995f7c558bc27eba61cdef37e3af76`. Read-only Git preflight found both original signed red revisions still in branch ancestry and both historical overlay bases mergeable at the pin. Main preserved the original presence and blob identities of the six eligible replay paths in each base. The integrated behavior check and new Mutation measurements remain pending.
