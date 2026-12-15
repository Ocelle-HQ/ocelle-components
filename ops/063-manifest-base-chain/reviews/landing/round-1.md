---
scope: landing
phase: landing
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 8f9f306d07152725fe413f479440f0f70905d89b
head: d8231c765311379246e594c7fa4c707057f435cd
tree: 78c402f6354b05746199aa4353a6019e68005981
tdd_check: pass
---

# Landing review, round 1 (PR #134, op 063)

The current 52-element manifest matches main byte for byte and the signed integrated replay passes. The ordinary gate still accepts incorrect declaration origins for inherited attributes and events when two internal classes document the same name. [PR #134](https://github.com/Ocelle-HQ/ocelle-components/pull/134) · [Issue #58](https://github.com/Ocelle-HQ/ocelle-components/issues/58)

## Findings

| ID | Severity | Where | Finding and required change |
|----|----------|-------|-----------------------------|
| L1-01 | blocking | `packages/elements/scripts/manifest.ts:238`, `:265`, `:280` and `packages/elements/custom-elements-manifest.config.mjs:10` | The nearest-origin correction applies only to fields in `declaration.members`. The pinned analyzer can retain the nearer text and overwrite the origin of an inherited attribute or event with a deeper declaration. The ordinary gate then accepts the wrong provenance. Add signed red cases for a repeated attribute and event with distinct nearer and deeper descriptions. Verify both the writer and ordinary gate against independently expected origins. Exercise the configured raw route on the same overriding chain and make its claimed provenance agree with the intended contract. Preserve the current-tree bytes and existing stale and invocation-error behavior. |

I used a disposable tagged element that extends `Middle` in `src/form-control.ts`, which extends `Grand` in `src/helpers/grand.ts`. Both bases document `@attr display-label` and `@fires label-changed` with distinct descriptions and declare a `label` field. The writer correctly attributes the field to `Middle`. Its `display-label` and `label-changed` rows retain the nearer descriptions but identify `Grand` as the owner. The ordinary gate exits 0 and checks one element when the manifest contains those two wrong origins. Changing only those two origins to `Middle` makes it exit 1 with exactly `ocelle-review.attribute.display-label` and `ocelle-review.event.label-changed` stale findings. The configured raw CLI selects the same three inputs and identifies `Grand` for all three rows, including the field. The retained raw integration test covers distinct inherited names and therefore still passes. [Field-only reconciliation](../../../../packages/elements/scripts/manifest.ts#L258) · [Raw CLI configuration](../../../../packages/elements/custom-elements-manifest.config.mjs#L10) · [Existing raw control](../../../../gates/test/integration/manifest.test.ts#L129) · [Approved provenance requirement](../../spec.md#requirements)

## Integrated verification

- The integrated merge includes the exact current main. Both the archive of main run through its own generator and the reviewed candidate run through its own generator produced the same 300,775 bytes as both committed manifests. The SHA-256 is `db0e44fe240eb0d3deeb65c6f58a73d3907ee53577ec2512dba5ed6dce8e4c3d`. The source selector loaded 52 element modules plus `src/overlay.ts` and `src/form-control.ts`. The public output contains 52 modules and 52 unique custom-element tags. Package exports, shipped manifest bytes, dependency pins and the existing `src/` path contract match main. [Manifest writer](../../../../packages/elements/scripts/manifest.ts#L287)
- The normal manifest gate exited 0 and reported `manifest: 52 elements checked, no finding`. The 105 focused Vitest tests passed across the generator, gate classifier and real gate integration suites. They cover current Plant-tree import resolution, missing metadata, fixture coverage through the raw CLI, exact 0/1 outcomes and the previously fixed field-origin cases. Scoped Code and Test lint, raw configuration syntax, and diff whitespace passed. The gate keeps the same generator import and the existing 0, 1 and 2 branches for valid, stale and unusable evidence. Neither the gate's runtime source nor the Plant repository projection changes. [Manifest gate](../../../../gates/bin/manifest.ts#L131) · [Plant-tree test](../../../../gates/test/integration/manifest.test.ts#L13)
- Manifest preflight on `8f9f306d` matched all eight fixture overlays with no missing snapshots or mismatched findings. The affected Plants listing matched the phase record and selected 326, judging zero. The earlier focused receipt judged 12 Manifest Plants against the same generator blob. Those receipts leave required hosted Plants and Mutation due. [Plants receipt](../phase-1/plants.md)
- The two signed folded red checkpoints change only the two manifest test files. The nine phase assertions and three fix assertions match their fresh integrated base and fix overlays by project, file, test, exact assertion text and occurrence, and helper identity where present. Base replay exited 1 and the exact two-file replay at `712b96ac9f309252380b74a4f6d140418ceb256b` exited 0 in 32.68 seconds with zero deferred files. The reviewed commit adds only the six replay records. This preserves the earlier field-origin proof. [Integrated main pin](../phase-1/replay-upstream.sha) · [Signed red references](../phase-1/red-commits) · [Integrated replay](../phase-1/tdd-check.json) · [Phase review](../phase-1/round-2.md)

## Hosted status

The PR still points to `75796e4a2344a3b017b9e097e6c7c6cabd47c897` against main at `8f9f306d`. Its status rollup contains the older successful SonarCloud analysis only. The reviewed integrated revision is local. GitHub returned no commit for it in the checks API and no Actions run for that exact SHA. Required Unit tests, Mutation testing, Plants and the remaining hosted checks are unverified on the integrated candidate. [PR checks](https://github.com/Ocelle-HQ/ocelle-components/pull/134/checks)
