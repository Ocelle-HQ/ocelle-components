# Separate current-runner stock witnesses from the historical replay

The placement correction starts at `0fdd0c4ab2aa0fd79621ffa8dc9d7de3dc7de953`. The round 4 record binds the failed exact check to `18291a9ce602e8d8ba207a5a232eaed3f0cf76d2`. It reproduced the 17 phase and two fix-one producer assertions, and all four selected current-head files passed. The final overlay on the historical phase base failed during collection because the widened `story-phase.test.ts` imported `story-test-overlay.ts`, which that base does not contain. The base lane accepted no assertions. Preserve the failed canonical receipt with SHA-256 `c9d42e79d398e458775b66cf9c33adf14eed0c373bd0318de2e0ebf4822cd4f4`. [Round 4 operator finding](round-4.md) · [Round 3 reached witnesses](round-3-stock-proof.md)

## T011 one signed test-only relocation

Assign all four touched test paths to one consolidated test owner. Restore the following three original canonical files byte-for-byte from accepted revision `933cc99d21c9a7b4d0ec6036e50819dbf5361c49`. Keep the fourth canonical integration file and the existing scope file at the same bytes. Compare Git blobs against the accepted revision before signing.

| Path | Accepted Git blob |
| --- | --- |
| `gates/test/story-cache.test.ts` | `de0d5daaa7af2b6f04e2874035bfd0ed94392af1` |
| `gates/test/story-phase.test.ts` | `684d02e41627e9c47b5db6d29b23b3c223418b7a` |
| `gates/test/story-replay.test.ts` | `e7cb339ed6acf5c27d067d5fa48730a7d8ae9979` |
| `gates/test/integration/test-workflow-evidence.test.ts` | `2dba620eee1acfbbeb0b16e9828fc4f6add3c4e6` |
| `ops/068-story-replay-test-helper/reviews/phase-1/test-scope.txt` | `eae1c7f1ba16854cc61e78bee4c86bc6e8eb2627` |

Move only the 13 newly added cases from signed returns `32aa9117b`, `f562d1478`, `98b4f7e3e` and `9139b98f1` into the single ordinary file `gates/test/story-helper-coverage.test.ts`. Preserve the exact full case labels, suite groups, distinguishing assertions, input bytes, expected outcomes and the test-specific fixture mechanics. Use the existing ordinary source imports and copy only the small private fixtures or helper pieces these cases actually need. The original test files remain independent. Existing signed commits and physical and native evidence remain in history with their original file paths.

| Cases | Exact fixture behavior to retain |
| --- | --- |
| 1 cache key | Ordinary key stability with only the composer file perturbed, alongside the existing admitted helper-key comparison pattern. |
| 5 parser | Unique top-level body with unrelated nested function retained; parse diagnostic outside a valid helper; duplicate declaration with one nested; nested-only requested function; top-level declaration without a body. Preserve checked Git blobs, TypeScript parser path, independently expected effective text and adjusted assertion positions. |
| 6 writer | Shorter effective output and tail removal with closure; restored-byte and effective-byte mismatch cases as separate named rows; directory at the owned destination; changed effective bytes during post-write verification; incomplete write before truncation and closure. Carry the owned temporary data, exact digests and error messages, real byte/length and descriptor identity assertions, and cleanup. Keep any existing scoped built-in instrumentation serialized and restored in its original `finally` paths. |
| 1 cache eligibility | Legacy base receipt reuse with the same admitted status and exact fresh-worker outcome in the historical-helper case. Preserve the exact header, cache and historical identity checks and owned worktree fixture. |

The only test edits in the placement commit are the three exact restorations and the new ordinary file. Keep the production runner, exported helpers, existing Vitest and Stryker configurations, workflow, cache identities, phase scripts, canonical scope and signed historical reds intact. Use the default `gates` project, which includes this path for stock Mutation and the normal Unit inventory. Keep the supplemental suite independent of the historical final overlay. [Round 3 assignments and evidence](round-3-stock-plan.md) · [Ordinary Vitest project](../../../../vitest.config.ts#L313-L328) · [Stock project selection](../../../../vitest.mutation.config.ts)

## T010 exact discovery, paired evidence and canonical integration

Use the normal Unit planner and verify one exact `(gates, gates/test/story-helper-coverage.test.ts)` inventory row bound to the signed current candidate. Discover the file under the unchanged stock Mutation Vitest configuration as well. Run the exact new file under the ordinary project and record the 13 passing cases and their identities. Re-establish the four prior physical distinctions on the relocated tests with the original exact single replacements: ordinary cache key at L105, parse-diagnostic refusal at L107, removed truncation at L226, and helper-bearing base cache admission at L315. Keep healthy peers and compare names, expected values, reached assertions and restored source. Record the stock-only evidence separate from the historical canonical evidence.

Repeat the canonical phase check against the actual integrated main. Require the exact 17 phase and two fix-one assertions and their established final-overlay counterparts, plus the same four committed-head files passing. Confirm the three restored files, fourth unchanged file, scope and signed original red pins by exact bytes. Retain the complete #29 seven historical assertions and 43-case full original browser file, and the shared #111 391-unit plus nine-integration proof and continuing compatibility obligations. Once discovery and ordinary/canonical checks establish the placement, resume the exact representative stock composer run and complete T010's required CI and independent evidence. [Canonical scope](test-scope.txt) · [Accepted replay evidence](verification.md) · [Stock proof plan](round-3-stock-plan.md)
