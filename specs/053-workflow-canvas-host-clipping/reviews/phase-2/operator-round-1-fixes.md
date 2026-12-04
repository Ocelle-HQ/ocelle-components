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

### Measured correction

Pinned baseline `d7cc5ece6e4deb2ce723a36db4ba1c45e6f7c67f` and signed source candidate `9f61211009280ac63e596abdfc00d8f1bc13e9c8` differ by the one terminal padding declaration. The baseline scoped Stylelint JSON contained one `ocelle/token-only` warning at line 406 and empty `parseErrors` and `invalidOptionWarnings`. Its exit was `2`. The ordinary gate exited `1` with this output.

```text
packages/elements/src/ocelle-workflow-canvas.ts:406: style-lint: ocelle/token-only: padding-block-end: raw max(var(--ocelle-space-1), calc(var(--ocelle-focus-width) + var(--ocelle-focus-offset))); use a --ocelle-* token (FR-024)
style-lint: 1 finding in 1 file
```

The candidate scoped Stylelint command exited `0` with empty warning, parse error and invalid option arrays. The ordinary gate exited `0` and printed `style-lint: 89 files checked, no finding`.

Each revision was built independently in a disposable checkout using the pinned offline setup, Node 26.13.0, pnpm 12.16.1, Playwright 1.64.1 and Chromium 156.0.8078.4. The existing built canvas fixture served the strict-CSP page and vendored fonts. The scratch probe adopted the overrides into its authored host root. Its ordinary viewport was 1280 × 800 at device pixel ratio 1. CSS values and ordinary screen measurements agreed at scale 1 × 1. The rectangles below show screen `left, top, width, height` in pixels.

| Profile and CSS tokens `space-1 / width / offset` | Terminal padding and actual last-row clearance | Dock rectangle | Usable map rectangle in both builds |
| --- | --- | --- | --- |
| Default `4 / 3 / 2` | `5 → 5 px` | `8, 406, 156, 53` in both | `8, 91, 720, 315` |
| Larger outline `4 / 5 / 3` | `8 → 8 px` | `8, 403, 156, 56` in both | `8, 97, 720, 306` |
| Enlarged spacing `12 / 3 / 2` | `12 → 5 px` | `8, 391, 172, 68` → `8, 398, 172, 61` | `8, 107, 720, 284` |

The enlarged-spacing dock's block-end edge stayed at y=459 as its last button's block-end edge moved from y=447 to y=454. Block-start padding and row gap remained 12 px for that profile and 4 px in the other profiles. Inline padding measured 8 px throughout. PNG samples across the flat last-button outline showed RGB `180, 17, 233` on all three block-end stroke pixels at y=456–458 by default and on all five at y=454–458 with the larger outline. The enlarged-spacing stroke painted all three pixels at y=449–451 on the baseline and y=456–458 on the candidate.

The real keyboard moved backward from the fixture's After canvas button through Zoom in to Fit. A trusted Enter produced one trusted Fit click with `detail: 0` and one viewport request in each profile. Each request was identical across revisions. The requested `(x, y, scale)` triples were `(120, 1.25, 1)`, `(120, -3.25, 1)` and `(120, -18.25, 1)`, respectively. The host's supplied viewport stayed at its original value.

The separate scaled clip used a 1720 × 800 viewport at device pixel ratio 1 and pane scale 2 × 1. The 5 CSS px outset mapped to 10 screen px horizontally and 5 vertically. The clipped outer stroke sample went from RGB `180, 17, 233` to `255, 255, 255`, while the retained stroke sample stayed RGB `180, 17, 233`. The real browser tabbed to Fit again. On clipping, Fit became disabled and recovery skipped Zoom out, focused the eligible Zoom in and painted its complete sampled block-end stroke in both the default and enlarged-spacing profiles. The supplemental larger-outline clip mapped the outset to 16 screen px horizontally. Zoom in was ineligible and focus landed on the document body in both revisions under that clip. All comparisons recorded host scroll `[0, 0]`, zero added recovery requests and clean CSP, network and console diagnostics.

The baseline scratch build passed the three geometry profiles. The candidate scratch build passed 21 cases, of which 18 were the signed built regressions and three were temporary geometry probes. The signed focused source selection passed 33 cases, including four synchronous host-resize recoveries with exactly one viewport request and unchanged host scroll in each. The scratch probes were discarded. T017 still owns canonical replay and independent Phase 2 review. Required hosted checks remain pending.
