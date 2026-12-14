# Plants of phase 2

- base: `58aab468707645e0250b15894a4b7176a72cf90f`

The affected selection on `86a6f38e92c9644d1a67331a31b9e0fe9bb209fe` exited 0. [Full hosted Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49205012638/job/151379016192) on the identical merge tree `4228da1004f490142e8f383be9b1c0a5a6f4b703` covered all 24 selected cases including the container cases, exit 0.

```text
$ node gates/bin/plants.ts -- --affected 58aab468707645e0250b15894a4b7176a72cf90f --list
note: affected: contrast/repository-values, by packages/elements/custom-elements.json
note: affected: brand-rules/repository-values, by packages/elements/custom-elements.json
note: affected: manifest/break-missing, by packages/elements/custom-elements.json
note: affected: manifest/break-not-json, by packages/elements/custom-elements.json
note: affected: manifest/break-outside-reference, by packages/elements/custom-elements.json
note: affected: manifest/fail-lost-attribute, by gates/plants/manifest/fail-lost-attribute/tree/packages/elements/custom-elements.json
note: affected: manifest/fail-no-definition, by gates/plants/manifest/fail-no-definition/tree/packages/elements/custom-elements.json
note: affected: manifest/fail-source-path, by gates/plants/manifest/fail-source-path/tree/packages/elements/custom-elements.json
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
plants: affected since 58aab468707645e0250b15894a4b7176a72cf90f: 24 of 335 plants selected, none judged (--list)
```

The same affected command at `8c3e4fa2bc6170bbb833d1725bae10ce3559e6d9` selected the same 24 cases, exit 0. [Hosted Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49219088602/job/151426600292) passed on merge `a921cf815c0b159a2777f42caac337e7a9edf57c`, exit 0.

On `e614c1594f1a8aea83aa6fa7e1abe96584040db9` the phase-base selection matched the same 24 cases byte for byte, exit 0. [Hosted Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49225175033/job/151446463833) passed on merge `9d29f43ea30c07e4273939fa138837a029974bc6`, exit 0.
