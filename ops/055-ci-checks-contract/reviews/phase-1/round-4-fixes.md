# Phase 1, round 4 fixes

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R4-01 | fixed | The real aggregate rejects the reviewed bare CR before a raw `<pre>` opener with every planned shard report passing. The same visible and hidden inventories retain their established LF and CRLF verdicts. | `gates/test/integration/plants.test.ts`, `gates/lib/ci-checks-contract.ts` |

Signed test-only commit `c28bf8d49a32ef4613aad5d8fb0136b878d3f89f` recorded one intended assertion failure in `red.sh 1 fix-4`. The complete aggregate returned exit 0 instead of exit 1 after both LF and CRLF controls passed. The test appends a new case and preserves all prior test bytes and line numbers. [Recorded red run](red-fix-4.log) · [Review reproduction](round-4.md#L14-L18)

The shared parser checks the unmodified input for a CR without a following LF before recognizing inventory blocks. This enforces the approved line-ending format. The live report now returns exit 1 with the `invalid-ci-contract` finding `CI contract contains a bare carriage return. Use LF or CRLF`. The supported line endings still pass for a visible inventory and still report the missing heading for an equivalent hidden inventory. [Approved format](../../plan.md#contract-format)

All 70 selected parser and real CLI tests passed. Typecheck and changed-file Code and Test lint passed. The affected list matched 331 cases and judged none. Canonical green replay and independent review are required. Full hosted Mutation and Plants remain required under the standing CI-first decision. [Affected Plants evidence](plants.md)
