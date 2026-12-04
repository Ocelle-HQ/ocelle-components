# Plants of phase 1

- base: `ed92241d2648a8d8ddce37484182d14975b45867`
- command: `pnpm run gate:plants -- --affected ed92241d2648a8d8ddce37484182d14975b45867 --list`
- exit: 0

The inventory is from the complete phase tree. The list judged no plants.

```text
$ node gates/bin/plants.ts -- --affected ed92241d2648a8d8ddce37484182d14975b45867 --list
note: affected: contrast/repository-values, by packages/elements/src/ocelle-form-select.ts
note: affected: brand-rules/repository-values, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/break-missing, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/break-not-json, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-lost-attribute, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-stale-property, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-undescribed-attribute, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-undescribed-css-part, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-undescribed-css-property, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-undescribed-event, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-undescribed-property, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-undescribed-slot, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/pass-reordered, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/pass-repository, by packages/elements/src/ocelle-form-select.ts
note: affected: storybook-build/pass-repository, by packages/elements/src/ocelle-form-select.ts
note: affected: visual/fail-missing-baseline, by packages/elements/src/ocelle-form-select.ts
note: affected: visual/fail-one-pixel, by packages/elements/src/ocelle-form-select.ts
note: affected: visual/fail-same-pixels-other-bytes, by packages/elements/src/ocelle-form-select.ts
note: affected: visual/fail-token-changed, by packages/elements/src/ocelle-form-select.ts
note: affected: visual/pass-repository, by packages/elements/src/ocelle-form-select.ts
note: affected: axe/pass-repository, by packages/elements/src/ocelle-form-select.ts
plants: affected since ed92241d2648a8d8ddce37484182d14975b45867: 21 of 326 plants selected, none judged (--list)
```

The full affected run used `OCELLE_VISUAL_ENGINE=docker` and ended with exit 143 after all 15 local cases
had emitted timing lines. It had reached the first full-repository Visual case and gave no aggregate verdict.
The CI-first choice leaves those five Visual cases and the full Axe case to required hosted Plants.
The full gate still judges all 326 cases in hosted CI. [Standing CI-first decision](../../../022-focus-trap-details-icon-name/operator-decisions.md)

## Local affected subset

In a temporary detached checkout of the red commit with the phase's source and changelog copied in, the six
deferred Plant fixture directories were moved out of the scratch tree. Its affected list matched the full list
with exactly those six names omitted. The checkout and moved fixtures were outside the phase worktree.

- command: `pnpm run gate:plants -- --affected ed92241d2648a8d8ddce37484182d14975b45867`
- exit: 0 for the local subset

```text
$ node gates/bin/plants.ts -- --affected ed92241d2648a8d8ddce37484182d14975b45867
note: affected: contrast/repository-values, by packages/elements/src/ocelle-form-select.ts
note: affected: brand-rules/repository-values, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/break-missing, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/break-not-json, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-lost-attribute, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-stale-property, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-undescribed-attribute, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-undescribed-css-part, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-undescribed-css-property, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-undescribed-event, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-undescribed-property, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/fail-undescribed-slot, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/pass-reordered, by packages/elements/src/ocelle-form-select.ts
note: affected: manifest/pass-repository, by packages/elements/src/ocelle-form-select.ts
note: affected: storybook-build/pass-repository, by packages/elements/src/ocelle-form-select.ts
note: plant time: contrast/repository-values: 0.3 s
note: plant time: brand-rules/repository-values: 0.3 s
note: plant time: manifest/break-not-json: 0.7 s
note: plant time: manifest/break-missing: 0.8 s
note: plant time: manifest/fail-lost-attribute: 2.9 s
note: plant time: manifest/fail-stale-property: 3.2 s
note: plant time: manifest/fail-undescribed-attribute: 4.3 s
note: plant time: manifest/fail-undescribed-css-part: 5.2 s
note: plant time: manifest/fail-undescribed-css-property: 6.3 s
note: plant time: manifest/fail-undescribed-slot: 6.5 s
note: plant time: manifest/fail-undescribed-property: 8.1 s
note: plant time: manifest/pass-repository: 8.5 s
note: plant time: manifest/pass-reordered: 9.2 s
note: plant time: manifest/fail-undescribed-event: 9.5 s
note: plant time: storybook-build/pass-repository: 5.2 s
plants: affected since ed92241d2648a8d8ddce37484182d14975b45867: 15 of 320 plants judged, every plant as expected; not the Plants check
```
