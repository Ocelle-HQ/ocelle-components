# Phase 3 dependency and verification pin

The reviewed Phase 2 fold and replay starts this phase at `38cd7f26503c8cb8011e84fe840dc82c9df84ee9`. Issue #117 landed via PR #119 at `0275440b71e11ed0245c11ebb6404760f365aa60`. The scaffold selects the exact landed `packages/elements/src/ocelle-workflow-node.ts` blob `2e1547b6d5d1ef70460f9fa3fad253d1bce147ac` and its module from the landed `packages/elements/custom-elements.json` blob `367757a5108ffe6e65bf5a65f70cc056b97021ca`. The `icon-svg.ts`, `icons.ts`, `control.ts` and `define.ts` dependencies already have identical bytes. [Landed node contract](https://github.com/Ocelle-HQ/ocelle-components/blob/0275440b71e11ed0245c11ebb6404760f365aa60/specs/044-workflow-node-presentation/contracts/compact-node.md)

The node manifest records the following inputs. The canvas projection and its fallbacks are specified in the [data model](../../data-model.md#phase-3-projection-record).

| Node property | Attribute | Type | Default |
| --- | --- | --- | --- |
| `presentation` | `presentation` | `string \| null` | `null` |
| `typeLabel` | `type-label` | `string \| null` | `null` |
| `icon` | `icon` | `string \| null` | `null` |
| `iconTint` | `icon-tint` | `string \| null` | `null` |

The additive `WorkflowCanvasNode.compact` input makes this phase a MINOR change. Its presence selects compact, including when the supplied object is empty. The scaffold declares the input and preserves detailed rendering until the red checkpoint has run.

## Standalone host

`renderSoftwareDelivery(): HTMLElement` returns `article[data-story="workflow-canvas-software-delivery"]` with one `ocelle-workflow-canvas`. The implemented host will expose named Author and Inspect mode actions and an Apply edits control for accepting or declining edit intents. The fixture starts with `feature-request` → `plan-feature` → `ratify-plan`. Ratification has Approved and Changes requested outcomes that lead to `implement-changes` and `revise-plan`, respectively. Both branches reach `complete`.

The neutral host renders an empty canvas. The separate CSF registration will ship the story as Workflow Studio/Software delivery with the Journey export, built ID `workflow-studio-software-delivery--journey`.

## Isolated verification

| Path | Proof |
| --- | --- |
| `packages/elements/test/workflow-canvas.test.ts` | In-process Chromium projection, measured geometry and existing request contracts. The changed-element Mutation run uses the ordinary elements and touch projects. |
| `packages/elements/test/browser/workflow-canvas.test.ts` | Built package in the strict browser fixture, independent of Storybook. |
| `storybook/test/integration/workflow-canvas-software-delivery.test.ts` | Built story availability and real preview behavior through the Storybook integration harness. |
| `storybook/test/unit/browser/workflow-canvas-software-delivery.test.ts` | Direct behavior and default-config Mutation coverage for the external host in `storybook-browser (chromium)`. |
| `storybook/stories/workflow-canvas-software-delivery.stories.ts` | Production story declaration in `test-scope.txt`, so the separately reached missing-ID assertion remains a red. |

Scope changed-source Mutation to the canvas implementation and types, any changed node code in the phase range, and the external Storybook host. Verify the Storybook host route with `tooling/speckit/bin/component-preflight.ts host` once the red test exists. Keep the required full Mutation check in CI.

## Manifest and fixture ownership

The canonical Phase 3 integration owner owns the generated `packages/elements/custom-elements.json`, consumer README and Elements release note, and the eight full manifest Plant snapshots carried by the #117 dependency. Each row names the directory under `gates/plants/manifest/`. Its existing `plant.json` owns the expected finding and its full snapshot is `tree/packages/elements/custom-elements.json`.

| Fixture directory | Exact expectation from its descriptor |
| --- | --- |
| `fail-lost-attribute` | `packages/elements/custom-elements.json` reports `stale` for `ocelle-icon.attribute.label differs from the generated manifest`. |
| `fail-undescribed-attribute` | `packages/elements/src/ocelle-plant.ts` reports `no-description` for `ocelle-plant.attribute.tone has no description`. |
| `fail-undescribed-css-part` | `packages/elements/src/ocelle-plant.ts` reports `no-description` for `ocelle-plant.css-part.drawing has no description`. |
| `fail-undescribed-css-property` | `packages/elements/src/ocelle-plant.ts` reports `no-description` for `ocelle-plant.css-property.--ocelle-plant-gap has no description`. |
| `fail-undescribed-event` | `packages/elements/src/ocelle-plant.ts` reports `no-description` for `ocelle-plant.event.ocelle-plant-change has no description`. |
| `fail-undescribed-property` | `packages/elements/src/ocelle-plant.ts` reports `no-description` for `ocelle-plant.property.tone has no description`. |
| `fail-undescribed-slot` | `packages/elements/src/ocelle-plant.ts` reports `no-description` for `ocelle-plant.slot.icon has no description`. |
| `pass-reordered` | Passes with no finding. |

The scaffold updates only the compact node module in the consumer manifest. The integration owner will reconcile the full Plant snapshots against the verified green output and run `node tooling/speckit/bin/component-preflight.ts manifest --base 38cd7f26503c8cb8011e84fe840dc82c9df84ee9` with hydrated fixtures, then check every stated seed. Consumer documentation and the release note are part of T014.
