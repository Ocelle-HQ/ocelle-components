---
triage: 045
issues: [118]
decision: mission
target: "045-workflow-canvas-presentation"
in_scope: [118]
out_of_scope: [7, 15, 72, 73, 76, 92, 95, 117]
semver: patch
spec_prompt: "Improve the ocelle-workflow-canvas presentation for Workflow Studio authors and run reviewers from #118 and triage/045-workflow-canvas-presentation.md. Preserve the landed controlled graph, named navigation, native focus, request payloads and read-only behavior. Add a subtle token-based dot grid, directional arrowheads on the top-to-bottom Software delivery routes with named outcomes, always-available lower-left zoom and Fit controls in LTR, and quieter move and wiring affordances with verified keyboard, pointer and touch targets. Start the canvas presentation and behavior proofs on the landed #73 and #72 contracts. After #117 lands, integrate its real compact node cards in a standalone branching Software delivery Storybook canvas and verify measured alignment, host acceptance and rejection, read-only inspection, narrow layout, forced colors, reduced motion and pinned light and dark captures. Keep the application composition with #76 and custom clipping with #95."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-01T18:26:45Z
---

# Triage 045 for the workflow canvas presentation

## Issues read

- #118 asks for legible directional wiring, subdued canvas and editing affordances, and compact primary viewport controls for the Software delivery reference. Its body names #73, epic #92 and the final example's dependency on #117. It is open without comments, labels or a milestone. [Issue #118](https://github.com/Ocelle-HQ/ocelle-components/issues/118)
- #117 supplies opt-in compact typed workflow cards and preserves the existing detailed presentation. It is open without a linked implementation pull request found in search. [Issue #117](https://github.com/Ocelle-HQ/ocelle-components/issues/117)

## Related work found

| Ref | Kind | Relation | Reason |
| --- | --- | --- | --- |
| #118 | Canvas presentation | In scope | Updates the landed canvas and its standalone Storybook evidence. [Issue #118](https://github.com/Ocelle-HQ/ocelle-components/issues/118) |
| #73, PR #94, mission 029 | Existing canvas | Dependency satisfied | Merge `6a6d74c2` is an ancestor of pinned main `f44991a3`. The current canvas provides an internal SVG map, measured node faces, named relationships and controlled request paths. [PR #94](https://github.com/Ocelle-HQ/ocelle-components/pull/94) · [Consumer contract](../specs/029-workflow-canvas/contracts/workflow-canvas.md) |
| #72, PR #81, mission 027 | Existing workflow node | Dependency satisfied | The detailed node provides stable identity, state, a single native selection action and the existing focus contract for preliminary canvas proofs. [PR #81](https://github.com/Ocelle-HQ/ocelle-components/pull/81) · [Node contract](../specs/027-workflow-node/contracts/workflow-node.md) |
| #117 | Compact typed card | Blocks final combined proof | Canvas primitives can use landed nodes during initial work. Real compact rendering, its interface and dimensions, and the final combined Software delivery proof depend on #117. Its standalone node work stays in #117. [Issue #117](https://github.com/Ocelle-HQ/ocelle-components/issues/117) |
| #76, draft PR #116 | Workflow Studio compositions | Out of scope | Authoring and read-only journeys are compatibility consumers. Palette, inspector, interview, catalog and broader application composition remain with #76 or the application host. [Issue #76](https://github.com/Ocelle-HQ/ocelle-components/issues/76) · [PR #116](https://github.com/Ocelle-HQ/ocelle-components/pull/116) |
| #95 | Custom host clipping | Out of scope | Retain the canvas's documented clipping behavior. Support for arbitrary CSS paths and SVG clip references has a separate follow-up. [Issue #95](https://github.com/Ocelle-HQ/ocelle-components/issues/95) |
| #7, #15 | Status and layout primitives | Landed precedents, out of scope | Existing state semantics and responsive layout behavior inform the proof. Neither primitive needs new features for #118. [Issue #7](https://github.com/Ocelle-HQ/ocelle-components/issues/7) · [Issue #15](https://github.com/Ocelle-HQ/ocelle-components/issues/15) |
| #92 | Epic | Tracking context | Workflow editor primitives live in the library. Editor state and runtime services stay with their hosts. [Epic #92](https://github.com/Ocelle-HQ/ocelle-components/issues/92) |

## Decision

**Mission, semver patch on the proposed scope.** The visual and interaction design spans graph navigation, authoring, read-only inspection and several accessibility behaviors. It warrants a specification, plan and independent review. The proposed scope retains the current documented interface and uses existing tokens. The landed canvas and #76's composition mission do not cover the presentation requested here.

## Scope

- Start with the existing #73 SVG map, viewport, geometry, controls and detailed-node fixtures. Develop and prove the grid, directional routes and outcome identification, lower-left LTR viewport group, and quieter move and wiring affordances against those landed contracts. The top-to-bottom Software delivery routes leave the source's bottom center and approach the destination's top center. Exercise real arrows, labels and measured targets through drag, pan, zoom and Fit. Preserve named step and connection navigation, independent focus and selection cues, stable identifiers and controlled requests.
- Make the on-canvas Zoom out, Fit and Zoom in controls visible and operable in the supported layouts and inspection mode. Verify their keyboard focus, effective pointer and touch hit areas, narrow layout, forced colors and reduced motion. Verify the quieter authoring affordances still support the named keyboard and tap alternatives and that focus recovery and request counts stay correct.
- Once #117 lands, use its actual compact cards in the standalone branching Software delivery canvas. Recheck rendered card bounds, edge endpoints and arrow clearance, named outcomes, target sizes, fit and clipping, and the separation between focused and selected cards. The final fixture proves host-controlled selection, movement, viewport and named outcome acceptance and rejection, and read-only inspection. Capture pinned light and dark baselines and verify narrow layout, forced colors, reduced motion, accessibility and strict CSP on the combined fixture.
- Keep routing, arrowheads, handle geometry and the grid internal. Keep fixtures local and fictional. The host retains graph, layout and viewport acceptance, validation, serialization, undo and runtime services.

## Risks and open questions

- Planning should settle grid anchoring through viewport changes and a readable named-outcome treatment where branches crowd. Tie routes to measured card geometry. Cover existing non-downward routes and self-connections so the example does not regress the general graph contract.
- Check that the viewport toolbar cannot cover eligible step or outcome actions or hide their focus rings. Retain the existing usable named paths at narrow widths. Prove geometry and trusted gesture delivery together so quieter paint still has a full target.
- The current canvas owns creation of each workflow node, and its graph already carries a kind but has no icon field. Confirm how the landed #117 compact API consumes type and icon information through the composed canvas. The current outcome target pitch uses measured face width, so retest effective target dimensions with the actual #117 cards. Avoid committing a guessed #117 API or crediting a placeholder as the final combined proof.
- Use the repository's focused red and green evidence, changed-source Mutation and applicable Plants alongside the required CI gates. Keep ready tasks disjoint inside the approved phase, and keep shared integration, generated inventories and captures with a single owner.

## What would change this decision

Revisit semver if the #117 integration requires a documented canvas input, part or token. An explicit additive surface would be minor. Escalate a breaking request or surface change, an exception to strict CSP, or application editor work before it expands this mission. Availability of #117 changes when the final integration can run. Canvas work against the existing contracts can begin after triage approval.
