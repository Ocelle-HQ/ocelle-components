# Phase 1 review round 2 fixes

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R2-01 | fixed | `2f314bdf` records an assertion failure on `minimatch@11.0.1` against the required `11.0.9`. The `qs` resolution and both production-absence assertions are retained. [Recorded red proof](red-fix-2.log) | The five parent-scoped minimatch overrides and regenerated lockfile select `11.0.9`. [Overrides](../../../../pnpm-workspace.yaml) · [Candidate verification](../../disposition.md#npm-advisory-comparison) |

The test checks resolved versions before production absence so the changed red hunk contains the failing assertion. Its assertion source identity is unchanged, preserving the original phase replay.

Pinned pnpm regenerated the lockfile under the existing supply-chain settings. The correction removed the two remaining minimatch advisories and introduced no npm advisory relative to main. The extracted release payloads for tokens, styles and elements are byte-for-byte identical to the verified base. [Verification details](../../disposition.md#verification)

The affected Plants list selected all 326 and judged none. Full hosted Plants and the remaining required checks must pass on the corrected PR head. The refreshed SonarCloud result also remains to be checked. [Plants record](plants.md)
