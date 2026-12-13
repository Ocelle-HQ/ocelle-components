# Round 9 stock Mutation proof

## Hosted candidate

The ordinary PR run `47393618294` checked out merge `08416fd9353386e6eeb9188f7bd53b3964bd2d94` for PR #141 head `d6379e0f9a56abaa9ef6a15ef75402a7cdfd077c` and main `4b43c8458872da0466ebadd47484501dcd4c0091`. Its required Mutation check failed on three surviving variants in three completed shards. The two individual regex timeouts in the committed-file shard and the checker diagnostics are separate from the surviving variants. [Hosted run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47393618294) · [Required Mutation result](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47393618294/job/145259671343)

| Reported variant | Local proof |
| --- | --- |
| `gates/bin/story-evidence.ts:665` · ConditionalExpression to `true` | Signed test commit `00304af89fff7e69f4de57d19710dbeeec293d72` adds ordinary exemption, stale exemption with a valid red ledger, missing ordinary evidence and helper-descriptor refusal controls. The pinned instrumenter reported four distinct `true` replacement spans on that line. Applying each span separately in a disposable checkout failed at least one of the four new cases. The unmodified implementation passed all four. [Hosted shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47393618294/job/145253573085) |
| `gates/bin/story-evidence.ts:526` · BlockStatement to `{}` | The targeted legacy Git read falls through to the same undefined result with an empty catch. Physically replacing the exact catch body preserved the missing-ledger refusal assertion. Signed commit `b5cc2ba9a7914c6eb03bdd2275255479ef4833b1` places the existing operator-specific directive directly before the separately positioned catch. The pinned Stryker 10.1.1 instrumenter comparison accounted for 1,215 candidates before and after the placement change. Only the exact catch replacement changed status, from active to Ignored with the recorded equivalence reason. [Hosted shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47393618294/job/145253573159) |
| `gates/lib/story-test-overlay.ts:86` · ConditionalExpression to `false` | Signed test commit `356b02ec49827ab25ee1d422b17a150332404094` appends one extra NUL after an otherwise genuine Git listing record. The unmodified implementation passed all 12 committed-file cases through the stock Mutation Vitest configuration. Replacing only `extra !== undefined` by `false` passed the 11 prior cases and failed the new refusal assertion. The unmodified reader refuses the extra terminator before requesting the blob. [Hosted shard](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47393618294/job/145253573254) |

The two evidence suites passed all 60 focused cases after the directive placement. Scoped Code lint passed for the evidence source and descriptor test, and scoped Test lint passed for the descriptor test. The physical variants ran in disposable checkouts and were restored after observation. The signed returns leave the canonical test files and CI definitions outside this correction.

## Canonical replay

The fresh canonical receipt for `d6379e0f9a56abaa9ef6a15ef75402a7cdfd077c` and the same pinned upstream `4b43c8458872da0466ebadd47484501dcd4c0091` has SHA-256 `25b79f7a7521893fc7d7b0bbffbe9072902080a9ac0dd5d9a8275986b8938dd8`. It reproduced all 17 phase and two fix-one assertion identities and their red final overlays, including exact project, file, case, assertion text, occurrence and helper identity. All 12 ordinary head files passed. Every lane ran fresh, and the receipt has no problems.

The correction returns still require a combined canonical replay, complete required hosted CI and independent landing review on their exact integrated candidate.
