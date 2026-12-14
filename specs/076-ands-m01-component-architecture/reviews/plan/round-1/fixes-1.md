# Squad round 1: fixes 1

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-001 | fixed | research.md R-10 + rationale; contracts/architecture-gate.md § Registry coordination; data-model.md § Gate; plan.md (Summary, Testing, Scale/Scope, structure diagram) |
| PLAN-CORRECTNESS-1-002 | fixed | research.md R-07 (glob union, both patterns kept); plan.md structure diagram (storybook/.storybook/main.ts) |
| PLAN-CORRECTNESS-1-003 | fixed | research.md intro + R-09 (51 stories + 4 stayers, storybook/test/** extension); plan.md Scale/Scope |
| PLAN-A11Y-SECURITY-1-001 | fixed | plan.md Technical approach (mechanical before/after forced-colours preservation check); quickstart.md § 2 (check + expected) |
| PLAN-TESTABILITY-1-001 | fixed | contracts/architecture-gate.md § Plants (error-missing-inventory → exit 2); research.md R-10; plan.md structure diagram |
| PLAN-TESTABILITY-1-002 | decided: (a) | research.md R-05 (frozen public-api-baseline.json, R7 authority); contracts/architecture-gate.md R7; contracts/barrel-api.md; contracts/component-inventory.md; data-model.md § Component/InventoryEntry; plan.md structure diagram; quickstart.md negative check 1 |
| PLAN-TESTABILITY-1-003 | fixed | contracts/architecture-gate.md § Plants (inventory-consistency mechanism, exact own-rule findings) |
| PLAN-TESTABILITY-1-004 | decided: (b) | research.md R-09 rationale + R-12 step (3) (rename-delta mutation plant named in sequence); quickstart.md § 4; plan.md structure diagram (gates/plants/mutation/) |
| PLAN-TESTABILITY-1-005 | fixed | research.md R-12 steps (1) and (4) (red-first tests with named kill paths) |
| PLAN-FRESH-1-001 | fixed | research.md R-02 + R-08 (shared modules keep flat shipped dist/<name>.js paths); plan.md Technical approach + structure diagram; quickstart.md § 2 expected |
| PLAN-FRESH-1-002 | fixed | duplicate of PLAN-TESTABILITY-1-002 (decided: (a)); evidence folded there |
| PLAN-FRESH-1-003 | fixed | research.md R-07 (glob is the union; composition stories classified as stayers, workflow-studio-*.stories.ts move) |
| PLAN-FRESH-1-004 | decided: (a) | research.md R-03 (known conflict) + R-12 step (1) (escalation scheduled before the gate lands); data-model.md § SharedModule; contracts/component-inventory.md § rationale; contracts/architecture-gate.md § Plants (pass-repository presupposition) |
| PLAN-FRESH-1-005 | fixed | contracts/architecture-gate.md § Plants (plant-repo elementFiles += packages/elements/architecture); plan.md structure diagram (lib/plant-repo.ts) |
| PLAN-FRESH-1-006 | fixed | research.md R-09 (test-evidence.ts surfaces + moved-file keys in-wave); plan.md structure diagram (lib/test-evidence.ts) |
| PLAN-FRESH-1-007 | fixed | research.md R-09 (story-evidence.ts regex + test-workflow-evidence.test.ts pins widen in-mission); plan.md structure diagram (bin/story-evidence.ts) |
| PLAN-FRESH-1-008 | fixed | contracts/component-inventory.md example (actual co-located names, no invented ButtonMode); plan.md structure diagram (button.test.ts/.scenarios.ts/.stories.ts) |
| PLAN-FRESH-1-009 | fixed | duplicate of PLAN-CORRECTNESS-1-001 (fixed); its 55-file point resolved with PLAN-CORRECTNESS-1-003 |