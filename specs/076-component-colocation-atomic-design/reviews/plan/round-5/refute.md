---
input_digest: dee8bdecd467fd3b05d9403df18c27304ae7044b41cf7ccb94e8d4b765948d11
lens_digest: bd1fc04647eb3a77f26f711b695d7a8d4171a414ccc0a380398f0e2884794fdc
---

# Squad round 5: refute

Both findings checked against the pinned tree at `1010cd62` (git show/grep/jq), the current
artifacts at HEAD `63520315d` (design-assurance.json, research.md, quickstart.md, gates/gates.json —
re-read; the artifacts changed after round 4: the round-4 verify-1, the P-1 receipt annotation, and
the open-round-5 commit), issue #174 (read-only `gh`), and the constitution. The architecture lens is
a valid zero-finding lens (`findings: []`, reviewer `architect-andy`, digest matched), so it
contributes no disposition rows — the table below carries exactly the two fresh-lens findings, one
row each, per the skill's "every finding of every lens file has exactly one row" rule and
design-evidence-core's exact-set check against the lens finding IDs. Verification was static (tree
facts + artifact text); the round-1..3 environment deviations (local node v22.22.2 vs pinned 26.13.0;
no node_modules in the clone) affect no claim here. No finding reopens a recorded operator decision.

| ID | Verdict | Kind | Decision | Reason |
|----|---------|------|----------|--------|
| PLAN-FRESH-5-001 | confirmed | fix | - | Verified: design-assurance.json's impact array carries pre-split "P-2" attributions the round-2 split (PLAN-FRESH-2-004) replaced elsewhere — IMP-005's live verification (:189) "pnpm pack --dry-run listing unchanged (P-2, W2); pack.test.ts passes" ties the pack-listing check to the unmigrated W2 wave, whereas research R-03:202-210 defines the pack-listing comparison under P-2b (pre-W4, migrated tree: "`pnpm pack --dry-run` listing compared. P-2b red blocks the W4+ moves") and P-2a (W2, unmigrated) only as "staging of today's flat tree must reproduce today's `dist/` exactly" (no pack-listing); IMP-007's decisionEvidence + verification (:213-214 — the finding labels this IMP-003; it is IMP-007, a mislabel that does not affect the line-based remedy) carry "the bundle is excluded from P-2 byte-comparison (PLAN-FRESH-1-008)" with the unsplit probe id; meanwhile INV-001 (:135) and discovery (:504) already carry the corrected "P-2a/P-2b … (PLAN-FRESH-2-004)" wording, so the file is internally contradictory — the same residual-compound-drift class as PLAN-ARCHITECTURE-3-002 and PLAN-FRESH-4-003. An implementer following IMP-005 runs the pack check at W2 on the unmigrated tree, where the listing is trivially unchanged, and the field names a probe id (P-2) that no longer exists and the wave whose probe definition omits the check — misnaming the wave for a stop-condition-relevant check (FR-015/SC-002, "P-2b red ⇒ waves W4+ are blocked"). Remedy: restate :189 to "(P-2b, pre-W4)" and align :213-214 (IMP-007) to "P-2a/P-2b byte-comparison", keeping the PLAN-FRESH-1-008 provenance; leave the p1-receipt historical text untouched (Round-4 annotation pattern). |
| PLAN-FRESH-5-002 | confirmed | fix | - | Verified: the post-W8 CI-state suite-count references are stale — quickstart.md:57 (§4) "all 18 gates incl. `visual` … `plants` (fail/pass/error per gate, incl. the new `architecture` plants)" counts the base number while naming the architecture gate in the same sentence (internally inconsistent), and research.md:709 (R-11) "full 18-gate suite" describes the PR #178 CI run, which carries all waves W1–W9 including W8 where the architecture gate registers as the 19th gates.json entry (gates.json @ 1010cd62 has 18 base ids and no `architecture`; the post-W8 count is 19; `plants` is a helper job, not a gates.json id). The base-scoped "18" references (plan.md:50/:77, research.md:650 "at base", architecture-gate.md:84-85, INV-006/IMP-021 baseline) are correct as written and not flagged. Record-accuracy drift of the same class as PLAN-ARCHITECTURE-4-002/4-003; no command or decision depends on the count (the base-scoped sites are correct), so severity 1. Remedy: update quickstart.md:57 to "all 19 gates" (or "all gates") and research.md:709 to "full 19-gate suite" (or "full gate suite"), leaving the explicitly base-scoped "at base" counts untouched. |
