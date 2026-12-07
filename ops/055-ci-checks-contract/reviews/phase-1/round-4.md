---
phase: 1
round: 4
verdict: changes_requested
base: d3e130edeb91e6e82e6d746600af36e35a05940d
head: 455369a0fe0d2c7956c8c3884ccf28fea97f716f
tdd_check: pass
---

# Phase 1 review, round 4

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| R4-01 | blocking | `gates/lib/ci-checks-contract.ts:75–85,107–120` | A lone carriage return can hide the required inventory in a GFM raw HTML block while the real Plants aggregate accepts it. The scanner only splits on LF and CRLF, so it misses a `<pre>` opener immediately after a lone CR. The approved contract format accepts LF or CRLF. | Reject unsupported bare CR line endings before recognizing inventory syntax. Add a test-only red with the hidden heading and all passing shard reports, and retain the visible LF and CRLF controls. |

In the exact live Markdown, insert `Example.\r<pre>\n` immediately before `## Required checks` and insert `</pre>\n\n` before `## Helper jobs`. Here `\r` means one literal CR byte. Rendering the exact bytes with `cmarkgfm` 2025.10.22 yields no required heading or Typecheck row and only one Markdown table, the helpers. The current `gate:plants -- --verdict` invocation exits 0 and prints `plants: 331 plants of 18 gates and the registry judged, every plant as expected`. All 77 shard reports cover the exact 331 fixture identities. The equivalent hidden block with only LF or only CRLF exits 1 with the expected missing required heading finding. [Contract format](../../plan.md#contract-format) · [GFM line endings](https://github.github.com/gfm/#characters-and-lines)

## Test quality

The canonical replay is `pass` at source head `41aafbd2fdb71f9421e38a78a962bd8d7859ca3c`. The review head adds replay artifacts with the same source, tests and runner inputs. The signed test-only commits record 41 original assertions and 9, 2 and 3 fix assertions in order. The final replay preserves the red evidence on each corresponding base and passes on the corrected source. Round 3's red reaches the three actual aggregate assertions for the two nonbreaking-space delimiters and the raw `pre` block. The test tree is identical to round 3's test-only commit. No replay suites are deferred. [Canonical replay](tdd-check.json) · [Round 3 red](red-fix-3.log)

## Checks run

- Independently rendered the exact scratch cases and ran the real Plants aggregate on all 77 matching reports. Unchanged visible LF and CRLF inventories and the aligned inventory with a heading comment, inline description markup, a closed raw HTML example and fenced marker pass. A nonbreaking space on either side of the delimiter removes the required GFM table and produces the exact malformed delimiter finding. Standard LF and CRLF raw blocks suppress the required inventory and produce the exact missing heading finding. The lone CR case retains the false-clean behavior recorded above.
- Checked the recorded five-suite result of 303 passing tests and the scoped Typecheck and lint results. The latest correction retains the original hidden inventory, commented headings and delimiter, multiline YAML names, missing fixture path and escaped descriptions evidence. Full hosted Mutation and Plants remain required. [Round 3 checks](round-3-fixes.md)
- Repeated the affected Plants listing at the recorded phase base. It exited 0, matched all 331 selections and judged zero cases. The correction records all 13 registry-scoped Plants judged as expected. [Plants receipt](plants.md)

## Earlier findings

R3-01 is resolved for the raw delimiter on both sides, with valid ASCII alignment and padding preserved. R3-02 now handles raw HTML block starts at LF and CRLF boundaries and preserves the visible inline and fenced controls. R4-01 records the remaining raw block false clean at a lone CR boundary.
