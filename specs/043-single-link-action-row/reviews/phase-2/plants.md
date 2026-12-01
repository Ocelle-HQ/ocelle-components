# Plants of phase 2

- base: 68a89d7550243abaae079166cbbf7bebb87e53f7
- command: pnpm run gate:plants -- --affected 68a89d7550243abaae079166cbbf7bebb87e53f7
- exit: 0

```text
$ node gates/bin/plants.ts -- --affected 68a89d7550243abaae079166cbbf7bebb87e53f7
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
note: affected: storybook-build/pass-repository, by packages/elements/custom-elements.json
note: affected: visual/fail-missing-baseline, by packages/elements/custom-elements.json
note: affected: visual/fail-one-pixel, by packages/elements/custom-elements.json
note: affected: visual/fail-same-pixels-other-bytes, by packages/elements/custom-elements.json
note: affected: visual/fail-token-changed, by gates/plants/visual/fail-token-changed/plant.json
note: affected: visual/pass-repository, by packages/elements/custom-elements.json
note: affected: axe/pass-repository, by packages/elements/custom-elements.json
note: plant time: contrast/repository-values: 0.3 s
note: plant time: brand-rules/repository-values: 0.3 s
note: plant time: manifest/break-missing: 0.7 s
note: plant time: manifest/break-not-json: 0.7 s
note: plant time: manifest/fail-stale-property: 1.7 s
note: plant time: manifest/fail-lost-attribute: 1.7 s
note: plant time: manifest/fail-undescribed-css-part: 2.7 s
note: plant time: manifest/fail-undescribed-attribute: 2.8 s
note: plant time: manifest/fail-undescribed-css-property: 3.8 s
note: plant time: manifest/fail-undescribed-event: 3.8 s
note: plant time: manifest/fail-undescribed-property: 4.8 s
note: plant time: manifest/pass-reordered: 4.8 s
note: plant time: manifest/pass-repository: 5.8 s
note: plant time: manifest/fail-undescribed-slot: 5.8 s
note: plant time: storybook-build/pass-repository: 2.7 s
note: plant time: visual/fail-missing-baseline: 1011.5 s
note: plant time: visual/fail-one-pixel: 963.5 s
note: plant time: visual/fail-same-pixels-other-bytes: 961.2 s
note: plant time: visual/fail-token-changed: 1277.7 s
note: plant time: visual/pass-repository: 958.2 s
note: plant time: axe/pass-repository: 513.6 s
plants: affected since 68a89d7550243abaae079166cbbf7bebb87e53f7: 21 of 326 plants judged, every plant as expected; not the Plants check
```

The hosted job checked out `df33aac7340ec12506072b754767915f0c5ed5e4` and judged all 21 selected Plants. The independent list reports the same 21 selection lines. [Affected run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627931926/job/142574492047) · [Independent list](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/46627931926/job/142574491398)
