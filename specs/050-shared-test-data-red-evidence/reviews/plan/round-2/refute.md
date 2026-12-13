# Squad round 2: refute

| ID | Verdict | Kind | Decision | Reason |
|----|---------|------|----------|--------|
| PLAN-FRESH-2-001 | confirmed | fix | - | Plan Phase 2 step 2 both requires the original changed blob at final head and directs intentional replacement to another phase. `checkPhase` selects the current head for the final overlay and green run, and `ocelle-land` rechecks every phase after folding. If phase 1 proves B and phase 2 changes it to C, the same head cannot satisfy phase 1's B check even when C has its own proof. Keep the initial same-blob rule at every phase's landing replay. Require an independent red checkpoint in a separate PR based on the already-landed B change. Document the boundary in the spec, plan and contract, and test rejection of same-PR substitution even with a separately recorded later red. Same-PR supersession would require a different final replay contract. |
