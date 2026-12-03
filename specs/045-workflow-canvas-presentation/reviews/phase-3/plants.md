# Plants of phase 3

- base: 38cd7f26503c8cb8011e84fe840dc82c9df84ee9
- command: pnpm run gate:plants -- --affected 38cd7f26503c8cb8011e84fe840dc82c9df84ee9
- exit: 0

```text
$ node gates/bin/plants.ts -- --affected 38cd7f26503c8cb8011e84fe840dc82c9df84ee9
note: affected: contrast/repository-values, by packages/elements/custom-elements.json
note: affected: brand-rules/repository-values, by packages/elements/custom-elements.json
note: affected: manifest/break-missing, by packages/elements/custom-elements.json
note: affected: manifest/break-not-json, by packages/elements/custom-elements.json
note: affected: manifest/fail-lost-attribute, by gates/plants/manifest/fail-lost-attribute/tree/packages/elements/custom-elements.json
note: affected: manifest/fail-stale-property, by packages/elements/custom-elements.json
note: affected: manifest/fail-undescribed-attribute, by gates/plants/manifest/fail-undescribed-attribute/tree/packages/elements/custom-elements.json
note: affected: manifest/fail-undescribed-css-part, by gates/plants/manifest/fail-undescribed-css-part/tree/packages/elements/custom-elements.json
note: affected: manifest/fail-undescribed-css-property, by gates/plants/manifest/fail-undescribed-css-property/tree/packages/elements/custom-elements.json
note: affected: manifest/fail-undescribed-event, by gates/plants/manifest/fail-undescribed-event/tree/packages/elements/custom-elements.json
note: affected: manifest/fail-undescribed-property, by gates/plants/manifest/fail-undescribed-property/tree/packages/elements/custom-elements.json
note: affected: manifest/fail-undescribed-slot, by gates/plants/manifest/fail-undescribed-slot/tree/packages/elements/custom-elements.json
note: affected: manifest/pass-reordered, by gates/plants/manifest/pass-reordered/tree/packages/elements/custom-elements.json
note: affected: manifest/pass-repository, by packages/elements/custom-elements.json
note: affected: storybook-build/fail-empty-index, by gates/plants/storybook-build/fail-empty-index/tree/storybook/stories/workflow-canvas-software-delivery.stories.ts
note: affected: storybook-build/pass-repository, by packages/elements/custom-elements.json
note: affected: visual/fail-missing-baseline, by packages/elements/custom-elements.json
note: affected: visual/fail-one-pixel, by packages/elements/custom-elements.json
note: affected: visual/fail-same-pixels-other-bytes, by packages/elements/custom-elements.json
note: affected: visual/fail-token-changed, by gates/plants/visual/fail-token-changed/plant.json
note: affected: visual/pass-repository, by packages/elements/custom-elements.json
note: affected: axe/pass-repository, by packages/elements/custom-elements.json
note: plant time: contrast/repository-values: 0.5 s
note: plant time: brand-rules/repository-values: 0.5 s
note: plant time: manifest/break-missing: 1.2 s
note: plant time: manifest/break-not-json: 1.2 s
note: plant time: manifest/fail-lost-attribute: 2.0 s
note: plant time: manifest/fail-stale-property: 2.0 s
note: plant time: manifest/fail-undescribed-css-part: 2.9 s
note: plant time: manifest/fail-undescribed-attribute: 2.9 s
note: plant time: manifest/fail-undescribed-event: 3.7 s
note: plant time: manifest/fail-undescribed-css-property: 3.9 s
note: plant time: manifest/fail-undescribed-property: 4.6 s
note: plant time: manifest/fail-undescribed-slot: 4.9 s
note: plant time: manifest/pass-reordered: 5.4 s
note: plant time: manifest/pass-repository: 5.7 s
note: plant time: storybook-build/fail-empty-index: 2.7 s
note: plant time: storybook-build/pass-repository: 1.8 s
note: plant time: visual/fail-missing-baseline: 905.5 s
note: plant time: visual/fail-one-pixel: 826.7 s
note: plant time: visual/fail-same-pixels-other-bytes: 823.9 s
note: plant time: visual/fail-token-changed: 1068.3 s
note: plant time: visual/pass-repository: 833.6 s
note: plant time: axe/pass-repository: 444.8 s
plants: affected since 38cd7f26503c8cb8011e84fe840dc82c9df84ee9: 22 of 326 plants judged, every plant as expected; not the Plants check
```
