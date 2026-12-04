# T008 common omission in the native verifier

The signed tests-only checkpoint `975c535986ea10119d148163b72ac062c5199f6b`, tree `d086960046840229c33affc356dcb18bcf531ba4`, reaches the native `plants-hosted.ts verify` command with the existing isolated Git fixture. The matching control passes. The added case removes only `sample/dark` from both current-attempt `axe/pass-basic` work receipts, retaining their successful producers, exact case input digests, observed light row, ordinary gate outputs and terminal stages. The verifier returns process exit 0 and `{"exit":0,"findings":[],"unresolved":[]}`. The regression expects process and evidence exit 2 with unresolved work for that case. [Native fixture and reached assertion](../../../../gates/test/integration/plants-hosted.test.ts#L320)

```bash
pnpm exec vitest run --project gates-integration --maxWorkers 1 --reporter verbose gates/test/integration/plants-hosted.test.ts -t 'native staged Plants verifier'
```

The exact checkpoint run exited 1 with one reached assertion failure, eight passing controls and nine unselected tests. The result log SHA-256 is `6cdb9e5e7239df9ffa73d9d47346ab17cc20fed795f74dce44d819993173e27d`. The original phase red ledger remains at its existing pin, and these focused tests launch no browser or Docker capture. [Original red ledger](red-commits)

## Independent inventory handoff

The verdict envelope currently enumerates live case IDs and joins completed producers, artifacts and receipts, but the per-case work comparison takes the ordinary receipt's keys as the reference. The prepared-plan path already compares its index with a discovery witness and derives expected keys, scheduled work and omitted proof separately. The terminal verifier does not receive that prepared-plan evidence or an authenticated expected-key handoff. [Current verdict comparison](../../../../gates/lib/plants-hosted-verdict.ts#L198) · [Prepared-plan inventory](../../../../gates/lib/plants-hosted-plan.ts#L109) · [Preparation and work contract](../../contracts/hosted-plants.md)

Supply an independent inventory receipt per browser case from the authenticated current-attempt preparation and discovery path. Bind the receipt to the tested checkout and ordered parents, exact case/input bytes, prepared index digest, workflow run and attempt, discovery producer job, and immutable upload identity and digest. Derive and verify canonical expected story/theme/engine/run keys from that bound index and independently complete discovery evidence. A caller-supplied key list or the union of the two work receipts cannot establish the expected inventory.

Use that inventory to reconcile the full control and the staged arm against the same work. The full control must emit every expected key. For staged work require the independently checked scheduled set plus separately proved omitted contributions, disjoint and complete. Keep genuine early errors distinct from a missing inventory or incomplete successful worker. A missing, extra, duplicate or unproved key leaves the case unresolved with exit 2 and preserves independently verified findings. The same-key omission stays red until the trusted inventory assembly and verifier handoff are wired. Required workflows and the shared Plants source remain outside this correction. [T008 and T009](../../tasks.md)
