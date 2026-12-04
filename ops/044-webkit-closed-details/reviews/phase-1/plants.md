# Plants of phase 1

Review round 2 fix. The local CI-first check reproduced all 21 selections from round 1 and judged zero plants. Hosted Plants remains required. The original implementation receipt at `a5893863` records the interrupted local run.

- base: b02181df321238a96421db44b263cb4034b2bbd4
- command: pnpm run gate:plants -- --affected b02181df321238a96421db44b263cb4034b2bbd4 --list
- exit: 0

```text
$ node gates/bin/plants.ts -- --affected b02181df321238a96421db44b263cb4034b2bbd4 --list
note: affected: contrast/repository-values, by packages/elements/src/focusable.ts
note: affected: brand-rules/repository-values, by packages/elements/src/focusable.ts
note: affected: manifest/break-missing, by packages/elements/src/focusable.ts
note: affected: manifest/break-not-json, by packages/elements/src/focusable.ts
note: affected: manifest/fail-lost-attribute, by packages/elements/src/focusable.ts
note: affected: manifest/fail-stale-property, by packages/elements/src/focusable.ts
note: affected: manifest/fail-undescribed-attribute, by packages/elements/src/focusable.ts
note: affected: manifest/fail-undescribed-css-part, by packages/elements/src/focusable.ts
note: affected: manifest/fail-undescribed-css-property, by packages/elements/src/focusable.ts
note: affected: manifest/fail-undescribed-event, by packages/elements/src/focusable.ts
note: affected: manifest/fail-undescribed-property, by packages/elements/src/focusable.ts
note: affected: manifest/fail-undescribed-slot, by packages/elements/src/focusable.ts
note: affected: manifest/pass-reordered, by packages/elements/src/focusable.ts
note: affected: manifest/pass-repository, by packages/elements/src/focusable.ts
note: affected: storybook-build/pass-repository, by packages/elements/src/focusable.ts
note: affected: visual/fail-missing-baseline, by packages/elements/src/focusable.ts
note: affected: visual/fail-one-pixel, by packages/elements/src/focusable.ts
note: affected: visual/fail-same-pixels-other-bytes, by packages/elements/src/focusable.ts
note: affected: visual/fail-token-changed, by packages/elements/src/focusable.ts
note: affected: visual/pass-repository, by packages/elements/src/focusable.ts
note: affected: axe/pass-repository, by packages/elements/src/focusable.ts
plants: affected since b02181df321238a96421db44b263cb4034b2bbd4: 21 of 326 plants selected, none judged (--list)
```
