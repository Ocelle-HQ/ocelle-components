# Phase 2 operator round 1 correction plan

## O1-01 — Zoom dock focus clearance passes token lint

Plan from exact `33a1dbf435e13c644652efe9b9637892147c7c1e`. The operator authorized this correction before Phase 2 review. Its only production write is the terminal padding declaration in `packages/elements/src/ocelle-workflow-canvas.ts`. Keep T015 placement, T016 handoff, all signed test bytes and recorded assertion identities intact. The correction owner records raw gate and geometry receipts with the candidate SHA in this note. The T017 owner runs the canonical replay and obtains independent phase review on the resulting exact candidate. [Operator finding](operator-round-1.md) · [Phase 2 checks](checks.md)

### Red gate evidence

The pinned baseline reproduces the sole `ocelle/token-only` diagnostic at `packages/elements/src/ocelle-workflow-canvas.ts:406`, on `padding-block-end: max(var(--ocelle-space-1), calc(var(--ocelle-focus-width) + var(--ocelle-focus-offset)))`. The scoped Stylelint executable with repository config exits `2` with a parsed rule finding and no syntax or configuration error. The ordinary repository gate exits `1` because it translates an actionable Stylelint finding into that code. Reproduce and preserve both receipts before the source edit. The failure concerns the gate rule, so an artificial browser red would misrepresent the defect. [Token-only function rules](../../../../gates/stylelint/token-only.ts#L167) · [Exit classification](../../../../gates/lib/stylelint-report.ts#L64)

```bash
pnpm exec stylelint --config stylelint.config.ts packages/elements/src/ocelle-workflow-canvas.ts --formatter json
pnpm run gate:style-lint
```

### Scoped change

Use `calc(var(--ocelle-focus-width) + var(--ocelle-focus-offset))` for `.zoom-dock` `padding-block-end`. This expresses the clearance required by the focus outline with the same inputs the eligibility check uses. The default still computes to 5 CSS px and larger valid width or offset values grow the clearance accordingly. Block-start and inline padding and the dock's gap continue using their existing spacing tokens. Keep the existing focus proof, markup, token names, shared lint rules and configuration. [Current dock](../../../../packages/elements/src/ocelle-workflow-canvas.ts#L396) · [Control outline proof](../../../../packages/elements/src/workflow-canvas-viewport.ts#L315)

The prior terminal inset also imposed a `space-1` floor. A host that increases `space-1` beyond the focus outset, directly or by raising the root font size, loses that extra terminal spacing. For example, with `space-1` at 12 px and the default 5 px outset, the candidate terminal padding is 5 px instead of 12 px. The full outline still has its required clearance. The published canvas contract specifies the position and operation of Zoom and fit and the recovery behavior. It specifies no terminal spacing floor. Preserving the floor exactly with this repository's allowed CSS would require additional layout structure or runtime sizing for a private dock detail. Both increase the chance of changing the wrapping and usable map geometry that this correction needs to preserve. Use the single declaration and record the enlarged-spacing result explicitly. [Published canvas behavior](../../../../packages/elements/README.md#L2925) · [Canvas contract](../../../029-workflow-canvas/contracts/workflow-canvas.md#L54)

### Candidate checks and acceptance

1. Re-run both gate commands on the exact candidate. Require direct Stylelint exit `0` with zero diagnostics and repository gate exit `0`. Record head and outputs. Keep the baseline named finding visible in the receipt.
2. Independently build the pinned baseline and candidate with identical tool, font, browser and viewport settings. Use the real strict-CSP canvas fixture and the actual Zoom and fit dock. Apply token overrides through an adopted sheet in the fixture's authored root. Compare computed `paddingBlockEnd`, actual dock and map rectangles, and the last Zoom row's clearance from the dock edge. Take trusted keyboard focus and sample the real painted outline, including its block-end stroke, in the same fixture. Record CSS dimensions and screen-space scaling separately. Use an ordinary visible case and the existing scaled clipping controls to demonstrate an eligible fallback retains its full outline and a clipped fallback is skipped. Confirm unchanged host scroll and exact request counts in the retained resize witness.

   | Measured token values | Baseline terminal inset | Candidate terminal inset | Required geometry |
   | --- | ---: | ---: | --- |
   | Default `space-1` 4 px, width 3 px, offset 2 px | 5 px | 5 px | Same dock and usable map rectangles, full outline and Fit recovery. |
   | `space-1` 4 px, width 5 px, offset 3 px | 8 px | 8 px | Same dock and usable map rectangles and fully painted larger outline. |
   | `space-1` 12 px, width 3 px, offset 2 px | 12 px | 5 px | Record the terminal spacing difference and measured dock/map positions. Preserve the full 5 px outline and existing Fit and recovery behavior. |

3. Run the focused retained source and built cases below after the correction. Preserve the stage's existing red identities. Run the full canonical Phase 2 red, final-tests-on-base and head replay through the T017 owner on the committed candidate. T017 stays open until canonical verification and independent Phase 2 review pass. Full hosted Mutation and Plants and the other required checks still apply before landing.

```bash
pnpm exec vitest run --project elements packages/elements/test/workflow-canvas.test.ts -t 'handles a synchronous host resize|custom clipping retained evidence|phase 2 named handoff retained evidence'
pnpm exec vitest run --project elements-browser packages/elements/test/browser/workflow-canvas.test.ts -t 'recovers from disabled Fit only to a control with a fully painted scaled outline|workflow canvas named handoff through a strict-CSP host clip'
```
