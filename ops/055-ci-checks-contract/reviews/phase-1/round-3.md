---
phase: 1
round: 3
verdict: changes_requested
base: d3e130edeb91e6e82e6d746600af36e35a05940d
head: 81b5e1a552c8771d5b1fe7618b500d75630260d8
tdd_check: pass
---

# Phase 1 review, round 3

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R3-01 | blocking | `gates/lib/ci-checks-contract.ts:125–135` | The raw delimiter check still uses JavaScript `trim()`, which removes characters that GFM treats as table source. A single U+00A0 nonbreaking space before the first pipe or after the last pipe makes the required table disappear in GFM. The real Plants aggregate accepts both inputs with exit 0 and all 331 case reports present. | Validate the raw delimiter's actual Markdown whitespace and structure with complete-report negatives for both sides. Retain the aligned delimiter and ordinary whitespace controls. |
| R3-02 | blocking | `gates/lib/ci-checks-contract.ts:39–83` | A raw HTML `<pre>` block can absorb the required inventory. Inserting `<pre>` before `## Required checks` and `</pre>` before `## Helper jobs` makes GFM omit the required heading and table. The parser still treats the contents as top-level Markdown, and the real Plants aggregate exits 0 with all 331 reports. | Exclude raw HTML block contents from the recognized inventory or reject that block context. Add a failing real verdict case for this boundary while preserving valid heading and descriptive-cell comments, fenced examples and ordinary visible Markdown. |

I copied the exact registry, workflow, live contract and case inventory into scratch, then generated one matching report for each planned shard. The unchanged contract and the valid controls exited 0 with 331 judged cases. I rendered every variant with `cmarkgfm` 2025.10.22 and checked the HTML element types and text. [GFM HTML blocks](https://github.github.com/gfm/#html-blocks) · [GFM tables](https://github.github.com/gfm/#tables-extension-)

| Contract variant | Plants exit | GFM tables | Required heading | Typecheck table cell |
| --- | --- | --- | --- | --- |
| Unchanged, aligned delimiter, or valid comments in heading and cell text | 0 | 2 | present | present |
| Comment between the heading markers | 1 | 2 | absent | present |
| Comment inside a required delimiter cell | 1 | 1 | present | absent |
| U+00A0 immediately before or after the required delimiter line | 0 | 1 | present | absent |
| Required section inside raw `<pre>` | 0 | 1 | absent | absent |

All runs had empty stderr. The three false-clean inputs printed the ordinary success line for 331 cases of 18 gates and the registry.

## Test quality

The canonical replay at `7a7dca5cd500704ecbfd17f3812054c7619b87b7` retains the 41 original, nine first-fix and two second-fix assertion failures with exit 1 on their respective bases, exit 0 on the fixed head and no deferred suites or problems. The reviewed head adds only replay receipts. The second-fix test commit adds the exact raw comment negatives and a positive for visible comments. The retained tests have no changes after that red commit. [Canonical replay](tdd-check.json) · [Second fix red](red-fix-2.log)

## Checks run

- Independently passed 15 focused registry and real CLI tests covering the original block syntax cases, valid visible Markdown and the retained job-name and fixture input controls. Independently ran the aggregate and GFM probes above. The correction receipt also records 65 focused cases and passing typecheck and scoped lint. [Round 2 correction receipt](round-2-fixes.md)
- Repeated the affected Plants list on the recorded phase base. The 331 selections matched and none were judged. The correction records all 13 registry Plants judged as expected. The correction did not rerun local Mutation. Full hosted Mutation and Plants remain required. [Plants receipt](plants.md)
- Verified exact branch head, whitespace and the signed second-fix test scope.

## Earlier findings

R2-01's two reported comment transformations are resolved. The raw heading marker and raw delimiter comment case now each produce the exact contract finding. R3-01 and R3-02 record remaining block syntax false cleans. The retained multiline YAML name, missing or unreadable fixture path and original hidden inventory assertions continue to pass.
