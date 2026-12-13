# Plants of phase 1

- base: 438248384d1fffa00103859808550187064d674b
- command: pnpm run gate:plants -- --affected 438248384d1fffa00103859808550187064d674b
- exit: 0

```text
$ node gates/bin/plants.ts -- --affected 438248384d1fffa00103859808550187064d674b
note: affected: contrast/repository-values, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: brand-rules/repository-values, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: manifest/break-missing, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: manifest/break-not-json, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: manifest/fail-lost-attribute, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: manifest/fail-stale-property, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: manifest/fail-undescribed-attribute, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: manifest/fail-undescribed-css-part, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: manifest/fail-undescribed-css-property, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: manifest/fail-undescribed-event, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: manifest/fail-undescribed-property, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: manifest/fail-undescribed-slot, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: manifest/pass-reordered, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: manifest/pass-repository, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: storybook-build/pass-repository, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: visual/fail-missing-baseline, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: visual/fail-one-pixel, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: visual/fail-same-pixels-other-bytes, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: visual/fail-token-changed, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: visual/pass-repository, by packages/elements/src/ocelle-workflow-canvas.ts
note: affected: axe/pass-repository, by packages/elements/src/ocelle-workflow-canvas.ts
note: plant time: contrast/repository-values: 0.3 s
note: plant time: brand-rules/repository-values: 0.3 s
note: plant time: manifest/break-missing: 0.8 s
note: plant time: manifest/break-not-json: 0.8 s
note: plant time: manifest/fail-stale-property: 1.9 s
note: plant time: manifest/fail-lost-attribute: 1.9 s
note: plant time: manifest/fail-undescribed-css-part: 3.1 s
note: plant time: manifest/fail-undescribed-attribute: 3.1 s
note: plant time: manifest/fail-undescribed-css-property: 4.2 s
note: plant time: manifest/fail-undescribed-event: 4.2 s
note: plant time: manifest/fail-undescribed-slot: 5.3 s
note: plant time: manifest/fail-undescribed-property: 5.3 s
note: plant time: manifest/pass-repository: 6.3 s
note: plant time: manifest/pass-reordered: 6.4 s
note: plant time: storybook-build/pass-repository: 2.9 s
note: plant time: visual/fail-missing-baseline: 1000.6 s
note: plant time: visual/fail-one-pixel: 938.2 s
note: plant time: visual/fail-same-pixels-other-bytes: 945.4 s
note: plant time: visual/fail-token-changed: 1253.1 s
note: plant time: visual/pass-repository: 939.2 s
note: plant time: axe/pass-repository: 512.7 s
plants: affected since 438248384d1fffa00103859808550187064d674b: 21 of 326 plants judged, every plant as expected; not the Plants check
```
