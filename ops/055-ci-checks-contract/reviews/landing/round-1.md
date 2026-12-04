---
scope: landing
phase: landing
round: 1
verdict: changes_requested
base: 40fe524e78cf6c71e70d386fcf24e94f33a5517a
head: b49678eff5a5f98e8e5c1b34c49a67e6f3800868
tree: 63a360b7285d6f4f4f5d2c6f764a1d26e4b61ebd
---

# Landing second opinion on PR #131

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| L1-01 | blocking | `gates/lib/ci-checks-contract.ts:15,172–191` | The scan recognizes a second inventory table only when its source rows begin with a pipe. GitHub Flavored Markdown permits optional outer pipes and renders the same second inventory table either way. The live Plants verdict accepted the second rendered inventory without outer pipes even though the approved format forbids extra inventory tables within a checked section. | Detect a second visible inventory table regardless of optional outer delimiters while retaining the required canonical table grammar. Add a real aggregate test with complete passing fixture reports. Keep existing controls for visible prose, escaped descriptions, and ignored examples. |

I inserted a second ordinary `Check | Job id | Job runs | Checkout and limits` table with one example row before the helper section of a scratch copy of the exact contract. I used the real `--verdict` entry point and the same 77 complete passing fixture reports for all 331 cases in each variant. The untouched input rendered two tables and returned exit 0. Both forms of the extra table rendered three tables in cmarkgfm. The extra table with outer pipes returned exit 1 and `Required checks must contain only one inventory table`. The same table without outer pipes returned exit 0 and reported that all 331 cases matched. [Approved contract format](../../plan.md#contract-format) · [GFM table syntax](https://github.github.com/gfm/#tables-extension-)

## Checks run

- The exact candidate integrates main `40fe524e`. The canonical receipt pins that main revision, shows exit 1 on the integrated base and exit 0 on the executable head, and preserves all five signed test-only checkpoints with 41, 9, 2, 3 and 1 expected assertion failures. The candidate differs from the replayed head only by evidence files. [Integrated replay](../phase-1/tdd-check.json) · [Phase approval](../phase-1/round-5.md)
- Independently passed 91 focused unit tests across Plants job and registry and 19 selected real Plants integration tests. The latter retain live verdict positives, unsupported workflow name negatives, hidden inventory and Markdown syntax negatives, and both live exit-2 and unreadable fixture controls. The fixture aggregate compares the same live registry and workflow as the direct check. The existing reports, check names, and workflow invocation retain their interfaces. [Registry tests](../../../../gates/test/registry.test.ts) · [Integration tests](../../../../gates/test/integration/plants.test.ts)
- The earlier phase proof records all 13 real registry Plants meeting their expectations, a full affected inventory of 331 with zero judged in the list, and the controlled count-comparison Mutation result. The new format's live baseline is 18 gate IDs, 19 required names and seven helpers. Full hosted Plants, Mutation and all other required checks remain due for the final candidate. [Phase verification](../phase-1/verification.md) · [PR checks](https://github.com/Ocelle-HQ/ocelle-components/pull/131/checks)
