# Phase 1 fixes, review round 1

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R1-01 | fixed | The exact scratch mutant omits restoring `aria-hidden` absence. The eight added cases failed because release left `"true"` where the assertion expected `null`. See [the mutation receipt](round-1-mutant.log). | `packages/elements/test/scenarios/selection-icon-names.ts:149`, registered by both existing browser suites. |

The shared case starts with a bare SVG without `aria-hidden`, moves it across two decorative icon slots, verifies the two accessible names, and checks that the attribute is absent again after release. It covers the option, tab, ordinary segment, and joined segment in both browser harnesses. All 24 existing cases passed with the scratch mutant, including the authored `false` release checks.

With the production helper in place, the same command as in the receipt exited 0 with all 32 cases passing. Typecheck, targeted ESLint, and test lint passed. This change adds coverage for existing behavior. The original phase red commit and its receipts remain the canonical record. The independent replay is run on the signed fix.

The standing CI-first decision in op 022 applies to this review fix. Round 1 already recorded all 16 local non-container affected Plants as expected. The final PR still requires full hosted Plants, Mutation, Visual, and Axe checks.
