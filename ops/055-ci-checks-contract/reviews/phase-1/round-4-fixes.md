# Phase 1, round 4 fix plan

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R4-01 | Planned | The real aggregate rejects a literal bare CR before a raw `<pre>` opener that hides the required inventory, with every planned shard report passing. | `gates/test/integration/plants.test.ts`, `gates/lib/ci-checks-contract.ts` |

## Test-only red

1. Add one named real `--verdict` regression using `contractVerdict()`. It first verifies the unchanged live contract against the complete passing shard reports. Leave those reports, the registry, the workflow and the literal inventory rows intact for the modified case. The reviewed inventory had 331 fixture identities across 77 shard reports. Use the counts derived from the fixture. [Review reproduction](round-4.md#L14-L18)
2. In the scratch `ci-checks.md`, insert `Example.\r<pre>\n` before `## Required checks` and `</pre>\n\n` before `## Helper jobs`. The first insertion contains exactly one literal `0x0D` byte followed by `<`, followed later by the LF after `>`. Assert that the two edits reached the intended boundaries and that the seeded contract contains the one bare CR. The review's GFM render removed the required heading and Typecheck row and retained only the helper table. The current aggregate returns exit 0 for these exact bytes. [GFM line endings](https://github.github.com/gfm/#characters-and-lines) · [Rendered and CLI evidence](round-4.md#L18)
3. Require exit 1, empty stderr and these exact stdout lines with the fixture's actual case count as `count`.

   ```text
   specs/001-repository-foundation/contracts/ci-checks.md: plants: invalid-ci-contract: CI contract contains a bare carriage return. Use LF or CRLF
   plants: 1 problem in <count> plants
   ```

4. Reuse the reports for both supported line-ending controls. The unchanged visible inventory passes with pure LF and with pure CRLF. The equivalent hidden `<pre>` block using only LF or only CRLF still fails with `## Required checks must appear exactly once`. Keep the existing positive examples, line-ending case, raw block case and all signed historical test names, assertion expressions and occurrence order byte-for-byte. Add coverage in new test bodies. [Earlier controls](round-4.md#L24-L32)
5. Commit only the tests, signed off. Before changing source, run `.specify/extensions/story/scripts/red.sh 1 fix-4` and confirm `recorded: true` for the new assertion. The red must be the complete aggregate returning exit 0 when the new test expects exit 1. The control cases should retain their existing results on that base.

## Source correction and verification

At the shared contract parser's entry in `gates/lib/ci-checks-contract.ts`, reject a literal carriage return that is immediately followed by anything other than LF or that ends the input. Check the original string before line splitting, block recognition or comment handling. GFM recognizes the bare CR as a line boundary, and the approved contract format specifies LF or CRLF. Enforcing that format keeps the current parser's line grammar. The existing malformed-contract finding path returns exit 1 for the same document in the live and fixture paths. Missing or unreadable inputs retain the existing exit 2 semantics. [Approved format](../../plan.md#contract-format)

Run the focused real CLI and parser suites, changed-file lint and Typecheck. Run canonical `.specify/extensions/story/scripts/tdd-check.sh 1` and verify the original 41 assertions and the earlier 9, 2 and 3 fix assertions still replay, along with the `fix-4` assertion. Retain the standing CI-first affected Plants evidence and keep full hosted Mutation, Plants and all other required checks for landing. Record the new outcomes and return the phase for independent review.
