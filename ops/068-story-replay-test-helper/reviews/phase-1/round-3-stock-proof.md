# First stock coverage witnesses

Three disjoint test returns passed the ordinary `gates` project at `98b4f7e3e` with 227 passing cases across the three existing files. Scoped Code lint and Test lint and repository Typecheck passed. The normal test report SHA-256 is `8ac9c57e8a335e8a25fec7fbc062070a9c78f00616360208ca1129ee585c87d0`. [Stock coverage plan](round-3-stock-plan.md)

| Area | Reached result with one exact replacement |
| --- | --- |
| Ordinary cache identity | Always including the helper composer at `story-cache.ts:105` broke the ordinary cache key's stability. The existing helper-enabled key still passed its comparison. |
| Parser diagnostic | Forcing the parser diagnostic condition false at `story-test-overlay.ts:107` failed the new case for a parse error outside an otherwise valid helper. |
| Truncation | Removing truncation at `story-test-overlay.ts:226` failed the ordinary assertion that the shorter verified output discards all previous trailing bytes. |

Each physical replacement was exercised separately, and the signed production file bytes were restored. The receipt has SHA-256 `05aa0b00a8640c6b071c875b1d5519eb128ab461e3e34b117c69d0a64d09a294`.

The serialized cache eligibility witness at `9139b98f1` passed on the unchanged runner. Its matched legacy replay reused the cached result, and its declared historical helper replay ran a worker to obtain new evidence. Replacing only the helper-absence operand at `story-evidence.ts:315` with `true` caused the test to receive the cached result where it required a fresh worker result. The exact representative stock judgment, complete canonical replay, and fresh required CI remain due. [Original hosted Mutation verdict](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47321390493/job/145005026712)
