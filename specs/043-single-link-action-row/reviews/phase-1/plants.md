# Plants of phase 1

- base: 7faa61e2fda718691d8243b537ee7db66b80e477
- command: pnpm run gate:plants -- --affected 7faa61e2fda718691d8243b537ee7db66b80e477
- exit: 0

```text
$ node gates/bin/plants.ts -- --affected 7faa61e2fda718691d8243b537ee7db66b80e477
note: affected: contrast/repository-values, by packages/elements/src/ocelle-action-row.ts
note: affected: brand-rules/repository-values, by packages/elements/src/ocelle-action-row.ts
note: affected: manifest/break-missing, by packages/elements/src/ocelle-action-row.ts
note: affected: manifest/break-not-json, by packages/elements/src/ocelle-action-row.ts
note: affected: manifest/fail-lost-attribute, by packages/elements/src/ocelle-action-row.ts
note: affected: manifest/fail-stale-property, by packages/elements/src/ocelle-action-row.ts
note: affected: manifest/fail-undescribed-attribute, by packages/elements/src/ocelle-action-row.ts
note: affected: manifest/fail-undescribed-css-part, by packages/elements/src/ocelle-action-row.ts
note: affected: manifest/fail-undescribed-css-property, by packages/elements/src/ocelle-action-row.ts
note: affected: manifest/fail-undescribed-event, by packages/elements/src/ocelle-action-row.ts
note: affected: manifest/fail-undescribed-property, by packages/elements/src/ocelle-action-row.ts
note: affected: manifest/fail-undescribed-slot, by packages/elements/src/ocelle-action-row.ts
note: affected: manifest/pass-reordered, by packages/elements/src/ocelle-action-row.ts
note: affected: manifest/pass-repository, by packages/elements/src/ocelle-action-row.ts
note: affected: storybook-build/pass-repository, by packages/elements/src/ocelle-action-row.ts
note: affected: visual/fail-missing-baseline, by packages/elements/src/ocelle-action-row.ts
note: affected: visual/fail-one-pixel, by packages/elements/src/ocelle-action-row.ts
note: affected: visual/fail-same-pixels-other-bytes, by packages/elements/src/ocelle-action-row.ts
note: affected: visual/fail-token-changed, by packages/elements/src/ocelle-action-row.ts
note: affected: visual/pass-repository, by packages/elements/src/ocelle-action-row.ts
note: affected: axe/pass-repository, by packages/elements/src/ocelle-action-row.ts
note: plant time: contrast/repository-values: 0.3 s
note: plant time: brand-rules/repository-values: 0.3 s
note: plant time: manifest/break-not-json: 0.8 s
note: plant time: manifest/break-missing: 0.8 s
note: plant time: manifest/fail-stale-property: 1.8 s
note: plant time: manifest/fail-lost-attribute: 1.9 s
note: plant time: manifest/fail-undescribed-attribute: 2.9 s
note: plant time: manifest/fail-undescribed-css-part: 2.9 s
note: plant time: manifest/fail-undescribed-css-property: 4.0 s
note: plant time: manifest/fail-undescribed-event: 4.0 s
note: plant time: manifest/fail-undescribed-slot: 5.0 s
note: plant time: manifest/fail-undescribed-property: 5.1 s
note: plant time: manifest/pass-reordered: 6.1 s
note: plant time: manifest/pass-repository: 6.1 s
note: plant time: storybook-build/pass-repository: 2.8 s
note: plant time: visual/fail-missing-baseline: 994.2 s
note: plant time: visual/fail-one-pixel: 932.7 s
note: plant time: visual/fail-same-pixels-other-bytes: 936.7 s
note: plant time: visual/fail-token-changed: 1244.3 s
note: plant time: visual/pass-repository: 933.1 s
note: plant time: axe/pass-repository: 501.4 s
plants: affected since 7faa61e2fda718691d8243b537ee7db66b80e477: 21 of 326 plants judged, every plant as expected; not the Plants check
```

The hosted job checked out `19b0e2e02383355727e29c3caf215116c1a35095` and selected 21 Plants. The independent list reports the same set. [Affected run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46519822833/job/142205247284) · [Independent list](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46519822833/job/142205246772)
