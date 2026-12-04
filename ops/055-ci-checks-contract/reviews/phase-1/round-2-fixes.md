# Phase 1, round 2 fixes

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R2-01 | fixed | With complete passing shard reports, the real `--verdict` rejects a comment that splits the required heading marker and a comment in the required table delimiter. A valid comment in heading text or a descriptive cell still passes. | `gates/test/integration/plants.test.ts`, `gates/lib/ci-checks-contract.ts` |

The signed tests-only commit `fafdacae08a54331ea92573fb7832160f8021ba3` recorded two intended assertion failures in `red.sh 1 fix-2`. The unchanged contract passed with reports for all 331 cases. Splitting `## Required checks` with an inline comment or adding a comment in the raw required table delimiter returned exit 0 on the base. Each now returns exit 1 with one exact contract finding and empty stderr. The independent GFM render showed the corresponding heading or table missing. [Round 2 review](round-2.md) · [Recorded red run](red-fix-2.log)

The section scan uses the raw heading marker and retains the source table lines. The parser checks delimiters and separates cells before removing comments from visible content. The focused run passed all 65 selected tests, including prior visibility, quoted-name and fixture I/O cases. Typecheck and changed-file Code and Test lint passed. The registry-only affected run judged all 13 cases as expected. The full affected list selected the same 331 cases and judged none. [Affected Plants evidence](plants.md)

Canonical green replay and full hosted Plants and Mutation remain required. The correction did not rerun local Mutation.
