---
input_digest: 260cfbc608989907e2f249b3e17f02d86417a79771bd5dd579e072ac9c82ba2a
refute_digest: 1e6f518b4b31b16d2fc903bcdf97f918009c0c84a8943689b230137cefb0ec78
---

# Squad round 5: verify 1

Both confirmed remedies verified at HEAD `b445501af` (`30760ab4e` gate counts + `b445501af` assurance attributions; tree side re-checked at the pinned base `1010cd62` via git show/grep). The architecture lens is a valid zero-finding lens (complete: true, findings: 0, reviewer architect-andy, digest matched), contributing no rows. No probes re-run.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-FRESH-5-001 | resolved | design-assurance.json now carries the split attributions: IMP-005's verification reads "pnpm pack --dry-run listing unchanged (P-2b, pre-W4 — the migrated-tree pack-listing comparison, research R-03)" — tying the pack check to the probe whose definition contains it (R-03 verified at :202-210: P-2b includes "`pnpm pack --dry-run` listing compared. P-2b red blocks the W4+ moves"), and IMP-007's decisionEvidence and verification both read "excluded from the P-2a/P-2b byte-comparison" with the PLAN-FRESH-1-008 provenance kept (the refute's own reason mislabels the block IMP-003; the changed block is IMP-007, the browser-bundle entry — the line-based remedy is unaffected and the correct id received the fix). No stale unsplit "P-2" text remains (grep for `P-2,` / `P-2 byte` / `from P-2` / `(P-2 ` exits 1), so the file is internally consistent with INV-001/discovery's round-2 split wording; jq validates the JSON; the p1-receipt's historical text is untouched (b445501af changes design-assurance.json only), per the Round-4 annotation pattern. |
| PLAN-FRESH-5-002 | resolved | quickstart §4:57 now reads "all 19 gates (the 18 base gates + the W8 `architecture` registration) incl. `visual` … `plants` … `storybook-build`" and research R-11:709 "full 19-gate suite (the 18 base gates + the W8 `architecture` registration)" — matching the post-W8 census (gates.json at base holds 18 ids with no `architecture`, round-3 verified; the W8 registration adds the 19th entry; `plants` is a helper job, not a gates.json id). The base-scoped 18 references are untouched and correct (plan.md:50 "Gates: 18 registered", :77 "18 gates", research.md:650-651 "at base" census, architecture-gate.md unchanged — the fix commits touch only the two named lines). Both corrected lines carry the remedy's exact wording. |

No not-verified gaps. Carried observations from earlier rounds stand unchanged (the `<l>/<t>` shorthand in build-mechanism step 1; the P-1 receipt's cross-run fixture/counting details and the "literals)" line-wrap artifact; round-1 residuals — IMP-019's historical "say 14" reference and ARCH-1-005's recording home; the "two-file" cycle-label and barrel-layer-attribution notes from round 4).
