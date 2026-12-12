---
scope: landing
phase: landing
round: 2
reviewer: reviewer-renata
verdict: approved
base: cafbeae45a2a655f5f61c7e7648bd055b570b593
head: 70eb749172fc83b24a41d6a09eb3122bfde294de
tree: 78c075eaa9e9e24865db84a4db0b69423ecf8d52
tdd_check: pass
---

# Landing review, round 2 (PR #135, op 059)

## Earlier finding

L1-01 is resolved on the reviewed tree. The correction passes an explicit comparator to the affected path sort. Exact equality returns zero, and relational string comparison preserves the original UTF-16 code-unit order. I independently compared it with default string sort for 144 ordered pairs, including case, punctuation, prefixes, equal strings, composed and decomposed strings and the supplementary/BMP boundary. The code still combines and deduplicates the same Git paths before the sort. The following proof checks and first-fallback logic are byte-identical to the correction base. This addresses the earlier Sonar annotation in source. The hosted Sonar result remains due. [Comparator](../../../../gates/bin/plants.ts#L713) · [First landing review](round-1.md) · [Earlier Sonar annotation](https://github.com/Ocelle-HQ/ocelle-components/runs/144835954535)

## Regression evidence

- The signed test-only checkpoint `1fa7439331467ec53961cd0270b12828521e3568` records six green CLI controls with the same original `627dd331` source blob cited by the prior finding. Its integration test file matches the reviewed file byte for byte. I reran the three new focused cases on the exact reviewed head. The tracked and untracked intake is observed independently, and the uppercase and supplementary untracked paths both select the full inventory first. [Baseline and corrected receipts](../phase-1/round-3-fixes.md) · [CLI assertions](../../../../gates/test/integration/plants.test.ts#L508)
- The mixed case records `zz-order-probe.txt (not mapped)` with the native descriptor proof available and `vitest.config.ts (not mapped)` with the process-local descriptor observation unavailable. It asserts exact successful list-only output and stderr. Native descriptor observation is available in the review environment. The earlier four-reader positive and placed Plant evidence remain intact. The required workflow and gate inventory match current main. [Mixed CLI assertion](../../../../gates/test/integration/plants.test.ts#L524) · [Prior native and unavailable Plant controls](../phase-1/round-2-fixes.md#placed-proof-controls)
- I matched eight phase and three fix-1 assertions by project, file, test, source text and occurrence across the stored reds and final overlays. The canonical replay is pinned to main `cafbeae45a2a655f5f61c7e7648bd055b570b593` and shows exit 0 for all five selected files on `709b88540fd612f6523236b5efc0ac0dcdc6d071`. The reviewed head adds only the six replay record updates. Independent phase round 4 approved the correction. [Canonical replay](../phase-1/tdd-check.json) · [Five-file scope](../phase-1/test-scope.txt) · [Independent phase approval](../phase-1/round-4.md)

## Hosted handoff

GitHub did not have the reviewed `70eb7491` commit at review time. The published `b1faa642` failure applies to the prior comparator. Full required checks and Sonar must run on the exact final published candidate before landing. [PR #135 checks](https://github.com/Ocelle-HQ/ocelle-components/pull/135/checks)
