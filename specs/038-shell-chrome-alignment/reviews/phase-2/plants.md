# Phase 2 Plants

- base: 731cfdf40726fd6a3974e6a350f653d9ba24c8a2
- judged subject: `48580fd146fb02800acaaa6334f31d840c000940`
- command: `pnpm run gate:plants -- --affected dc1028234733773ff2b9faee26164d052920407b`
- exit: 0

The stock run judged all 21 of 326 selected Plants as expected, using Docker and Podman where required. It exercised the eight Manifest fixtures and the expected 349 findings in `visual/fail-token-changed`. The retained official job and signed archive contain the exact judgment and timings. [Official run](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/47514934128) · [Signed evidence](https://github.com/Ocelle-HQ/ocelle-components/commit/8f60785184a9c415c455f663c5e213705f510a6a)

The corrected subject `2e96e05befe0b29fe3b7504d89af1ae70623ed8f` adds two erased TypeScript parameter annotations in the personal rail test scenario. The Plants inputs are unchanged. A fresh stock `--list` on that exact subject returned exit 0. Its stdout and all `note: affected:` lines matched the judged subject’s independently recorded list byte for byte. The list operation did not judge any Plants.

```text
plants: affected since dc1028234733773ff2b9faee26164d052920407b: 21 of 326 plants selected, none judged (--list)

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
note: affected: visual/fail-token-changed, by packages/elements/custom-elements.json
note: affected: visual/pass-repository, by packages/elements/custom-elements.json
note: affected: axe/pass-repository, by packages/elements/custom-elements.json
```
