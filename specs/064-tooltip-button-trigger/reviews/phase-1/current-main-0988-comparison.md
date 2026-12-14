# Current-main same-source comparison

Live main is `0988cf03f0e9a2967c7e7bc9982fa30510989749` and draft PR #145 source remains `4220196aa1d7252a5470d9b0dd647d244a3ccbbb`. The available GitHub synthetic merge `db7240f6731f155270aac0ecb8bdcde55743283d` incorporates the older main pin. The dry merge of the live draft source and current main produced tree `42220b1a03c417d08a16598680670120670f5ada`. In that comparison the three owned implementation files and the normal source, built and shared-scenario tooltip test files retain their published bytes. The wider Elements and Vitest differences reflect the older base of the published draft.

The private supplemental proof merges cleanly with actual main in tree `dd4b2259be6715d1098b96a9856a41a1e38ea06b`. Relative to exact tested supplemental head `40f9d238e4058fa4086f361c1fa56e58e7f66077`, it preserves every byte under Elements source and tests, the package and lock, and the ordinary and Mutation Vitest configs. Its gates, workflow and Spec Kit code exactly match actual main. Main added the #141 shared story runner and overlay changes, so the new candidate requires a fresh exact canonical replay.

| Historical replay input | Dry-merge tree against actual main |
| --- | --- |
| `a71681895a15b788b7b8e1df75839f2b0fcc76d2` | `c1711a0eb69778066f2cae847f481ab9fe06986c` |
| `d7c1a800a2152f875db254d6d6f242f9f1fefeb9` | `541b74d26d8d2462b766e72b81998c5587a81317` |

The previous e3e9031d exact replay at main 89d8 had 34 and two retained red assertions and nine green head files. The supplemental 40f9 exact head was green across the same nine project/file pairs, while its ordinary canonical result failed after an unrelated unchanged hover-delay assertion on the fix-red checkpoint. No fix-base was accepted in that run. See the [supplemental exact receipt](supplemental-40f9/observation.md).

No replay, required hosted run or publication occurred for the actual-main candidate. The supplemental historical-base probe remains deferred behind existing native workloads. Independent phase review, scoped Mutation and T009 remain open.
