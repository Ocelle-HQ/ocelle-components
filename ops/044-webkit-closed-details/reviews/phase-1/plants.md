# Plants of phase 1

The affected listing selected 21 of 326 plants and matched every selection line below. The initial Docker run stopped during its first visual capture. The subsequent local run completed 15 non-container cases and was terminated while the repository Axe case was still running. Five visual cases were excluded by the command. The required hosted Plants result remains pending.

- base: b02181df321238a96421db44b263cb4034b2bbd4
- command: pnpm run gate:plants -- --affected b02181df321238a96421db44b263cb4034b2bbd4 --skip-container
- exit: 143

```text
$ node gates/bin/plants.ts -- --affected b02181df321238a96421db44b263cb4034b2bbd4 --skip-container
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
note: plant time: contrast/repository-values: 2.4 s
note: plant time: brand-rules/repository-values: 2.5 s
note: plant time: manifest/break-missing: 4.6 s
note: plant time: manifest/break-not-json: 4.6 s
note: plant time: manifest/fail-lost-attribute: 7.4 s
note: plant time: manifest/fail-stale-property: 7.7 s
note: plant time: manifest/fail-undescribed-css-part: 12.1 s
note: plant time: manifest/fail-undescribed-css-property: 12.1 s
note: plant time: manifest/fail-undescribed-event: 17.6 s
note: plant time: manifest/fail-undescribed-attribute: 17.7 s
note: plant time: manifest/pass-reordered: 20.7 s
note: plant time: manifest/fail-undescribed-property: 21.8 s
note: plant time: manifest/pass-repository: 24.5 s
note: plant time: manifest/fail-undescribed-slot: 25.1 s
note: plant time: storybook-build/pass-repository: 7.0 s
Terminated
[ELIFECYCLE] Command failed with exit code 143.
```
