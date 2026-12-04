# Phase 2 implementation checks

The phase base is `c27ed72a31f6c5b5a46d3b9b49bd35fa7468fee6`. The signed test-only revision `252d3afa1599cd293005e8b2a8ce0db6abeddf81` recorded 17 assertion failures across the retained fit geometry, retained canvas, and built canvas suites. The signed candidate `dbd4de27c74491b0c1a8396eb2a69d790e2791af` retains the same test bytes. [Test-only red](red-phase.log)

## Reveal and Follow

The request route verifies the initiating control's full prospective outline independently of map eligibility. One pending handoff stores the original native map button. A withheld or insufficient viewport update retains the verified initiating control and sends no second request. A later refresh focuses the original button after live full exposure. Losing the initiating outline cancels the handoff and recovers to a verified named control. A focus change, missing target, or invalid relationship prevents a later transfer. The direct path to an already exposed target sends no viewport request.

The source fixtures established two clearance boundaries. The Reveal outline touched the custom pane path at screen y=21. The Follow outline reached both edges of the relationship scrollport at y=614 and y=668. Token-based padding now leaves room for the complete named outlines and native paint witnesses. The default tokens add 1 px on each navigator block side and 2 px on each relationship list block side.

## Earlier bounded checks on the implementation candidate

- The retained source selection passed 39 cases, including verified Reveal and Follow during map uncertainty, ring loss while the border remains painted, cancellation, zero requests, unchanged scroll, and the existing named inspection routes.
- Both off-center fit witnesses passed with the bounded placement under the fixed clip.
- The built strict-CSP group and three retained built cases passed all 20 cases. This includes original action identity, raw AX and paint checks, supported paths and references, unverified provisional placement, clipped-ring recovery, and reduced motion.
- Typecheck, scoped code and test ESLint, and Manifest for all 52 elements passed.

```bash
pnpm exec vitest run --project elements packages/elements/test/workflow-canvas.test.ts -t 'named handoff retained evidence|named run inspection in process|reveals a named|scripted Step request|named reveal could never|polygon clips the pending Reveal'
pnpm exec vitest run --project elements packages/elements/test/workflow-canvas-fit-geometry.test.ts -t 'uses the off-center curved pocket'
pnpm exec vitest run --project elements-browser packages/elements/test/browser/workflow-canvas.test.ts -t 'workflow canvas named handoff through a strict-CSP host clip|same trusted Reveal|native wheel while the host still withholds Follow|reduced motion during native follow'
pnpm exec eslint packages/elements/src/ocelle-workflow-canvas.ts
pnpm exec eslint --config eslint.test.config.ts packages/elements/test/workflow-canvas-fit-geometry.test.ts packages/elements/test/workflow-canvas-viewport.test.ts packages/elements/test/workflow-canvas.test.ts packages/elements/test/browser/workflow-canvas.test.ts
pnpm run gate:typecheck
pnpm run gate:manifest
```

The earlier scoped Stylelint run exited 2 on one inherited Phase 1 zoom-dock declaration. The signed correction replaced that declaration and verified the required focus clearance, native recovery and the ordinary Style lint gate. Current product, styles, dependency lock, manifest writer and gate blobs match that correction at `9f61211009280ac63e596abdfc00d8f1bc13e9c8`. [Measured style correction](operator-round-1-fixes.md)

## T017 local verification

The official replays on `e5057ee0959f196c8a5fb90e3918d3c4d66f03e1` passed for both phases. Phase 1 retained 40 assertion failures on its original base and passed the four selected source and built suites at the candidate. Phase 2 retained 17 assertion failures on its original base and passed the three selected source and built suites at the candidate. Each original assertion matched its replay by project, file, test, assertion text and occurrence. Both candidate lanes exited 0 and the base overlays exited 1. The independent source run passed all 316 cases. The built run passed all 110 cases on identical product and built fixture bytes. [Phase 1 replay](../phase-1/tdd-check.json) · [Phase 2 replay](tdd-check.json)

The fast checks ran on `b03842758f6ca5d2351d71e9c8535b52a2305452` with Node 26.13.0 and pnpm 12.16.1. That commit adds the official replay receipts to the exact tested candidate. The checked 300,775-byte manifest has 52 unique element tags and matches the manifest at `origin/main` `07ddfa976947ded6a72cf9b2aeb0df9aa4504353` byte-for-byte. The two replays use their recorded phase bases. [Manifest](../../../../packages/elements/custom-elements.json) · [Phase 2 base](base.sha)

| Check | Scope | Result |
| --- | --- | --- |
| `pnpm run gate:typecheck` | Repository `tsconfig.json` | Exit 0, no type errors |
| `pnpm exec eslint --format json` | Two Phase 2 source files and three changed canvas test files | Exit 0, five files with zero errors or warnings |
| `pnpm exec eslint --config eslint.test.config.ts --format json` | The three changed canvas test files and the retained viewport suite | Exit 0, four files with zero errors or warnings |
| `pnpm run gate:style-lint` | Ordinary repository Style lint gate | Exit 0, 89 files checked with no finding |
| `pnpm exec stylelint --config stylelint.config.ts packages/elements/src/ocelle-workflow-canvas.ts --formatter json` | Canvas stylesheet and corrected dock declaration | Exit 0, zero warnings, parse errors or invalid options |
| `pnpm run gate:manifest` | Ordinary custom-elements manifest gate | Exit 0, 52 elements checked with no finding |

`pnpm run gate:mutation -- --base c27ed72a31f6c5b5a46d3b9b49bd35fa7468fee6 --plan` exited 0 and reported five shards and four within-file cuts across `ocelle-workflow-canvas.ts` and `workflow-canvas-viewport.ts`. The local planning step ran zero mutants. The affected Plants listing selected 21 of 326 cases and judged zero. Full hosted Mutation and Plants remain required before merge under the standing CI-first decision. T017 awaits independent Phase 2 review. [Plants listing](plants.md) · [CI-first decision](../../../../ops/022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf)
