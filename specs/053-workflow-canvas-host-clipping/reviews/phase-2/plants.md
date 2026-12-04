# Plants of phase 2

- base: `c27ed72a31f6c5b5a46d3b9b49bd35fa7468fee6`
- candidate: `b03842758f6ca5d2351d71e9c8535b52a2305452`
- command: `pnpm run gate:plants -- --affected c27ed72a31f6c5b5a46d3b9b49bd35fa7468fee6 --list`
- exit: 0

The local listing selected 21 of 326 plants in the same order as the earlier Phase 2 candidate and judged zero. Full hosted Plants remains required before merge. [Phase 2 checks](checks.md) · [CI-first decision](../../../../ops/022-focus-trap-details-icon-name/operator-decisions.md#after-the-t008-stop-condition-f5b0bdf)

```text
$ node gates/bin/plants.ts -- --affected c27ed72a31f6c5b5a46d3b9b49bd35fa7468fee6 --list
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
plants: affected since c27ed72a31f6c5b5a46d3b9b49bd35fa7468fee6: 21 of 326 plants selected, none judged (--list)
```
