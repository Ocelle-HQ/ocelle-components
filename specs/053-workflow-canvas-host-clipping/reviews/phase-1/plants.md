# Plants of phase 1

- base: 16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b
- command: `pnpm run gate:plants -- --affected 16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b --list`
- exit: 0

This local listing selected 21 of 326 plants. It judged zero. Full hosted Plants remains required.

```text
$ node gates/bin/plants.ts -- --affected 16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b --list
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
plants: affected since 16dcc7c3cd40732f91d99c3b07cc80bb4e2de37b: 21 of 326 plants selected, none judged (--list)
```
