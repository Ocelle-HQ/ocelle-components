# Plants of phase 2

- base: 7f7371a1af45501f659de8996f724eda464dc1dc
- command: pnpm run gate:plants -- --affected 7f7371a1af45501f659de8996f724eda464dc1dc
- exit: 0

```text
$ node gates/bin/plants.ts -- --affected 7f7371a1af45501f659de8996f724eda464dc1dc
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
note: plant time: manifest/break-not-json: 0.9 s
note: plant time: manifest/fail-stale-property: 2.0 s
note: plant time: manifest/fail-lost-attribute: 2.0 s
note: plant time: manifest/fail-undescribed-attribute: 3.2 s
note: plant time: manifest/fail-undescribed-css-part: 3.2 s
note: plant time: manifest/fail-undescribed-event: 4.4 s
note: plant time: manifest/fail-undescribed-css-property: 4.4 s
note: plant time: manifest/fail-undescribed-slot: 5.5 s
note: plant time: manifest/fail-undescribed-property: 5.5 s
note: plant time: manifest/pass-reordered: 6.6 s
note: plant time: manifest/pass-repository: 6.7 s
note: plant time: storybook-build/pass-repository: 3.0 s
note: plant time: visual/fail-missing-baseline: 1038.1 s
note: plant time: visual/fail-one-pixel: 961.4 s
note: plant time: visual/fail-same-pixels-other-bytes: 953.8 s
note: plant time: visual/fail-token-changed: 1267.9 s
note: plant time: visual/pass-repository: 952.5 s
note: plant time: axe/pass-repository: 506.0 s
plants: affected since 7f7371a1af45501f659de8996f724eda464dc1dc: 21 of 326 plants judged, every plant as expected; not the Plants check
```
