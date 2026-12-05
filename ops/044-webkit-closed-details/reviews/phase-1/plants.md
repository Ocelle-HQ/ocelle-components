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

## Integrated candidate replay

Both inventory commands exited 0 on `1619650ce581f31b6969403613732bc02e24b4e3`. The historical phase base selects the complete inventory because the integration includes a `pnpm-lock.yaml` change. The integrated replay base selects exactly the 21 plant IDs in the historical receipt above. The phase base remains recorded above and in `base.sha`. Both commands selected inventory only. Full hosted Plants remains required for the integrated candidate.

```text
$ node gates/bin/plants.ts --affected b02181df321238a96421db44b263cb4034b2bbd4 --list
note: affected: every plant, by pnpm-lock.yaml (not mapped)
plants: affected since b02181df321238a96421db44b263cb4034b2bbd4: 326 of 326 plants selected, none judged (--list)

$ node gates/bin/plants.ts --affected e5186d0938e76ad29e1256ad5192339e0ac21071 --list
plants: affected since e5186d0938e76ad29e1256ad5192339e0ac21071: 21 of 326 plants selected, none judged (--list)
```
