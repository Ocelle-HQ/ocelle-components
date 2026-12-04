# Phase 2 implementation checks

The phase base is `c27ed72a31f6c5b5a46d3b9b49bd35fa7468fee6`. The signed test-only revision `252d3afa1599cd293005e8b2a8ce0db6abeddf81` recorded 17 assertion failures across the retained fit geometry, retained canvas, and built canvas suites. The signed candidate `dbd4de27c74491b0c1a8396eb2a69d790e2791af` retains the same test bytes. [Test-only red](red-phase.log)

## Reveal and Follow

The request route verifies the initiating control's full prospective outline independently of map eligibility. One pending handoff stores the original native map button. A withheld or insufficient viewport update retains the verified initiating control and sends no second request. A later refresh focuses the original button after live full exposure. Losing the initiating outline cancels the handoff and recovers to a verified named control. A focus change, missing target, or invalid relationship prevents a later transfer. The direct path to an already exposed target sends no viewport request.

The source fixtures established two clearance boundaries. The Reveal outline touched the custom pane path at screen y=21. The Follow outline reached both edges of the relationship scrollport at y=614 and y=668. Token-based padding now leaves room for the complete named outlines and native paint witnesses. The default tokens add 1 px on each navigator block side and 2 px on each relationship list block side.

## Bounded checks on the signed candidate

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

The scoped Stylelint run exits 2 on one inherited Phase 1 zoom-dock declaration in `packages/elements/src/ocelle-workflow-canvas.ts`. The `ocelle/token-only` diagnostic identifies `padding-block-end: max(var(--ocelle-space-1), calc(var(--ocelle-focus-width) + var(--ocelle-focus-offset)));` at `660d93fe` line 404 and at `dbd4de27` line 406. Separate correction and verification are pending.

The changed-source Mutation plan selected five shards with four cuts across the two changed source files. No mutants were run by this planning command. The affected Plants listing selected 21 of 326 and judged zero. T017 remains open for the Stylelint correction, the canonical red/green replay, and independent Phase 2 review. Full hosted Mutation and Plants remain required before landing under the active CI-first decision. [Plants listing](plants.md) · [CI-first decision](../../../../ops/022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf)
