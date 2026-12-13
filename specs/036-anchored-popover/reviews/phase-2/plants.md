# Phase 2 affected Plants

- base: a0fdb367912b3be63066e34902d373a39354ebd1
- candidate: f42466963ffbf7171bff1e736cda375963cc488c
- command: `pnpm run gate:plants -- --affected a0fdb367912b3be63066e34902d373a39354ebd1 --list`
- exit: 0

The full [Plants](https://github.com/Ocelle-HQ/ocelle-components/actions/runs/49117772525/job/151101034995) run on this candidate covered the selected cases. The local selector only lists cases.

```text
$ node gates/bin/plants.ts -- --affected a0fdb367912b3be63066e34902d373a39354ebd1 --list
note: affected: contrast/repository-values, by packages/elements/src/anchored-popover-placement.ts
note: affected: brand-rules/repository-values, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/break-missing, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/break-not-json, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/break-outside-reference, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/fail-lost-attribute, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/fail-no-definition, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/fail-source-path, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/fail-stale-property, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/fail-undescribed-attribute, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/fail-undescribed-css-part, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/fail-undescribed-css-property, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/fail-undescribed-event, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/fail-undescribed-property, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/fail-undescribed-slot, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/pass-reordered, by packages/elements/src/anchored-popover-placement.ts
note: affected: manifest/pass-repository, by packages/elements/src/anchored-popover-placement.ts
note: affected: storybook-build/pass-repository, by packages/elements/src/anchored-popover-placement.ts
note: affected: visual/fail-missing-baseline, by packages/elements/src/anchored-popover-placement.ts
note: affected: visual/fail-one-pixel, by packages/elements/src/anchored-popover-placement.ts
note: affected: visual/fail-same-pixels-other-bytes, by packages/elements/src/anchored-popover-placement.ts
note: affected: visual/fail-token-changed, by packages/elements/src/anchored-popover-placement.ts
note: affected: visual/pass-repository, by packages/elements/src/anchored-popover-placement.ts
note: affected: axe/pass-repository, by packages/elements/src/anchored-popover-placement.ts
plants: affected since a0fdb367912b3be63066e34902d373a39354ebd1: 24 of 335 plants selected, none judged (--list)
```
