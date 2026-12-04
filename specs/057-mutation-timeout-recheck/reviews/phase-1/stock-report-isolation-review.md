---
phase: 1
reviewer: Reviewer Renata
scope: stock report isolation
verdict: approved
head: 3e90562f1cf26767e2203f91209bd2c508b07d1d
executable: 36c57d4981f90f9c99bfab1523342960db8486ee
red: 76ed6e622da468449e24476f7729d011fe45b5c7
---

# Independent review of stock Stryker report isolation

Approved for the stock report ownership checkpoint. The ordinary gate receives each child's privately captured report, including explicit absence, after that child closes. The shared reports remain diagnostic aliases. No blocking findings in this checkpoint. [Work and evidence](stock-report-isolation.md)

## Source and coverage

- The pinned Stryker 10.1.1 executable uses the same CLI parser and runner callback consulted by the adapter. The callback sets the JSON filename while passing through the existing config and exact ordered mutation selectors. The adapter retains the checkout cwd and coverage preload. Both stock configuration branches route through the same adapter and keep their respective diagnostic paths. The normal whole-diff, whole-file and ranged entry paths ran natively. The elements and existing related configuration routing were checked statically. [Gate selection and classification](../../../../gates/bin/mutation.ts#L234) · [Stock adapter](../../../../gates/bin/mutation.ts#L291)
- The real adapter always includes a report property. Even an absent report is returned as an explicit `undefined`, so the ordinary classifier never falls back to a shared alias. The compatibility read is used by in-process test doubles. The completed bytes are read from a unique sibling directory before atomic publication at the normal path. The retained timelines show cleanup with the fixture still present after both report-writing children closed and after the separate missing-report case. [Report ownership and cleanup](../../../../gates/bin/mutation.ts#L312)
- The signed four-file tests-only checkpoint recorded exit 1 with 107 reached assertions in 12 selected files. The stock assertion reached the final survivor comparison after both complete reports reached their opposite expected outcomes and the two gates completed in reverse launch order. The retained red log matches the successful recorder invocation byte for byte. The stock fix changes only `gates/bin/mutation.ts`; all four tests and the exact survivor assertion match the signed red checkpoint. [Red record](red-phase.log) · [Stock assertion](../../../../gates/test/integration/mutation.test.ts#L317)

## Verified receipts

- The pinned Node 26.13.0, Vitest 5.0.5 and Stryker 10.1.1 stock integration file passed 8/8 at the exact executable tree. The suite retains ordinary exits 0, 1 and 2, original blocker and compile-error output, explicit shard selection, unread-entry and missing-base diagnostics, and both report controls. The scoped TypeScript, Code lint and Test lint receipts each contain exit 0, with exact source, test and lockfile input digests. I verified the raw results and the evidence record's six digests. [Recorded verification](stock-report-isolation.md#exact-local-stock-verification)
- The paired reports each have four complete mutant identities. The first child retains the line-1 survivor, and the second retains the line-2 survivor. Both gates exit 1 and emit their own blocker. I compared the actual aliases byte for byte with the second and then the first child's JSON. The separate stale alias is removed before the no-report child, which exits 2 with the established missing-report diagnostic. The capture shows no private directory left in either fixture. [Recorded verification](stock-report-isolation.md#exact-local-stock-verification) · [No-report control](../../../../gates/test/integration/mutation.test.ts#L167)

The stock commit leaves `gates/lib/mutation/report.ts` byte-identical to its parent. A strictly comment-only, specific equivalence annotation there has no overlapping T024 source hunk. The `gates/bin/mutation.ts` write slot remains with T024. Reconciliation with the integrated #127 classifier and advisory receipts, T024 completion, the remaining protected Node and Chromium evidence in T005 and T006, and the complete canonical and independent Phase 1 reviews remain open. [Tasks](../../tasks.md) · [Overlap record](stock-report-isolation.md)
